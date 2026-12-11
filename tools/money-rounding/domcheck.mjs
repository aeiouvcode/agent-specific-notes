import puppeteer from 'puppeteer-core';
import fs from 'node:fs';

const [,, pageArg, caseArg] = process.argv;
const c = JSON.parse(caseArg);
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: 'new',
  args: ['--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
const url = pageArg.startsWith('http') ? pageArg : 'file://' + pageArg;
await page.goto(url, { waitUntil: 'load' });
await page.waitForSelector('#run');

await page.evaluate((c) => {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set('apr', String(c.apr));
  set('statement', c.statement);
  if (c.due) set('due', c.due);
  // ensure enough rows
  const rowsEl = document.getElementById('rows');
  while (rowsEl.children.length < c.rows.length) document.getElementById('add').click();
  c.rows.forEach((r, i) => {
    set('d' + (i + 1), r.date);
    set('a' + (i + 1), String(r.amount));
    const k = document.getElementById('k' + (i + 1));
    if (k) k.value = r.kind;
  });
}, c);
await page.click('#run');
await new Promise((r) => setTimeout(r, 350));

const out = await page.evaluate(() => {
  const txt = (id) => { const el = document.getElementById(id); return el ? el.textContent.trim() : null; };
  const table = (id) => {
    const t = document.getElementById(id);
    if (!t) return null;
    return [...t.querySelectorAll('tr')].map((tr) => [...tr.children].map((td) => td.textContent.trim()));
  };
  return {
    headline: txt('headline'), headlineNote: txt('headlineNote'),
    lines: table('lines'), readings: table('readings'), readingNote: txt('readingNote'),
    err: txt('err'),
    outHidden: document.getElementById('out')?.classList.contains('hidden'),
  };
});
console.log(JSON.stringify({ url, case: c, out }, null, 1));
await browser.close();
