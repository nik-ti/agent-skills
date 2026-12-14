// Measures the pages listed in <folder>/pages.json with Google PageSpeed Insights, which runs Lighthouse on
// Google's servers as a mid-range phone on mobile internet. Each page is tested several times (5 by default) and
// the median run is kept, as Lighthouse's own docs recommend. It also collects Google's real-visitor data
// (Chrome UX Report) when the site has enough traffic, and writes <folder>/results.json plus phone screenshots.
// Usage: node scripts/run-audit.mjs <folder> [--runs 5] [--desktop]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fetchWithTimeout, googleApiKey, median, scoreBand, vitalBand } from './shared.mjs';

const args = process.argv.slice(2);
const folder = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--runs');
if (!folder) { console.error('Usage: node scripts/run-audit.mjs <folder> [--runs 5] [--desktop]'); process.exit(1); }
const runsPerPage = Number(args[args.indexOf('--runs') + 1]) || 5;
const strategy = args.includes('--desktop') ? 'desktop' : 'mobile';
const { site, pages } = JSON.parse(readFileSync(`${folder}/pages.json`, 'utf8'));
const key = googleApiKey();
mkdirSync(`${folder}/images`, { recursive: true });
mkdirSync(`${folder}/runs`, { recursive: true });

// One PageSpeed test. Retries on rate limits and Google-side errors; the key never appears in messages.
async function pageSpeed(url) {
  const query = new URLSearchParams({ url, strategy, key });
  for (const category of ['PERFORMANCE', 'ACCESSIBILITY', 'BEST_PRACTICES', 'SEO']) query.append('category', category);
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetchWithTimeout(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${query}`, {}, 150000);
      const body = await response.json();
      if (response.ok && body.lighthouseResult) return body;
      const message = body.error?.message ?? `HTTP ${response.status}`;
      if (attempt === 3 || ![429, 500, 502, 503, 504].includes(response.status)) throw new Error(message);
    } catch (error) {
      if (attempt === 3) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, attempt * 15000));
  }
}

const metricIds = { LCP: 'largest-contentful-paint', FCP: 'first-contentful-paint', TBT: 'total-blocking-time', CLS: 'cumulative-layout-shift', SI: 'speed-index' };
const score = (result, id) => Math.round((result.categories[id]?.score ?? 0) * 100);

// The problems Lighthouse flags in the performance category, with how much time or data fixing each would save.
function problems(result) {
  const refs = result.categories.performance.auditRefs.filter(ref => ref.group !== 'metrics');
  return refs.map(ref => result.audits[ref.id]).filter(audit => audit && audit.score !== null && audit.score < 0.9 && audit.scoreDisplayMode !== 'informative' && audit.scoreDisplayMode !== 'notApplicable')
    .map(audit => ({
      id: audit.id, title: audit.title, displayValue: audit.displayValue ?? '',
      savingsMs: Math.round(Math.max(audit.metricSavings?.LCP ?? 0, audit.metricSavings?.FCP ?? 0, audit.metricSavings?.TBT ?? 0, audit.details?.overallSavingsMs ?? 0)),
      savingsKB: Math.round((audit.details?.overallSavingsBytes ?? 0) / 1024),
    }));
}

// Failed checks in Google's accessibility, SEO and best-practices categories, with how many spots on the page fail.
function checkIssues(result, category) {
  return (result.categories[category]?.auditRefs ?? []).map(ref => result.audits[ref.id])
    .filter(audit => audit && audit.score !== null && audit.score < 0.9 && ['binary', 'numeric'].includes(audit.scoreDisplayMode))
    .map(audit => ({ id: audit.id, title: audit.title, count: audit.details?.items?.length ?? 0 }));
}

function summarizeRun(body) {
  const result = body.lighthouseResult;
  return {
    performance: score(result, 'performance'), accessibility: score(result, 'accessibility'),
    bestPractices: score(result, 'best-practices'), seo: score(result, 'seo'),
    metrics: Object.fromEntries(Object.entries(metricIds).map(([name, id]) => [name, result.audits[id]?.numericValue ?? null])),
    problems: problems(result),
    checks: { accessibility: checkIssues(result, 'accessibility'), seo: checkIssues(result, 'seo'), bestPractices: checkIssues(result, 'best-practices') },
    finalUrl: result.finalDisplayedUrl, lighthouseVersion: result.lighthouseVersion,
  };
}

// Google's real-visitor numbers (75th percentile over the last 28 days) from a PageSpeed response.
function realVisitors(experience) {
  if (!experience?.metrics) return null;
  const pick = name => experience.metrics[name] ? { p75: experience.metrics[name].percentile, category: experience.metrics[name].category } : null;
  const cls = pick('CUMULATIVE_LAYOUT_SHIFT_SCORE');
  return {
    overall: experience.overall_category ?? null, usesWholeSiteData: Boolean(experience.origin_fallback),
    LCP: pick('LARGEST_CONTENTFUL_PAINT_MS'), INP: pick('INTERACTION_TO_NEXT_PAINT'), FCP: pick('FIRST_CONTENTFUL_PAINT_MS'),
    TTFB: pick('EXPERIMENTAL_TIME_TO_FIRST_BYTE'), CLS: cls && { ...cls, p75: cls.p75 / 100 },
  };
}

// Run every test, four at a time (they run on Google's servers, so parallel runs don't skew each other).
const jobs = pages.flatMap(page => Array.from({ length: runsPerPage }, (_, run) => ({ page, run })));
const results = new Map(pages.map(page => [page.url, []]));
let done = 0, nextJob = 0;
async function worker() {
  while (nextJob < jobs.length) {
    const { page, run } = jobs[nextJob++];
    try { results.get(page.url).push({ run, body: await pageSpeed(page.url) }); }
    catch (error) { console.warn(`  ${page.type} run ${run + 1} failed: ${error.message}`); }
    process.stdout.write(`\r  ${++done}/${jobs.length} tests done`);
  }
}
console.log(`Testing ${pages.length} pages x ${runsPerPage} runs on Google's servers (${strategy})...`);
await Promise.all(Array.from({ length: 4 }, worker));
console.log('');

const pageResults = [];
let originVisitors = null;
for (const page of pages) {
  const runs = results.get(page.url);
  if (!runs.length) { pageResults.push({ ...page, error: 'every test failed' }); continue; }
  const summaries = runs.map(r => summarizeRun(r.body));
  const medianScore = median(summaries.map(s => s.performance));
  const medianIndex = summaries.findIndex(s => s.performance === medianScore);
  const medianBody = runs[medianIndex].body;
  // Keep the full median report (gzipped) so any number can be traced back to Google's original output.
  writeFileSync(`${folder}/runs/${page.type}.json.gz`, gzipSync(JSON.stringify(medianBody.lighthouseResult)));
  const screenshot = medianBody.lighthouseResult.audits['final-screenshot']?.details?.data;
  if (screenshot) writeFileSync(`${folder}/images/${page.type}-${strategy}.jpg`, Buffer.from(screenshot.split(',')[1], 'base64'));
  const range = name => ({ median: median(summaries.map(s => s[name])), min: Math.min(...summaries.map(s => s[name])), max: Math.max(...summaries.map(s => s[name])) });
  pageResults.push({
    ...page, runsCompleted: summaries.length, finalUrl: summaries[medianIndex].finalUrl,
    scores: { performance: range('performance'), accessibility: range('accessibility'), bestPractices: range('bestPractices'), seo: range('seo') },
    band: scoreBand(medianScore),
    metrics: Object.fromEntries(Object.keys(metricIds).map(name => [name, median(summaries.map(s => s.metrics[name]).filter(v => v != null))])),
    problems: summaries[medianIndex].problems,
    checks: summaries[medianIndex].checks,
    realVisitors: realVisitors(medianBody.loadingExperience),
    screenshot: screenshot ? `images/${page.type}-${strategy}.jpg` : null,
    checkYourselfUrl: `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(page.url)}&form_factor=${strategy}`,
  });
  originVisitors ??= realVisitors(medianBody.originLoadingExperience);
}

// Real-visitor history for the whole site, week by week (empty for sites without enough Chrome traffic).
async function visitorHistory() {
  try {
    const response = await fetchWithTimeout(`https://chromeuxreport.googleapis.com/v1/records:queryHistoryRecord?key=${key}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ origin: new URL(site).origin, formFactor: strategy === 'mobile' ? 'PHONE' : 'DESKTOP', metrics: ['largest_contentful_paint', 'interaction_to_next_paint', 'cumulative_layout_shift'], collectionPeriodCount: 40 }),
    }, 60000);
    if (!response.ok) return null;
    const { record } = await response.json();
    return {
      weeksEnding: record.collectionPeriods.map(p => `${p.lastDate.year}-${String(p.lastDate.month).padStart(2, '0')}-${String(p.lastDate.day).padStart(2, '0')}`),
      LCP: record.metrics.largest_contentful_paint?.percentilesTimeseries.p75s ?? null,
      INP: record.metrics.interaction_to_next_paint?.percentilesTimeseries.p75s ?? null,
      CLS: record.metrics.cumulative_layout_shift?.percentilesTimeseries.p75s ?? null,
    };
  } catch { return null; }
}

// Problems across all tested pages: the ones on every page come from the shared theme or plugins.
const measured = pageResults.filter(p => !p.error);
const problemsById = new Map();
for (const page of measured) for (const problem of page.problems) {
  const entry = problemsById.get(problem.id) ?? { id: problem.id, title: problem.title, pages: [], maxSavingsMs: 0, maxSavingsKB: 0 };
  entry.pages.push(page.type);
  entry.maxSavingsMs = Math.max(entry.maxSavingsMs, problem.savingsMs);
  entry.maxSavingsKB = Math.max(entry.maxSavingsKB, problem.savingsKB);
  problemsById.set(problem.id, entry);
}
// Leave out items that are measurements or background information rather than something to fix.
const notFixable = new Set(['interactive', 'network-dependency-tree-insight', 'max-potential-fid', 'diagnostics', 'screenshot-thumbnails', 'main-thread-tasks']);
const mainProblems = [...problemsById.values()].filter(p => !notFixable.has(p.id))
  .map(p => ({ ...p, onEveryPage: p.pages.length === measured.length }))
  .sort((a, b) => b.pages.length - a.pages.length || b.maxSavingsMs - a.maxSavingsMs || b.maxSavingsKB - a.maxSavingsKB);

// Accessibility, SEO and best-practice issues across pages, most widespread first.
const checkProblems = {};
for (const category of ['accessibility', 'seo', 'bestPractices']) {
  const byId = new Map();
  for (const page of measured) for (const issue of page.checks[category]) {
    const entry = byId.get(issue.id) ?? { id: issue.id, title: issue.title, pages: [], count: 0 };
    entry.pages.push(page.type);
    entry.count += issue.count;
    byId.set(issue.id, entry);
  }
  checkProblems[category] = [...byId.values()].map(p => ({ ...p, onEveryPage: p.pages.length === measured.length }))
    .sort((a, b) => b.pages.length - a.pages.length || b.count - a.count);
}

const performanceScores = measured.map(p => p.scores.performance.median);
const averageScore = name => Math.round(measured.reduce((sum, p) => sum + p.scores[name].median, 0) / measured.length);
const worst = measured.reduce((a, b) => (b.scores.performance.median < a.scores.performance.median ? b : a), measured[0]);
const output = {
  site, checkedAt: new Date().toISOString(), tool: 'Google PageSpeed Insights API v5 (Lighthouse on Google servers)',
  lighthouseVersion: results.get(measured[0]?.url)?.[0]?.body.lighthouseResult.lighthouseVersion ?? null,
  strategy, runsPerPage,
  summary: measured.length ? {
    pagesTested: measured.length,
    averagePerformance: Math.round(performanceScores.reduce((a, b) => a + b, 0) / performanceScores.length),
    averageScores: { performance: averageScore('performance'), accessibility: averageScore('accessibility'), bestPractices: averageScore('bestPractices'), seo: averageScore('seo') },
    worstPage: { type: worst.type, url: worst.url, performance: worst.scores.performance.median },
    bands: { good: measured.filter(p => p.band === 'good').length, needsWork: measured.filter(p => p.band === 'needs-work').length, poor: measured.filter(p => p.band === 'poor').length },
    slowestMainContent: Math.max(...measured.map(p => p.metrics.LCP ?? 0)),
    averageMainContent: Math.round(measured.reduce((a, p) => a + (p.metrics.LCP ?? 0), 0) / measured.length),
    mainContentBand: vitalBand('LCP', Math.max(...measured.map(p => p.metrics.LCP ?? 0))),
  } : null,
  pages: pageResults,
  mainProblems,
  checkProblems,
  realVisitors: { wholeSite: originVisitors, history: await visitorHistory() },
};
writeFileSync(`${folder}/results.json`, JSON.stringify(output, null, 2));

console.log(`\nAverage phone score across ${measured.length} pages: ${output.summary?.averagePerformance ?? 'n/a'}`);
for (const page of pageResults) console.log(page.error ? `  ${page.type}: ${page.error}`
  : `  ${page.type.padEnd(8)} ${String(page.scores.performance.median).padStart(3)} (runs ${page.scores.performance.min}-${page.scores.performance.max})  main content ${(page.metrics.LCP / 1000).toFixed(1)} s`);
console.log(`Real-visitor data for the whole site: ${originVisitors ? 'yes' : 'none (not enough Chrome traffic)'}; history: ${output.realVisitors.history ? 'yes' : 'none'}`);
console.log(`Saved ${folder}/results.json`);
