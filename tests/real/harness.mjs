// Drives the real Standard Notes web app (a dev server of its web package, SN_URL, by default
// http://localhost:3001) with this project's docs/ served from 127.0.0.1:8002, a different site,
// as GitHub Pages would be. See tests/real/README.md for how to get the app running.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DOCS = path.join(HERE, '..', '..', 'docs');
export const SN_URL = process.env.SN_URL || 'http://localhost:3001';
export const FIXTURES = path.join(HERE, '..', 'fixtures');
export const outDir = name => { const d = path.join(HERE, 'out', name); fs.mkdirSync(d, { recursive: true }); return d; };
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
export async function startPluginServer(port = 8002) {
  const srv = http.createServer((q, r) => {
    const u = q.url.split('?')[0];
    const origin = q.headers.origin;
    const head = origin
      ? { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', vary: 'Origin' }
      : { 'access-control-allow-origin': '*' };
    if (q.method === 'OPTIONS') {
      r.writeHead(204, { ...head, 'access-control-allow-methods': 'GET, OPTIONS',
        'access-control-allow-headers': q.headers['access-control-request-headers'] || '*', 'access-control-max-age': '600' });
      return r.end();
    }
    if (u === '/editor-ext.json') {   // the note type, as docs/ext.json describes it
      const m = JSON.parse(fs.readFileSync(path.join(DOCS, 'ext.json'), 'utf8'));
      m.identifier = 'io.github.test.grocery-sorter'; m.url = `http://127.0.0.1:${port}/editor.html`; delete m.latest_url;
      r.writeHead(200, { ...head, 'content-type': T['.json'] });
      return r.end(JSON.stringify(m));
    }
    if (u === '/dark/ext.json') {   // an ordinary third-party theme, to check the note type follows themes
      r.writeHead(200, { ...head, 'content-type': T['.json'] });
      return r.end(JSON.stringify({ identifier: 'io.github.test.orange-dark', name: 'Orange Dark', content_type: 'SN|Theme', area: 'themes', version: '1.0.0', url: `http://127.0.0.1:${port}/dark/theme.css` }));
    }
    if (u === '/dark/theme.css') {
      r.writeHead(200, { ...head, 'content-type': T['.css'] });
      return r.end(':root{--sn-stylekit-theme-type:dark;--sn-stylekit-background-color:#101318;--sn-stylekit-foreground-color:#e8e8e8;--sn-stylekit-editor-background-color:#101318;--sn-stylekit-editor-foreground-color:#e8e8e8;--sn-stylekit-contrast-background-color:#1c2028;--sn-stylekit-border-color:#2d323c;--sn-stylekit-neutral-color:#9aa1ad;--sn-stylekit-info-color:#ff8a1f;--sn-stylekit-info-contrast-color:#111;--sn-stylekit-success-color:#4cc38a;--sn-stylekit-danger-color:#ff6b6b;--sn-stylekit-secondary-background-color:#16191f;--sn-stylekit-secondary-foreground-color:#e8e8e8;--sn-stylekit-contrast-foreground-color:#fff;--sn-stylekit-paragraph-text-color:#e8e8e8}');
    }
    if (u === '/test-ext.json') {   // the retired toolbar version (2.x), whose address is now index.html
      r.writeHead(200, { ...head, 'content-type': T['.json'] });
      return r.end(JSON.stringify({ identifier: 'io.github.test.grocery-sorter-toolbar', name: 'Grocery Sorter', content_type: 'SN|Component', area: 'editor-stack', version: '9.9.9', url: `http://127.0.0.1:${port}/index.html` }));
    }
    const f = path.normalize(path.join(DOCS, decodeURIComponent(u)));
    if (!f.startsWith(DOCS) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404, head); return r.end(); }
    r.writeHead(200, { ...head, 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
  });
  await new Promise(res => srv.listen(port, '127.0.0.1', res));
  return srv;
}
export async function launch({ width = 1400, height = 900, mobile = false } = {}) {
  if (!process.env.CHROME_PATH) throw new Error('Set CHROME_PATH to a Chrome or Chromium executable.');
  let extra = [];
  try { extra = JSON.parse(process.env.CHROME_ARGS || '[]'); } catch (e) { /* none */ }
  // as in Standard Notes, the plugin's frame is another site in a process of its own
  const args = extra.filter(x => !/site-per-process|site-isolation|IsolateOrigins|disable-web-security|^--headless/.test(x)).concat(['--site-per-process', '--window-size=1600,1200', '--no-sandbox']);
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: 'shell', args, protocolTimeout: 120000 });
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 200)));
  page.on('dialog', d => { console.log('[dialog]', d.message().slice(0, 120)); d.accept(); });
  await page.setViewport(mobile ? { width, height, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { width, height });
  return { browser, page };
}
export async function openApp(page) {
  await page.goto(SN_URL + '/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.mainApplicationGroup && window.mainApplicationGroup.primaryApplication && window.mainApplicationGroup.primaryApplication.isLaunched && window.mainApplicationGroup.primaryApplication.isLaunched(), { timeout: 120000, polling: 500 });
  await sleep(1500);
}
export async function dismissPopups(page) {
  await page.evaluate(() => {
    const notNow = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Not now');
    if (notNow) notNow.click();
  });
  await sleep(500);
  await page.keyboard.press('Escape'); await sleep(300);
  await page.evaluate(() => {   // the account menu opens by itself when offline
    const close = [...document.querySelectorAll('[aria-label]')].find(e => /close/i.test(e.getAttribute('aria-label')) && e.closest('[class*="menu"], [role="menu"], [role="dialog"]'));
    if (close) close.click();
  });
  await sleep(300);
}
// Switches a theme on through Standard Notes' own Quick settings menu, like a person would.
export async function toggleThemeInMenu(page, name) {
  const opened = await page.evaluate(() => {
    // the footer's third button (the palette icon) opens Quick settings
    const bs = [...document.querySelectorAll('footer button')];
    const b = [...document.querySelectorAll('[aria-label]')].find(e => /quick settings/i.test(e.getAttribute('aria-label')) && e.getBoundingClientRect().width > 0) || bs[2];
    if (!b) return false;
    b.click(); return true;
  });
  if (!opened) throw new Error('no quick settings button');
  await sleep(800);
  const clicked = await page.evaluate(n => {
    const el = [...document.querySelectorAll('button, [role="menuitemcheckbox"], [role="menuitemradio"], [role="menuitem"]')].find(e => e.textContent.trim().startsWith(n));
    if (!el) return [...document.querySelectorAll('[role^="menuitem"], button')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 40).join(' | ');
    el.click(); return 'ok';
  }, name);
  if (clicked !== 'ok') throw new Error('theme not in menu: ' + clicked);
  await sleep(800);
  await page.keyboard.press('Escape'); await sleep(400);
}
export async function allowPermission(page) {
  const ok = await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Continue');
    if (!b) return false;
    b.click(); return true;
  });
  await sleep(800);
  return ok;
}
