// Reading notes: plain/Markdown text and real Super (Lexical) documents into flat item lists.
const G = require('./helpers/load.js')();
const fs = require('fs');
const assert = require('assert');
let n = 0;
const t = (name, fn) => { try { fn(); n++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + e.message.split('\n').join('\n     ')); process.exitCode = 1; } };
const fx = name => fs.readFileSync(__dirname + '/fixtures/super-' + name + '.json', 'utf8');
const brief = items => items.map(i => (i.kind === 'check' ? (i.checked ? '[x] ' : '[ ] ') : i.kind === 'bullet' ? '- ' : '') + i.text);

// ---------------------------------------------------------------- plain / Markdown text
t('text: markers, checkbox states and kinds (ASCII and Unicode)', () => {
  const items = G.parseText(['- [ ] a', '- [x] b', '[X] c', '* d', '• e', '1. f', '2) g', '☐ h', '☑ i', '✅ j', '⬜ k', '- [✓] l', 'plain m', '[urgent] n'].join('\n'));
  assert.deepStrictEqual(brief(items), ['[ ] a', '[x] b', '[x] c', '- d', '- e', '- f', '- g', '[ ] h', '[x] i', '[x] j', '[ ] k', '[x] l', 'plain m', '[urgent] n']);
});
t('text: items WITHOUT checkboxes, one per line, with or without blank lines between', () => {
  assert.deepStrictEqual(brief(G.parseText('Milk\nBananas\nToilet paper')), ['Milk', 'Bananas', 'Toilet paper']);
  assert.deepStrictEqual(brief(G.parseText('Milk\n\n\nBananas\r\n\r\nToilet paper\n')), ['Milk', 'Bananas', 'Toilet paper']);
});
t('text: ALL indentation is collapsed (spaces, tabs, deep nesting)', () => {
  const items = G.parseText('- [ ] Pasta\n    - [ ] Penne\n\t\t- [x] Sauce\n        * Basil\n   Cheese\n\u00a0\u00a0- [ ] Nbsp');
  assert.deepStrictEqual(brief(items), ['[ ] Pasta', '[ ] Penne', '[x] Sauce', '- Basil', 'Cheese', '[ ] Nbsp']);
  items.forEach(i => assert.ok(!/^\s/.test(i.text)));
});
t('text: headings, rules, blank lines, empty markers and CRLF are skipped', () => {
  assert.deepStrictEqual(brief(G.parseText('# Groceries\r\n\r\n## Dairy & eggs\r\n- [ ] Milk\r\n---\r\n***\r\n- [ ]\r\n-\r\n☐\r\nEggs\r\n')), ['[ ] Milk', 'Eggs']);
});
t('text: quantities and units stay in the item text; our own Markdown escaping is reversed', () => {
  assert.deepStrictEqual(brief(G.parseText('- [ ] 2 l mjölk\n500 g köttfärs')), ['[ ] 2 l mjölk', '500 g köttfärs']);
  assert.deepStrictEqual(brief(G.parseText('- [ ] a\\*b\\_c\n\\# hash')), ['[ ] a*b_c', '# hash']);
});

// ---------------------------------------------------------------- real Super (Lexical) JSON
t('super: flat check list keeps checked state, heading is dropped', () => {
  assert.deepStrictEqual(brief(G.parseSuper(fx('flat-check')).items), ['[ ] Milk', '[x] Eggs', '[ ] Bananas']);
});
t('super: nested check lists are flattened in document order with their own checked state', () => {
  const items = G.parseSuper(fx('nested-check')).items;
  assert.deepStrictEqual(brief(items), ['[ ] Pasta', '[ ] Penne', '[x] Tomato sauce', '[ ] Basil', '[x] Cheese', '[ ] Parmesan']);
  assert.ok(items.every(i => i.kind === 'check'));
});
t('super: bullet and number lists become bullets; a paragraph between lists is an item too', () => {
  assert.deepStrictEqual(brief(G.parseSuper(fx('mixed')).items), ['- Butter', '- Yoghurt', 'A note in between', '- Step one', '- Step two', '[x] Soap']);
});
t('super: items WITHOUT checkboxes: paragraphs, even mixed with check lists, in document order', () => {
  assert.deepStrictEqual(brief(G.parseSuper(fx('paragraphs-only')).items), ['Milk', 'Bananas', 'Toothpaste']);
  assert.deepStrictEqual(brief(G.parseSuper(fx('mixed-blocks')).items),
    ['Groceries', '[ ] Milk', '[x] Eggs', 'Bread', 'Butter', 'Soap', 'Shampoo', 'Call mom']);
});
t('super: a soft line break (Shift+Enter) inside a paragraph separates items', () => {
  assert.deepStrictEqual(brief(G.parseSuper(fx('paragraph-lines')).items), ['Milk', 'Eggs', 'Bananas']);
});
t('super: bold and linked text inside items is read as plain text', () => {
  assert.deepStrictEqual(brief(G.parseSuper(fx('formatting')).items), ['[ ] Bold milk', '[ ] Linked cheese']);
});
t('super: empty document and invalid JSON', () => {
  assert.deepStrictEqual(G.parseSuper(fx('empty')).items, []);
  assert.strictEqual(G.parseSuper('not json'), null);
  assert.strictEqual(G.parseSuper('{"a":1}'), null);
});
t('super: lists and paragraphs nested inside other containers are still found', () => {
  const doc = { root: { type: 'root', children: [{ type: 'collapsible-container', children: [{ type: 'collapsible-content', children: [
    { type: 'list', listType: 'check', children: [{ type: 'listitem', checked: true, children: [{ type: 'text', text: 'Deep item' }] }] },
    { type: 'paragraph', children: [{ type: 'text', text: 'Deep paragraph' }] }] }] }] } };
  assert.deepStrictEqual(brief(G.parseSuper(JSON.stringify(doc)).items), ['[x] Deep item', 'Deep paragraph']);
});

// ---------------------------------------------------------------- whole notes
t('parseNote: Super note, plain note, empty, unsupported JSON, rich text, titles', () => {
  const sup = G.parseNote({ content: { title: 'Groceries', noteType: 'super', text: fx('nested-check') } });
  assert.strictEqual(sup.format, 'super'); assert.strictEqual(sup.items.length, 6); assert.strictEqual(sup.title, 'Groceries');
  assert.strictEqual(G.parseNote({ content: { title: 'x', text: '- [ ] a\nb' } }).format, 'text');
  assert.strictEqual(G.parseNote({ content: { text: '' } }).format, 'empty');
  assert.strictEqual(G.parseNote({ content: { text: '   \n ' } }).format, 'empty');
  assert.strictEqual(G.parseNote({ content: { noteType: 'super', text: 'garbage' } }).format, 'unsupported');
  assert.strictEqual(G.parseNote({ content: { text: '{"tasks":[1,2]}' } }).format, 'unsupported');
  assert.strictEqual(G.parseNote({}).format, 'empty');
  const rich = G.parseNote({ content: { noteType: 'rich-text', text: '<p>Milk</p><p>Eggs &amp; ham</p><div>Tea</div>' } });
  assert.deepStrictEqual(brief(rich.items), ['Milk', 'Eggs & ham', 'Tea']);
});
t('parseNote: a plain note that merely starts with a checkbox bracket is still text', () => {
  const r = G.parseNote({ content: { text: '[ ] milk\n[x] eggs' } });
  assert.strictEqual(r.format, 'text'); assert.deepStrictEqual(brief(r.items), ['[ ] milk', '[x] eggs']);
});
t('parseNote: a first line repeating the note title is not an item (checkbox items are never dropped)', () => {
  const sup = G.parseNote({ content: { title: 'Groceries', noteType: 'super', text: fx('mixed-blocks') } });
  assert.deepStrictEqual(brief(sup.items), ['[ ] Milk', '[x] Eggs', 'Bread', 'Butter', 'Soap', 'Shampoo', 'Call mom']);
  assert.deepStrictEqual(brief(G.parseNote({ content: { title: 'Inköp', text: 'INKÖP\nMjölk\ninköp' } }).items), ['Mjölk', 'inköp'], 'only the first, accent/case-insensitive');
  assert.deepStrictEqual(brief(G.parseNote({ content: { title: 'Milk', text: '- [ ] Milk\nEggs' } }).items), ['[ ] Milk', 'Eggs']);
});

// ---------------------------------------------------------------- optional comma / semicolon splitting
t('split: off by default, on by option; kind and checked state carry over', () => {
  const note = { content: { title: 'x', noteType: 'super', text: fx('comma-paragraph') } };
  assert.strictEqual(G.parseNote(note).items.length, 1);
  assert.deepStrictEqual(brief(G.parseNote(note, { splitCommas: true }).items), ['Milk', 'eggs', 'bread (organic, 2 packs)', '1,5 l juice']);
  assert.deepStrictEqual(brief(G.parseNote({ content: { text: '- [x] milk, eggs;bread\nplain one, two' } }, { splitCommas: true }).items),
    ['[x] milk', '[x] eggs', '[x] bread', 'plain one', 'two']);
});
t('split: decimal commas, brackets and number-only fragments are left alone', () => {
  assert.deepStrictEqual(G.splitList('1,5 l mjölk, 2,5 kg potatis'), ['1,5 l mjölk', '2,5 kg potatis']);
  assert.deepStrictEqual(G.splitList('Pasta (penne, fusilli), sauce'), ['Pasta (penne, fusilli)', 'sauce']);
  assert.deepStrictEqual(G.splitList('Milk, 2, eggs'), ['Milk', 'eggs']);
  assert.deepStrictEqual(G.splitList('Just one item'), ['Just one item']);
});
console.log(n + ' passed');
