// Suggests which pages of a website to test: one page of each type (home, a service page, a city page,
// a blog post, pricing, contact or quote). It reads the site's sitemap, or the home page links if there is none,
// and writes pages.json. Review and edit that file before running the audit; sites name pages differently.
// Usage: node scripts/pick-pages.mjs <site url> <output folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import { fetchWithTimeout } from './shared.mjs';

const [siteArg, outFolder] = process.argv.slice(2);
if (!siteArg || !outFolder) { console.error('Usage: node scripts/pick-pages.mjs <site url> <output folder>'); process.exit(1); }
const home = new URL(siteArg.startsWith('http') ? siteArg : `https://${siteArg}`);
home.pathname = '/'; home.search = ''; home.hash = '';

async function text(url) {
  try { const r = await fetchWithTimeout(url, {}, 30000); return r.ok ? await r.text() : ''; } catch { return ''; }
}

// Collect page addresses from the sitemap (following sitemap indexes), remembering which sitemap each came from.
async function sitemapPages() {
  const robots = await text(new URL('/robots.txt', home));
  const queue = [...robots.matchAll(/^sitemap:\s*(\S+)/gim)].map(m => m[1]);
  if (!queue.length) queue.push(...['/sitemap_index.xml', '/sitemap.xml', '/wp-sitemap.xml'].map(p => new URL(p, home).href));
  const pages = [], seen = new Set();
  while (queue.length && seen.size < 25) {
    const sitemap = queue.shift();
    if (seen.has(sitemap)) continue;
    seen.add(sitemap);
    const xml = await text(sitemap);
    if (/<sitemapindex/i.test(xml)) {
      // Skip sitemaps that list templates, authors, tags and the like rather than real pages.
      for (const [, loc] of xml.matchAll(/<sitemap>[\s\S]*?<loc>\s*([^<\s]+)\s*<\/loc>/gi))
        if (!/(author|tag|category|elementor|hf-|template|attachment|media|image|video|geo|locations?\.kml)/i.test(loc)) queue.push(loc);
    } else {
      for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
        const loc = block.match(/<loc>\s*([^<\s]+)\s*<\/loc>/i)?.[1];
        if (loc) pages.push({ url: loc.replace(/&amp;/g, '&'), lastmod: block.match(/<lastmod>([^<]+)/i)?.[1] ?? '', from: sitemap });
      }
    }
  }
  return pages;
}

// Without a sitemap, fall back to the links on the home page.
async function homeLinks() {
  const html = await text(home);
  return [...new Set([...html.matchAll(/href="([^"#]+)"/gi)].map(m => { try { return new URL(m[1], home).href; } catch { return null; } }))]
    .filter(u => u && new URL(u).host === home.host).map(url => ({ url, lastmod: '', from: 'home page links' }));
}

// City pages live under a folder like /locations/ or /service-areas/ (the folder's own index page doesn't count).
const cityPath = /\/(locations?|areas?|service-areas?|cities|city)\/[^/]+/i;
const types = [
  { type: 'contact', label: 'Contact or quote page', match: p => /\/(contact|quote|get-a-quote|estimate|free-estimate|book|booking|request)/i.test(p.path) },
  { type: 'service', label: 'Service page', match: p => /(movers?-|moving-|-moving\/?$|\/services?\/|-movers\/?$)/i.test(p.path) && !cityPath.test(p.path) && !/(blog|news|guides?|articles?|resources)/i.test(p.path) },
  { type: 'city', label: 'City page', match: p => cityPath.test(p.path) },
  { type: 'pricing', label: 'Pricing page', match: p => /\/(pricing|prices|rates|costs?)(\/|-|$)/i.test(p.path) },
  { type: 'blog', label: 'Blog post', match: p => /post-sitemap|\/(blog|news|guides?|articles?|resources)\/.+|\/\d{4}\/\d{2}\//i.test(p.path + ' ' + p.from) },
];

let candidates = await sitemapPages();
const source = candidates.length ? 'sitemap' : 'home page links';
if (!candidates.length) candidates = await homeLinks();
candidates = candidates.map(c => ({ ...c, path: new URL(c.url).pathname })).filter(c => c.path !== '/' && !/\.(pdf|jpe?g|png|webp|gif|svg|ico|xml|txt|css|js|json|mp4|zip|woff2?|ttf)$/i.test(c.path) && !/^\/(_next|wp-content|wp-includes|static|assets|cdn-cgi)\//.test(c.path) && !/(privacy|terms|404|sitemap|cart|checkout|my-account|login)/i.test(c.path));

const chosen = [{ type: 'home', label: 'Home page', url: home.href, why: 'site root' }];
for (const kind of types) {
  const matches = candidates.filter(kind.match).filter(c => !chosen.some(p => p.url === c.url));
  if (!matches.length) continue;
  // Blog: the newest post. Others: the shortest address, usually the main page of that kind.
  const pick = kind.type === 'blog' ? matches.sort((a, b) => b.lastmod.localeCompare(a.lastmod))[0] : matches.sort((a, b) => a.path.length - b.path.length)[0];
  chosen.push({ type: kind.type, label: kind.label, url: pick.url, why: `${matches.length} candidates in the ${source}` });
}

// Sites that don't follow these naming patterns: add other main pages (short addresses first) so at least four are tested.
for (const page of candidates.sort((a, b) => a.path.split('/').length - b.path.split('/').length || a.path.length - b.path.length)) {
  if (chosen.length >= 4) break;
  if (!chosen.some(p => p.url === page.url)) chosen.push({ type: 'other', label: 'Main page', url: page.url, why: 'no page of a known type found' });
}

mkdirSync(outFolder, { recursive: true });
const file = `${outFolder}/pages.json`;
writeFileSync(file, JSON.stringify({ site: home.href, pickedFrom: source, candidatesFound: candidates.length, pages: chosen }, null, 2));
console.log(`Found ${candidates.length} pages in the ${source}. Suggested pages (edit ${file} to change):`);
chosen.forEach(p => console.log(`  ${p.type.padEnd(8)} ${p.url}   (${p.why})`));
