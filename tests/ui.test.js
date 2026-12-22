// The real docs/editor.html (and index.html) with all their scripts, in jsdom, behind a mock
// Standard Notes host that saves like the real one (tests/helpers/page.js).
const assert = require('assert');
const fs = require('fs');
const { boot, ready, noteWith, sleep } = require('./helpers/page.js');
const fx = name => fs.readFileSync(__dirname + '/fixtures/super-' + name + '.json', 'utf8');
const superNote = (fixture, title = 'Groceries') => noteWith(fx(fixture), title, { noteType: 'super' });
const LIST = '- [ ] Pasta\n- [x] Milk\n- [ ] Bananas\n- [ ] Toilet paper\n';
let passed = 0, failed = 0;

async function test(name, fn) {
  let p;
  try { p = await fn(); passed++; console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + String(e.stack || e.message).split('\n').slice(0, 8).join('\n     ')); }
  if (p && p.host) {
    if (p.host.alerts.length) { failed++; console.log('FAIL ' + name + ': alert shown: ' + p.host.alerts.join(' | ')); }
    if (p.errors.length) { failed++; console.log('FAIL ' + name + ': page errors: ' + p.errors.join(' | ').slice(0, 400)); }
    p.close();
  }
}
const open = text => ready({ note: noteWith(text) });

(async () => {
  // ---------------------------------------------------------------- opening a note

  await test('opening a note shows it grouped by aisle and writes nothing', async () => {
    const p = await open(LIST);
    assert.deepStrictEqual(p.shown(), ['# Fruit & vegetables', '[ ] Bananas', '# Dairy & eggs', '[x] Milk', '# Pantry & canned goods', '[ ] Pasta', '# Household & cleaning', '[ ] Toilet paper']);
    assert.strictEqual(p.text('count'), '3 left of 4');
    assert.ok(p.$('notice').hidden, 'a plain checklist needs no notice');
    await sleep(300);
    assert.deepStrictEqual(p.writes(), []); assert.strictEqual(p.host.dataWrites(), 0);
    return p;
  });

  await test('a Super note (changed without converting) is read; the notice says it becomes a checklist on change', async () => {
    const p = await ready({ note: superNote('nested-check') });
    assert.ok(p.shown().includes('[ ] Penne') && p.shown().includes('[x] Tomato sauce'));
    assert.match(p.text('noticeText'), /Super format/);
    assert.deepStrictEqual(p.writes(), []);
    return p;
  });

  await test('headings and indentation: a notice before they go; the first change saves a flat checklist', async () => {
    const p = await open('## Pasta night\n- [ ] Pasta\n    - [ ] Penne\n- [x] Milk\n');
    assert.match(p.text('noticeText'), /indentation are removed/);
    assert.deepStrictEqual(p.writes(), []);
    p.add('Basil');
    assert.strictEqual(p.host.text(), '- [ ] Pasta\n- [ ] Penne\n- [x] Milk\n- [ ] Basil\n');
    assert.ok(p.$('notice').hidden, 'nothing left to warn about');
    return p;
  });

  await test('content that is not a list (JSON that is not Super) is shown read-only and never changed', async () => {
    const p = await open('{"some":"json"}');
    assert.match(p.text('noticeText'), /can’t be read as a list/);
    assert.ok(p.$('addForm').hidden);
    p.add('Milk');
    assert.deepStrictEqual(p.writes(), []);
    return p;
  });

  await test('"Prevent editing": read-only, menu actions off, nothing saved', async () => {
    const p = await ready({ note: noteWith(LIST, 'Groceries', { appData: { 'org.standardnotes.sn': { locked: true } } }) });
    assert.match(p.text('noticeText'), /Prevent editing/);
    assert.ok(p.$('addForm').hidden);
    assert.ok(p.row('Pasta').querySelector('.cb').disabled && p.row('Pasta').querySelector('.tx').disabled);
    p.click(p.row('Pasta').querySelector('.cb'));
    p.click('menuBtn');
    ['text', 'uncheck', 'clear'].forEach(a => assert.ok(p.d.querySelector('#menu [data-act="' + a + '"]').disabled, a));
    assert.ok(!p.d.querySelector('#menu [data-act="copy"]').disabled, 'copying is still fine');
    assert.deepStrictEqual(p.writes(), []);
    // unlocked elsewhere: editable again at once
    p.host.edit(c => { c.appData['org.standardnotes.sn'].locked = false; });
    assert.ok(!p.$('addForm').hidden && p.$('notice').hidden);
    return p;
  });

  // ---------------------------------------------------------------- adding

  await test('adding: saved at once as a Markdown checklist with a preview; the box is cleared for the next item', async () => {
    const p = await open(LIST);
    p.add('Oat milk');
    const saved = p.host.saves[0][0].content;
    assert.strictEqual(saved.text, LIST + '- [ ] Oat milk\n');
    assert.strictEqual(saved.preview_plain, 'Pasta, Bananas, Toilet paper, Oat milk');
    assert.ok(!('preview_html' in saved));
    assert.strictEqual(p.$('addInput').value, '');
    assert.strictEqual(p.toast(), 'Added Oat milk.');
    assert.ok(p.row('Oat milk').classList.contains('flash'));
    assert.deepStrictEqual(p.host.dataWrites(), 0);
    return p;
  });

  await test('adding: duplicates are not added twice; a checked-off item is put back', async () => {
    const p = await open(LIST);
    p.add('  pasta ');
    assert.strictEqual(p.toast(), 'Pasta is already on the list.');
    assert.strictEqual(p.host.saves.length, 0);
    p.add('MILK');
    assert.strictEqual(p.toast(), 'Put Milk back on the list.');
    assert.strictEqual(p.host.text(), '- [ ] Pasta\n- [ ] Milk\n- [ ] Bananas\n- [ ] Toilet paper\n');
    return p;
  });

  await test('pasting several lines adds them all (checkboxes and bullets dropped); one line pastes normally', async () => {
    const p = await open('');
    assert.ok(p.d.querySelector('#list .empty'));
    assert.ok(!p.paste('addInput', 'just one'), 'a single line is left to the browser');
    assert.ok(p.paste('addInput', '- [ ] Eggs\n* Bread\n\n3. Shampoo\n'));
    assert.strictEqual(p.host.text(), '- [ ] Eggs\n- [ ] Bread\n- [ ] Shampoo\n');
    assert.strictEqual(p.toast(), 'Added 3 items.');
    return p;
  });

  await test('the comma option splits added items and the note’s own lines', async () => {
    const p = await ready({ note: noteWith('Milk, eggs; bread\n'), componentData: { settings: { splitCommas: true } } });
    assert.deepStrictEqual(p.shown().filter(s => s[0] === '['), ['[ ] bread', '[ ] Milk', '[ ] eggs']);
    p.add('salt, pepper');
    assert.strictEqual(p.host.text(), '- [ ] Milk\n- [ ] eggs\n- [ ] bread\n- [ ] salt\n- [ ] pepper\n');
    return p;
  });

  // ---------------------------------------------------------------- checking, editing, deleting

  await test('checking off and back saves each time; checked items go last in their group', async () => {
    const p = await open('- [ ] Milk\n- [ ] Cheese\n');
    p.click(p.row('Milk').querySelector('.cb'));
    assert.strictEqual(p.host.text(), '- [x] Milk\n- [ ] Cheese\n');
    assert.deepStrictEqual(p.shown(), ['# Dairy & eggs', '[ ] Cheese', '[x] Milk']);
    assert.strictEqual(p.row('Milk').querySelector('.cb').getAttribute('aria-checked'), 'true');
    p.click(p.row('Milk').querySelector('.cb'));
    assert.strictEqual(p.host.text(), '- [ ] Milk\n- [ ] Cheese\n');
    assert.strictEqual(p.text('count'), '2 left of 2');
    p.click(p.row('Milk').querySelector('.cb')); p.click(p.row('Cheese').querySelector('.cb'));
    assert.strictEqual(p.text('count'), 'All done ✓');
    return p;
  });

  await test('editing: Enter saves the new text, Escape cancels, an empty text removes the item', async () => {
    const p = await open(LIST);
    p.click(p.row('Pasta').querySelector('.tx'));
    const box = p.d.querySelector('#list .ein');
    assert.strictEqual(p.d.activeElement, box);
    p.input(box, 'Penne pasta'); p.key(box, 'Enter');
    assert.match(p.host.text(), /^- \[ \] Penne pasta$/m);
    p.click(p.row('Bananas').querySelector('.tx'));
    p.input('#list .ein', 'Plantains'); p.key('#list .ein', 'Escape');
    assert.ok(p.row('Bananas'));
    assert.strictEqual(p.host.saves.length, 1);
    p.click(p.row('Toilet paper').querySelector('.tx'));
    p.input('#list .ein', '  '); p.click('#list li.editing .btn.primary');
    assert.ok(!/Toilet paper/.test(p.host.text()));
    assert.strictEqual(p.toast(), 'Deleted Toilet paper.');
    return p;
  });

  await test('editing: the category choice applies to the item everywhere (settings), not to the note', async () => {
    const p = await open('- [ ] Spaghetti squash\n');
    p.click(p.row('Spaghetti squash').querySelector('.tx'));
    const sel = p.d.querySelector('#list .ecat');
    assert.match(sel.options[0].textContent, /^Automatic: /);
    p.change(sel, 'produce');
    assert.strictEqual(p.host.settings().custom['spaghetti squash'], 'produce');
    assert.strictEqual(p.host.saves.length, 0);
    assert.ok(p.d.querySelector('#list li.editing'), 'still editing');
    assert.strictEqual(p.d.querySelector('#list .gh .gname').textContent, 'Fruit & vegetables');
    p.click('#list li.editing .btn.primary');
    assert.strictEqual(p.host.saves.length, 0, 'text unchanged: nothing to save');
    return p;
  });

  await test('Delete, then Undo puts it back where it was', async () => {
    const p = await open(LIST);
    p.click(p.row('Bananas').querySelector('.tx'));
    p.click([...p.d.querySelectorAll('#list li.editing .btn')].find(b => b.textContent === 'Delete'));
    assert.strictEqual(p.host.text(), '- [ ] Pasta\n- [x] Milk\n- [ ] Toilet paper\n');
    assert.ok(!p.$('toastUndo').hidden);
    p.click('toastUndo');
    assert.strictEqual(p.host.text(), LIST);
    assert.strictEqual(p.toast(), 'Undone.');
    return p;
  });

  await test('menu: Remove checked items and Uncheck all, each with Undo', async () => {
    const p = await open('- [x] Pasta\n- [x] Milk\n- [ ] Bananas\n');
    p.menu('clear');
    assert.strictEqual(p.host.text(), '- [ ] Bananas\n');
    assert.strictEqual(p.toast(), 'Removed 2 checked items.');
    p.click('toastUndo');
    assert.strictEqual(p.host.text(), '- [x] Pasta\n- [x] Milk\n- [ ] Bananas\n');
    p.menu('uncheck');
    assert.strictEqual(p.host.text(), '- [ ] Pasta\n- [ ] Milk\n- [ ] Bananas\n');
    assert.strictEqual(p.toast(), 'Unchecked 2 items.');
    p.click('menuBtn');
    assert.ok(p.d.querySelector('#menu [data-act="clear"]').disabled, 'nothing checked: nothing to remove');
    return p;
  });

  await test('menu: Escape and a tap outside close it; arrow keys move through it', async () => {
    const p = await open(LIST);
    p.click('menuBtn');
    assert.ok(!p.$('menu').hidden && p.$('menuBtn').getAttribute('aria-expanded') === 'true');
    const first = p.d.activeElement;
    p.key(first, 'ArrowDown');
    assert.notStrictEqual(p.d.activeElement, first);
    p.key(p.d.activeElement, 'Escape');
    assert.ok(p.$('menu').hidden); assert.strictEqual(p.d.activeElement, p.$('menuBtn'));
    p.click('menuBtn');
    p.$('list').dispatchEvent(new p.w.MouseEvent('pointerdown', { bubbles: true }));
    assert.ok(p.$('menu').hidden);
    return p;
  });

  // ---------------------------------------------------------------- views and store orders

  await test('"As written" shows the note’s order; the choice is saved', async () => {
    const p = await open(LIST);
    p.click('viewWritten');
    assert.deepStrictEqual(p.shown(), ['[ ] Pasta', '[x] Milk', '[ ] Bananas', '[ ] Toilet paper']);
    assert.strictEqual(p.host.settings().view, 'written');
    assert.strictEqual(p.$('viewWritten').getAttribute('aria-pressed'), 'true');
    assert.strictEqual(p.host.saves.length, 0);
    return p;
  });

  await test('store orders: the picker shows with two or more and re-sorts the list', async () => {
    const S = { presets: [{ id: 'p_default', name: '', order: ['produce', 'dairy'] }, { id: 'p_willys1', name: 'Willys', order: ['household', 'dairy', 'produce'] }], preset: 'p_default' };
    const p = await ready({ note: noteWith(LIST), componentData: { settings: S } });
    assert.ok(!p.$('presetMain').hidden);
    assert.deepStrictEqual([...p.$('presetMain').options].map(o => o.textContent), ['Default', 'Willys']);
    assert.strictEqual(p.shown()[0], '# Fruit & vegetables');
    p.change('presetMain', 'p_willys1');
    assert.strictEqual(p.shown()[0], '# Household & cleaning');
    assert.strictEqual(p.host.settings().preset, 'p_willys1');
    const one = await open(LIST);
    assert.ok(one.$('presetMain').hidden, 'one store order: no picker');
    one.close();
    return p;
  });

  await test('without category headings, the list is still in store order', async () => {
    const p = await ready({ note: noteWith(LIST), componentData: { settings: { headings: false } } });
    assert.deepStrictEqual(p.shown(), ['[ ] Bananas', '[x] Milk', '[ ] Pasta', '[ ] Toilet paper']);
    return p;
  });

  await test('skipped items are listed last, under Skipped', async () => {
    const p = await ready({ note: noteWith(LIST), componentData: { settings: { custom: { 'toilet paper': 'skip' } } } });
    assert.deepStrictEqual(p.shown().slice(-2), ['# Skipped', '[ ] Toilet paper']);
    return p;
  });

  // ---------------------------------------------------------------- changes from elsewhere

  await test('a change from elsewhere redraws the list; saves always build on the newest note', async () => {
    const p = await open(LIST);
    p.host.edit(c => { c.text = LIST + '- [ ] Coffee\n'; c.title = 'Saturday'; c.appData['org.standardnotes.sn'].pinned = true; });
    assert.ok(p.row('Coffee'));
    p.add('Tea');
    const saved = p.host.saves[0][0].content;
    assert.strictEqual(saved.text, LIST + '- [ ] Coffee\n- [ ] Tea\n');
    assert.strictEqual(saved.title, 'Saturday', 'the newer title is kept');
    assert.strictEqual(saved.appData['org.standardnotes.sn'].pinned, true, 'and the newer metadata');
    return p;
  });

  await test('the same text coming back (sync, metadata) is not news: an item being edited stays open', async () => {
    const p = await open(LIST);
    p.click(p.row('Pasta').querySelector('.tx'));
    p.host.edit(c => { c.appData['org.standardnotes.sn'].client_updated_at = 'later'; });
    assert.ok(p.d.querySelector('#list li.editing'));
    p.host.pushNote(Object.assign(JSON.parse(JSON.stringify(p.host.note)), { isMetadataUpdate: true }));
    assert.ok(p.d.querySelector('#list li.editing'));
    return p;
  });

  await test('a real change from elsewhere stops an edit in progress, and says so', async () => {
    const p = await open(LIST);
    p.click(p.row('Pasta').querySelector('.tx'));
    p.host.edit(c => { c.text = '- [ ] Rice\n' + c.text.split('\n').slice(1).join('\n'); });
    assert.ok(!p.d.querySelector('#list li.editing'));
    assert.match(p.toast(), /changed somewhere else/);
    assert.ok(p.row('Rice'));
    return p;
  });

  await test('another note: a fresh start (no undo carried over), and saves go to that note', async () => {
    const p = await open(LIST);
    p.click(p.row('Bananas').querySelector('.tx'));
    p.click([...p.d.querySelectorAll('#list li.editing .btn')].find(b => b.textContent === 'Delete'));
    p.host.pushNote(noteWith('- [ ] Nails\n', 'Hardware', {}, 'note-2'));
    assert.deepStrictEqual(p.shown().filter(s => s[0] === '['), ['[ ] Nails']);
    assert.ok(p.$('toast').hidden);
    p.add('Screws');
    const last = p.host.saves[p.host.saves.length - 1][0];
    assert.strictEqual(last.uuid, 'note-2');
    assert.strictEqual(last.content.text, '- [ ] Nails\n- [ ] Screws\n');
    return p;
  });

  // ---------------------------------------------------------------- the text sheet, copy, download

  await test('Edit as text: saving replaces the list (with Undo); Cancel changes nothing', async () => {
    const p = await open(LIST);
    p.menu('text');
    assert.strictEqual(p.$('textArea').value, LIST);
    p.$('textArea').value = 'Eggs\n- [x] Flour\n';
    p.click('textOk');
    assert.strictEqual(p.host.text(), '- [ ] Eggs\n- [x] Flour\n');
    assert.ok(p.$('textSheet').hidden);
    p.click('toastUndo');
    assert.strictEqual(p.host.text(), LIST);
    p.menu('text'); p.$('textArea').value = 'Nothing'; p.click('textCancel');
    assert.strictEqual(p.host.text(), LIST);
    return p;
  });

  await test('Copy sorted list: Markdown and Super-ready HTML, with headings; by hand if the clipboard refuses', async () => {
    const p = await open(LIST);
    p.menu('copy');
    const c = p.captured.copies[0];
    assert.strictEqual(c['text/plain'], '## Fruit & vegetables\n- [ ] Bananas\n\n## Dairy & eggs\n- [x] Milk\n\n## Pantry & canned goods\n- [ ] Pasta\n\n## Household & cleaning\n- [ ] Toilet paper\n');
    assert.match(c['text/html'], /<h2>Dairy &amp; eggs<\/h2>/);
    assert.strictEqual(p.toast(), 'Sorted list copied.');
    p.captured.clipboardOk = false;
    p.menu('copy');
    assert.ok(!p.$('textSheet').hidden);
    assert.ok(p.$('textArea').readOnly && /## Dairy/.test(p.$('textArea').value));
    assert.ok(p.$('textCancel').hidden);
    p.click('textOk');
    assert.ok(p.$('textSheet').hidden);
    assert.deepStrictEqual(p.writes(), []);
    return p;
  });

  await test('Download sorted list: “Sorted <title> <date time>.md”', async () => {
    const p = await open(LIST);
    p.menu('download');
    const dl = p.captured.downloads[0];
    assert.match(dl.name, /^Sorted Groceries \d{4}-\d\d-\d\d \d\d\.\d\d\.md$/);
    assert.match(await p.readBlob(dl.blob), /^## Fruit & vegetables\n- \[ \] Bananas/);
    assert.match(p.toast(), /^Downloaded “Sorted Groceries/);
    return p;
  });

  // ---------------------------------------------------------------- settings

  await test('settings: saved at once, without touching the note; loaded on the next open', async () => {
    const p = await open(LIST);
    p.menu('cats');
    assert.ok(!p.$('catSheet').hidden);
    p.change('azChk', true);
    assert.strictEqual(p.host.settings().az, true);
    p.click('catDone');
    assert.ok(p.$('catSheet').hidden);
    assert.deepStrictEqual(p.writes(), []);
    const again = await ready({ note: noteWith(LIST), componentData: p.host.componentData });
    again.menu('cats');
    assert.ok(again.$('azChk').checked);
    again.close();
    return p;
  });

  await test('Export and Import settings (moving them from the toolbar version)', async () => {
    const p = await open(LIST);
    p.menu('cats'); p.click('exportBtn');
    assert.ok(p.$('textArea').readOnly);
    assert.deepStrictEqual(JSON.parse(p.$('textArea').value).presets.length, 1);
    p.click('textOk');
    assert.strictEqual(p.captured.copies.length, 1);
    p.menu('cats'); p.click('importBtn');
    p.$('textArea').value = 'not settings';
    p.click('textOk');
    assert.match(p.text('textErr'), /isn’t settings text/);
    const old = { v: 3, lang: 'en', custom: { 'oat milk': 'dairy' }, presets: [{ id: 'p_default', name: '', order: ['dairy'] }, { id: 'p_lidl0001', name: 'Lidl', order: ['household'] }], preset: 'p_lidl0001', autoOpen: ['x'], others: 'show' };
    p.$('textArea').value = JSON.stringify(old);
    p.click('textOk');
    assert.strictEqual(p.toast(), 'Settings imported.');
    assert.strictEqual(p.host.settings().preset, 'p_lidl0001');
    assert.strictEqual(p.host.settings().autoOpen, undefined);
    assert.ok(!p.$('presetMain').hidden);
    assert.strictEqual(p.shown()[0], '# Household & cleaning');
    assert.deepStrictEqual(p.writes(), []);
    return p;
  });

  await test('Items sheet: choosing a category re-sorts the list at once and is saved', async () => {
    const p = await open('- [ ] Quinoa crackers\n- [ ] Milk\n');
    p.menu('items');
    assert.ok(!p.$('itemSheet').hidden);
    const row = [...p.d.querySelectorAll('#itemRows li')].find(li => li.querySelector('.item').textContent === 'Quinoa crackers');
    p.change(row.querySelector('select'), 'snacks');
    assert.strictEqual(p.host.settings().custom['quinoa crackers'], 'snacks');
    p.click('itemDone');
    assert.ok(p.shown().includes('# Snacks, nuts & sweets'), p.shown().join(' | '));
    return p;
  });

  await test('Escape closes an open sheet', async () => {
    const p = await open(LIST);
    p.menu('cats');
    p.key(p.d.body, 'Escape');
    assert.ok(p.$('catSheet').hidden);
    return p;
  });

  // ---------------------------------------------------------------- language, waiting, demo

  await test('Swedish: from the browser language, or chosen in the settings', async () => {
    const p = await ready({ navLang: 'sv-SE', note: noteWith('- [ ] Mjölk\n- [ ] Bananer\n') });
    assert.strictEqual(p.$('addInput').placeholder, 'Lägg till en vara');
    assert.deepStrictEqual(p.shown(), ['# Frukt & grönt', '[ ] Bananer', '# Mejeri & ägg', '[ ] Mjölk']);
    assert.strictEqual(p.text('count'), '2 kvar av 2');
    p.menu('cats'); p.change('langSel', 'en');
    assert.strictEqual(p.$('addInput').placeholder, 'Add an item');
    assert.strictEqual(p.host.settings().lang, 'en');
    return p;
  });

  await test('no note yet: nothing can be changed; after a while it says it is waiting', async () => {
    const p = boot({ silent: true });
    await sleep(30); p.host.register(); await sleep(60);
    assert.ok(p.$('addInput').disabled);
    await sleep(4200);
    assert.match(p.text('noticeText'), /Waiting for Standard Notes/);
    assert.ok(p.$('noticeBtn').hidden, 'inside Standard Notes: no demo button');
    assert.deepStrictEqual(p.writes(), []);
    return p;
  });

  await test('opened on its own (or with ?demo): a demo list that saves nothing', async () => {
    const p = boot({ framed: false });
    await sleep(60);
    assert.match(p.text('noticeText'), /^Demo/);
    assert.ok(p.shown().length > 5);
    p.add('Yoghurt');
    assert.ok(p.row('Yoghurt'));
    assert.deepStrictEqual(p.writes(), []);
    p.close();
    return null;
  });

  // ---------------------------------------------------------------- index.html

  await test('index.html in the old toolbar: says to switch; copies the settings that version kept', async () => {
    const old = { v: 3, lang: 'sv', presets: [{ id: 'p_default', name: '', order: [] }, { id: 'p_ica00001', name: 'ICA', order: [] }], preset: 'p_ica00001', autoOpen: [] };
    const p = await ready({ page: 'index.html', componentData: { settings: old } });
    assert.ok(!p.$('mig').hidden && p.$('site').hidden);
    assert.strictEqual(p.d.documentElement.lang, 'sv', 'in the language that version used');
    p.click('copyBtn');
    assert.deepStrictEqual(JSON.parse(p.captured.copies[0]['text/plain']), old);
    assert.match(p.text('msg'), /Importera inställningar/);
    p.captured.clipboardOk = false;
    p.click('copyBtn');
    assert.ok(!p.$('manual').hidden && JSON.parse(p.$('manual').value).preset === 'p_ica00001');
    assert.deepStrictEqual(p.writes(), []);
    return p;
  });

  await test('index.html with no saved settings says there is nothing to copy', async () => {
    const p = await ready({ page: 'index.html' });
    p.click('copyBtn');
    assert.match(p.text('msg'), /no saved settings/);
    return p;
  });

  await test('index.html opened in a browser: the front page with the install link', async () => {
    const p = boot({ page: 'index.html', framed: false });
    await sleep(30);
    assert.ok(!p.$('site').hidden && p.$('mig').hidden);
    assert.strictEqual(p.text('extUrl'), 'https://plugins.example.test/grocery-sorter/ext.json');
    p.close();
    return null;
  });

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) console.log('FAIL ui tests');
  process.exit(failed ? 1 : 0);
})();
