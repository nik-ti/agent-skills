// Loads Playwright from ~/.cache/client-doc, outside the skills folder, so its bundled guides don't show up as skills.
// First-time setup: npm install --prefix ~/.cache/client-doc playwright@1.65.1
import { createRequire } from 'node:module';
import { homedir } from 'node:os';

const require = createRequire(`${homedir()}/.cache/client-doc/package.json`);
let playwright;
try { playwright = require('playwright'); }
catch { console.error('Playwright is missing. Run: npm install --prefix ~/.cache/client-doc playwright@1.65.1'); process.exit(1); }
export const { chromium } = playwright;
