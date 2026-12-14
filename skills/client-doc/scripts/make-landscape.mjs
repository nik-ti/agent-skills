// Redraws the Simple Flow alpine sunset (from the website's AlpineLake component) as a still PNG for document covers.
// Run it only when the website's landscape changes: node scripts/make-landscape.mjs <path to AlpineLake.tsx>.
// It writes assets/alpine.png (wide cover band) and assets/alpine-strip.png (short closing band).
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from './playwright.mjs';

const source = process.argv[2] ?? '/Users/nikti/Documents/Projects/simple-flow-webpage/src/components/site/AlpineLake.tsx';
const tsx = readFileSync(source, 'utf8');
const drawingCode = tsx.slice(tsx.indexOf('type Canvas'), tsx.indexOf('export default'));
const script = stripTypeScriptTypes(drawingCode).replace(/\)!/g, ')');
const assets = fileURLToPath(new URL('../assets/', import.meta.url));

const browser = await chromium.launch();
for (const [file, width] of [['alpine.png', 520], ['alpine-strip.png', 900]]) {
  const page = await browser.newPage(); // a fresh page each time, so the drawing code's constants aren't declared twice
  await page.setContent('<body style="margin:0"><canvas id="c"></canvas></body>');
  await page.addScriptTag({ content: script + `
    const width = ${width}, canvas = document.getElementById('c');
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d'), scene = buildLake(width), tick = 30;
    cloud(context, width * .035, 28, .85); cloud(context, width * .82, 32, 1);
    context.drawImage(scene.landscape, 0, 0);
    cloud(context, width * .21, 91, .54); cloud(context, width * .707, 91, .45);
    birds(context, width, tick); reflections(context, scene.landscape, tick);
    context.drawImage(scene.shore, 0, 0);
    canvas.style.cssText = 'width:' + width * 4 + 'px;height:' + height * 4 + 'px;image-rendering:pixelated;display:block';` });
  await page.setViewportSize({ width: width * 4, height: 192 * 4 });
  await page.locator('#c').screenshot({ path: assets + file, omitBackground: true });
  console.log('wrote', file);
  await page.close();
}
await browser.close();
