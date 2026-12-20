// Real-browser tests: the plugin in a cross-origin iframe with Standard Notes' sandbox flags, under a
// mock host that applies set-size like Standard Notes does. Needs Chrome or Chromium:
//   CHROME_PATH=/path/to/chrome npm run test:browser      (optional: CHROME_ARGS='["--flag"]')
// Screenshots go to tests/browser/out/.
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

const fixture = name => fs.readFileSync(path.join(ROOT, 'tests/fixtures/super-' + name + '.json'), 'utf8');
const note = (text, title, extra = {}) => ({ uuid: 'n1', content_type: 'Note', isMetadataUpdate: false, content: Object.assign({ title, text, appData: {} }, extra) });
const NOTES = {
  text: note('Groceries\n- [ ] Pasta\n    - [ ] Penne\n    - [x] Tomato sauce\n- [x] Milk\n- [ ] Bananas\n        - [ ] Apples\nToilet paper\nxyzzy\n', 'Groceries'),
  super: note(fixture('mixed-blocks'), 'Groceries: week 51', { noteType: 'super' }),
};
const THEME = ':root{--sn-stylekit-theme-type:dark;--sn-stylekit-background-color:#101820;--sn-stylekit-foreground-color:#e8edf2;' +
  '--sn-stylekit-contrast-background-color:#18232e;--sn-stylekit-border-color:#2b3a49;--sn-stylekit-neutral-color:#8fa1b3;' +
  '--sn-stylekit-info-color:#f2aa4c;--sn-stylekit-info-contrast-color:#1a1205;--sn-stylekit-danger-color:#ff6b6b;--sn-stylekit-general-border-radius:8px}';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' };

function serve(port, handler) { return new Promise(res => { const s = http.createServer(handler); s.listen(port, '127.0.0.1', () => res(s)); }); }
const host = await serve(8001, (req, res) => {
  const u = req.url.split('?')[0];
  if (u === '/host.html') { res.writeHead(200, { 'content-type': TYPES['.html'] }); return res.end(fs.readFileSync(path.join(HERE, 'host.html'))); }
  if (u === '/theme.css') { res.writeHead(200, { 'content-type': TYPES['.css'], 'access-control-allow-origin': '*' }); return res.end(THEME); }
  if (u.startsWith('/fixture/')) { res.writeHead(200, { 'content-type': TYPES['.json'] }); return res.end(JSON.stringify(NOTES[u.slice(9)])); }
  res.writeHead(404); res.end();
});
const plugin = await serve(8002, (req, res) => {   // serves docs/ exactly as GitHub Pages would
  const file = path.normalize(path.join(DOCS, decodeURIComponent(req.url.split('?')[0]) || '/'));
  if (!file.startsWith(DOCS) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }); res.end(fs.readFileSync(file));
});

let extraArgs = [];
try { extraArgs = JSON.parse(process.env.CHROME_ARGS || '[]'); } catch (e) { /* ignore */ }
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'shell', args: [...extraArgs, '--no-sandbox'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const problems = [];
let passed = 0, failed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + String(e.stack || e.message).split('\n').slice(0, 6).join('\n     ')); }
}

async function open({ notes = 'text', viewport = { width: 900, height: 900 }, dark = false, lang = 'en-US', data } = {}) {
  const page = await browser.newPage();
  page.on('pageerror', e => problems.push('page: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  page.on('dialog', d => { problems.push('dialog: ' + d.message()); d.dismiss(); });
  await page.setViewport(viewport);
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }]);
  await page.evaluateOnNewDocument(l => { Object.defineProperty(navigator, 'language', { get: () => l }); Object.defineProperty(navigator, 'languages', { get: () => [l] }); }, lang);
  const qs = new URLSearchParams({ fixture: notes, plugin: 'http://127.0.0.1:8002/index.html' });
  if (dark) qs.set('theme', '1');
  if (data) qs.set('data', JSON.stringify(data));
  await page.goto('http://127.0.0.1:8001/host.html?' + qs);
  const frame = await (await page.waitForSelector('#ed')).contentFrame();
  await frame.waitForSelector('#openBtn');
  await page.waitForFunction(() => !!document.getElementById('wrap').style.height, { timeout: 5000 });   // first set-size arrived
  const wrapH = () => page.$eval('#wrap', e => Math.round(e.getBoundingClientRect().height));
  const box = async sel => { const b = await (await frame.$(sel)).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b }; };
  return { page, frame, wrapH, box };
}
async function openPanel(t) {
  await t.frame.click('#openBtn');
  await t.frame.waitForSelector('#sortBtn:not([disabled])', { timeout: 5000 });
  await sleep(150);
}

await test('collapsed by default: a 30px strip under the editor, nothing read', async () => {
  const t = await open();
  assert.strictEqual(await t.wrapH(), 30);
  assert.ok(!(await t.page.evaluate(() => window.__sent)).includes('stream-context-item'));
  await t.page.screenshot({ path: path.join(OUT, '1-collapsed.png') });
  await openPanel(t);
  const h = await t.wrapH();
  const fits = await t.frame.evaluate(() => { const v = document.getElementById('main'); return v.scrollHeight <= v.clientHeight + 1; });
  assert.ok(h > 140 && h <= 560, 'opened height ' + h); assert.ok(fits, 'the compact panel fits its content');
  await t.page.close();
});

await test('mouse: drag the handle up and down; the panel follows the pointer while the iframe moves', async () => {
  const t = await open();
  await openPanel(t);
  const start = await t.wrapH(), g = await t.box('#grab');
  await t.page.mouse.move(g.x, g.y); await t.page.mouse.down();
  for (let i = 1; i <= 20; i++) await t.page.mouse.move(g.x, g.y - i * 10);   // 200px up
  await t.page.mouse.up(); await sleep(100);
  const up = await t.wrapH();
  assert.ok(Math.abs(up - (start + 200)) <= 4, `expected ~${start + 200}, got ${up}`);
  const g2 = await t.box('#grab');
  assert.ok(Math.abs(g2.y - (g.y - 200)) <= 4, 'the handle stayed under the pointer');
  await t.page.mouse.move(g2.x, g2.y); await t.page.mouse.down();
  for (let i = 1; i <= 10; i++) await t.page.mouse.move(g2.x, g2.y + i * 10);   // 100px down
  await t.page.mouse.up(); await sleep(100);
  const down = await t.wrapH();
  assert.ok(Math.abs(down - (start + 100)) <= 4, `expected ~${start + 100}, got ${down}`);
  await t.page.screenshot({ path: path.join(OUT, '2-resized.png') });
  assert.deepStrictEqual(await t.page.evaluate(() => window.__writes), []);
  await t.page.close();
});

await test('touch: drag the handle on a phone-sized screen', async () => {
  const t = await open({ viewport: { width: 390, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, dark: true });
  await t.frame.tap('#openBtn'); await t.frame.waitForSelector('#sortBtn:not([disabled])'); await sleep(150);
  const start = await t.wrapH(), g = await t.box('#grab');
  const touch = await t.page.touchscreen.touchStart(g.x, g.y);
  for (let i = 1; i <= 15; i++) await touch.move(g.x, g.y - i * 10);
  await touch.end(); await sleep(100);
  const after = await t.wrapH();
  assert.ok(Math.abs(after - (start + 150)) <= 6, `expected ~${start + 150}, got ${after}`);
  await t.page.screenshot({ path: path.join(OUT, '3-phone-dark.png') });
  await t.page.close();
});

await test('copy from the sandboxed iframe, paste in the host: Lexical check-list HTML + Markdown, flat', async () => {
  const t = await open();
  await openPanel(t);
  await t.frame.click('#sortBtn'); await sleep(50);
  await t.frame.click('#copyBtn'); await sleep(50);
  assert.match(await t.frame.$eval('#hint', e => e.textContent), /List copied/);
  await t.page.click('#paste');
  await t.page.keyboard.down('Control'); await t.page.keyboard.press('KeyV'); await t.page.keyboard.up('Control'); await sleep(100);
  const got = await t.page.evaluate(() => window.__paste);
  assert.ok(got && got.html.includes('__lexicallisttype="check"'), 'rich HTML on the clipboard');
  assert.strictEqual((got.html.match(/aria-checked="true"/g) || []).length, 2, 'Milk and Tomato sauce are checked');
  assert.ok(got.text.startsWith('## Fruit & vegetables\n- [ ] Bananas\n- [ ] Apples\n'), got.text);
  assert.ok(!/^[ \t]/m.test(got.text), 'no indentation');
  await t.page.close();
});

await test('download from the sandboxed iframe: "Sorted <name> <time>.md"', async () => {
  const dir = path.join(OUT, 'downloads'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await browser.target().createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
  const t = await open({ notes: 'super' });
  await openPanel(t);
  await t.frame.click('#sortBtn'); await sleep(50); await t.frame.click('#downloadBtn');
  let files = [];
  for (let i = 0; i < 50 && !files.length; i++) { await sleep(100); files = fs.readdirSync(dir).filter(f => !f.endsWith('.crdownload')); }
  assert.strictEqual(files.length, 1);
  assert.match(files[0], /^Sorted Groceries- week 51 \d{4}-\d{2}-\d{2} \d{2}\.\d{2}\.md$/);
  const body = fs.readFileSync(path.join(dir, files[0]), 'utf8');
  assert.ok(body.startsWith('## Bread & bakery\nBread\n\n## Dairy & eggs\n- [ ] Milk\n- [x] Eggs\nButter\n'), body);
  await t.page.close();
});

await test('Items: choosing categories in a real browser keeps focus and shows the save bar', async () => {
  const t = await open();
  await openPanel(t);
  await t.frame.click('#itemsBtn'); await sleep(100);
  await t.frame.select('#itemRows select[data-key="xyzzy"]', 'pets'); await sleep(50);
  assert.strictEqual(await t.frame.evaluate(() => document.activeElement.getAttribute('data-key')), 'xyzzy');
  await t.frame.select('#itemRows select[data-key="toilet paper"]', 'skip'); await sleep(50);
  assert.strictEqual(await t.frame.$eval('#saveBar', e => e.hidden), false);
  assert.ok(!(await t.page.evaluate(() => window.__sent)).includes('set-component-data'), 'nothing written yet');
  await t.page.screenshot({ path: path.join(OUT, '4-items-unsaved.png') });
  await t.frame.click('#saveBtn'); await sleep(50);
  const data = await t.page.evaluate(() => window.__data);
  assert.deepStrictEqual(data.settings.custom, { xyzzy: 'pets', 'toilet paper': 'skip' });
  await t.page.close();
});

await test('Categories: store orders and drag-to-reorder (mouse), with auto-scroll on touch', async () => {
  const t = await open({ viewport: { width: 900, height: 1000 } });
  await openPanel(t);
  await t.frame.click('#catBtn'); await sleep(100);
  await t.frame.click('#presetNew'); await t.frame.type('#presetInput', 'Willys'); await t.frame.click('#presetOk'); await sleep(50);
  await t.frame.$eval('#cats > li[data-id="produce"]', e => e.scrollIntoView({ block: 'start' })); await sleep(50);
  const rows = () => t.frame.$$eval('#cats > li', els => els.map(e => e.dataset.id));
  const from = await t.box('#cats > li[data-id="fish"] .grip'), to = await t.box('#cats > li[data-id="produce"]');
  await t.page.mouse.move(from.x, from.y); await t.page.mouse.down();
  await t.page.mouse.move(from.x, from.y - 15, { steps: 4 }); await t.page.mouse.move(to.x, to.b.y + 6, { steps: 25 });
  await t.page.mouse.up(); await sleep(80);
  assert.strictEqual((await rows())[0], 'fish', (await rows()).join());
  await t.page.screenshot({ path: path.join(OUT, '5-categories.png') });
  await t.page.close();

  const m = await open({ viewport: { width: 390, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true } });
  await m.frame.tap('#openBtn'); await m.frame.waitForSelector('#sortBtn:not([disabled])');
  await m.frame.tap('#catBtn'); await sleep(100);
  await m.frame.$eval('#cats > li[data-id="produce"]', e => e.scrollIntoView({ block: 'center' })); await sleep(50);
  const g = await m.box('#cats > li[data-id="produce"] .grip');
  const bottom = (await m.page.$eval('#wrap', e => e.getBoundingClientRect().bottom)) - 6;
  const touch = await m.page.touchscreen.touchStart(g.x, g.y);
  await touch.move(g.x, g.y + 25);
  for (let y = g.y + 25; y < bottom; y += 30) await touch.move(g.x, y);
  for (let i = 0; i < 60; i++) { await touch.move(g.x, bottom - (i % 2)); await sleep(16); }   // hold at the edge: auto-scroll
  await touch.end(); await sleep(80);
  const order = await m.frame.$$eval('#cats > li', els => els.map(e => e.dataset.id));
  assert.ok(order.indexOf('produce') >= 10, 'carried far down by auto-scroll: position ' + (order.indexOf('produce') + 1));
  assert.strictEqual(new Set(order).size, 16);
  await m.page.close();
});

await test('auto-open on a chosen note, Swedish, dark theme from the host', async () => {
  const data = { settings: { lang: 'sv', autoOpen: ['n1'] } };
  const t = await open({ data, dark: true, lang: 'sv-SE' });
  await t.frame.waitForSelector('#sortBtn:not([disabled])', { timeout: 5000 });
  assert.strictEqual(await t.frame.$eval('#panel', e => e.hidden), false, 'opened by itself');
  assert.strictEqual(await t.frame.$eval('#autoChk', e => e.checked), true);
  const look = await t.frame.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, scheme: document.documentElement.style.colorScheme }));
  assert.strictEqual(look.bg, 'rgb(16, 24, 32)'); assert.strictEqual(look.scheme, 'dark');
  await t.frame.click('#sortBtn'); await sleep(100);
  await t.page.screenshot({ path: path.join(OUT, '6-auto-open-sv-dark.png') });
  await t.page.close();
});

await test('no page errors, no alert/confirm dialogs', async () => { assert.deepStrictEqual(problems, []); });

await browser.close(); host.close(); plugin.close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
