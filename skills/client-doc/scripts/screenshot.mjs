// Takes a clean screenshot of a public web page for a client document, as a phone or a desktop visitor sees it.
// Usage: node scripts/screenshot.mjs <url> <output.png> [--phone] [--full] [--selector "<css>"] [--wait <ms>]
// --selector captures just one part of the page (for example a form); --full captures the whole page.
// For pages behind a login (WordPress admin, dashboards) use the user's own browser instead and crop out private details.
import { chromium } from './playwright.mjs';

const args = process.argv.slice(2);
const [url, output] = args.filter((a, i) => !a.startsWith('--') && !['--selector', '--wait'].includes(args[i - 1]));
if (!url || !output) { console.error('Usage: node scripts/screenshot.mjs <url> <output.png> [--phone] [--full] [--selector "<css>"] [--wait <ms>]'); process.exit(1); }
const option = name => { const i = args.indexOf(name); return i === -1 ? undefined : args[i + 1]; };
const phone = args.includes('--phone');

const browser = await chromium.launch();
const page = await browser.newPage(phone
  ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
  : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5 });
await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => page.waitForLoadState('load'));
await page.waitForTimeout(Number(option('--wait') ?? 1200));
const selector = option('--selector');
if (selector) await page.locator(selector).first().screenshot({ path: output });
else await page.screenshot({ path: output, fullPage: args.includes('--full') });
await browser.close();
console.log('Saved', output);
