// Real Standard Notes web app, part 2: store orders, Swedish, empty and plain-text notes, the
// built-in Dark theme, and moving settings from the retired toolbar version.
// Usage: CHROME_PATH=... node tests/real/editor2.mjs desktop|phone
import fs from 'node:fs';
import { startPluginServer, launch, outDir, FIXTURES, SN_URL, openApp, dismissPopups, sleep, allowPermission, toggleThemeInMenu } from './harness.mjs';

const MODE = process.argv[2] || 'desktop';
const PHONE = MODE === 'phone';
const OUT = outDir(`editor2-${MODE}`);
const results = [];
function check(name, ok, info) { results.push({ name, ok: !!ok }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 300) : '')); }
let shot = 0;
const snap = async (page, name) => page.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}-${name}.png` });

const srv = await startPluginServer(8002);
const { browser, page } = await launch(PHONE ? { width: 393, height: 852, mobile: true } : { width: 1400, height: 900 });
const cdp = await page.createCDPSession();
const dialogs = [];
page.removeAllListeners('dialog');
page.on('dialog', d => { dialogs.push(d.message()); console.log('[dialog]', d.message().slice(0, 140)); d.accept(); });
const app = (fn, ...args) => page.evaluate(fn, ...args);

async function closeSheets() {
  await app(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Done' && x.getBoundingClientRect().width > 0); if (b) b.click(); });
  await sleep(600);
}
async function selectNote(title) {
  if (!PHONE) {
    await app(async t => { const a = window.mainApplicationGroup.primaryApplication; const n = a.items.getItems('Note').find(x => x.title === t); await a.itemListController.selectItemUsingInstance(n); }, title);
    await sleep(1500); return;
  }
  await app(() => { const b = [...document.querySelectorAll('button')].find(x => x.getAttribute('aria-label') === 'Go to items list' && x.getBoundingClientRect().width > 0); if (b) b.click(); });
  await sleep(900);
  const pt = await app(t => {
    const el = [...document.querySelectorAll('[role=button], button, div')].find(x => x.textContent.trim().startsWith(t) && x.getBoundingClientRect().height > 30 && x.getBoundingClientRect().height < 200 && x.getBoundingClientRect().width > 0);
    if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, title);
  if (!pt) throw new Error('note not in list: ' + title);
  await page.touchscreen.tap(pt.x, pt.y);
  await sleep(2000);
}
async function changeType(name) {
  await app(() => { const b = [...document.querySelectorAll('button')].find(e => /change note type/i.test(e.getAttribute('aria-label') || '') && e.getBoundingClientRect().width > 0); b.click(); });
  await sleep(800);
  const r = await app(n => { const it = [...document.querySelectorAll('[role="menuitemradio"], [role="menuitem"]')].find(e => e.textContent.trim().startsWith(n) && e.getBoundingClientRect().width > 0); if (!it) return false; it.click(); return true; }, name);
  await sleep(2000);
  return r;
}
async function editorFrame(timeout = 20000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    for (const h of await page.$$('iframe')) {
      const ok = await h.evaluate(e => !e.closest('[role="dialog"]') && /editor\.html/.test(e.src));
      if (ok) { const f = await h.contentFrame(); if (f) return f; }
    }
    await sleep(300);
  }
  throw new Error('no editor frame');
}
async function tap(frame, selector) {
  const h = await frame.waitForSelector(selector, { visible: true, timeout: 10000 });
  if (PHONE) { await h.scrollIntoView(); const b = await h.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
  else await h.click();
  await sleep(350);
}
async function typeIn(frame, selector, text, enter) {
  await tap(frame, selector); await frame.focus(selector);
  await page.keyboard.type(text, { delay: 10 });
  if (enter) await page.keyboard.press('Enter');
  await sleep(700);
}
const groups = f => f.evaluate(() => [...document.querySelectorAll('#list .gh .gname')].map(e => e.textContent));
const noteText = title => app(t => { const a = window.mainApplicationGroup.primaryApplication; const n = a.items.getItems('Note').find(x => x.title === t); return n && n.text; }, title);

try {
  await openApp(page);
  await dismissPopups(page);
  if (PHONE) await closeSheets();
  await app(async () => {
    const a = window.mainApplicationGroup.primaryApplication;
    const p = await a.pluginsService.getPluginDetailsFromUrl('http://127.0.0.1:8002/editor-ext.json');
    await a.pluginsService.installExternalPlugin(p);
    await a.mutator.createItem('Note', { title: 'Empty list', text: '', references: [] }, true);
    await a.mutator.createItem('Note', { title: 'Plain list', text: 'Mjölk\nbananer, pasta\nTandkräm', references: [] }, true);
    await a.sync.sync();
  });
  await sleep(800);

  // 1. an empty note becomes a list without any dialog
  await selectNote('Empty list');
  check('Grocery Sorter can be picked for an empty note', await changeType('Grocery Sorter'));
  if (await allowPermission(page)) console.log('(allowed the plugin to use the note)');
  let f = await editorFrame();
  await f.waitForSelector('#addInput', { visible: true });
  await sleep(500);
  const emptyUi = await f.evaluate(() => ({ empty: !!document.querySelector('#list .empty'), dialogOpen: !!window.parent }));
  check('an empty note opens straight into an empty list', emptyUi.empty, emptyUi);
  await snap(page, 'empty');
  // several lines pasted at once
  await f.evaluate(() => {
    const i = document.getElementById('addInput'); i.focus();
    const dt = new DataTransfer(); dt.setData('text/plain', 'Eggs\nBread\nShampoo\n');
    i.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await sleep(800);
  let t = await noteText('Empty list');
  check('pasting several lines adds them all', t === '- [ ] Eggs\n- [ ] Bread\n- [ ] Shampoo\n', t);
  await typeIn(f, '#addInput', 'eggs', true);
  const dup = await f.evaluate(() => document.getElementById('toastText').textContent);
  check('adding something already there says so instead of doubling it', /already on the list/.test(dup) && (await noteText('Empty list')) === t, dup);

  // 2. store orders: make one, move a category, switch between them above the list
  await tap(f, '#menuBtn'); await tap(f, '#menu [data-act="cats"]');
  await tap(f, '#presetNew');
  await typeIn(f, '#presetInput', 'ICA Maxi');
  await tap(f, '#presetOk');
  // move "Household" (where Shampoo... no: Shampoo is personal care) to the very top with the up arrows
  const before = await f.evaluate(() => [...document.querySelectorAll('#cats li .name')].map(e => e.textContent).slice(0, 3));
  for (let i = 0; i < 24; i++) {
    const done = await f.evaluate(() => { const li = [...document.querySelectorAll('#cats li')].find(e => /Personal care/.test(e.textContent)); const up = li && li.querySelector('button[aria-label^="Move up"]'); if (!up || up.disabled) return true; up.click(); return false; });
    if (done) break; await sleep(250);
  }
  const after = await f.evaluate(() => [...document.querySelectorAll('#cats li .name')].map(e => e.textContent).slice(0, 3));
  check('categories can be reordered for a store', /Personal care/.test(after[0]), { before, after });
  await tap(f, '#catDone');
  const sel = await f.evaluate(() => ({ hidden: document.getElementById('presetMain').hidden, options: [...document.querySelectorAll('#presetMain option')].map(o => o.textContent), value: document.getElementById('presetMain').selectedOptions[0].textContent }));
  check('with two store orders, a store picker shows above the list', !sel.hidden && sel.options.length === 2 && sel.value === 'ICA Maxi', sel);
  const g1 = await groups(f);
  check('the list follows the store order', /Personal care/.test(g1[0]), g1);
  await snap(page, 'store-order');
  const defaultId = await f.evaluate(() => document.querySelectorAll('#presetMain option')[0].value);
  await f.select('#presetMain', defaultId);
  await sleep(600);
  const g2 = await groups(f);
  check('picking the other store re-sorts the list', !/Personal care/.test(g2[0]), g2);

  // 3. Swedish, and a plain-text note (no conversion dialog for plain text)
  await tap(f, '#menuBtn'); await tap(f, '#menu [data-act="cats"]');
  await f.select('#langSel', 'sv');
  await sleep(600);
  await tap(f, '#catDone');
  await selectNote('Plain list');
  check('a plain-text note can be switched to Grocery Sorter', await changeType('Grocery Sorter'));
  const noDialog = await app(() => ![...document.querySelectorAll('[role="dialog"]')].some(d => /Convert/.test(d.textContent)));
  check('no conversion dialog for plain text', noDialog);
  f = await editorFrame();
  await f.waitForSelector('#list .it');
  await sleep(500);
  const sv = await f.evaluate(() => ({ add: document.getElementById('addInput').placeholder, groups: [...document.querySelectorAll('#list .gh .gname')].map(e => e.textContent), items: [...document.querySelectorAll('#list .it')].map(e => e.textContent), count: document.getElementById('count').textContent }));
  check('Swedish interface and categories', sv.add === 'Lägg till en vara' && sv.groups.includes('Mejeri & ägg') && /kvar av/.test(sv.count), sv);
  check('commas stay inside an item by default', sv.items.includes('bananer, pasta'), sv.items);
  t = await noteText('Plain list');
  check('just looking leaves the plain text as it was', t === 'Mjölk\nbananer, pasta\nTandkräm', t);
  await snap(page, 'swedish');

  // 4. Standard Notes' own Dark theme
  if (PHONE) await closeSheets();
  await toggleThemeInMenu(page, 'Dark');
  if (PHONE) await closeSheets();
  await sleep(2000);
  f = await editorFrame();
  const dark = await f.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, fg: getComputedStyle(document.body).color, scheme: document.documentElement.style.colorScheme, links: [...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.href.split('/').slice(-2).join('/')) }));
  const appBg = await app(() => getComputedStyle(document.querySelector('#editor-content') || document.body).backgroundColor);
  check("the built-in Dark theme reaches the editor", dark.scheme === 'dark' && dark.bg !== 'rgb(255, 255, 255)', { dark, appBg });
  await snap(page, 'builtin-dark');
  await toggleThemeInMenu(page, 'Dark');   // back to default
  if (PHONE) await closeSheets();

  // 5. the retired toolbar version: its page offers the settings it kept; the note type imports them
  const old = await app(async () => {
    const a = window.mainApplicationGroup.primaryApplication;
    const p = await a.pluginsService.getPluginDetailsFromUrl('http://127.0.0.1:8002/test-ext.json');
    const c = await a.pluginsService.installExternalPlugin(p);
    const prefs = JSON.parse(JSON.stringify(a.preferences.getValue('componentPreferences', undefined) || {}));
    // settings as version 2.x saved them
    prefs[c.uuid] = { settings: { v: 3, lang: 'en', headings: true, az: false, splitCommas: true, custom: { 'oat milk': 'dairy' }, cats: [{ id: 'u_garden01', name: 'Garden' }], presets: [{ id: 'p_default', name: '', order: ['produce', 'bakery', 'dairy'] }, { id: 'p_lidl0001', name: 'Lidl', order: ['u_garden01', 'dairy', 'produce'] }], preset: 'p_lidl0001', autoOpen: ['3f2a7c1e-0000-4000-8000-000000000001'], others: 'hide', height: { d: 300 } } };
    await a.preferences.setValue('componentPreferences', prefs);
    await a.componentManager.toggleComponent(c);
    return c.uuid;
  });
  await sleep(2500);
  if (await allowPermission(page)) console.log('(allowed the old toolbar)');
  const stackH = await page.waitForSelector('#editor-pane-component-stack iframe', { timeout: 15000 });
  const old1 = await stackH.contentFrame();
  await old1.waitForSelector('#mig:not([hidden])', { timeout: 15000 });
  const mig = await old1.evaluate(() => ({ title: document.querySelector('#mig h1').textContent, need: document.getElementById('mig').scrollHeight, frameH: innerHeight }));
  check('the old toolbar shows that Grocery Sorter is now a note type', /now a note type/.test(mig.title), mig);
  check('that page fits the frame the desktop app gives it (151px)', mig.need <= 152, mig);
  await snap(page, 'old-toolbar');
  await cdp.send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'], origin: SN_URL }).catch(() => {});
  await tap(old1, '#copyBtn');
  await sleep(500);
  const msg = await old1.evaluate(() => document.getElementById('msg').textContent);
  let json = await app(() => navigator.clipboard.readText().catch(e => 'ERR ' + e.message));
  if (!/^\{/.test(json)) json = await old1.evaluate(() => document.getElementById('manual').value);   // copied by hand instead
  check('"Copy my settings" copies the old settings', /^\{/.test(json) && /Lidl/.test(json) && (/Copied/.test(msg) || /Couldn/.test(msg)), { msg, json: json.slice(0, 80) });

  f = await editorFrame();
  await tap(f, '#menuBtn'); await tap(f, '#menu [data-act="cats"]');
  await tap(f, '#importBtn');
  await f.evaluate(v => { const ta = document.getElementById('textArea'); ta.value = v; }, json);
  await tap(f, '#textOk');
  await sleep(1000);
  const imp = await f.evaluate(() => ({ toast: document.getElementById('toastText').textContent, presets: [...document.querySelectorAll('#presetMain option')].map(o => o.textContent), current: document.getElementById('presetMain').selectedOptions[0] && document.getElementById('presetMain').selectedOptions[0].textContent, lang: document.documentElement.lang }));
  check('importing brings the store orders and categories over', /imported/i.test(imp.toast) && imp.presets.includes('Lidl') && imp.current === 'Lidl', imp);
  const split = await f.evaluate(() => [...document.querySelectorAll('#list .it')].map(e => e.textContent));
  check('the imported "split at commas" applies to the open list at once', split.includes('bananer') && split.includes('pasta'), split);
  t = await noteText('Plain list');
  check('...without changing the note until something is changed', t === 'Mjölk\nbananer, pasta\nTandkräm', t);
  const saved = await app(() => { const a = window.mainApplicationGroup.primaryApplication; const c = a.items.getItems('SN|Component').find(x => x.identifier === 'io.github.test.grocery-sorter'); return ((a.preferences.getValue('componentPreferences', undefined) || {})[c.uuid] || {}).settings; });
  check('imported settings are saved (and drop the toolbar-only ones)', saved && saved.cats.length === 1 && saved.cats[0].name === 'Garden' && saved.autoOpen === undefined && saved.others === undefined && saved.height === undefined, saved);
  await snap(page, 'imported');
  console.log('dialogs:', dialogs);
} catch (e) {
  console.log('ERROR', e.stack || e);
  await snap(page, 'error').catch(() => {});
} finally {
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed` + (failed.length ? '; failed: ' + failed.map(r => r.name).join('; ') : ''));
  await browser.close(); srv.close();
  process.exitCode = failed.length || !results.length ? 1 : 0;
}
