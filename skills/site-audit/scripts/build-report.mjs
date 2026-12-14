// Turns <folder>/results.json into <folder>/doc.html: a short client report in the client-doc style that shows
// what Google PageSpeed Insights measured and which issues it found, in plain words, with no fixes or sales text.
// Everything is generated from Google's results, so nothing is typed by hand. English by default.
// Usage: node scripts/build-report.mjs <folder> [--lang en|ru] [--client "Company name"]
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const folder = args[0];
if (!folder) { console.error('Usage: node scripts/build-report.mjs <folder> [--lang en|ru] [--client "Company name"]'); process.exit(1); }
const option = name => { const i = args.indexOf(name); return i === -1 ? undefined : args[i + 1]; };
const ru = option('--lang') === 'ru';
const data = JSON.parse(readFileSync(`${folder}/results.json`, 'utf8'));
const host = new URL(data.site).host.replace(/^www\./, '');
const client = option('--client') ?? host;

// Plain-language names and one-line explanations for the issues Google reports most often. [English, Russian]
const issueText = {
  images: [['Images are heavier than needed', 'Photos are bigger in file size or dimensions than the screen needs, so they take longer to download.'],
           ['Картинки тяжелее, чем нужно', 'Фото весят больше или крупнее, чем нужно экрану, поэтому дольше загружаются.']],
  blocking: [['Files hold back the page', 'The browser has to download these style or script files before it can show anything.'],
             ['Файлы задерживают показ страницы', 'Браузер должен скачать эти файлы стилей или скриптов, прежде чем что-то показать.']],
  unusedCss: [['Unused styling code', 'Pages download styling rules they never use.'], ['Лишний код стилей', 'Страницы скачивают правила оформления, которые не используют.']],
  unusedJs: [['Unused script code', "Pages download script code that isn't needed while the page loads."], ['Лишний код скриптов', 'Страницы скачивают код скриптов, который не нужен при загрузке.']],
  http: [['Outdated connection type', 'The server uses HTTP/1.1, which downloads files a few at a time instead of all at once.'], ['Устаревший тип соединения', 'Сервер работает по HTTP/1.1: файлы загружаются по несколько, а не все сразу.']],
  unsized: [['Images without set sizes', "The page doesn't know how much room to save for some images, so content can shift as they load."], ['Картинки без заданных размеров', 'Странице не известно, сколько места оставить под картинки, поэтому содержимое может сдвигаться.']],
  lcpLate: [['Main image is found late', 'The biggest image on screen is discovered late, so it appears last.'], ['Главная картинка находится поздно', 'Самая большая картинка на экране обнаруживается поздно и появляется последней.']],
  cache: [['Short browser caching', 'Returning visitors download files again that could have been kept on their device.'], ['Короткое кэширование', 'Повторные посетители заново скачивают файлы, которые могли бы храниться у них.']],
  weight: [['Very heavy page', 'The page downloads a lot of data in total, which is slow on mobile internet.'], ['Очень тяжёлая страница', 'Страница скачивает много данных, а на мобильном интернете это медленно.']],
  server: [['Slow server response', 'The server takes a long time to start sending the page.'], ['Медленный ответ сервера', 'Сервер долго начинает отдавать страницу.']],
  fonts: [['Text waits for fonts', 'Text can stay invisible while custom fonts download.'], ['Текст ждёт шрифты', 'Текст может быть невидим, пока загружаются шрифты.']],
  thirdParty: [['Heavy outside code', 'Code from other companies (ads, analytics, widgets) takes time to load and run.'], ['Тяжёлый сторонний код', 'Код других сервисов (реклама, аналитика, виджеты) долго загружается и выполняется.']],
  legacyJs: [['Outdated script code', "Scripts include old compatibility code that modern phones don't need."], ['Устаревший код скриптов', 'В скриптах есть старый код совместимости, который современным телефонам не нужен.']],
  dom: [['Very large page structure', 'The page is built from so many elements that phones take longer to draw it.'], ['Слишком сложная разметка', 'Страница состоит из очень большого числа элементов, и телефону дольше её рисовать.']],
  scripts: [['Phone works hard to run scripts', "Running the page's scripts keeps the phone busy, which delays taps and scrolling."], ['Телефон долго выполняет скрипты', 'Скрипты страницы загружают телефон, из-за чего нажатия и прокрутка срабатывают с задержкой.']],
  shifts: [['Content jumps while loading', 'Parts of the page move after they appear.'], ['Содержимое прыгает при загрузке', 'Части страницы сдвигаются после появления.']],
  redirects: [['Extra redirects', 'The page sends visitors through extra addresses before loading.'], ['Лишние перенаправления', 'Перед загрузкой страница перенаправляет посетителя через лишние адреса.']],
  minify: [['Code not compressed', 'Some code files include spaces and comments that add download size.'], ['Код не сжат', 'В файлах кода есть лишние пробелы и комментарии, которые увеличивают размер.']],
  duplicateJs: [['Duplicate script code', 'The same script code is downloaded more than once.'], ['Повторяющийся код скриптов', 'Один и тот же код скриптов скачивается несколько раз.']],
};
const issueKind = {
  'image-delivery-insight': 'images', 'uses-optimized-images': 'images', 'uses-responsive-images': 'images', 'modern-image-formats': 'images', 'offscreen-images': 'images', 'efficient-animated-content': 'images',
  'render-blocking-insight': 'blocking', 'render-blocking-resources': 'blocking', 'unused-css-rules': 'unusedCss', 'unused-javascript': 'unusedJs',
  'modern-http-insight': 'http', 'uses-http2': 'http', 'unsized-images': 'unsized', 'lcp-discovery-insight': 'lcpLate', 'prioritize-lcp-image': 'lcpLate',
  'cache-insight': 'cache', 'uses-long-cache-ttl': 'cache', 'total-byte-weight': 'weight', 'document-latency-insight': 'server', 'server-response-time': 'server',
  'font-display-insight': 'fonts', 'font-display': 'fonts', 'third-parties-insight': 'thirdParty', 'third-party-summary': 'thirdParty',
  'legacy-javascript-insight': 'legacyJs', 'legacy-javascript': 'legacyJs', 'dom-size-insight': 'dom', 'dom-size': 'dom',
  'bootup-time': 'scripts', 'mainthread-work-breakdown': 'scripts', 'long-tasks': 'scripts', 'cls-culprits-insight': 'shifts', 'layout-shifts': 'shifts',
  redirects: 'redirects', 'unminified-css': 'minify', 'unminified-javascript': 'minify', 'duplicated-javascript-insight': 'duplicateJs', 'duplicated-javascript': 'duplicateJs',
};

const words = ru ? {
  kicker: 'Проверка скорости сайта', title: `Скорость ${host} <em>на телефоне</em>`, lede: 'Измерено инструментом Google PageSpeed Insights.',
  for: 'Для', tool: 'Инструмент', checked: 'Дата', results: 'Результаты Google',
  source: (v, n) => `Источник: Google PageSpeed Insights · Lighthouse ${v} · телефон · средний результат из ${n} тестов на страницу`,
  scale: 'Шкала Google: 90–100 хорошо, 50–89 требует доработки, 0–49 плохо.',
  average: 'средняя оценка', lowest: p => `самая низкая<br>(${p})`, main: 'в среднем до появления<br>главного блока', target: 'цель Google',
  page: 'Страница', score: 'Оценка', mainContent: 'Главный блок', check: 'Отчёт Google', open: 'открыть',
  visitors: 'Реальные посетители', visitorsSource: 'Источник: Google Chrome UX Report · реальные визиты в Chrome за 28 дней · весь сайт',
  vLcp: 'появление главного блока', vInp: 'отклик на нажатие', vCls: 'сдвиги при загрузке', cat: { FAST: 'хорошо', AVERAGE: 'требует доработки', SLOW: 'плохо' },
  issues: 'Что нашёл Google', issuesSource: 'По данным Google PageSpeed Insights, по порядку: сколько страниц затронуто и сколько времени это стоит.',
  every: 'на всех проверенных страницах', some: (k, n, list) => `на ${k} из ${n}: ${list}`, upTo: s => `до ${s} дольше`,
  closingTitle: 'Вопросы по отчёту?', closing: 'Расскажем, что означают эти результаты для вашего сайта.',
  types: { home: 'Главная', service: 'Услуга или город', blog: 'Статья', pricing: 'Цены', contact: 'Контакты', other: 'Страница' },
} : {
  kicker: 'Site speed check', title: `How fast is ${host} <em>on phones?</em>`, lede: 'Measured with Google PageSpeed Insights.',
  for: 'For', tool: 'Tool', checked: 'Date', results: "Google's results",
  source: (v, n) => `Source: Google PageSpeed Insights · Lighthouse ${v} · phone · middle result of ${n} runs per page`,
  scale: "Google's scale: 90–100 good, 50–89 needs work, 0–49 poor.",
  average: 'average score', lowest: p => `lowest score<br>(${p})`, main: 'average time until the<br>main content shows', target: "Google's target",
  page: 'Page', score: 'Score', mainContent: 'Main content', check: 'Google report', open: 'open',
  visitors: 'Real visitors', visitorsSource: 'Source: Google Chrome UX Report · real Chrome visits over 28 days · whole site',
  vLcp: 'main content shows', vInp: 'response to a tap', vCls: 'layout shifting', cat: { FAST: 'good', AVERAGE: 'needs work', SLOW: 'poor' },
  issues: 'What Google found', issuesSource: 'From Google PageSpeed Insights, ordered by how many pages are affected and how much time it costs.',
  every: 'on every page tested', some: (k, n, list) => `on ${k} of ${n} pages: ${list}`, upTo: s => `up to ${s} slower`,
  closingTitle: 'Questions about this report?', closing: "We're happy to walk you through what these results mean for your site.",
  types: { home: 'Home', service: 'Service or city page', blog: 'Blog post', pricing: 'Pricing', contact: 'Contact', other: 'Page' },
};

const seconds = ms => ms == null ? '—' : ru ? `${(ms / 1000).toFixed(1).replace('.', ',')} с` : `${(ms / 1000).toFixed(1)} s`;
const shortDate = new Date(data.checkedAt).toLocaleDateString(ru ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
const pages = data.pages.filter(p => !p.error);
const label = page => words.types[page.type] ?? page.label;
const s = data.summary;
const orange = isGood => (isGood ? '' : 'bad');

const pageRows = pages.map(p => `    <tr><td>${label(p)}</td><td class="num"><b>${p.scores.performance.median}</b></td><td class="num">${seconds(p.metrics.LCP)}</td><td><a href="${p.checkYourselfUrl}">${words.open}</a></td></tr>`).join('\n');
const shots = pages.filter(p => p.screenshot).slice(0, 5).map(p => `    <figure class="shot phone"><img src="${p.screenshot}" alt=""><figcaption>${label(p)} · ${p.scores.performance.median}</figcaption></figure>`).join('\n');

const visitors = data.realVisitors?.wholeSite;
const vCell = (metric, caption, format) => metric ? `    <div><b class="${orange(metric.category === 'FAST')}">${format(metric.p75)}</b><span>${caption}<br>${words.cat[metric.category] ?? ''}</span></div>` : '';
const visitorsSection = visitors ? `
<section class="section keep">
  <h2>${words.visitors}</h2>
  <p class="source">${words.visitorsSource}</p>
  <div class="stats">
${[vCell(visitors.LCP, words.vLcp, seconds), vCell(visitors.INP, words.vInp, v => `${v} ${ru ? 'мс' : 'ms'}`), vCell(visitors.CLS, words.vCls, v => String(v))].filter(Boolean).join('\n')}
  </div>
</section>
` : '';

// Issues: known ones get plain wording; anything else keeps Google's own title. One entry per kind of issue.
const seen = new Set();
const issues = data.mainProblems.filter(p => p.maxSavingsMs > 0 || p.maxSavingsKB > 0 || issueKind[p.id])
  .filter(p => { const kind = issueKind[p.id] ?? p.id; if (seen.has(kind)) return false; seen.add(kind); return true; }).slice(0, 6);
const issueItems = issues.map(problem => {
  const [name, explanation] = issueKind[problem.id] ? issueText[issueKind[problem.id]][ru ? 1 : 0] : [problem.title, ''];
  const where = problem.onEveryPage ? words.every : words.some(problem.pages.length, pages.length, problem.pages.map(t => words.types[t] ?? t).join(', '));
  const impact = problem.maxSavingsMs >= 100 ? ` · ${words.upTo(seconds(problem.maxSavingsMs))}` : '';
  return `  <div class="issue"><div class="issue-head"><h3>${name}</h3><span class="issue-meta">${where}${impact}</span></div>${explanation ? `<p>${explanation}</p>` : ''}</div>`;
}).join('\n');

const html = `<!doctype html>
<html lang="${ru ? 'ru' : 'en'}">
<head><meta charset="utf-8"><title>${words.kicker}: ${host}</title></head>
<body>

<section class="cover">
  <div class="cover-top"><span class="wordmark">Simple Flow</span><span>${shortDate}</span></div>
  <div class="cover-main">
    <span class="kicker">${words.kicker}</span>
    <h1>${words.title}</h1>
    <p class="lede">${words.lede}</p>
  </div>
  <div class="meta">
    <div><span>${words.for}</span><b>${client}</b></div>
    <div><span>${words.tool}</span><b>Google PageSpeed Insights</b></div>
    <div><span>${words.checked}</span><b>${shortDate}</b></div>
  </div>
  <img class="cover-art" src="skill:alpine.png" alt="">
</section>

<section class="section">
  <h2>${words.results}</h2>
  <p class="source">${words.source(data.lighthouseVersion ?? '', data.runsPerPage)}</p>
  <div class="stats">
    <div><b class="${orange(s.averagePerformance >= 90)}">${s.averagePerformance}</b><span>${words.average}</span></div>
    <div><b class="${orange(s.worstPage.performance >= 90)}">${s.worstPage.performance}</b><span>${words.lowest(label(s.worstPage))}</span></div>
    <div><b class="${orange(s.averageMainContent <= 2500)}">${seconds(s.averageMainContent)}</b><span>${words.main}</span></div>
    <div><b>${seconds(2500)}</b><span>${words.target}</span></div>
  </div>
  <table class="data">
    <tr><th>${words.page}</th><th>${words.score}</th><th>${words.mainContent}</th><th>${words.check}</th></tr>
${pageRows}
  </table>
  <p class="source">${words.scale}</p>
  <div class="shots row compact">
${shots}
  </div>
</section>
${visitorsSection}
<section class="section keep">
  <h2>${words.issues}</h2>
  <p class="source">${words.issuesSource}</p>
${issueItems}
</section>

<div class="closing">
  <div class="closing-text">
    <h2>${words.closingTitle}</h2>
    <p>${words.closing}</p>
    <p class="contact"><span>nik@simple-flow.co</span><span>Telegram @vvr_ag</span><span>simple-flow.co</span></p>
  </div>
  <img src="skill:alpine-strip.png" alt="">
</div>

</body>
</html>
`;
writeFileSync(`${folder}/doc.html`, html);
console.log(`Report written to ${folder}/doc.html (${issues.length} issues). Render it with the client-doc skill.`);
