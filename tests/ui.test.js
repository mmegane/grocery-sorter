// The real docs/index.html with all its scripts, in jsdom, behind a mock Standard Notes host.
const assert = require('assert');
const fs = require('fs');
const { boot, noteWith, sleep } = require('./helpers/page.js');
const fx = name => fs.readFileSync(__dirname + '/fixtures/super-' + name + '.json', 'utf8');
const superNote = (fixture, title = 'Groceries', uuid = 'note-1') => noteWith(fx(fixture), title, { noteType: 'super' }, uuid);
const NESTED_TEXT = 'Groceries\n- [ ] Pasta\n    - [ ] Penne\n    - [x] Tomato sauce\n- [x] Milk\n- [ ] Bananas\n        - [ ] Apples\nToilet paper\n';
const plain = o => JSON.parse(JSON.stringify(o));
let passed = 0, failed = 0;

async function test(name, fn) {
  try { await fn(); passed++; console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + String(e.stack || e.message).split('\n').slice(0, 8).join('\n     ')); }
}
async function ready(opts) { const p = boot(opts); p.host.register(); await sleep(30); return p; }
async function opened(opts) { const p = await ready(opts); p.click('openBtn'); await sleep(30); return p; }
const rowFor = (p, itemText) => [...p.d.querySelectorAll('#itemRows li')].find(li => li.querySelector('.item').textContent === itemText);

(async () => {
  // ---------------------------------------------------------------- collapsed by default
  await test('starts collapsed: a 30px strip, the note is not read, no permission is asked', async () => {
    const p = await ready({ note: noteWith('Milk\n') });
    assert.strictEqual(p.$('strip').hidden, false); assert.strictEqual(p.$('panel').hidden, true);
    assert.strictEqual(p.host.streams(), 0, 'no stream-context-item while collapsed');
    assert.strictEqual(p.host.lastSize(), 30);
    assert.strictEqual(p.text('openBtn').replace(/\s+/g, ' '), 'Grocery Sorter Open');
    assert.deepStrictEqual(p.errors, []);
    p.close();
  });

  await test('Open reads the note (read-only) and shows it; Close collapses to the strip again', async () => {
    const p = await opened({ note: noteWith('- [ ] Milk\n- [x] Eggs\nBananas\n', 'Groceries') });
    assert.strictEqual(p.host.streams(), 1);
    assert.strictEqual(p.$('panel').hidden, false); assert.strictEqual(p.$('grab').hidden, false);
    assert.strictEqual(p.text('noteName'), 'Groceries'); assert.strictEqual(p.text('noteMeta'), 'Text note · 3 items');
    assert.strictEqual(p.$('sortBtn').disabled, false);
    assert.ok(p.host.lastSize() > 30, 'panel height ' + p.host.lastSize());
    p.click('closeBtn'); await sleep(10);
    assert.strictEqual(p.$('strip').hidden, false); assert.strictEqual(p.host.lastSize(), 30);
    assert.strictEqual(p.d.activeElement, p.$('openBtn'));
    assert.deepStrictEqual(p.writes(), []);
    p.close();
  });

  // ---------------------------------------------------------------- reading items
  await test('Super note: nested checkboxes flattened; paragraphs without checkboxes are items; title line dropped', async () => {
    const p = await opened({ note: superNote('mixed-blocks', 'Groceries') });
    assert.strictEqual(p.text('noteMeta'), 'Super note · 7 items · 1 not recognised');
    p.click('sortBtn'); await sleep(10);
    assert.deepStrictEqual(p.headings(), ['Bread & bakery', 'Dairy & eggs', 'Personal care & baby', 'Other']);
    assert.strictEqual(p.d.querySelectorAll('#preview .box').length, 2, 'Milk and Eggs keep their checkboxes');
    assert.strictEqual(p.d.querySelectorAll('#preview .box.on').length, 1);
    assert.strictEqual(p.d.querySelectorAll('#preview .gap').length, 5, 'Bread, Butter, Soap, Shampoo, Call mom stay plain');
    p.close();
  });

  await test('text note: indentation collapsed; Copy list puts Lexical HTML and Markdown on the clipboard', async () => {
    const p = await opened({ note: noteWith(NESTED_TEXT, 'Groceries') });
    p.click('sortBtn'); p.click('copyBtn'); await sleep(10);
    const c = p.captured.copies[0];
    assert.ok(c['text/html'].includes('<ul __lexicallisttype="check">'));
    assert.strictEqual((c['text/html'].match(/aria-checked="true"/g) || []).length, 2);
    assert.ok(c['text/plain'].startsWith('## Fruit & vegetables\n- [ ] Bananas\n- [ ] Apples\n\n## Dairy & eggs\n- [x] Milk'), c['text/plain']);
    assert.ok(!/^[ \t]+/m.test(c['text/plain']), 'no indentation');
    assert.ok(!c['text/plain'].includes('Groceries'), 'the repeated title line is not an item');
    assert.match(p.text('hint'), /List copied/);
    p.close();
  });

  await test('comma option: "milk, eggs; bread" becomes three items only when switched on', async () => {
    const p = await opened({ note: noteWith('milk, eggs; bread\n') });
    assert.strictEqual(p.text('noteMeta'), 'Text note · 1 item');
    p.click('catBtn'); p.change('splitChk', true); p.click('catDone'); await sleep(5);
    assert.strictEqual(p.text('noteMeta'), 'Text note · 3 items');
    p.close();
  });

  // ---------------------------------------------------------------- the Items bug
  await test('Items: picking categories keeps the panel open and focused; nothing is written until Save', async () => {
    const p = await opened({ note: noteWith('Milk\nxyzzy\nCall mom\nBananas\n') });
    p.click('itemsBtn');
    p.change(rowFor(p, 'xyzzy').querySelector('select'), 'pets');
    assert.strictEqual(p.d.activeElement.getAttribute('data-key'), 'xyzzy', 'focus stays on the list you are editing');
    p.change(rowFor(p, 'Call mom').querySelector('select'), 'skip');
    p.change(rowFor(p, 'Milk').querySelector('select'), 'frozen');
    assert.strictEqual(p.host.dataWrites(), 0, 'no settings write per click (each write makes Standard Notes close the panel)');
    assert.strictEqual(p.$('saveBar').hidden, false);
    assert.strictEqual(p.$('itemSheet').hidden, false, 'still editing');
    p.click('itemDone');
    assert.strictEqual(p.text('noteMeta'), 'Text note · 4 items · 1 skipped');
    p.click('saveBtn'); await sleep(10);
    assert.strictEqual(p.host.dataWrites(), 1, 'exactly one write');
    assert.deepStrictEqual(p.host.componentData.settings.custom, { xyzzy: 'pets', 'call mom': 'skip', milk: 'frozen' });
    assert.strictEqual(p.$('saveBar').hidden, true);
    p.close();
  });

  await test('skip: a skipped item is left out of the copy', async () => {
    const p = await opened({ note: noteWith('Milk\nCall mom\n') });
    p.click('itemsBtn'); p.change(rowFor(p, 'Call mom').querySelector('select'), 'skip'); p.click('itemDone');
    p.click('sortBtn'); p.click('copyBtn'); await sleep(5);
    assert.strictEqual(p.captured.copies[0]['text/plain'], '## Dairy & eggs\nMilk\n');
    p.close();
  });

  await test('Discard reverts every unsaved change and hides the save bar', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    p.click('catBtn');
    p.$('newInput').value = 'Costco'; p.click('newAdd');
    p.change('azChk', true);
    assert.strictEqual(p.$('saveBar').hidden, false);
    p.click('discardBtn'); await sleep(5);
    assert.strictEqual(p.$('saveBar').hidden, true);
    assert.ok(![...p.d.querySelectorAll('#cats .name')].some(x => x.textContent === 'Costco'));
    assert.strictEqual(p.$('azChk').checked, false);
    assert.strictEqual(p.host.dataWrites(), 0);
    p.close();
  });

  // ---------------------------------------------------------------- store orders (presets)
  await test('store orders: create one per store, order them, pick one on the main panel, sync with Save', async () => {
    const p = await opened({ note: noteWith('Milk\nBananas\nToilet paper\n') });
    p.click('catBtn');
    p.click('presetNew'); p.$('presetInput').value = 'Willys'; p.click('presetOk');
    assert.strictEqual(p.$('presetSel').selectedOptions[0].textContent, 'Willys');
    for (let i = 0; i < 12; i++) p.click(p.d.querySelector('#cats > li[data-id="household"] .up'));   // position 13 -> top
    p.click('catDone');
    assert.strictEqual(p.$('presetRow').hidden, false);
    assert.deepStrictEqual([...p.$('presetMain').options].map(o => o.textContent), ['Default', 'Willys']);
    p.click('sortBtn');
    assert.deepStrictEqual(p.headings(), ['Household & cleaning', 'Fruit & vegetables', 'Dairy & eggs']);
    p.change('presetMain', 'p_default'); await sleep(5);
    assert.deepStrictEqual(p.headings(), ['Fruit & vegetables', 'Dairy & eggs', 'Household & cleaning'], 'the open copy follows the picked store');
    p.click('saveBtn');
    const stored = plain(p.host.componentData);
    assert.deepStrictEqual(stored.settings.presets.map(x => x.name), ['', 'Willys']);
    p.close();
    // another device
    const q = await opened({ componentData: stored, note: noteWith('Milk\nBananas\nToilet paper\n') });
    q.change('presetMain', stored.settings.presets[1].id); q.click('sortBtn');
    assert.deepStrictEqual(q.headings(), ['Household & cleaning', 'Fruit & vegetables', 'Dairy & eggs']);
    assert.strictEqual(q.$('saveBar').hidden, true, 'picking a store is not an unsaved change');
    q.close();
  });

  await test('store orders: rename and two-step delete; the last one cannot be deleted', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    p.click('catBtn');
    assert.strictEqual(p.$('presetDelete').disabled, true);
    p.click('presetNew'); p.$('presetInput').value = 'ICA'; p.click('presetOk');
    p.click('presetNew'); p.$('presetInput').value = 'ica'; p.click('presetOk');
    assert.match(p.text('presetErr'), /already in use/);
    p.click('presetCancel');
    p.click('presetRename'); assert.strictEqual(p.$('presetInput').value, 'ICA');
    p.$('presetInput').value = 'ICA Maxi'; p.click('presetOk');
    assert.strictEqual(p.$('presetSel').selectedOptions[0].textContent, 'ICA Maxi');
    p.click('presetDelete'); assert.strictEqual(p.$('presetSel').options.length, 2, 'first tap only arms');
    p.click('presetDelete'); assert.strictEqual(p.$('presetSel').options.length, 1);
    assert.strictEqual(p.$('presetDelete').disabled, true);
    p.close();
  });

  // ---------------------------------------------------------------- custom categories
  await test('custom categories: add (shared by every store order), assign items, rename, delete', async () => {
    const p = await opened({ note: noteWith('- [ ] Toilet paper\n- [x] Milk\nBananas\n') });
    p.click('catBtn');
    p.click('presetNew'); p.$('presetInput').value = 'Willys'; p.click('presetOk');
    p.$('newInput').value = '  Costco   bulk '; p.click('newAdd');
    const mine = [...p.d.querySelectorAll('#cats > li')].map(li => li.getAttribute('data-id')).find(i => i.startsWith('u_'));
    assert.ok(mine);
    p.$('newInput').value = 'Dairy & eggs'; p.click('newAdd'); assert.match(p.text('newErr'), /already in use/);
    p.click('catDone'); p.click('itemsBtn');
    p.change(rowFor(p, 'Toilet paper').querySelector('select'), mine);
    p.change(rowFor(p, 'Milk').querySelector('select'), mine);
    p.click('itemDone'); p.click('sortBtn'); p.click('copyBtn'); await sleep(5);
    assert.ok(p.captured.copies[0]['text/plain'].includes('## Costco bulk\n- [ ] Toilet paper\n- [x] Milk'));
    p.change('presetMain', 'p_default'); await sleep(5);
    assert.ok(p.headings().includes('Costco bulk'), 'the category exists in the other store order too');
    p.click('catBtn'); p.click(p.d.querySelector('#cats > li[data-id="' + mine + '"] .edit'));
    p.$('editInput').value = 'Warehouse'; p.click('editSave');
    assert.ok(p.headings().includes('Warehouse'));
    p.click(p.d.querySelector('#cats > li[data-id="' + mine + '"] .edit'));
    p.click('editDelete'); p.click('editDelete');
    p.click('catDone');
    assert.deepStrictEqual(p.headings(), ['Fruit & vegetables', 'Dairy & eggs', 'Household & cleaning'], 'items fall back to the word list');
    p.close();
  });

  // ---------------------------------------------------------------- auto-open per note
  await test('auto-open: tick it on one note, Save; that note opens by itself, other notes hide the plugin', async () => {
    const A = noteWith('Milk\n', 'Groceries', {}, '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    const B = noteWith('Meeting notes\n', 'Work', {}, '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
    const p = await opened({ note: A });
    assert.strictEqual(p.$('autoRow').hidden, false); assert.strictEqual(p.$('autoChk').checked, false);
    p.change('autoChk', true);
    assert.strictEqual(p.$('saveBar').hidden, false);
    assert.match(p.text('hint'), /only notes set to open automatically show Grocery Sorter/, 'says what happens to other notes');
    p.click('saveBtn');
    const stored = plain(p.host.componentData);
    assert.deepStrictEqual(stored.settings.autoOpen, [A.uuid]);
    assert.strictEqual(stored.settings.others, 'hide');
    p.close();
    const qa = await ready({ componentData: stored, note: A });
    assert.strictEqual(qa.host.streams(), 1, 'reads the note only to learn which one it is');
    assert.strictEqual(qa.$('panel').hidden, false, 'opened by itself');
    assert.strictEqual(qa.$('autoChk').checked, true);
    assert.ok(qa.d.activeElement === qa.d.body || qa.d.activeElement === null, 'an automatic open never takes keyboard focus');
    qa.click('closeBtn'); await sleep(10);
    assert.strictEqual(qa.$('strip').hidden, false, 'closed on a chosen note: the Open bar stays');
    qa.close();
    const qb = await ready({ componentData: stored, note: B });
    assert.strictEqual(qb.$('panel').hidden, true); assert.strictEqual(qb.$('strip').hidden, true);
    assert.deepStrictEqual(qb.host.sizes, [0], 'height 0 from the start: the Open bar never flashes');
    assert.deepStrictEqual(qb.errors, []);
    qb.close();
  });

  await test('other notes: "Show a small Open bar" keeps the bar there; the choice is saved with the settings', async () => {
    const A = noteWith('Milk\n', 'Groceries', {}, 'note-a'), B = noteWith('Work\n', 'Work', {}, 'note-b');
    const p = await ready({ componentData: { settings: { autoOpen: ['note-a'] } }, note: A });
    p.click('catBtn');
    assert.strictEqual(p.$('othersSel').value, 'hide');
    p.change('othersSel', 'show');
    p.click('catDone'); p.click('saveBtn');
    const stored = plain(p.host.componentData);
    assert.strictEqual(stored.settings.others, 'show');
    p.close();
    const q = await ready({ componentData: stored, note: B });
    assert.strictEqual(q.$('strip').hidden, false); assert.strictEqual(q.host.lastSize(), 30);
    q.close();
  });

  await test('auto-open: if the same panel is shown another note, it hides again (or collapses, with the Open bar shown)', async () => {
    const A = noteWith('Milk\n', 'Groceries', {}, 'note-a'), B = noteWith('Work\n', 'Work', {}, 'note-b');
    const p = await ready({ componentData: { settings: { autoOpen: ['note-a'] } }, note: A });
    assert.strictEqual(p.$('panel').hidden, false);
    p.host.pushNote(B); await sleep(10);
    assert.strictEqual(p.$('panel').hidden, true); assert.strictEqual(p.$('strip').hidden, true);
    assert.strictEqual(p.host.lastSize(), 0);
    p.host.pushNote(A); await sleep(10);
    assert.strictEqual(p.$('panel').hidden, false, 'and opens again on the chosen note');
    p.close();
    const q = await ready({ componentData: { settings: { autoOpen: ['note-a'], others: 'show' } }, note: A });
    q.host.pushNote(B); await sleep(10);
    assert.strictEqual(q.$('panel').hidden, true); assert.strictEqual(q.$('strip').hidden, false);
    q.close();
  });

  await test('hidden: if the note never arrives, the Open bar comes back rather than staying hidden', async () => {
    const p = await ready({ componentData: { settings: { autoOpen: ['note-a'] } }, silent: true });
    assert.strictEqual(p.host.lastSize(), 0);
    await sleep(3600);
    assert.strictEqual(p.$('strip').hidden, false); assert.strictEqual(p.host.lastSize(), 30);
    p.close();
  });

  // ---------------------------------------------------------------- resizing
  // jsdom has no layout: the frame never really changes size, so the pointer's distance from the
  // frame's bottom edge changes exactly like clientY. (The browser tests drag in a real, separate-
  // process frame.) Everything here is 140px tall when sized automatically, as nothing has a height.
  async function drag(p, dy) {
    const at = k => ({ clientY: 300 + k });
    p.pointer('grab', 'pointerdown', at(0));
    for (let i = 1; i <= 4; i++) p.pointer('grab', 'pointermove', at(Math.round(dy * i / 4)));
    await sleep(40);
    p.pointer('grab', 'pointerup', at(dy));
  }

  await test('drag handle: pressing grows the frame upward at once; the panel stays at the bottom and its edge follows the pointer', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    const start = p.host.lastSize();
    p.pointer('grab', 'pointerdown', { clientY: 300 });
    assert.strictEqual(p.host.lastSize(), start + 150, 'room above the panel for the pointer to move into');
    assert.ok(p.$('app').classList.contains('resizing'));
    assert.strictEqual(p.$('panel').style.height, start + 'px', 'the panel is still drawn at its own size');
    p.pointer('grab', 'pointermove', { clientY: 260 });
    assert.strictEqual(p.$('panel').style.height, (start + 40) + 'px', 'its top edge follows the pointer');
    assert.strictEqual(p.host.lastSize(), start + 40 + 300, 'and the frame keeps plenty of room above it');
    p.pointer('grab', 'pointermove', { clientY: 200 });
    assert.strictEqual(p.host.lastSize(), start + 40 + 300, 'no need to grow yet');
    p.pointer('grab', 'pointermove', { clientY: 100 });
    assert.strictEqual(p.host.lastSize(), start + 200 + 300, 'near the top of the frame, it grows again');
    p.pointer('grab', 'pointerup', { clientY: 250 });
    assert.strictEqual(p.host.lastSize(), start + 50, 'the size is set where the button came up');
    await sleep(650);
    assert.ok(!p.$('app').classList.contains('resizing'), 'then the normal layout returns');
    assert.strictEqual(p.$('panel').style.height, '');
    p.close();
  });

  await test('drag handle: a click without moving keeps the size; other buttons do nothing', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    const start = p.host.lastSize();
    p.pointer('grab', 'pointerdown', { clientY: 300 });
    p.pointer('grab', 'pointerup', { clientY: 300 });
    assert.strictEqual(p.host.lastSize(), start);
    const sent = p.host.sizes.length;
    p.pointer('grab', 'pointerdown', { clientY: 300, button: 2, buttons: 2 });
    p.pointer('grab', 'pointermove', { clientY: 100, buttons: 2 });
    assert.strictEqual(p.host.sizes.length, sent, 'the right button does not start a drag');
    p.close();
  });

  await test('drag handle: a button released outside the frame ends the drag at the last place the pointer was seen', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    const start = p.host.lastSize();
    p.pointer('grab', 'pointerdown', { clientY: 300 });
    p.pointer('grab', 'pointermove', { clientY: 180 });
    // the button comes up above the frame, where nothing tells the plugin; the next move over it has no button held
    p.pointer('grab', 'pointermove', { clientY: 600, buttons: 0 });
    assert.strictEqual(p.host.lastSize(), start + 120);
    p.pointer('grab', 'pointermove', { clientY: 50, buttons: 0 });
    assert.strictEqual(p.host.lastSize(), start + 120, 'later moves resize nothing');
    p.close();
  });

  await test('drag handle: Escape during a drag puts the size back and leaves an open sheet open', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    p.click('catBtn');
    const before = p.host.lastSize();
    p.pointer('grab', 'pointerdown', { clientY: 300 });
    p.pointer('grab', 'pointermove', { clientY: 100 });
    p.key(p.d.body, 'Escape');
    assert.strictEqual(p.host.lastSize(), before);
    assert.strictEqual(p.$('catSheet').hidden, false, 'the sheet stays open');
    p.pointer('grab', 'pointermove', { clientY: 50 });
    p.pointer('grab', 'pointerup', { clientY: 50 });
    assert.strictEqual(p.host.lastSize(), before, 'the drag is over');
    p.close();
  });

  await test('drag handle: touch follows the finger that pressed it', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    const start = p.host.lastSize(), finger = { pointerType: 'touch', pointerId: 7 };
    p.pointer('grab', 'pointerdown', Object.assign({ clientY: 300 }, finger));
    p.pointer('grab', 'pointermove', Object.assign({ clientY: 200 }, finger));
    p.pointer('grab', 'pointermove', { clientY: 20, pointerType: 'touch', pointerId: 8 });   // another finger
    p.pointer('grab', 'pointerup', Object.assign({ clientY: 210 }, finger));
    assert.strictEqual(p.host.lastSize(), start + 90);
    p.close();
  });

  await test('drag handle: dragging up grows the panel through set-size; down shrinks; limits', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    const start = p.host.lastSize();
    await drag(p, -200);
    assert.strictEqual(p.host.lastSize(), start + 200, 'grew by the dragged distance');
    await drag(p, 50);
    assert.strictEqual(p.host.lastSize(), start + 150, 'shrank by the dragged distance');
    await drag(p, 4000);
    assert.strictEqual(p.host.lastSize(), 140, 'never smaller than 140px');
    await drag(p, -9000);
    assert.strictEqual(p.host.lastSize(), 680, 'capped at 85% of the screen height');
    assert.strictEqual(p.host.dataWrites(), 0, 'resizing never writes settings');
    p.close();
  });

  await test('drag handle keys: arrows resize; Home, Escape and double-click return to the automatic size', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    const start = p.host.lastSize();
    p.key('grab', 'ArrowUp'); assert.strictEqual(p.host.lastSize(), start + 24);
    p.key('grab', 'ArrowUp', { shiftKey: true }); assert.strictEqual(p.host.lastSize(), start + 104);
    p.key('grab', 'ArrowDown'); assert.strictEqual(p.host.lastSize(), start + 80);
    p.key('grab', 'Escape'); assert.strictEqual(p.host.lastSize(), start, 'Escape resets');
    p.key('grab', 'ArrowUp'); p.key('grab', 'Home'); assert.strictEqual(p.host.lastSize(), start, 'Home resets');
    p.key('grab', 'ArrowUp'); p.$('grab').dispatchEvent(new p.w.MouseEvent('dblclick', { bubbles: true }));
    assert.strictEqual(p.host.lastSize(), start, 'double-click resets');
    p.close();
  });

  await test('Escape on the handle only resets the size; elsewhere it closes the open sheet', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    await drag(p, -420);                         // taller than a sheet's own height
    const tall = p.host.lastSize();
    p.click('catBtn');
    assert.strictEqual(p.host.lastSize(), tall, 'a sheet keeps the taller size');
    p.key('grab', 'Escape');
    assert.strictEqual(p.$('catSheet').hidden, false, 'the sheet stays open');
    assert.ok(p.host.lastSize() < tall, 'the size was reset');
    p.key('catDone', 'Escape');
    assert.strictEqual(p.$('catSheet').hidden, true, 'Escape anywhere else closes the sheet');
    p.close();
  });

  await test('remember size: kept per device type after Save and used next time the panel opens', async () => {
    const p = await opened({ note: noteWith('Milk\n') });
    await drag(p, -220);
    const h = p.host.lastSize();
    p.click('catBtn'); p.click('sizeRemember'); p.click('catDone'); p.click('saveBtn');
    const stored = plain(p.host.componentData);
    assert.strictEqual(stored.settings.height.d, h);
    p.close();
    const q = await opened({ componentData: stored, note: noteWith('Milk\n') });
    assert.strictEqual(q.host.lastSize(), h);
    q.click('catBtn'); q.click('sizeReset'); q.click('catDone');
    assert.notStrictEqual(q.host.lastSize(), h);
    q.close();
  });

  // ---------------------------------------------------------------- the copy
  await test('make sorted copy: title "Sorted <name> <timestamp>", download as .md with that name', async () => {
    const p = await opened({ note: superNote('nested-check', 'Groceries: week 50') });
    p.click('sortBtn');
    assert.match(p.$('titleInput').value, /^Sorted Groceries: week 50 \d{4}-\d{2}-\d{2} \d{2}\.\d{2}$/);
    p.click('downloadBtn'); await sleep(5);
    assert.match(p.captured.downloads[0].name, /^Sorted Groceries- week 50 \d{4}-\d{2}-\d{2} \d{2}\.\d{2}\.md$/);
    const body = await p.readBlob(p.captured.downloads[0].blob);
    assert.ok(body.startsWith('## Fruit & vegetables\n- [ ] Basil\n\n## Dairy & eggs\n- [x] Cheese\n'), body);
    p.$('titleInput').value = '   '; p.click('copyTitleBtn');
    assert.match(p.captured.copies[0]['text/plain'], /^Sorted Groceries: week 50 /, 'an empty title falls back to the default');
    p.close();
  });

  await test('copy fallback: when the browser refuses, the Markdown is shown for manual copying', async () => {
    const p = await opened({ note: noteWith('- [ ] Milk\n') });
    p.captured.clipboardOk = false;
    p.click('sortBtn'); p.click('copyBtn'); await sleep(10);
    assert.strictEqual(p.$('manual').hidden, false);
    assert.ok(p.$('manualText').value.includes('## Dairy & eggs\n- [ ] Milk'));
    p.close();
  });

  await test('Swedish device: Swedish UI, "Sorterad" title, Swedish headings', async () => {
    const p = await opened({ navLang: 'sv-SE', note: noteWith('- [ ] Mjölk\n- [x] Bananer\n', 'Veckohandling') });
    assert.strictEqual(p.text('sortBtn'), 'Skapa sorterad kopia'); assert.strictEqual(p.text('noteMeta'), 'Textanteckning · 2 varor');
    p.click('sortBtn'); p.click('copyBtn'); await sleep(5);
    assert.match(p.$('titleInput').value, /^Sorterad Veckohandling /);
    assert.ok(p.captured.copies[0]['text/plain'].startsWith('## Frukt & grönt\n- [x] Bananer\n\n## Mejeri & ägg\n- [ ] Mjölk'));
    p.close();
  });

  await test('options: headings off and A-Z within categories', async () => {
    const p = await opened({ note: noteWith('- [ ] pears\n- [ ] apples\n- [ ] milk\n- [ ] butter\n') });
    p.click('catBtn'); p.change('headsChk', false); p.change('azChk', true); p.click('catDone');
    p.click('sortBtn'); p.click('copyBtn'); await sleep(5);
    assert.strictEqual(p.captured.copies[0]['text/plain'], '- [ ] apples\n- [ ] pears\n- [ ] butter\n- [ ] milk\n');
    p.close();
  });

  // ---------------------------------------------------------------- robustness
  await test('settings from the previous version load as they are, without asking to save', async () => {
    const old = { settings: { v: 2, lang: 'sv', order: ['dairy', 'produce'], headings: true, az: false, custom: { xyzzy: 'pets' }, cats: [{ id: 'u_costco01', name: 'Costco' }] } };
    const p = await opened({ componentData: old, note: noteWith('Mjölk\nBananer\nxyzzy\n') });
    assert.strictEqual(p.$('saveBar').hidden, true);
    p.click('sortBtn');
    assert.deepStrictEqual(p.headings(), ['Mejeri & ägg', 'Frukt & grönt', 'Husdjur']);
    p.close();
  });

  await test('note updates: same note refreshes but keeps your edited title; a new note resets; metadata ignored', async () => {
    const p = await opened({ note: noteWith('- [ ] Milk\n', 'Groceries') });
    p.click('sortBtn'); p.$('titleInput').value = 'Edited title';
    p.host.pushNote(noteWith('- [ ] Milk\n- [ ] Bananas\n', 'Groceries')); await sleep(10);
    assert.strictEqual(p.$('titleInput').value, 'Edited title'); assert.strictEqual(p.d.querySelectorAll('#preview li').length, 2);
    const meta = noteWith('- [ ] Milk\n', 'Groceries'); meta.isMetadataUpdate = true;
    p.host.pushNote(meta); await sleep(10);
    assert.strictEqual(p.d.querySelectorAll('#preview li').length, 2);
    p.host.pushNote(noteWith('Eggs\n', 'Other', {}, 'note-2')); await sleep(10);
    assert.strictEqual(p.$('result').hidden, true); assert.strictEqual(p.text('noteName'), 'Other');
    p.host.pushNote(noteWith('', 'Other', {}, 'note-2')); await sleep(10);
    assert.strictEqual(p.$('sortBtn').disabled, true); assert.strictEqual(p.text('noteMeta'), 'No items found in this note.');
    p.close();
  });

  await test('unsupported notes disable Sort with a clear message', async () => {
    let p = await opened({ note: noteWith('garbage', 'X', { noteType: 'super' }) });
    assert.match(p.text('noteMeta'), /isn’t supported/); assert.strictEqual(p.$('sortBtn').disabled, true); p.close();
    p = await opened({ note: noteWith('{"tasks":[1]}', 'Other plugin data') });
    assert.match(p.text('noteMeta'), /isn’t supported/); p.close();
  });

  await test('THE GUARANTEE: a full session sends no save, create, delete or associate message', async () => {
    const p = await opened({ note: superNote('mixed') });
    p.click('sortBtn'); p.click('copyBtn'); p.click('copyTitleBtn'); p.click('downloadBtn');
    p.click('catBtn'); p.$('newInput').value = 'Costco'; p.click('newAdd');
    p.click('presetNew'); p.$('presetInput').value = 'ICA'; p.click('presetOk'); p.click('catDone');
    p.click('itemsBtn'); p.change(p.d.querySelector('#itemRows select'), 'skip'); p.click('itemDone');
    p.change('autoChk', true); p.click('saveBtn');
    p.host.pushNote(superNote('flat-check')); await sleep(300);
    assert.deepStrictEqual(p.writes(), [], [...new Set(p.host.sent.map(m => m.action))].join(', '));
    assert.deepStrictEqual(p.errors, []);
    p.close();
  });

  await test('standalone ?demo mode works without a host', async () => {
    const p = boot({ query: '?demo', navLang: 'sv-SE' });
    await sleep(30);
    assert.strictEqual(p.$('panel').hidden, false);
    assert.strictEqual(p.text('noteMeta'), 'Textanteckning · 9 varor · 1 känns inte igen');
    p.click('sortBtn'); await sleep(5);
    assert.strictEqual(p.d.querySelectorAll('#preview ul ul').length, 0);
    assert.deepStrictEqual(p.errors, []);
    p.close();
  });

  await test('no host answer after opening: waiting message and "Try the demo"', async () => {
    const p = boot({ note: noteWith('x\n') });
    p.click('openBtn'); await sleep(3700);
    assert.match(p.text('hint'), /Waiting for Standard Notes/);
    assert.strictEqual(p.$('demoBtn').hidden, false);
    p.click('demoBtn'); await sleep(10);
    assert.strictEqual(p.$('sortBtn').disabled, false);
    p.close();
  });

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) console.log('FAIL ui tests');
  process.exit(failed ? 1 : 0);
})();
