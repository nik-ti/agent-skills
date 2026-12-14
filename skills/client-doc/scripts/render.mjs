// Turns a client document (an HTML file using the classes in references/components.md) into a styled PDF.
// It adds the Simple Flow stylesheet and fonts, waits for every image and font, prints US Letter by default,
// and saves small PNG previews of each page next to the PDF so the result can be checked before sending.
// Usage: node scripts/render.mjs <document.html> [output.pdf] [--a4] [--no-preview]
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from './playwright.mjs';

const args = process.argv.slice(2);
const inputPath = args.find(a => !a.startsWith('--'));
if (!inputPath) { console.error('Usage: node scripts/render.mjs <document.html> [output.pdf] [--a4] [--no-preview]'); process.exit(1); }
const input = resolve(inputPath);
const output = resolve(args.filter(a => !a.startsWith('--'))[1] ?? input.replace(/\.html?$/, '') + '.pdf');
const assets = fileURLToPath(new URL('../assets/', import.meta.url));

// "skill:alpine.png" in a document points at this skill's assets folder.
let html = readFileSync(input, 'utf8').replaceAll('skill:', pathToFileURL(assets).href);
const head = `<base href="${pathToFileURL(dirname(input)).href}/"><link rel="stylesheet" href="${pathToFileURL(assets + 'doc.css').href}">` +
  (args.includes('--a4') ? '<style>@page { size: A4 } .cover { height: 297mm }</style>' : '');
html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + head)
  : `<!doctype html><html><head><meta charset="utf-8">${head}</head><body>${html}</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
// Load from a file next to the document so local images and the stylesheet are allowed to load.
const tempPage = resolve(dirname(input), `.${basename(input)}.render.html`);
writeFileSync(tempPage, html);
try {
  await page.goto(pathToFileURL(tempPage).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const problems = await page.evaluate(() => [
    ...[...document.images].filter(img => !img.complete || img.naturalWidth === 0).map(img => 'image did not load: ' + img.getAttribute('src')),
    ...(document.fonts.check('12px Geist') ? [] : ['Geist font did not load']),
    ...(document.body.innerText.includes('[[') ? ['unfinished [[...]] notes are still in the document'] : []),
  ]);
  problems.forEach(problem => console.warn('WARNING', problem));
  await page.pdf({ path: output, printBackground: true, preferCSSPageSize: true });
} finally {
  rmSync(tempPage, { force: true });
  await browser.close();
}
console.log('PDF:', output);

if (!args.includes('--no-preview')) {
  const previewFolder = output.replace(/\.pdf$/, '-preview');
  rmSync(previewFolder, { recursive: true, force: true });
  mkdirSync(previewFolder, { recursive: true });
  try {
    execFileSync('pdftoppm', ['-png', '-r', '100', output, `${previewFolder}/page`]);
    console.log('Page previews:', previewFolder);
  } catch {
    console.warn('Install poppler (brew install poppler) for page previews; the PDF itself is fine.');
  }
}
