// The settings model: migration, custom categories, store-order presets, auto-open, unsaved changes.
const G = require('./helpers/load.js')();
const assert = require('assert');
let n = 0;
const t = (name, fn) => { try { fn(); n++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + e.message.split('\n').join('\n     ')); process.exitCode = 1; } };
const S0 = () => G.sanitizeSettings(null);
const ids = S => G.orderOf(S).slice();

t('defaults: one unnamed default preset holding the default order', () => {
  const s = S0();
  assert.strictEqual(s.presets.length, 1); assert.strictEqual(s.preset, G.DEFAULT_PRESET); assert.strictEqual(s.presets[0].name, '');
  assert.deepStrictEqual(ids(s), G.DEFAULT_ORDER); assert.strictEqual(s.splitCommas, false);
  assert.deepStrictEqual(s.height, { d: 0, m: 0 }); assert.deepStrictEqual(s.autoOpen, []);
});
t('garbage in, valid settings out', () => {
  [null, undefined, 'x', 5, [], { order: 'no', cats: 'no', custom: 7, presets: 'no', height: 'tall', autoOpen: 'all' }].forEach(raw => {
    const s = G.sanitizeSettings(raw);
    assert.deepStrictEqual(ids(s), G.DEFAULT_ORDER); assert.deepStrictEqual(s.cats, []); assert.deepStrictEqual(s.custom, {});
    assert.strictEqual(s.presets.length, 1); assert.deepStrictEqual(s.autoOpen, []);
  });
});
t('migration: the previous version\'s single `order` becomes the default preset', () => {
  const s = G.sanitizeSettings({ lang: 'sv', order: ['dairy', 'produce'], headings: false, az: true, custom: { xyzzy: 'pets' } });
  assert.deepStrictEqual(ids(s).slice(0, 2), ['dairy', 'produce']); assert.strictEqual(ids(s).length, 16);
  assert.strictEqual(s.lang, 'sv'); assert.strictEqual(s.headings, false); assert.deepStrictEqual(s.custom, { xyzzy: 'pets' });
  assert.strictEqual(s.presets.length, 1);
});
t('custom categories: invalid / duplicate / built-in-named ones are dropped, valid ones sit before "other"', () => {
  const s = G.sanitizeSettings({ cats: [{ id: 'u_abcd1234', name: ' Costco  ' }, { id: 'bad id', name: 'X' }, { id: 'u_abcd1234', name: 'Dup id' },
    { id: 'u_zzzz9999', name: 'costco' }, { id: 'u_qqqq1111', name: 'Dairy & eggs' }, { id: 'u_rrrr2222', name: 'Mejeri & ägg' }, { id: 'u_ssss3333', name: '   ' }, { id: 'u_tttt4444', name: 'Pharmacy' }],
    order: ['u_tttt4444', 'produce'], custom: { a: 'u_abcd1234', b: 'u_ghost123', c: 'dairy', d: 'skip' } });
  assert.deepStrictEqual(s.cats.map(c => c.name), ['Costco', 'Pharmacy']);
  assert.strictEqual(ids(s)[0], 'u_tttt4444'); assert.ok(ids(s).indexOf('u_abcd1234') < ids(s).indexOf('other'));
  assert.strictEqual(ids(s).length, 18); assert.strictEqual(new Set(ids(s)).size, 18);
  assert.deepStrictEqual(s.custom, { a: 'u_abcd1234', c: 'dairy', d: 'skip' }, 'choices pointing at deleted categories vanish, "skip" is kept');
});
t('presets: sanitize keeps valid ones, drops duplicates/unnamed, repairs a missing active preset', () => {
  const s = G.sanitizeSettings({ presets: [
    { id: 'p_default', name: '', order: ['dairy'] }, { id: 'p_willys1', name: 'Willys', order: ['pets', 'produce'] },
    { id: 'p_dup00001', name: 'willys', order: [] }, { id: 'p_noname01', name: '  ', order: [] }, { id: 'bad', name: 'Bad id' }, { id: 'p_willys1', name: 'Same id' }],
    preset: 'p_gone0000' });
  assert.deepStrictEqual(s.presets.map(p => p.name), ['', 'Willys']);
  assert.strictEqual(s.preset, 'p_default');
  assert.deepStrictEqual(s.presets[1].order.slice(0, 2), ['pets', 'produce']); assert.strictEqual(s.presets[1].order.length, 16);
  assert.strictEqual(G.sanitizeSettings({ presets: [{ id: 'p_willys1', name: 'Willys' }], preset: 'p_willys1' }).preset, 'p_willys1');
  assert.strictEqual(G.sanitizeSettings({ presets: [{ id: 'p_willys1', name: 'Willys' }] }).presets[0].id, 'p_willys1', 'the default preset may be absent as long as one exists');
});
t('presets: add copies the order in use and activates; rename; duplicate/empty rejected; delete keeps one', () => {
  let S = G.setOrder(S0(), ['dairy', 'produce']);
  let r = G.addPreset(S, '  ICA   Maxi ', () => 'p_icamaxi1'); assert.ok(r.ok); S = r.settings;
  assert.strictEqual(S.preset, 'p_icamaxi1'); assert.strictEqual(G.activePreset(S).name, 'ICA Maxi');
  assert.deepStrictEqual(ids(S).slice(0, 2), ['dairy', 'produce'], 'starts as a copy of the order in use');
  S = G.setOrder(S, ['pets', 'dairy']);
  assert.deepStrictEqual(S.presets[0].order.slice(0, 2), ['dairy', 'produce'], 'editing one preset leaves the others alone');
  assert.strictEqual(G.addPreset(S, 'ica maxi').error, 'duplicate'); assert.strictEqual(G.addPreset(S, '  ').error, 'empty');
  r = G.renamePreset(S, 'p_icamaxi1', 'Willys'); assert.ok(r.ok); assert.strictEqual(G.activePreset(r.settings).name, 'Willys');
  assert.ok(G.renamePreset(S, 'p_icamaxi1', 'ICA MAXI').ok, 'renaming to its own name in other case is fine');
  assert.strictEqual(G.renamePreset(S, 'p_nope0000', 'X').error, 'missing');
  assert.ok(G.renamePreset(S, G.DEFAULT_PRESET, 'Home').ok, 'the unnamed default can be named');
  S = G.setActivePreset(S, G.DEFAULT_PRESET); assert.strictEqual(S.preset, G.DEFAULT_PRESET);
  assert.strictEqual(G.setActivePreset(S, 'p_nope0000'), S, 'unknown id: unchanged');
  r = G.deletePreset(G.setActivePreset(S, 'p_icamaxi1'), 'p_icamaxi1'); assert.ok(r.ok);
  assert.strictEqual(r.settings.presets.length, 1); assert.strictEqual(r.settings.preset, G.DEFAULT_PRESET, 'deleting the active one activates another');
  assert.strictEqual(G.deletePreset(r.settings, G.DEFAULT_PRESET).error, 'last');
  assert.strictEqual(S.presets.length, 2, 'inputs are never mutated');
});
t('presets: limit of 30', () => {
  let S = S0();
  for (let i = 0; i < 29; i++) S = G.addPreset(S, 'Store ' + i).settings;
  assert.strictEqual(S.presets.length, 30); assert.strictEqual(G.addPreset(S, 'One too many').error, 'limit');
});
t('presets: resetOrder resets only the preset in use', () => {
  let S = G.addPreset(G.setOrder(S0(), ['pets']), 'Store', () => 'p_store001').settings;
  S = G.setOrder(S, ['dairy']);
  const r = G.resetOrder(S);
  assert.deepStrictEqual(ids(r), G.DEFAULT_ORDER); assert.strictEqual(r.presets[0].order[0], 'pets');
});
t('categories: add / rename / delete apply to EVERY preset and clean up item choices', () => {
  let S = G.addPreset(S0(), 'Willys', () => 'p_willys01').settings;
  let r = G.addCategory(S, '  Costco   bulk  ', () => 'u_costco01'); assert.ok(r.ok); S = r.settings;
  S.presets.forEach(p => assert.strictEqual(p.order.indexOf('u_costco01'), p.order.indexOf('other') - 1));
  assert.strictEqual(S.cats[0].name, 'Costco bulk');
  assert.strictEqual(G.addCategory(S, 'costco BULK').error, 'duplicate');
  assert.strictEqual(G.addCategory(S, 'Dairy & eggs').error, 'duplicate'); assert.strictEqual(G.addCategory(S, 'Mejeri & ägg').error, 'duplicate');
  assert.strictEqual(G.addCategory(S, '   ').error, 'empty');
  assert.strictEqual(G.addCategory(S, 'x'.repeat(100), () => 'u_longname').settings.cats.slice(-1)[0].name.length, 40);
  S.custom.paper = 'u_costco01'; S.custom.milk = 'dairy';
  assert.strictEqual(G.renameCategory(S, 'u_costco01', 'Costco run').settings.cats[0].name, 'Costco run');
  assert.strictEqual(G.renameCategory(S, 'u_costco01', 'Fruit & vegetables').error, 'duplicate');
  assert.strictEqual(G.renameCategory(S, 'u_nope', 'Whatever').error, 'missing');
  assert.ok(G.renameCategory(S, 'u_costco01', 'costco bulk').ok);
  r = G.deleteCategory(S, 'u_costco01');
  assert.deepStrictEqual(r.settings.cats, []); r.settings.presets.forEach(p => assert.ok(p.order.indexOf('u_costco01') < 0));
  assert.deepStrictEqual(r.settings.custom, { milk: 'dairy' });
  assert.deepStrictEqual(G.sanitizeSettings(JSON.parse(JSON.stringify(r.settings))), r.settings, 'result survives a sanitize round trip');
  assert.strictEqual(S.cats.length, 1, 'inputs are never mutated');
});
t('setOrder: always yields every category exactly once', () => {
  const S = G.addCategory(S0(), 'Costco', () => 'u_costco01').settings;
  const o = ids(G.setOrder(S, ['pets', 'nonsense', 'pets', 'dairy']));
  assert.strictEqual(o.length, 17); assert.strictEqual(new Set(o).size, 17); assert.deepStrictEqual(o.slice(0, 2), ['pets', 'dairy']);
});
t('categoryList: names in the requested language, custom names untouched, active preset order', () => {
  let S = G.addCategory(S0(), 'Apotek', () => 'u_apotek01').settings;
  S = G.setOrder(S, ['dairy']);
  const sv = G.categoryList(S, 'sv'), en = G.categoryList(S, 'en');
  assert.strictEqual(sv[0].name, 'Mejeri & ägg'); assert.strictEqual(en[0].name, 'Dairy & eggs');
  assert.deepStrictEqual(sv.find(c => c.id === 'u_apotek01'), { id: 'u_apotek01', name: 'Apotek', builtin: false });
});
t('auto-open: per-note list, idempotent toggles, invalid ids ignored, capped at 500 (oldest dropped)', () => {
  const id = '3f2a8c1e-77b0-4c1d-9f43-1a2b3c4d5e6f';
  let S = G.setAutoOpen(S0(), id, true);
  assert.ok(G.isAutoOpen(S, id)); assert.ok(!G.isAutoOpen(S, 'other-note')); assert.ok(!G.isAutoOpen(S, undefined));
  assert.strictEqual(G.setAutoOpen(S, id, true), S, 'already on: unchanged');
  assert.ok(!G.isAutoOpen(G.setAutoOpen(S, id, false), id));
  assert.strictEqual(G.setAutoOpen(S, 'bad id!', true), S); assert.strictEqual(G.setAutoOpen(S, 42, true), S);
  assert.deepStrictEqual(G.sanitizeSettings({ autoOpen: [id, id, 'ok-1', 'bad id', 7] }).autoOpen, [id, 'ok-1']);
  let big = S0(); for (let i = 0; i < 501; i++) big = G.setAutoOpen(big, 'n' + i, true);
  assert.strictEqual(big.autoOpen.length, 500); assert.ok(!G.isAutoOpen(big, 'n0') && G.isAutoOpen(big, 'n500'));
  assert.strictEqual(S0().autoOpen.length, 0, 'inputs are never mutated');
});
t('other notes: hidden by default once a note opens automatically; "show" kept; anything else means hide', () => {
  assert.strictEqual(S0().others, 'hide');
  assert.strictEqual(G.sanitizeSettings({ others: 'show' }).others, 'show');
  ['all', true, 1, null].forEach(v => assert.strictEqual(G.sanitizeSettings({ others: v }).others, 'hide'));
  assert.ok(!G.hidesOtherNotes(S0()), 'no note chosen yet: every note shows the Open bar');
  const one = G.setAutoOpen(S0(), 'note-1', true);
  assert.ok(G.hidesOtherNotes(one));
  assert.ok(!G.hidesOtherNotes(Object.assign({}, one, { others: 'show' })));
  assert.notStrictEqual(G.definitionsKey(Object.assign({}, one, { others: 'show' })), G.definitionsKey(one), 'a change to save');
});
t('definitionsKey: only definitions count as unsaved changes, not which store order is in use', () => {
  const S = G.addPreset(S0(), 'Willys', () => 'p_willys01').settings;
  const k = G.definitionsKey(S);
  assert.strictEqual(G.definitionsKey(G.setActivePreset(S, G.DEFAULT_PRESET)), k, 'switching the store order is not a change');
  assert.notStrictEqual(G.definitionsKey(G.setOrder(S, ['pets'])), k);
  assert.notStrictEqual(G.definitionsKey(G.addCategory(S, 'Costco').settings), k);
  assert.notStrictEqual(G.definitionsKey(G.setAutoOpen(S, 'note-1', true)), k);
  const c = JSON.parse(JSON.stringify(S)); c.custom.milk = 'dairy'; assert.notStrictEqual(G.definitionsKey(c), k);
  const l = JSON.parse(JSON.stringify(S)); l.lang = 'sv'; assert.notStrictEqual(G.definitionsKey(l), k);
  const h = JSON.parse(JSON.stringify(S)); h.height.d = 600; assert.notStrictEqual(G.definitionsKey(h), k, 'a remembered height is a change');
  assert.strictEqual(G.sanitizeSettings({ height: { d: 600, m: 5 } }).height.m, 0, 'absurd heights are discarded');
  const a = G.setAutoOpen(G.setAutoOpen(S0(), 'b', true), 'a', true), b = G.setAutoOpen(G.setAutoOpen(S0(), 'a', true), 'b', true);
  assert.strictEqual(G.definitionsKey(a), G.definitionsKey(b), 'auto-open order does not matter');
});
console.log(n + ' passed');
