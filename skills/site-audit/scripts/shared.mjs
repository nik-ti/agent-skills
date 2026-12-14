// Helpers shared by the site-audit scripts: reading the Google API key, fetching with a time limit,
// and Google's own rating bands so every report grades numbers the same way.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';

// The key lives in the workspace .env (GOOGLE_PAGESPEED_API_KEY) or the environment. It is never printed.
export function googleApiKey() {
  if (process.env.GOOGLE_PAGESPEED_API_KEY) return process.env.GOOGLE_PAGESPEED_API_KEY;
  for (const file of [`${homedir()}/Documents/Projects/.env`, `${process.cwd()}/.env`]) {
    try {
      const line = readFileSync(file, 'utf8').split('\n').find(l => l.startsWith('GOOGLE_PAGESPEED_API_KEY='));
      if (line) return line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
    } catch {}
  }
  console.error('No GOOGLE_PAGESPEED_API_KEY found in ~/Documents/Projects/.env or the environment.');
  process.exit(1);
}

export async function fetchWithTimeout(url, options = {}, timeoutMs = 120000) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs), headers: { 'User-Agent': 'Mozilla/5.0 (site-audit)', ...options.headers } });
}

// Google's bands: Lighthouse scores 90+ good, 50-89 needs work, under 50 poor.
export const scoreBand = score => score >= 90 ? 'good' : score >= 50 ? 'needs-work' : 'poor';
// Core Web Vitals thresholds (good / poor) from web.dev.
export const vitalLimits = { LCP: [2500, 4000], FCP: [1800, 3000], INP: [200, 500], CLS: [0.1, 0.25], TBT: [200, 600], TTFB: [800, 1800] };
export const vitalBand = (name, value) => value == null ? null : value <= vitalLimits[name][0] ? 'good' : value <= vitalLimits[name][1] ? 'needs-work' : 'poor';

export const median = values => { const sorted = [...values].sort((a, b) => a - b); return sorted[Math.floor((sorted.length - 1) / 2)]; };
