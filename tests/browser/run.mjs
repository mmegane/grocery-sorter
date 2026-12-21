// Real-browser tests: the note type in a cross-site iframe with Standard Notes' sandbox flags,
// filling a copy of Standard Notes' note area, behind a host that saves like Standard Notes
// (host.js). Desktop, phone (touch) and small-phone sizes. Needs Chrome or Chromium:
//   CHROME_PATH=/path/to/chrome npm run test:browser      (optional: CHROME_ARGS='["--flag"]')
// As in Standard Notes, the plugin's frame comes from another site and runs in a process of its
// own, so flags that would turn site isolation off are dropped. Screenshots go to tests/browser/out/.
// The tests against the real Standard Notes app are in tests/real/ (they need a build of it).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..', '..'), DOCS = path.join(ROOT, 'docs'), OUT = path.join(HERE, 'out');
const CHROME = process.env.CHROME_PATH;
if (!CHROME) { console.log('Set CHROME_PATH to a Chrome or Chromium executable to run the browser tests.'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });

const THEME = ':root{--sn-stylekit-theme-type:dark;--sn-stylekit-background-color:#101820;--sn-stylekit-foreground-color:#e8edf2;' +
  '--sn-stylekit-editor-background-color:#101820;--sn-stylekit-editor-foreground-color:#e8edf2;' +
  '--sn-stylekit-contrast-background-color:#18232e;--sn-stylekit-border-color:#2b3a49;--sn-stylekit-neutral-color:#8fa1b3;' +
  '--sn-stylekit-info-color:#f2aa4c;--sn-stylekit-info-contrast-color:#1a1205;--sn-stylekit-danger-color:#ff6b6b;--sn-stylekit-general-border-radius:8px}';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' };
const LIST = '- [ ] Pasta\n- [x] Milk\n- [ ] Bananas\n- [ ] Toilet paper\n- [ ] Chopped tomatoes\n- [ ] Salmon\n- [ ] Toothpaste\n';

function serve(port, handler) { return new Promise(res => { const s = http.createServer(handler); s.listen(port, '127.0.0.1', () => res(s)); }); }
const host = await serve(8001, (req, res) => {
  const u = req.url.split('?')[0];
  if (u === '/host.html') {
    // ?csp=desktop: the desktop app's policy for styles, which blocks inline style attributes
    const desktop = /[?&]csp=desktop\b/.test(req.url);
    res.writeHead(200, Object.assign({ 'content-type': TYPES['.html'] }, desktop ? { 'content-security-policy': "style-src 'self' http://localhost:*" } : {}));
    return res.end(fs.readFileSync(path.join(HERE, 'host.html')));
  }
  if (u === '/host.css' || u === '/host.js') { res.writeHead(200, { 'content-type': TYPES[path.extname(u)] }); return res.end(fs.readFileSync(path.join(HERE, u.slice(1)))); }
  if (u === '/theme.css') { res.writeHead(200, { 'content-type': TYPES['.css'], 'access-control-allow-origin': '*' }); return res.end(THEME); }
  res.writeHead(404); res.end();
});
const plugin = await serve(8002, (req, res) => {   // serves docs/ exactly as GitHub Pages would
  const file = path.normalize(path.join(DOCS, decodeURIComponent(req.url.split('?')[0]) || '/'));
  if (!file.startsWith(DOCS) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file));
});

let extraArgs = [];
try { extraArgs = JSON.parse(process.env.CHROME_ARGS || '[]'); } catch (e) { /* ignore */ }
extraArgs = extraArgs.filter(a => !/site-per-process|site-isolation|IsolateOrigins|disable-web-security|^--headless/.test(a));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'shell', args: [...extraArgs, '--site-per-process', '--window-size=1600,1200', '--no-sandbox'] });
// Two different sites, like Standard Notes and the plugin's GitHub Pages address.
const HOST = 'http://localhost:8001', PLUGIN = 'http://127.0.0.1:8002';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const SMALL = { width: 320, height: 568, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const DESKTOP = { width: 1000, height: 760 };
let passed = 0, failed = 0;
async function test(name, fn) {
  let t;
  try {
    t = await fn();
    if (t && t.problems.length) throw new Error('problems: ' + t.problems.join(' | '));
    passed++; console.log('ok   ' + name);
  } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + String(e.stack || e.message).split('\n').slice(0, 6).join('\n     ')); }
  if (t) await t.page.close();
}

async function open({ text = LIST, viewport = DESKTOP, theme = false, lang = 'en-US', data, csp, locked, platform } = {}) {
  const page = await browser.newPage();
  const problems = [];
  page.on('pageerror', e => problems.push('page: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  page.on('dialog', d => { problems.push('dialog: ' + d.message()); d.dismiss(); });   // e.g. the relay's "unable to communicate"
  await page.setViewport(viewport);
  await page.evaluateOnNewDocument(l => { Object.defineProperty(navigator, 'language', { get: () => l }); Object.defineProperty(navigator, 'languages', { get: () => [l] }); }, lang);
  const qs = new URLSearchParams({ plugin: PLUGIN + '/editor.html', text });
  if (theme) qs.set('theme', '1');
  if (data) qs.set('data', JSON.stringify(data));
  if (csp) qs.set('csp', csp);
  if (locked) qs.set('locked', '1');
  if (platform) qs.set('platform', platform);
  await page.goto(HOST + '/host.html?' + qs);
  const frame = await (await page.waitForSelector('iframe')).contentFrame();
  await frame.waitForSelector(text ? '#list .it' : '#list .empty');
  await sleep(100);
  const touch = !!viewport.hasTouch;
  // a person's click or tap, in the middle of the element
  const tap = async sel => {
    const h = typeof sel === 'string' ? await frame.waitForSelector(sel, { visible: true }) : sel;
    await h.evaluate(e => e.scrollIntoView({ block: 'nearest' }));
    const b = await h.boundingBox();
    if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await sleep(120);
  };
  const row = name => frame.evaluateHandle(n => [...document.querySelectorAll('#list .it')].find(li => li.querySelector('.tx') && li.querySelector('.tx').textContent === n), name);
  const note = () => page.evaluate(() => window.__note.content.text);
  // nothing in the frame may be wider than the frame
  const overflow = () => frame.evaluate(() => {
    const W = document.documentElement.clientWidth, wide = [];
    document.querySelectorAll('body *').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1) && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]')) wide.push((e.id || e.className || e.tagName) + ':' + Math.round(r.left) + '-' + Math.round(r.right)); });
    return { W, scroll: document.scrollingElement.scrollWidth, list: document.getElementById('list').scrollWidth - document.getElementById('list').clientWidth, wide: wide.slice(0, 6) };
  });
  return { page, frame, problems, tap, row, note, overflow, viewport };
}
const shot = (t, name) => t.page.screenshot({ path: path.join(OUT, name + '.png') });

await test('desktop (with its security policy): fills the note area; add, check and edit by mouse and keyboard', async () => {
  const t = await open({ csp: 'desktop' });
  const fit = await t.page.evaluate(() => { const f = document.getElementById('editor-iframe').getBoundingClientRect(), a = document.getElementById('editor-content').getBoundingClientRect(); return [Math.round(f.height), Math.round(a.height)]; });
  assert.ok(fit[0] > 600 && fit[0] === fit[1], 'frame fills the note area: ' + fit);
  await t.tap('#addInput');
  await t.page.keyboard.type('Oat milk');
  await t.page.keyboard.press('Enter');
  await sleep(150);
  assert.match(await t.note(), /^- \[ \] Oat milk$/m);
  assert.strictEqual(await t.frame.evaluate(() => document.activeElement.id), 'addInput', 'ready for the next item');
  await t.tap(await (await t.row('Pasta')).$('.cb'));
  assert.match(await t.note(), /^- \[x\] Pasta$/m);
  await t.tap(await (await t.row('Bananas')).$('.tx'));
  await t.page.keyboard.down('Control'); await t.page.keyboard.press('a'); await t.page.keyboard.up('Control');
  await t.page.keyboard.type('Red bananas');
  await t.page.keyboard.press('Enter');
  await sleep(150);
  assert.match(await t.note(), /^- \[ \] Red bananas$/m);
  await shot(t, 'desktop');
  return t;
});

await test('desktop: the ⋯ menu opens under its button, inside the frame; sheets open and Escape closes them', async () => {
  const t = await open({ csp: 'desktop' });
  await t.tap('#menuBtn');
  const m = await t.frame.evaluate(() => { const b = document.getElementById('menuBtn').getBoundingClientRect(), r = document.getElementById('menu').getBoundingClientRect(); return { top: r.top - b.bottom, right: innerWidth - r.right, bottom: innerHeight - r.bottom, focus: document.activeElement.getAttribute('data-act') }; });
  assert.ok(m.top >= 0 && m.top < 12 && m.right >= 0 && m.bottom > 0, JSON.stringify(m));
  assert.strictEqual(m.focus, 'items', 'focus moves into the menu');
  await shot(t, 'desktop-menu');
  await t.tap('#menu [data-act="cats"]');
  assert.ok(await t.frame.$eval('#catSheet', e => !e.hidden));
  await t.page.keyboard.press('Escape');
  await sleep(100);
  assert.ok(await t.frame.$eval('#catSheet', e => e.hidden));
  assert.deepStrictEqual(await t.page.evaluate(() => window.__saves), []);
  return t;
});

await test('desktop: Copy sorted list puts Markdown and rich text on the real clipboard', async () => {
  const t = await open();
  await t.tap('#menuBtn');
  await t.tap('#menu [data-act="copy"]');
  assert.strictEqual(await t.frame.$eval('#toastText', e => e.textContent), 'Sorted list copied.');
  await t.page.focus('#paste');
  await t.page.keyboard.down('Control'); await t.page.keyboard.press('v'); await t.page.keyboard.up('Control');
  await sleep(150);
  const p = await t.page.evaluate(() => window.__paste);
  assert.ok(p, 'something was pasted');
  assert.match(p.text, /^## Fruit & vegetables\n- \[ \] Bananas\n/);
  assert.match(p.html, /<h2>Dairy &amp; eggs<\/h2>/);
  return t;
});

await test('desktop: Download sorted list saves a .md file', async () => {
  const t = await open();
  const dir = path.join(OUT, 'downloads'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await t.page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
  await t.tap('#menuBtn');
  await t.tap('#menu [data-act="download"]');
  let files = [];
  for (let i = 0; i < 30 && !files.some(f => f.endsWith('.md')); i++) { await sleep(100); files = fs.readdirSync(dir); }
  const md = files.find(f => f.endsWith('.md'));
  assert.match(md || '', /^Sorted Groceries \d{4}-\d\d-\d\d \d\d\.\d\d\.md$/);
  assert.match(fs.readFileSync(path.join(dir, md), 'utf8'), /^## Fruit & vegetables/);
  return t;
});

await test('phone (touch): add, check off, edit; nothing is wider than the screen, even while editing', async () => {
  const t = await open({ viewport: PHONE, platform: 'ios' });
  assert.deepStrictEqual((await t.overflow()).wide, []);
  await t.tap('#addInput');
  await t.page.keyboard.type('Yoghurt');
  await t.tap('#addBtn');
  assert.match(await t.note(), /^- \[ \] Yoghurt$/m);
  await t.tap(await (await t.row('Salmon')).$('.cb'));
  assert.match(await t.note(), /^- \[x\] Salmon$/m);
  await t.tap(await (await t.row('Chopped tomatoes')).$('.tx'));
  const o = await t.overflow();
  assert.ok(o.scroll <= o.W && o.list <= 0, 'no sideways scrolling: ' + JSON.stringify(o));
  assert.deepStrictEqual(o.wide, []);
  const done = await t.frame.$eval('#list li.editing .btn.primary', e => { const r = e.getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0; });
  assert.ok(done, 'Done is on screen');
  await shot(t, 'phone-editing');
  await t.tap('#list li.editing .btn.primary');
  const cb = await t.frame.$eval('#list .cb', e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; });
  assert.ok(cb[0] >= 44 && cb[1] >= 44, 'checkbox target at least 44×44: ' + cb);
  return t;
});

await test('small phone (320px), Swedish, two store orders: the bar wraps neatly, nothing overflows', async () => {
  const data = { settings: { presets: [{ id: 'p_default', name: '', order: [] }, { id: 'p_hemkop1', name: 'Hemköp Odenplan', order: ['household'] }], preset: 'p_hemkop1' } };
  const t = await open({ viewport: SMALL, lang: 'sv-SE', data, text: '- [ ] Mjölk\n- [ ] Bananer\n- [ ] Toalettpapper\n' });
  const o = await t.overflow();
  assert.deepStrictEqual(o.wide, []); assert.ok(o.scroll <= o.W);
  const bar = await t.frame.evaluate(() => { const end = document.querySelector('.tools .end').getBoundingClientRect(), menu = document.getElementById('menuBtn').getBoundingClientRect(); return { endRight: Math.round(innerWidth - end.right), menuVisible: menu.right <= innerWidth && menu.width > 0 }; });
  assert.ok(bar.menuVisible && bar.endRight < 16, 'count and ⋯ stay together on the right: ' + JSON.stringify(bar));
  assert.strictEqual(await t.frame.$eval('#list .gh .gname', e => e.textContent), 'Hushåll & städ');
  await shot(t, 'small-phone-sv');
  await t.tap('#menuBtn');
  const menu = await t.frame.$eval('#menu', e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; });
  assert.ok(menu, 'menu fits the screen');
  return t;
});

await test('phone: dragging a category by its handle reorders it', async () => {
  const t = await open({ viewport: PHONE });
  await t.tap('#menuBtn');
  await t.tap('#menu [data-act="cats"]');
  const names = () => t.frame.$$eval('#cats li .name', els => els.map(e => e.textContent));
  const before = await names();
  const grip = await t.frame.$$('#cats li .grip');
  const a = await grip[2].boundingBox(), b = await grip[0].boundingBox();
  await t.page.touchscreen.touchStart(a.x + a.width / 2, a.y + a.height / 2);
  for (let i = 1; i <= 8; i++) { await t.page.touchscreen.touchMove(a.x + a.width / 2, a.y + a.height / 2 + (b.y - a.y - 10) * i / 8); await sleep(30); }
  await t.page.touchscreen.touchEnd();
  await sleep(200);
  const after = await names();
  assert.strictEqual(after[0], before[2], JSON.stringify({ before: before.slice(0, 3), after: after.slice(0, 3) }));
  const savedFirst = await t.page.evaluate(() => window.__data.settings && window.__data.settings.presets[0].order[0]);
  assert.strictEqual(await t.frame.evaluate(id => GS.catName(id, 'en', []), savedFirst), before[2], 'and saved');
  return t;
});

await test('Standard Notes theme: colors and native controls follow it', async () => {
  const t = await open({ theme: true, viewport: PHONE });
  await sleep(300);
  const c = await t.frame.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, pressed: getComputedStyle(document.getElementById('viewAisle')).backgroundColor, scheme: document.documentElement.style.colorScheme }));
  assert.deepStrictEqual(c, { bg: 'rgb(16, 24, 32)', pressed: 'rgb(242, 170, 76)', scheme: 'dark' });
  await shot(t, 'phone-theme');
  return t;
});

await test('a long list scrolls, and the last item can be scrolled clear of the message at the bottom', async () => {
  const text = Array.from({ length: 120 }, (_, i) => '- [ ] Item number ' + (i + 1) + '\n').join('');
  const t = await open({ viewport: PHONE, text });
  await t.tap('#addInput'); await t.page.keyboard.type('Coffee'); await t.page.keyboard.press('Enter');   // shows a message at the bottom
  await sleep(150);
  await t.frame.$eval('#list', e => { e.scrollTop = e.scrollHeight; });
  await sleep(100);
  const r = await t.frame.evaluate(() => { const last = [...document.querySelectorAll('#list .it')].pop().getBoundingClientRect(), toast = document.getElementById('toast').getBoundingClientRect(); return { lastBottom: last.bottom, toastTop: toast.top, toastShown: !document.getElementById('toast').hidden }; });
  assert.ok(r.toastShown && r.lastBottom <= r.toastTop, JSON.stringify(r));
  return t;
});

await test('a locked note: nothing can be changed and nothing is sent', async () => {
  const t = await open({ locked: true, viewport: PHONE });
  assert.ok(await t.frame.$eval('#addForm', e => e.hidden));
  const cb = await (await t.row('Pasta')).$('.cb');
  await cb.evaluate(e => e.scrollIntoView());
  const b = await cb.boundingBox();
  await t.page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await sleep(150);
  assert.deepStrictEqual(await t.page.evaluate(() => [window.__saves.length, window.__refused]), [0, 0]);
  assert.match(await t.frame.$eval('#noticeText', e => e.textContent), /Prevent editing/);
  return t;
});

await test('a change made elsewhere shows up in the open list', async () => {
  const t = await open();
  await t.page.evaluate(() => window.__changeElsewhere('- [ ] Coffee\n- [ ] Tea\n'));
  await sleep(150);
  assert.deepStrictEqual(await t.frame.$$eval('#list .tx', els => els.map(e => e.textContent)), ['Coffee', 'Tea']);
  return t;
});

console.log(`\n${passed} passed, ${failed} failed`);
await browser.close(); host.close(); plugin.close();
process.exit(failed ? 1 : 0);
