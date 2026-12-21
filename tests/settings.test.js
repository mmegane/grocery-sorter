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
  assert.strictEqual(s.view, 'aisle'); assert.strictEqual(s.height, undefined);
});
t('garbage in, valid settings out', () => {
  [null, undefined, 'x', 5, [], { order: 'no', cats: 'no', custom: 7, presets: 'no', height: 'tall', view: 'grid' }].forEach(raw => {
    const s = G.sanitizeSettings(raw);
    assert.deepStrictEqual(ids(s), G.DEFAULT_ORDER); assert.deepStrictEqual(s.cats, []); assert.deepStrictEqual(s.custom, {});
    assert.strictEqual(s.presets.length, 1); assert.strictEqual(s.view, 'aisle');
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
t('view: "aisle" (grouped by store order) unless "written"', () => {
  assert.strictEqual(G.sanitizeSettings({ view: 'written' }).view, 'written');
  ['list', 1, null, true].forEach(v => assert.strictEqual(G.sanitizeSettings({ view: v }).view, 'aisle'));
});
t('settings saved by the toolbar version (2.x) import cleanly: its own fields are dropped', () => {
  const old = { v: 3, lang: 'sv', headings: false, az: true, splitCommas: true, custom: { 'havremjölk': 'dairy' },
    cats: [{ id: 'u_garden01', name: 'Trädgård' }], presets: [{ id: 'p_default', name: '', order: ['dairy'] }, { id: 'p_lidl0001', name: 'Lidl', order: ['u_garden01'] }],
    preset: 'p_lidl0001', autoOpen: ['3f2a8c1e-77b0-4c1d-9f43-1a2b3c4d5e6f'], others: 'show', height: { d: 600, m: 0 } };
  const s = G.sanitizeSettings(old);
  assert.strictEqual(s.autoOpen, undefined); assert.strictEqual(s.others, undefined); assert.strictEqual(s.height, undefined);
  assert.strictEqual(s.preset, 'p_lidl0001'); assert.strictEqual(s.cats[0].name, 'Trädgård'); assert.strictEqual(s.custom['havremjölk'], 'dairy');
  assert.strictEqual(s.presets[1].order[0], 'u_garden01'); assert.ok(s.splitCommas && s.az && !s.headings && s.lang === 'sv');
});
console.log(n + ' passed');
