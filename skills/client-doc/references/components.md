# Building blocks

Every block below is styled by `assets/doc.css`. Copy the markup, change the words. Russian and English both work (the Geist font includes Cyrillic).

## Cover (always first)

A full page: wordmark and date at the top, kicker, title with one orange phrase, a one-line summary, three detail cells, and the alpine sunset along the bottom.

```html
<section class="cover">
  <div class="cover-top"><span class="wordmark">Simple Flow</span><span>December 14, 2026</span></div>
  <div class="cover-main">
    <span class="kicker">Site speed</span>
    <h1>How to speed up your site <em>on phones</em></h1>
    <p class="lede">What we found on example.com and what to change, step by step.</p>
  </div>
  <div class="meta">
    <div><span>For</span><b>Client Company</b></div>
    <div><span>Prepared by</span><b>Simple Flow</b></div>
    <div><span>Checked</span><b>12/14/2026</b></div>
  </div>
  <img class="cover-art" src="skill:alpine.png" alt="">
</section>
```

## Sections and text

```html
<section class="section">
  <h2>Where things stand</h2>
  <p class="intro">One or two sentences of context in gray.</p>
  <p>Normal paragraph text.</p>
</section>
```
Sections after the first get a thin divider above them. Use `<div class="page-break"></div>` only when a new chapter should start on a fresh page.

## Big numbers

Three or four real figures in hairline cells. Add `class="bad"` to a number to color it orange (use it only for numbers that are a problem).

```html
<div class="stats">
  <div><b class="bad">57–67</b><span>speed score on phones<br>(good is 90+)</span></div>
  <div><b class="bad">5–10 s</b><span>until the main content shows</span></div>
  <div><b>2.5 s</b><span>Google's target</span></div>
</div>
```

## Steps (the core of most documents)

```html
<div class="step">
  <div class="step-num">01</div>
  <div>
    <h3>Compress the home page banner <span class="tag found">checked</span></h3>
    <div class="field"><span>What to do</span><p>Exact action, with the menu path in plain text: Settings → Performance.</p></div>
    <div class="field"><span>What it gives</span><p>The result in the client's terms.</p></div>
    <div class="field"><span>Why</span><p>One or two sentences.</p></div>
  </div>
</div>
```
Russian labels: «Что сделать», «Что даст», «Почему». Tags: `<span class="tag found">проверено</span>` for things found on their system, `<span class="tag">общая рекомендация</span>` for general advice. Skip a field rather than padding it.

## A step with a screenshot beside it

Use this instead of a full-width screenshot when the picture belongs to one step. It keeps the page full instead of leaving a gap.

```html
<div class="split">
  <div class="step">…same as above…</div>
  <figure class="shot phone"><img src="images/home-phone.png" alt="Home page on a phone"><figcaption>What the caption points out.</figcaption></figure>
</div>
```

## Screenshots

```html
<figure class="shot"><img src="images/settings.png" alt=""><figcaption>Caption.</figcaption></figure>
<figure class="shot phone"><img src="images/page-phone.png" alt=""><figcaption>Phone screenshots get rounder corners.</figcaption></figure>

<div class="shots">  <!-- two side by side, e.g. before and after -->
  <figure class="shot"><img src="images/before.png" alt=""><figcaption>Before</figcaption></figure>
  <figure class="shot"><img src="images/after.png" alt=""><figcaption>After</figcaption></figure>
</div>
```

## Notes and warnings

```html
<div class="note">
  <h3>Important</h3>
  <ul><li>Do everything on a staging copy first.</li><li>Test the quote form after each step.</li></ul>
</div>
<div class="note plain"><p>A neutral side note in gray instead of orange.</p></div>
```

## Lists and tables

Plain `<ul>` gets small orange square markers; `<ol>` gets orange numbers.

```html
<table class="data">
  <tr><th>Page</th><th>Phone score</th><th>Main content shows</th></tr>
  <tr><td>Home</td><td class="num">67</td><td class="num">9.8 s</td></tr>
</table>
```

## Closing (always last)

```html
<div class="closing">
  <div class="closing-text">
    <h2>Want us to handle it?</h2>
    <p>One line offering the next step.</p>
    <p class="contact"><span>nik@simple-flow.co</span><span>Telegram @vvr_ag</span><span>simple-flow.co</span></p>
  </div>
  <img src="skill:alpine-strip.png" alt="">
</div>
```

## Small things

- Orange highlight inside text: `<em class="hl">words</em>`.
- Code, file names or setting values: `<code>Delayed</code>` (use sparingly; prefer quoted setting names in plain text for non-technical readers).
