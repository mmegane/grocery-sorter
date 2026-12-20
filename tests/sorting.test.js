// Sorting, skipping, writing the copy (Markdown/HTML), titles and file names, plus a fuzz test.
const G = require('./helpers/load.js')();
const fs = require('fs');
const assert = require('assert');
let n = 0;
const t = (name, fn) => { try { fn(); n++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + e.message.split('\n').join('\n     ')); process.exitCode = 1; } };
const fx = name => fs.readFileSync(__dirname + '/fixtures/super-' + name + '.json', 'utf8');
const brief = items => items.map(i => (i.kind === 'check' ? (i.checked ? '[x] ' : '[ ] ') : i.kind === 'bullet' ? '- ' : '') + i.text);
const S0 = () => G.sanitizeSettings(null);
const opts = (S, lang) => ({ lang: lang || 'en', order: G.orderOf(S), az: S.az, custom: S.custom, cats: S.cats });

// ---------------------------------------------------------------- sorting
t('sortItems: groups follow the order; checked state and kind travel with the item', () => {
  const r = G.sortItems(G.parseText('- [x] Mjölk\n- [ ] Bananer\n- [ ] Toalettpapper\n- [x] Ägg\n- [ ] Tandkräm'), opts(S0(), 'sv'));
  assert.deepStrictEqual(r.groups.map(g => g.name), ['Frukt & grönt', 'Mejeri & ägg', 'Hushåll & städ', 'Hygien & barn']);
  assert.deepStrictEqual(brief(r.groups[1].items), ['[x] Mjölk', '[x] Ägg']);
  assert.strictEqual(r.count, 5); assert.strictEqual(r.skipped, 0); assert.deepStrictEqual(r.unknown, []);
});
t('sortItems: items WITHOUT checkboxes sort exactly like checkbox items and stay plain', () => {
  const r = G.sortItems(G.parseText('Milk\nBananas\nToilet paper\nEggs'), opts(S0()));
  assert.deepStrictEqual(r.groups.map(g => g.name + ': ' + brief(g.items).join(',')),
    ['Fruit & vegetables: Bananas', 'Dairy & eggs: Milk,Eggs', 'Household & cleaning: Toilet paper']);
  assert.ok(r.groups.every(g => g.items.every(i => i.kind === 'plain')));
});
t('sortItems: nested children are sorted as independent items (indentation is gone)', () => {
  const r = G.sortItems(G.parseSuper(fx('nested-check')).items, opts(S0()));
  assert.deepStrictEqual(r.groups.map(g => g.name + ': ' + g.items.map(i => i.text).join(', ')),
    ['Fruit & vegetables: Basil', 'Dairy & eggs: Cheese, Parmesan', 'Pantry & canned goods: Pasta, Penne, Tomato sauce']);
});
t('sortItems: custom order, A-Z with Swedish collation (å ä ö last), unknown items deduplicated', () => {
  let S = S0(); S = G.setOrder(S, G.orderOf(S).slice().reverse()); S.az = true;
  const r = G.sortItems(G.parseText('Zucchini\nÖrter\nAvokado\nÄpplen\nÅkerbär\nBlommor\nblommor 2 st'), opts(S, 'sv'));
  assert.strictEqual(r.groups[0].name, 'Övrigt');
  assert.deepStrictEqual(r.groups.find(g => g.id === 'produce').items.map(i => i.text), ['Avokado', 'Zucchini', 'Äpplen', 'Örter']);
  assert.strictEqual(r.unknown.length, 2);
});
t('sortItems: rows mirror the input order (used by the Items list)', () => {
  const r = G.sortItems(G.parseText('Milk\nxyzzy\nBananas'), opts(S0()));
  assert.deepStrictEqual(r.rows.map(x => [x.text, x.id, x.known]), [['Milk', 'dairy', true], ['xyzzy', 'other', false], ['Bananas', 'produce', true]]);
});
t('sortItems: a category missing from the order never swallows items', () => {
  const r = G.sortItems(G.parseText('Bananas\nMilk'), { lang: 'en', order: ['dairy'], custom: {}, cats: [] });
  assert.strictEqual(r.groups.reduce((a, g) => a + g.items.length, 0), 2);
});
t('skip: items chosen as "skip" are left out of the copy but still listed for review', () => {
  const S = S0(); S.custom['call mom'] = 'skip';
  const r = G.sortItems(G.parseText('Milk\nCall mom\nBananas'), opts(S));
  assert.strictEqual(r.count, 2); assert.strictEqual(r.skipped, 1);
  assert.deepStrictEqual(r.groups.map(g => g.name), ['Fruit & vegetables', 'Dairy & eggs']);
  assert.deepStrictEqual(r.rows.map(x => [x.text, x.id, x.known]), [['Milk', 'dairy', true], ['Call mom', 'skip', true], ['Bananas', 'produce', true]]);
  assert.deepStrictEqual(r.unknown, [], 'a skipped item is not "unrecognised"');
  assert.ok(!G.renderMarkdown(r.groups, {}).includes('Call mom'));
});
t('custom categories: items can be assigned; deleting the category falls back to the word list', () => {
  let S = G.addCategory(S0(), 'Costco', () => 'u_costco01').settings;
  S.custom['toilet paper'] = 'u_costco01'; S.custom['milk'] = 'u_costco01';
  let r = G.sortItems(G.parseText('- [ ] Toilet paper\n- [x] Milk\nBananas'), opts(S));
  assert.deepStrictEqual(r.groups.map(g => g.name), ['Fruit & vegetables', 'Costco']);
  assert.deepStrictEqual(brief(r.groups[1].items), ['[ ] Toilet paper', '[x] Milk']);
  assert.ok(G.renderMarkdown(r.groups, {}).includes('## Costco\n- [ ] Toilet paper\n- [x] Milk'));
  r = G.sortItems(G.parseText('Toilet paper\nMilk'), opts(G.sanitizeSettings(G.deleteCategory(S, 'u_costco01').settings)));
  assert.deepStrictEqual(r.groups.map(g => g.name), ['Dairy & eggs', 'Household & cleaning']);
  r = G.sortItems(G.parseText('Milk'), { lang: 'en', order: G.DEFAULT_ORDER, custom: { milk: 'u_gone0000' }, cats: [] });
  assert.strictEqual(r.groups[0].name, 'Dairy & eggs', 'a stale choice is ignored, not fatal');
});
t('presets: the same list sorts differently per store order', () => {
  let S = G.addPreset(S0(), 'Willys', () => 'p_willys01').settings;
  S = G.setOrder(S, ['household', 'dairy']);
  const items = G.parseText('Milk\nToilet paper\nBananas');
  assert.deepStrictEqual(G.sortItems(items, opts(S)).groups.map(g => g.id), ['household', 'dairy', 'produce']);
  assert.deepStrictEqual(G.sortItems(items, opts(G.setActivePreset(S, G.DEFAULT_PRESET))).groups.map(g => g.id), ['produce', 'dairy', 'household']);
});

// ---------------------------------------------------------------- writing the sorted copy
const sample = () => G.sortItems(G.parseText('- [x] Milk\n- [ ] Bananas\n- Butter\nSalt'), opts(S0())).groups;
t('markdown: headings, checkboxes with state, bullets, plain lines, blank line between groups', () => {
  assert.strictEqual(G.renderMarkdown(sample(), { headings: true }),
`## Fruit & vegetables
- [ ] Bananas

## Dairy & eggs
- [x] Milk
- Butter

## Spices & baking
Salt
`);
});
t('markdown: optional title line, headings off, empty', () => {
  assert.ok(G.renderMarkdown(sample(), { title: 'Sorted Groceries 2026-12-08 14.32', headings: true }).startsWith('# Sorted Groceries 2026-12-08 14.32\n\n## Fruit'));
  assert.strictEqual(G.renderMarkdown(sample(), { headings: false }), '- [ ] Bananas\n- [x] Milk\n- Butter\nSalt\n');
  assert.strictEqual(G.renderMarkdown([], {}), '');
});
t('markdown: only formatting characters are escaped, and our own parser reverses it', () => {
  const groups = [{ name: 'X', items: [{ text: 'a*b_c', kind: 'check', checked: false }, { text: '# hash', kind: 'plain' }, { text: 'Ben & Jerry\'s [org] <2l>', kind: 'bullet' }] }];
  const md = G.renderMarkdown(groups, {});
  assert.strictEqual(md, '## X\n- [ ] a\\*b\\_c\n\\# hash\n- Ben & Jerry\'s [org] <2l>\n');
  assert.deepStrictEqual(brief(G.parseText(md)), ['[ ] a*b_c', '# hash', '- Ben & Jerry\'s [org] <2l>']);
});
t('html: Lexical-style check lists with aria-checked, headings, bullets, paragraphs, escaping', () => {
  assert.strictEqual(G.renderHtml(sample(), { headings: true }),
    '<h2>Fruit &amp; vegetables</h2><ul __lexicallisttype="check"><li role="checkbox" tabindex="-1" aria-checked="false" value="1">Bananas</li></ul>' +
    '<h2>Dairy &amp; eggs</h2><ul __lexicallisttype="check"><li role="checkbox" tabindex="-1" aria-checked="true" value="1">Milk</li></ul><ul><li>Butter</li></ul>' +
    '<h2>Spices &amp; baking</h2><p>Salt</p>');
  assert.ok(G.renderHtml([{ name: 'A<b>', items: [{ text: '"x" & <y>', kind: 'plain' }] }], {}).includes('<h2>A&lt;b&gt;</h2><p>&quot;x&quot; &amp; &lt;y&gt;</p>'));
});
t('html and markdown contain no indentation at all', () => {
  const groups = G.sortItems(G.parseSuper(fx('nested-check')).items, opts(S0())).groups;
  assert.ok(!/^[ \t]+/m.test(G.renderMarkdown(groups, {})));
  const html = G.renderHtml(groups, {});
  assert.strictEqual((html.match(/<ul/g) || []).length, groups.length, 'one flat <ul> per group');
  assert.ok(!/<ul[^>]*>\s*<li[^>]*>\s*<ul/.test(html));
});

// ---------------------------------------------------------------- titles and file names
t('title: "Sorted <name> <timestamp>" in English and Swedish, colon-free timestamp', () => {
  const d = new Date(2026, 11, 8, 14, 5);
  assert.strictEqual(G.stamp(d), '2026-12-08 14.05');
  assert.strictEqual(G.sortedTitle('Groceries', d, 'en'), 'Sorted Groceries 2026-12-08 14.05');
  assert.strictEqual(G.sortedTitle('  Veckans   inköp ', d, 'sv'), 'Sorterad Veckans inköp 2026-12-08 14.05');
  assert.strictEqual(G.sortedTitle('', d, 'en'), 'Sorted Untitled 2026-12-08 14.05');
  assert.strictEqual(G.sortedTitle('', d, 'sv'), 'Sorterad Namnlös 2026-12-08 14.05');
});
t('file name: Windows-safe, keeps the timestamp, strips trailing dots, length-capped', () => {
  assert.strictEqual(G.fileName('Sorted A/B: "C"? 2026-12-08 14.05'), 'Sorted A-B- -C-- 2026-12-08 14.05.md');
  assert.ok(!/[\\/:*?"<>|]/.test(G.fileName('x\\y/z:*?"<>|')));
  assert.strictEqual(G.fileName('Name...  '), 'Name.md');
  assert.ok(G.fileName('x'.repeat(500)).length <= 123);
  assert.strictEqual(G.fileName('///'), '---.md');
});

// ---------------------------------------------------------------- end-to-end invariants
t('pipeline: Super note -> sorted Markdown -> re-read -> sorted again is a fixed point', () => {
  const S = S0();
  const first = G.renderMarkdown(G.sortItems(G.parseNote({ content: { title: 'Groceries', noteType: 'super', text: fx('nested-check') } }).items, opts(S)).groups, { headings: true });
  const again = G.renderMarkdown(G.sortItems(G.parseNote({ content: { text: first } }).items, opts(S)).groups, { headings: true });
  assert.strictEqual(again, first);
});
t('FUZZ: 3000 random notes keep every item exactly once, with kind and checked state', () => {
  const pool = ['Milk', 'Bananas', 'Ägg', 'xyzzy', '2 l mjölk', 'Ben & Jerry\'s', 'a*b_c', '# not a heading', 'under_score', 'tick `tock`', 'Toilet paper', 'Pasta', 'Hundmat', 'Tandkräm', 'ÅÄÖ', 'x1'];
  let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = a => a[Math.floor(rnd() * a.length)];
  for (let i = 0; i < 3000; i++) {
    let S = S0();
    if (rnd() < 0.5) { const r = G.addCategory(S, pick(['Costco', 'Apotek', 'Bulk']) + ' ' + i, () => 'u_f' + (1000 + i)); if (r.ok) S = r.settings; }
    if (rnd() < 0.3) S = G.addPreset(S, 'Store ' + i).settings;
    S = G.setOrder(S, G.orderOf(S).slice().sort(() => rnd() - 0.5)); S.az = rnd() < 0.5;
    const cat = S.cats[0]; if (cat && rnd() < 0.7) S.custom[G.classify(pick(pool)).key] = cat.id;
    const items = []; for (let k = 0, len = Math.floor(rnd() * 20); k < len; k++) { const kind = pick(['check', 'bullet', 'plain']); items.push({ text: pick(pool), kind, checked: kind === 'check' && rnd() < 0.5 }); }
    const r = G.sortItems(items, opts(S, rnd() < 0.5 ? 'sv' : 'en'));
    const flat = r.groups.reduce((a, g) => a.concat(g.items), []);
    const norm = xs => xs.map(x => x.kind + '|' + x.checked + '|' + x.text).sort();
    assert.deepStrictEqual(norm(flat), norm(items), 'items changed');
    const md = G.renderMarkdown(r.groups, { headings: rnd() < 0.7 });
    assert.deepStrictEqual(norm(G.parseText(md)), norm(items.map(x => ({ text: x.text, kind: x.kind, checked: x.kind === 'check' && x.checked }))), 'markdown round trip changed items: ' + JSON.stringify(md));
  }
});
console.log(n + ' passed');
