// Real Standard Notes web app (its CSP blocks inline style attributes, like the desktop app):
// install the note type, convert a Super checklist note through the "Change note type" menu,
// then use the list. Usage: CHROME_PATH=... node tests/real/editor.mjs desktop|phone
import fs from 'node:fs';
import { startPluginServer, launch, outDir, FIXTURES, SN_URL, openApp, dismissPopups, sleep, allowPermission, toggleThemeInMenu } from './harness.mjs';

const MODE = process.argv[2] || 'desktop';
const PHONE = MODE === 'phone';
const OUT = outDir(`editor-${MODE}`);
const FIX = JSON.parse(fs.readFileSync(FIXTURES + '/super-nested-check.json', 'utf8'));
const results = [];
function check(name, ok, info) { results.push({ name, ok: !!ok }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info).slice(0, 300) : '')); }
let shot = 0;
const snap = async (page, name) => page.screenshot({ path: `${OUT}/${String(++shot).padStart(2, '0')}-${name}.png` });

const srv = await startPluginServer(8002);
const { browser, page } = await launch(PHONE ? { width: 393, height: 852, mobile: true } : { width: 1400, height: 900 });
const cdp = await page.createCDPSession();
const consoleErrors = [];
page.on('console', m => { if (m.type() === 'error' && !/Content Security Policy|Failed to load resource|favicon|websocket|ERR_CONNECTION/i.test(m.text())) consoleErrors.push(m.text().slice(0, 200)); });
const dialogs = [];
page.removeAllListeners('dialog');
page.on('dialog', d => { dialogs.push(d.message()); console.log('[dialog]', d.message().slice(0, 140)); d.accept(); });

const app = (fn, ...args) => page.evaluate(fn, ...args);
async function noteText(title) {
  return app(t => { const a = window.mainApplicationGroup.primaryApplication; const n = a.items.getItems('Note').find(x => x.title === t); return n ? { text: n.text, noteType: n.noteType, editor: n.editorIdentifier, preview: n.preview_plain, locked: n.locked } : null; }, title);
}
async function closeSheets() {   // the account sheet opens by itself in this offline test app (phone layout)
  await app(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Done' && x.getBoundingClientRect().width > 0 && !x.closest('iframe')); if (b) b.click(); });
  await sleep(600);
}
async function selectNote(title) {
  if (!PHONE) {
    await app(async t => { const a = window.mainApplicationGroup.primaryApplication; const n = a.items.getItems('Note').find(x => x.title === t); await a.itemListController.selectItemUsingInstance(n); }, title);
    await sleep(1500);
    return;
  }
  // on a phone: back to the list if needed, then tap the note, like a person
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
// The note type's frame in the note view (not the preview in the conversion dialog).
async function editorFrame(timeout = 20000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const handles = await page.$$('iframe');
    for (const h of handles) {
      const inModal = await h.evaluate(e => !!e.closest('[role="dialog"], .sk-modal, [data-dialog]'));
      const src = await h.evaluate(e => e.src);
      if (!inModal && /editor\.html/.test(src)) { const f = await h.contentFrame(); if (f) return { frame: f, handle: h }; }
    }
    await sleep(300);
  }
  throw new Error('no editor frame');
}
async function waitIn(frame, fn, arg, timeout = 15000) { return frame.waitForFunction(fn, { timeout, polling: 200 }, arg); }
const listText = f => f.evaluate(() => [...document.querySelectorAll('#list .gh .gname, #list .it')].map(e => e.classList.contains('it') ? (e.classList.contains('checked') ? '  [x] ' : '  [ ] ') + e.textContent : '# ' + e.textContent).join('\n'));
async function tap(frame, selector) {
  const h = await frame.waitForSelector(selector, { visible: true, timeout: 10000 });
  if (PHONE) { await h.scrollIntoView(); const b = await h.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }
  else await h.click();
  await sleep(350);
}
async function typeIn(frame, selector, text) {
  await tap(frame, selector);
  await frame.focus(selector);
  await page.keyboard.type(text, { delay: 15 });
}

try {
  await openApp(page);
  await dismissPopups(page);
  if (PHONE) await closeSheets();
  if (PHONE) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } }).catch(e => console.log('safe-area override not supported', e.message));

  // 1. install, as "Install custom plugin" does
  const inst = await app(async () => {
    const a = window.mainApplicationGroup.primaryApplication;
    const p = await a.pluginsService.getPluginDetailsFromUrl('http://127.0.0.1:8002/editor-ext.json');
    if (!p) return 'no details';
    const c = await a.pluginsService.installExternalPlugin(p);
    return c ? { uuid: c.uuid, area: c.area, noteType: c.noteType, name: c.displayName } : 'failed';
  });
  check('installs as a note type', inst && inst.area === 'editor-editor', inst);

  // 2. a Super note with a nested checklist, and a plain note to switch to
  await app(async fix => {
    const a = window.mainApplicationGroup.primaryApplication;
    await a.mutator.createItem('Note', { title: 'Groceries', text: JSON.stringify(fix), noteType: 'super', editorIdentifier: 'com.standardnotes.super-editor', references: [] }, true);
    await a.mutator.createItem('Note', { title: 'Other note', text: 'Just some text', references: [] }, true);
    await a.sync.sync();
  }, FIX);
  await sleep(1000);
  await selectNote('Groceries');
  await snap(page, 'super-note');

  // 3. Change note type → Grocery Sorter, through the menu
  const opened = await app(() => {
    const b = [...document.querySelectorAll('button')].find(e => /change note type/i.test((e.getAttribute('aria-label') || '') + ' ' + (e.title || '')) && e.getBoundingClientRect().width > 0);
    if (!b) return false; b.click(); return true;
  });
  await sleep(800);
  const picked = await app(() => {
    const it = [...document.querySelectorAll('[role="menuitemradio"], [role="menuitem"], button')].find(e => e.textContent.trim().startsWith('Grocery Sorter') && e.getBoundingClientRect().width > 0);
    if (!it) return [...document.querySelectorAll('[role^="menuitem"]')].map(e => e.textContent.trim()).join(' | ');
    it.click(); return 'ok';
  });
  check('Grocery Sorter is in the Change note type menu', opened && picked === 'ok', picked);
  await sleep(2500);
  await snap(page, 'convert-dialog');
  const dlg = await app(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].find(e => /Convert to Grocery Sorter/.test(e.textContent));
    return d ? { preview: !!d.querySelector('iframe'), buttons: [...d.querySelectorAll('button')].map(b => b.textContent.trim()).filter(Boolean) } : null;
  });
  check('Standard Notes offers to convert the Super note', dlg && dlg.buttons.includes('Convert'), dlg);
  // The first time, Standard Notes asks to let the plugin use the note (for the preview); a person answers that first.
  if (await allowPermission(page)) console.log('(allowed the plugin to use the note)');
  await sleep(2000);
  await snap(page, 'convert-preview');
  const prev = await app(() => {
    const d = [...document.querySelectorAll('[role="dialog"]')].find(e => /Convert to Grocery Sorter/.test(e.textContent));
    const fr = d && d.querySelector('iframe'); return fr ? fr.getBoundingClientRect().height : 0;
  });
  // the preview in the dialog is this editor, read-only: it must not try to save
  const before = dialogs.length;
  await sleep(1000);
  check('the read-only preview saves nothing on its own', dialogs.length === before && prev > 100, { dialogs: dialogs.slice(before), previewHeight: prev });
  await app(() => { const d = [...document.querySelectorAll('[role="dialog"]')].find(e => /Convert to Grocery Sorter/.test(e.textContent)); [...d.querySelectorAll('button')].find(b => b.textContent.trim() === 'Convert').click(); });
  await sleep(2500);
  if (await allowPermission(page)) console.log('(asked again after converting)');
  if (await app(() => !!document.getElementById('webpack-dev-server-client-overlay'))) console.log('!! the dev server showed an error overlay');

  const conv = await noteText('Groceries');
  check('the note is now Grocery Sorter, as a Markdown checklist', conv && conv.editor === 'io.github.test.grocery-sorter' && /- \[ \] Pasta/.test(conv.text), conv);

  let { frame: f, handle } = await editorFrame();
  await waitIn(f, () => document.querySelectorAll('#list .it').length > 0);
  await sleep(600);
  await snap(page, 'converted');
  console.log(await listText(f));
  const notice = await f.evaluate(() => !document.getElementById('notice').hidden && document.getElementById('noticeText').textContent);
  check('it warns that indentation goes away on the first change', /indentation/.test(notice || ''), notice);
  const fill = await page.evaluate(h => {
    const r = h.getBoundingClientRect(), c = document.getElementById('editor-content') || h.parentElement;
    const cr = c.getBoundingClientRect();
    return { frame: [Math.round(r.width), Math.round(r.height)], area: [Math.round(cr.width), Math.round(cr.height)], bottom: Math.round(r.bottom), vh: innerHeight };
  }, handle);
  check('the editor fills the note area (no 151px frame)', fill.frame[1] > 300 && Math.abs(fill.frame[1] - fill.area[1]) < 60, fill);
  if (PHONE) check('nothing is under the home indicator (34px)', fill.bottom <= fill.vh - 34, fill);
  const unchanged = await noteText('Groceries');
  check('opening the note changed nothing', unchanged.text === conv.text);

  // 4. add, check, edit, delete + undo
  await typeIn(f, '#addInput', 'Milk');
  await page.keyboard.press('Enter');
  await sleep(1200);
  let n = await noteText('Groceries');
  check('adding saves the list as a flat checklist', /^- \[ \] Milk$/m.test(n.text) && !/^\s+-/m.test(n.text), n.text);
  check('the notes list preview shows what is left', /Milk/.test(n.preview || '') && !/Cheese/.test(n.preview || ''), n.preview);
  const focused = await f.evaluate(() => document.activeElement && document.activeElement.id);
  check('the add box keeps focus for the next item', focused === 'addInput', focused);

  await tap(f, '#list li[data-idx="0"] .cb');   // Pasta
  await sleep(1000);
  n = await noteText('Groceries');
  check('checking an item off saves it', /^- \[x\] Pasta$/m.test(n.text), n.text);

  const basil = await f.evaluate(() => { const li = [...document.querySelectorAll('#list .it')].find(e => e.textContent === 'Basil'); return li && li.getAttribute('data-idx'); });
  await tap(f, `#list li[data-idx="${basil}"] .tx`);
  await f.evaluate(() => { const i = document.querySelector('#list .ein'); i.select(); });
  await page.keyboard.type('Fresh basil', { delay: 10 });
  await f.select('#list .ecat', 'produce').catch(async () => { const ids = await f.evaluate(() => [...document.querySelectorAll('#list .ecat option')].map(o => o.value)); console.log('category ids', ids); });
  await sleep(400);
  await tap(f, '#list li.editing .btn.primary');
  await sleep(1000);
  n = await noteText('Groceries');
  check('editing an item saves it', /^- \[ \] Fresh basil$/m.test(n.text) && !/Basil$/m.test(n.text), n.text);

  const parm = await f.evaluate(() => { const li = [...document.querySelectorAll('#list .it')].find(e => e.textContent === 'Parmesan'); return li && li.getAttribute('data-idx'); });
  await tap(f, `#list li[data-idx="${parm}"] .tx`);
  await tap(f, '#list li.editing .btn:not(.primary)');
  await sleep(800);
  n = await noteText('Groceries');
  check('Delete removes it', !/Parmesan/.test(n.text));
  await snap(page, 'deleted-toast');
  await tap(f, '#toastUndo');
  await sleep(800);
  n = await noteText('Groceries');
  check('Undo brings it back', /Parmesan/.test(n.text), n.text);

  // 5. settings save without reloading the editor
  await f.evaluate(() => { window.__still = 'same frame'; });
  await tap(f, '#menuBtn');
  await snap(page, 'menu');
  await tap(f, '#menu [data-act="cats"]');
  await snap(page, 'categories');
  await tap(f, '#azChk');
  await sleep(1500);
  // This Standard Notes version keeps a plugin's data in the (synced) preferences, keyed by the plugin
  const comp = await app(() => { const a = window.mainApplicationGroup.primaryApplication; const c = a.items.getItems('SN|Component').find(x => x.identifier === 'io.github.test.grocery-sorter'); const all = a.preferences.getValue('componentPreferences', undefined) || {}; const mine = all[c.uuid]; return mine && mine.settings; });
  check('settings are saved with the plugin (they sync)', comp && comp.az === true, comp && { az: comp.az, custom: comp.custom });
  ({ frame: f } = await editorFrame());
  const same = await f.evaluate(() => window.__still).catch(() => null);
  check('saving settings does not reload the editor', same === 'same frame', same);
  await tap(f, '#catDone');

  // 6. switch notes and back
  await selectNote('Other note');
  await selectNote('Groceries');
  ({ frame: f, handle } = await editorFrame());
  await waitIn(f, () => document.querySelectorAll('#list .it').length > 0);
  const back = await listText(f);
  check('switching notes and back shows the saved list', /\[x\] Pasta/.test(back) && /Fresh basil/.test(back) && /Milk/.test(back), back);
  await tap(f, '#menuBtn');
  await tap(f, '#menu [data-act="cats"]');
  const azNow = await f.evaluate(() => document.getElementById('azChk').checked);
  check('settings are there after reopening', azNow === true);
  await tap(f, '#catDone');

  // 7. a change from elsewhere (another device, history) shows up
  await app(async () => { const a = window.mainApplicationGroup.primaryApplication; const nn = a.items.getItems('Note').find(x => x.title === 'Groceries'); const t = nn.text; await a.mutator.changeItem(nn, m => { m.text = t + '- [ ] Coffee\n'; }); });
  await sleep(1200);
  const remote = await listText(f);
  check('changes from elsewhere appear in the open editor', /Coffee/.test(remote), remote);

  // 8. "Prevent editing" makes it read-only
  await app(async () => { const a = window.mainApplicationGroup.primaryApplication; const nn = a.items.getItems('Note').find(x => x.title === 'Groceries'); await a.mutator.changeItem(nn, m => { m.locked = true; }); });
  await sleep(1200);
  const lockedUi = await f.evaluate(() => ({ notice: document.getElementById('noticeText').textContent, addHidden: document.getElementById('addForm').hidden, cbDisabled: document.querySelector('#list .cb').disabled }));
  check('a locked note is shown read-only', /Prevent editing/.test(lockedUi.notice) && lockedUi.addHidden && lockedUi.cbDisabled, lockedUi);
  await snap(page, 'locked');
  await app(async () => { const a = window.mainApplicationGroup.primaryApplication; const nn = a.items.getItems('Note').find(x => x.title === 'Groceries'); await a.mutator.changeItem(nn, m => { m.locked = false; }); });
  await sleep(1000);

  // 9. Edit as text
  await tap(f, '#menuBtn');
  await tap(f, '#menu [data-act="text"]');
  await f.evaluate(() => { const ta = document.getElementById('textArea'); ta.value = ta.value + 'Eggs\n'; });
  await tap(f, '#textOk');
  await sleep(1000);
  n = await noteText('Groceries');
  check('Edit as text saves', /^- \[ \] Eggs$/m.test(n.text), n.text);

  // 10. copy and download the sorted list
  await tap(f, '#menuBtn');
  await tap(f, '#menu [data-act="copy"]');
  await sleep(600);
  const copied = await f.evaluate(() => ({ toast: document.getElementById('toast').hidden ? '' : document.getElementById('toastText').textContent, sheet: !document.getElementById('textSheet').hidden }));
  check('Copy sorted list copies (or offers the text to copy by hand)', /copied/i.test(copied.toast) || copied.sheet, copied);
  if (copied.sheet) await tap(f, '#textOk');
  const dl = `${OUT}/downloads`; fs.rmSync(dl, { recursive: true, force: true }); fs.mkdirSync(dl, { recursive: true });
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl }).catch(() => {});
  await tap(f, '#menuBtn');
  await tap(f, '#menu [data-act="download"]');
  await sleep(2000);
  const files = fs.readdirSync(dl);
  check('Download sorted list downloads a .md file', files.some(x => x.endsWith('.md')), files);
  if (files[0]) console.log(fs.readFileSync(`${dl}/${files[0]}`, 'utf8'));

  // 11. other themes keep working, and the editor follows them
  const th = await app(async () => {
    const a = window.mainApplicationGroup.primaryApplication;
    const p = await a.pluginsService.getPluginDetailsFromUrl('http://127.0.0.1:8002/dark/ext.json');
    const t = await a.pluginsService.installExternalPlugin(p);
    return !!t;
  }).catch(e => 'error ' + e.message);
  await toggleThemeInMenu(page, 'Orange Dark');   // switched on like a person would, in Quick settings
  await sleep(2500);
  ({ frame: f } = await editorFrame());
  const colors = await f.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, accent: getComputedStyle(document.querySelector('#viewAisle')).backgroundColor, scheme: document.documentElement.style.colorScheme }));
  const appBg = await app(() => getComputedStyle(document.body).getPropertyValue('--sn-stylekit-background-color').trim());
  check('a theme applies to the app and the editor', th === true && colors.bg === 'rgb(16, 19, 24)' && colors.accent === 'rgb(255, 138, 31)', { th, colors, appBg });
  await snap(page, 'dark-theme');

  console.log('console errors:', consoleErrors.slice(0, 8));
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
