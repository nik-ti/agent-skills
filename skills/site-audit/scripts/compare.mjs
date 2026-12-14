// Compares two audits of the same site (for example before and after a new site launches), page type by page type.
// Prints the differences and writes <after folder>/compare.html, a before/after table ready to paste into a report.
// Re-run the "after" audit with the same pages.json as the "before" one so the comparison is fair.
// Usage: node scripts/compare.mjs <before folder> <after folder> [--lang en|ru]
import { readFileSync, writeFileSync } from 'node:fs';

const [beforeFolder, afterFolder] = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (!beforeFolder || !afterFolder) { console.error('Usage: node scripts/compare.mjs <before folder> <after folder> [--lang en|ru]'); process.exit(1); }
const ru = process.argv.includes('ru');
const before = JSON.parse(readFileSync(`${beforeFolder}/results.json`, 'utf8'));
const after = JSON.parse(readFileSync(`${afterFolder}/results.json`, 'utf8'));
const seconds = ms => ms == null ? '—' : ru ? `${(ms / 1000).toFixed(1).replace('.', ',')} с` : `${(ms / 1000).toFixed(1)} s`;
const types = { home: ru ? 'Главная' : 'Home page', service: ru ? 'Услуга или город' : 'Service or city page', blog: ru ? 'Статья' : 'Blog post', pricing: ru ? 'Цены' : 'Pricing', contact: ru ? 'Контакты или заявка' : 'Contact or quote', other: ru ? 'Страница' : 'Page' };

const rows = [];
for (const old of before.pages.filter(p => !p.error)) {
  const fresh = after.pages.find(p => p.type === old.type && !p.error);
  if (!fresh) continue;
  rows.push({ type: old.type, scoreBefore: old.scores.performance.median, scoreAfter: fresh.scores.performance.median, lcpBefore: old.metrics.LCP, lcpAfter: fresh.metrics.LCP, samePage: old.url === fresh.url });
}
if (!rows.length) { console.error('No page types in common between the two audits.'); process.exit(1); }

const average = list => Math.round(list.reduce((a, b) => a + b, 0) / list.length);
const head = ru ? ['Страница', 'Оценка до', 'Оценка после', 'Главный блок до', 'Главный блок после'] : ['Page', 'Score before', 'Score after', 'Main content before', 'Main content after'];
const html = `<table class="data">
  <tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>
${rows.map(r => `  <tr><td>${types[r.type] ?? r.type}</td><td class="num">${r.scoreBefore}</td><td class="num"><b>${r.scoreAfter}</b></td><td class="num">${seconds(r.lcpBefore)}</td><td class="num"><b>${seconds(r.lcpAfter)}</b></td></tr>`).join('\n')}
  <tr><td><b>${ru ? 'В среднем' : 'Average'}</b></td><td class="num">${average(rows.map(r => r.scoreBefore))}</td><td class="num"><b>${average(rows.map(r => r.scoreAfter))}</b></td><td class="num">${seconds(average(rows.map(r => r.lcpBefore)))}</td><td class="num"><b>${seconds(average(rows.map(r => r.lcpAfter)))}</b></td></tr>
</table>
<p class="intro">${ru ? `Обе проверки: Google PageSpeed Insights, телефон, по ${after.runsPerPage} тестов на страницу. До: ${before.checkedAt.slice(0, 10)}, после: ${after.checkedAt.slice(0, 10)}.` : `Both checks: Google PageSpeed Insights, phone, ${after.runsPerPage} runs per page. Before: ${before.checkedAt.slice(0, 10)}, after: ${after.checkedAt.slice(0, 10)}.`}</p>
`;
writeFileSync(`${afterFolder}/compare.html`, html);
for (const r of rows) console.log(`${r.type.padEnd(8)} score ${r.scoreBefore} -> ${r.scoreAfter}   main content ${seconds(r.lcpBefore)} -> ${seconds(r.lcpAfter)}${r.samePage ? '' : '   (different address: page was moved)'}`);
console.log(`Average score ${average(rows.map(r => r.scoreBefore))} -> ${average(rows.map(r => r.scoreAfter))}. Table saved to ${afterFolder}/compare.html`);
