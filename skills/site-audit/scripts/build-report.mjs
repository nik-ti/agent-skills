// Turns <folder>/results.json into <folder>/doc.html: a quick client report in the client-doc style. It opens straight
// on Google's four scores (performance, accessibility, best practices, SEO), then per-page results and the issues
// Google found, in plain words, with no fixes. Everything comes from Google's results. English by default.
// Usage: node scripts/build-report.mjs <folder> [--lang en|ru] [--client "Company name"]
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const folder = args[0];
if (!folder) { console.error('Usage: node scripts/build-report.mjs <folder> [--lang en|ru] [--client "Company name"]'); process.exit(1); }
const option = name => { const i = args.indexOf(name); return i === -1 ? undefined : args[i + 1]; };
const ru = option('--lang') === 'ru';
const data = JSON.parse(readFileSync(`${folder}/results.json`, 'utf8'));
if (!data.checkProblems) { console.error('results.json is from an older run-audit without accessibility/SEO issues: run run-audit.mjs again.'); process.exit(1); }
const host = new URL(data.site).host.replace(/^www\./, '');
const client = option('--client');
const L = ru ? 1 : 0;

// Plain names and one-line explanations, [English, Russian]. Unknown checks fall back to Google's own title.
const speedText = {
  images: [['Images are heavier than needed', 'Photos are bigger than the screen needs, so they take longer to download.'], ['Картинки тяжелее, чем нужно', 'Фото больше, чем нужно экрану, поэтому дольше загружаются.']],
  blocking: [['Files hold back the page', 'The browser must download these files before it can show anything.'], ['Файлы задерживают показ', 'Браузер должен скачать эти файлы, прежде чем что-то показать.']],
  unusedCss: [['Unused styling code', 'Pages download styling rules they never use.'], ['Лишний код стилей', 'Страницы скачивают правила оформления, которые не используют.']],
  unusedJs: [['Unused script code', "Pages download script code they don't need."], ['Лишний код скриптов', 'Страницы скачивают ненужный код скриптов.']],
  http: [['Outdated connection type', 'The server sends files a few at a time (HTTP/1.1) instead of all at once.'], ['Устаревший тип соединения', 'Сервер отдаёт файлы по несколько (HTTP/1.1), а не все сразу.']],
  unsized: [['Images without set sizes', 'Content can shift as images load.'], ['Картинки без размеров', 'Содержимое может сдвигаться при загрузке картинок.']],
  lcpLate: [['Main image is found late', 'The biggest image on screen loads last.'], ['Главная картинка находится поздно', 'Самая большая картинка на экране загружается последней.']],
  cache: [['Short browser caching', 'Returning visitors download the same files again.'], ['Короткое кэширование', 'Повторные посетители заново скачивают те же файлы.']],
  weight: [['Very heavy page', 'The page downloads a lot of data in total.'], ['Очень тяжёлая страница', 'Страница скачивает много данных.']],
  server: [['Slow server response', 'The server takes long to start sending the page.'], ['Медленный ответ сервера', 'Сервер долго начинает отдавать страницу.']],
  fonts: [['Text waits for fonts', 'Text can stay invisible while fonts download.'], ['Текст ждёт шрифты', 'Текст может быть невидим, пока грузятся шрифты.']],
  thirdParty: [['Heavy outside code', 'Code from other services (ads, analytics, widgets) slows the page.'], ['Тяжёлый сторонний код', 'Код других сервисов (реклама, аналитика, виджеты) замедляет страницу.']],
  legacyJs: [['Outdated script code', "Scripts carry old code modern phones don't need."], ['Устаревший код скриптов', 'В скриптах есть старый код, не нужный современным телефонам.']],
  dom: [['Very large page structure', 'So many elements that phones take longer to draw the page.'], ['Слишком сложная разметка', 'Так много элементов, что телефону дольше рисовать страницу.']],
  scripts: [['Phone works hard to run scripts', 'Taps and scrolling can feel delayed.'], ['Телефон долго выполняет скрипты', 'Нажатия и прокрутка могут срабатывать с задержкой.']],
  shifts: [['Content jumps while loading', 'Parts of the page move after they appear.'], ['Содержимое прыгает', 'Части страницы сдвигаются после появления.']],
  redirects: [['Extra redirects', 'Visitors pass through extra addresses before the page loads.'], ['Лишние перенаправления', 'Посетитель проходит через лишние адреса до загрузки.']],
  minify: [['Code not compressed', 'Code files carry extra spaces and comments.'], ['Код не сжат', 'В файлах кода лишние пробелы и комментарии.']],
  duplicateJs: [['Duplicate script code', 'The same code is downloaded more than once.'], ['Повторяющийся код', 'Один и тот же код скачивается несколько раз.']],
};
const speedKind = {
  'image-delivery-insight': 'images', 'uses-optimized-images': 'images', 'uses-responsive-images': 'images', 'modern-image-formats': 'images', 'offscreen-images': 'images', 'efficient-animated-content': 'images',
  'render-blocking-insight': 'blocking', 'render-blocking-resources': 'blocking', 'unused-css-rules': 'unusedCss', 'unused-javascript': 'unusedJs',
  'modern-http-insight': 'http', 'uses-http2': 'http', 'unsized-images': 'unsized', 'lcp-discovery-insight': 'lcpLate', 'prioritize-lcp-image': 'lcpLate',
  'cache-insight': 'cache', 'uses-long-cache-ttl': 'cache', 'total-byte-weight': 'weight', 'document-latency-insight': 'server', 'server-response-time': 'server',
  'font-display-insight': 'fonts', 'font-display': 'fonts', 'third-parties-insight': 'thirdParty', 'third-party-summary': 'thirdParty',
  'legacy-javascript-insight': 'legacyJs', 'legacy-javascript': 'legacyJs', 'dom-size-insight': 'dom', 'dom-size': 'dom',
  'bootup-time': 'scripts', 'mainthread-work-breakdown': 'scripts', 'long-tasks': 'scripts', 'cls-culprits-insight': 'shifts', 'layout-shifts': 'shifts',
  redirects: 'redirects', 'unminified-css': 'minify', 'unminified-javascript': 'minify', 'duplicated-javascript-insight': 'duplicateJs', 'duplicated-javascript': 'duplicateJs',
};
const checkText = {
  // Accessibility
  'color-contrast': [['Hard-to-read text', 'Some text is too close in color to its background.'], ['Плохо читаемый текст', 'Цвет текста слишком близок к фону.']],
  'image-alt': [['Images without descriptions', 'Screen readers for blind visitors have nothing to read for these images.'], ['Картинки без описания', 'Программам чтения с экрана нечего прочитать для этих картинок.']],
  'input-image-alt': [['Image buttons without descriptions', "Screen readers can't tell what these buttons do."], ['Кнопки-картинки без описания', 'Программы чтения с экрана не понимают, что делают эти кнопки.']],
  'link-name': [['Links without names', 'Screen readers announce these links with no text.'], ['Ссылки без названия', 'Программы чтения с экрана озвучивают их без текста.']],
  'button-name': [['Buttons without names', "Screen readers can't say what these buttons do."], ['Кнопки без названия', 'Программы чтения с экрана не могут назвать эти кнопки.']],
  label: [['Form fields without labels', "Screen readers can't say what to type in these fields."], ['Поля формы без подписей', 'Программы чтения с экрана не могут сказать, что вводить.']],
  'select-name': [['Dropdowns without labels', "Screen readers can't say what these dropdowns are for."], ['Списки без подписей', 'Программы чтения с экрана не могут назвать эти списки.']],
  'heading-order': [['Headings out of order', 'Heading levels skip steps, which confuses screen reader navigation.'], ['Заголовки не по порядку', 'Уровни заголовков пропускаются, это путает навигацию.']],
  'target-size': [['Tap targets too small or close', 'Buttons and links are hard to tap accurately on a phone.'], ['Слишком мелкие кнопки', 'По кнопкам и ссылкам трудно попасть пальцем.']],
  'html-has-lang': [['Page language not set', 'Screen readers may read the page in the wrong accent.'], ['Не указан язык страницы', 'Программы чтения могут читать с неправильным произношением.']],
  'meta-viewport': [['Zooming is blocked', "Visitors can't zoom in to read small text."], ['Запрещено увеличение', 'Посетители не могут увеличить мелкий текст.']],
  'link-in-text-block': [['Links blend into text', 'Links inside text are told apart only by color.'], ['Ссылки сливаются с текстом', 'Ссылки в тексте отличаются только цветом.']],
  'aria-hidden-focus': [['Hidden items can be focused', 'Keyboard users can land on things screen readers skip.'], ['Скрытые элементы получают фокус', 'Клавиатура попадает на то, что пропускают программы чтения.']],
  'label-content-name-mismatch': [["Labels don't match visible text", 'Voice control users may not be able to activate these items.'], ['Подписи не совпадают с текстом', 'Голосовое управление может не сработать.']],
  'frame-title': [['Embedded frames without titles', "Screen readers can't say what embedded content is."], ['Встроенные блоки без названия', 'Программы чтения не могут назвать встроенное содержимое.']],
  list: [['Lists built incorrectly', 'Screen readers may not read these lists as lists.'], ['Списки сделаны неправильно', 'Программы чтения могут не распознать списки.']],
  listitem: [['Lists built incorrectly', 'Screen readers may not read these lists as lists.'], ['Списки сделаны неправильно', 'Программы чтения могут не распознать списки.']],
  'document-title': [['Missing page title', 'The page has no title for browser tabs, search results and screen readers.'], ['Нет заголовка страницы', 'У страницы нет заголовка для вкладки, поиска и программ чтения.']],
  'aria-allowed-attr': [['Invalid accessibility tags', 'Some elements carry accessibility tags that do not apply to them.'], ['Неверные теги доступности', 'У элементов теги доступности, которые к ним не относятся.']],
  'aria-required-attr': [['Incomplete accessibility tags', 'Some elements are missing required accessibility details.'], ['Неполные теги доступности', 'Не хватает обязательных данных доступности.']],
  'aria-valid-attr-value': [['Invalid accessibility tags', 'Some accessibility tags have wrong values.'], ['Неверные теги доступности', 'У некоторых тегов доступности неверные значения.']],
  'aria-prohibited-attr': [['Invalid accessibility tags', 'Some elements use accessibility tags they are not allowed to.'], ['Неверные теги доступности', 'Элементы используют запрещённые им теги.']],
  'landmark-one-main': [['No main content area marked', 'Screen reader users cannot jump straight to the main content.'], ['Не отмечена основная часть', 'Нельзя сразу перейти к основному содержимому.']],
  'identical-links-same-purpose': [['Same link text, different places', 'Links with the same name go to different pages.'], ['Одинаковые ссылки ведут в разные места', 'Ссылки с одинаковым текстом ведут на разные страницы.']],
  'duplicate-id-aria': [['Duplicate element IDs', 'Assistive tools may connect labels to the wrong items.'], ['Повторяющиеся ID', 'Подписи могут привязываться не к тем элементам.']],
  'form-field-multiple-labels': [['Fields with several labels', 'Screen readers may read the wrong label.'], ['Поля с несколькими подписями', 'Программы чтения могут прочитать не ту подпись.']],
  // SEO
  'meta-description': [['Missing page description', 'Google has no summary to show under the link in search results.'], ['Нет описания страницы', 'Google нечего показать под ссылкой в поиске.']],
  'link-text': [['Vague link text', 'Links like "click here" tell Google nothing about the page they lead to.'], ['Неинформативные ссылки', 'Ссылки вроде «нажмите здесь» ничего не говорят Google.']],
  'crawlable-anchors': [["Links Google can't follow", "Some links aren't real links, so Google may not find those pages."], ['Ссылки, по которым Google не пройдёт', 'Некоторые ссылки ненастоящие, и Google может не найти страницы.']],
  'is-crawlable': [['Page hidden from Google', 'The page tells search engines not to show it.'], ['Страница скрыта от Google', 'Страница запрещает поисковикам её показывать.']],
  'robots-txt': [['Broken robots.txt', 'The file that guides search engines has errors.'], ['Ошибки в robots.txt', 'В файле для поисковиков есть ошибки.']],
  canonical: [['Wrong main address', 'The page points Google to an invalid "main" version of itself.'], ['Неверный основной адрес', 'Страница указывает Google неверную основную версию.']],
  hreflang: [['Wrong language tags', 'Language versions of the page are marked incorrectly.'], ['Неверные языковые теги', 'Языковые версии страницы отмечены неправильно.']],
  'http-status-code': [['Page returns an error code', 'Google may not index a page that answers with an error.'], ['Страница отдаёт ошибку', 'Google может не индексировать такую страницу.']],
  // Best practices
  'errors-in-console': [['Errors in the page code', 'The browser reports errors while loading the page.'], ['Ошибки в коде страницы', 'Браузер сообщает об ошибках при загрузке.']],
  deprecations: [['Outdated browser features', 'The page uses features browsers are removing.'], ['Устаревшие функции браузера', 'Страница использует функции, которые браузеры убирают.']],
  'inspector-issues': [['Browser warnings', 'The browser flagged problems on the page.'], ['Предупреждения браузера', 'Браузер отметил проблемы на странице.']],
  'image-aspect-ratio': [['Stretched images', 'Some images show with the wrong proportions.'], ['Искажённые картинки', 'Некоторые картинки показаны с неверными пропорциями.']],
  'image-size-responsive': [['Blurry images', 'Some images are too low-resolution for phone screens.'], ['Размытые картинки', 'Разрешения некоторых картинок мало для экрана телефона.']],
  'third-party-cookies': [['Outside cookies', 'The page uses cookies from other sites, which browsers are phasing out.'], ['Сторонние cookie', 'Страница использует cookie других сайтов, которые браузеры отключают.']],
  'is-on-https': [['Not fully secure', 'Some parts of the page load without HTTPS.'], ['Не полностью защищено', 'Часть страницы загружается без HTTPS.']],
  'valid-source-maps': [['Missing code maps', 'Large scripts lack the files developers use to debug them.'], ['Нет карт кода', 'У больших скриптов нет файлов для отладки.']],
  doctype: [['Missing page type', 'The page can render in an old compatibility mode.'], ['Не указан тип страницы', 'Страница может отображаться в старом режиме.']],
  charset: [['Character set not declared', 'Text could display as garbled symbols.'], ['Не указана кодировка', 'Текст может отображаться неправильными символами.']],
  'paste-preventing-inputs': [['Pasting is blocked', 'Visitors cannot paste into some fields.'], ['Запрещена вставка', 'В некоторые поля нельзя вставить текст.']],
};

const words = ru ? {
  title: `Проверка сайта ${host}`, by: 'Проверено в Google PageSpeed Insights',
  meta: (d, n, r, v) => `${d} · телефон · ${n} страниц · ${r} тестов на страницу · Lighthouse ${v}`,
  categories: { performance: 'Скорость', accessibility: 'Доступность', bestPractices: 'Надёжность', seo: 'SEO' },
  scale: 'Средние оценки по всем страницам. Шкала Google: 90–100 хорошо, 50–89 требует доработки, 0–49 плохо.',
  page: 'Страница', main: 'Главный блок', report: 'Отчёт Google', open: 'открыть',
  visitors: 'Реальные посетители', visitorsNote: 'Google Chrome UX Report · реальные визиты в Chrome за 28 дней',
  vLcp: 'появление главного блока', vInp: 'отклик на нажатие', vCls: 'сдвиги при загрузке', cat: { FAST: 'хорошо', AVERAGE: 'требует доработки', SLOW: 'плохо' },
  issues: 'Что нашёл Google', none: 'Проблем не найдено.',
  every: 'все страницы', some: (k, n) => `${k} из ${n} страниц`, upTo: s => `до ${s} дольше`, spots: n => `${n} мест`,
  closingTitle: 'Вопросы по отчёту?',
  types: { home: 'Главная', service: 'Услуга', city: 'Город', blog: 'Статья', pricing: 'Цены', contact: 'Контакты', other: 'Страница' },
} : {
  title: `Website check: ${host}`, by: 'Tested with Google PageSpeed Insights',
  meta: (d, n, r, v) => `${d} · phone · ${n} pages · ${r} runs per page · Lighthouse ${v}`,
  categories: { performance: 'Performance', accessibility: 'Accessibility', bestPractices: 'Best practices', seo: 'SEO' },
  scale: "Average scores across all pages. Google's scale: 90–100 good, 50–89 needs work, 0–49 poor.",
  page: 'Page', main: 'Main content', report: 'Google report', open: 'open',
  visitors: 'Real visitors', visitorsNote: 'Google Chrome UX Report · real Chrome visits over 28 days',
  vLcp: 'main content shows', vInp: 'response to a tap', vCls: 'layout shifting', cat: { FAST: 'good', AVERAGE: 'needs work', SLOW: 'poor' },
  issues: 'What Google found', none: 'No issues found.',
  every: 'all pages', some: (k, n) => `${k} of ${n} pages`, upTo: s => `up to ${s} slower`, spots: n => `${n} spot${n === 1 ? '' : 's'}`,
  closingTitle: 'Questions about this report?',
  types: { home: 'Home', service: 'Service', city: 'City page', blog: 'Blog post', pricing: 'Pricing', contact: 'Contact', other: 'Page' },
};

const seconds = ms => ms == null ? '—' : ru ? `${(ms / 1000).toFixed(1).replace('.', ',')} с` : `${(ms / 1000).toFixed(1)} s`;
const date = new Date(data.checkedAt).toLocaleDateString(ru ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
const pages = data.pages.filter(p => !p.error);
const label = page => words.types[page.type] ?? page.label;
const flag = score => (score >= 90 ? '' : ' class="bad"');
const categoryNames = ['performance', 'accessibility', 'bestPractices', 'seo'];
const averages = data.summary.averageScores;

const scoreCells = categoryNames.map(c => `    <div><b${flag(averages[c])}>${averages[c]}</b><span>${words.categories[c]}</span></div>`).join('\n');
const pageRows = pages.map(p => `    <tr><td>${label(p)}</td>${categoryNames.map(c => `<td class="num${p.scores[c].median < 90 ? ' bad' : ''}">${p.scores[c].median}</td>`).join('')}<td class="num">${seconds(p.metrics.LCP)}</td><td><a href="${p.checkYourselfUrl}">${words.open}</a></td></tr>`).join('\n');

const visitors = data.realVisitors?.wholeSite;
const vCell = (metric, caption, format) => metric ? `    <div><b${metric.category === 'FAST' ? '' : ' class="bad"'}>${format(metric.p75)}</b><span>${caption} · ${words.cat[metric.category] ?? ''}</span></div>` : '';
const visitorsSection = visitors ? `
<section class="section keep">
  <h2>${words.visitors}</h2>
  <p class="source">${words.visitorsNote}</p>
  <div class="stats small">
${[vCell(visitors.LCP, words.vLcp, seconds), vCell(visitors.INP, words.vInp, v => `${v} ${ru ? 'мс' : 'ms'}`), vCell(visitors.CLS, words.vCls, v => String(v))].filter(Boolean).join('\n')}
  </div>
</section>
` : '';

// One issue row: plain name, where it shows up, and a one-line explanation.
const where = issue => (issue.onEveryPage ? words.every : words.some(issue.pages.length, pages.length));
const issueRow = (name, explanation, meta) => `    <div class="issue"><div class="issue-head"><h3>${name}</h3><span class="issue-meta">${meta}</span></div>${explanation ? `<p>${explanation}</p>` : ''}</div>`;

const seenSpeed = new Set();
// Speed issues only count when they cost real time, or show up on a page Google scores below 90.
const slowPages = new Set(pages.filter(p => p.scores.performance.median < 90).map(p => p.type));
const speedIssues = data.mainProblems
  .filter(p => p.maxSavingsMs >= 300 || p.pages.some(type => slowPages.has(type)))
  .filter(p => { const kind = speedKind[p.id] ?? p.id; if (seenSpeed.has(kind)) return false; seenSpeed.add(kind); return true; }).slice(0, 5)
  .map(p => {
    const [name, explanation] = speedKind[p.id] ? speedText[speedKind[p.id]][L] : [p.title, ''];
    return issueRow(name, explanation, where(p) + (p.maxSavingsMs >= 100 ? ` · ${words.upTo(seconds(p.maxSavingsMs))}` : ''));
  });
const checkRows = category => {
  const seen = new Set();
  return data.checkProblems[category].filter(p => { const name = (checkText[p.id]?.[L] ?? [p.title])[0]; if (seen.has(name)) return false; seen.add(name); return true; }).slice(0, 5)
    .map(p => { const [name, explanation] = checkText[p.id]?.[L] ?? [p.title, '']; return issueRow(name, explanation, where(p) + (p.count ? ` · ${words.spots(p.count)}` : '')); });
};
const issueGroups = { performance: speedIssues, accessibility: checkRows('accessibility'), seo: checkRows('seo'), bestPractices: checkRows('bestPractices') };
const issueSections = ['performance', 'accessibility', 'seo', 'bestPractices'].map(c => `  <div class="issue-group">
    <h3 class="group-title">${words.categories[c]} <span${flag(averages[c])}>${averages[c]}</span>${issueGroups[c].length ? '' : `<em class="none">${words.none}</em>`}</h3>
${issueGroups[c].join('\n')}
  </div>`).join('\n');

const html = `<!doctype html>
<html lang="${ru ? 'ru' : 'en'}">
<head><meta charset="utf-8"><title>${words.title}</title></head>
<body>

<header class="report-head">
  <div class="report-brand"><span class="wordmark">Simple Flow</span><span class="by-google">${words.by}</span></div>
  <h1>${words.title}</h1>
  <p class="source">${client ? `${client} · ` : ''}${words.meta(date, pages.length, data.runsPerPage, data.lighthouseVersion ?? '')}</p>
</header>

<section class="section">
  <div class="stats">
${scoreCells}
  </div>
  <p class="source">${words.scale}</p>
  <table class="data scores">
    <tr><th>${words.page}</th>${categoryNames.map(c => `<th>${words.categories[c]}</th>`).join('')}<th>${words.main}</th><th>${words.report}</th></tr>
${pageRows}
  </table>
</section>
${visitorsSection}
<section class="section">
  <h2>${words.issues}</h2>
${issueSections}
</section>

<div class="closing slim">
  <div class="closing-text">
    <p class="contact"><b>${words.closingTitle}</b><span>nik@simple-flow.co</span><span>Telegram @vvr_ag</span><span>simple-flow.co</span></p>
  </div>
  <img src="skill:alpine-strip.png" alt="">
</div>

</body>
</html>
`;
writeFileSync(`${folder}/doc.html`, html);
console.log(`Report written to ${folder}/doc.html. Render it with the client-doc skill.`);
