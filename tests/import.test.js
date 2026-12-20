// Does the sorted copy become REAL checkboxes in a Super note? Runs Lexical 0.49 (the version
// Standard Notes' Super editor uses) on jsdom and imports what the plugin produces:
//  - the HTML put on the clipboard (Super's paste reads text/html through $generateNodesFromDOM)
//  - the Markdown file (Super's importer uses $convertFromMarkdownString with CHECK_LIST first)
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>');
// Lexical decides at load time whether a DOM exists, so the globals must be in place first.
['window', 'document', 'DOMParser', 'Node', 'Element', 'HTMLElement', 'Text', 'navigator', 'getComputedStyle']
  .forEach(k => { if (!(k in globalThis) || k === 'window' || k === 'document') globalThis[k] = k === 'window' ? dom.window : dom.window[k]; });

const assert = require('assert');
const fs = require('fs');
const G = require('./helpers/load.js')();
const { createHeadlessEditor } = require('@lexical/headless');
const { $getRoot, $createParagraphNode } = require('lexical');
const { $generateNodesFromDOM } = require('@lexical/html');
const { ListNode, ListItemNode } = require('@lexical/list');
const { HeadingNode, QuoteNode } = require('@lexical/rich-text');
const { LinkNode } = require('@lexical/link');
const { $convertFromMarkdownString, CHECK_LIST, ELEMENT_TRANSFORMERS, MULTILINE_ELEMENT_TRANSFORMERS, TEXT_FORMAT_TRANSFORMERS, TEXT_MATCH_TRANSFORMERS } = require('@lexical/markdown');
const SN_TRANSFORMERS = [CHECK_LIST, ...ELEMENT_TRANSFORMERS, ...MULTILINE_ELEMENT_TRANSFORMERS, ...TEXT_FORMAT_TRANSFORMERS, ...TEXT_MATCH_TRANSFORMERS];

let n = 0;
const t = (name, fn) => { try { fn(); n++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + '\n     ' + String(e.stack || e.message).split('\n').slice(0, 6).join('\n     ')); process.exitCode = 1; } };
const editor = () => createHeadlessEditor({ namespace: 'BlocksEditor', nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode, LinkNode], onError: e => { throw e; } });

function fromHtml(html) {
  const ed = editor();
  ed.update(() => {
    const doc = new dom.window.DOMParser().parseFromString(html, 'text/html');
    const nodes = $generateNodesFromDOM(ed, doc), root = $getRoot();
    root.clear();
    nodes.forEach(node => {
      const type = node.getType();
      if (type === 'text' || type === 'link' || type === 'linebreak') { const p = $createParagraphNode(); p.append(node); root.append(p); }
      else root.append(node);
    });
  }, { discrete: true });
  return ed.getEditorState().toJSON();
}
function fromMarkdown(md) {
  const ed = editor();
  ed.update(() => { $convertFromMarkdownString(md, SN_TRANSFORMERS, undefined, true); }, { discrete: true });
  return ed.getEditorState().toJSON();
}
// One line per block: "h2 Dairy", "[x] Milk", "- Butter", "P Salt"; NESTED marks a list inside a list item.
function outline(state) {
  const out = [], text = n => (n.children || []).map(c => c.type === 'text' ? c.text : text(c)).join('');
  state.root.children.forEach(b => {
    if (b.type === 'list') b.children.forEach(li => {
      const nested = (li.children || []).some(c => c.type === 'list');
      out.push((nested ? 'NESTED ' : '') + (b.listType === 'check' ? (li.checked ? '[x] ' : '[ ] ') : '- ') + text(li));
    });
    else if (b.type === 'heading') out.push(b.tag + ' ' + text(b));
    else if (text(b).trim()) out.push('P ' + text(b));
  });
  return out;
}

const S = G.sanitizeSettings(null);
const sortedGroups = items => G.sortItems(items, { lang: 'en', order: G.orderOf(S), custom: {}, cats: [] }).groups;
const nested = G.parseSuper(fs.readFileSync(__dirname + '/fixtures/super-nested-check.json', 'utf8')).items;
const EXPECTED = ['h2 Fruit & vegetables', '[ ] Basil', 'h2 Dairy & eggs', '[x] Cheese', '[ ] Parmesan',
  'h2 Pantry & canned goods', '[ ] Pasta', '[ ] Penne', '[x] Tomato sauce'];

t('clipboard HTML -> Super: real check lists with checked state, headings, no nesting', () => {
  assert.deepStrictEqual(outline(fromHtml(G.renderHtml(sortedGroups(nested), { headings: true }))), EXPECTED);
});
t('downloaded Markdown -> Super importer: the same real checkboxes', () => {
  assert.deepStrictEqual(outline(fromMarkdown(G.renderMarkdown(sortedGroups(nested), { headings: true }))), EXPECTED);
});
t('mixed kinds survive both routes: checkbox, bullet and plain items, headings off', () => {
  const groups = sortedGroups(G.parseText('- [x] Milk\n- Butter\nSalt\n- [ ] Bananas'));
  const want = ['[ ] Bananas', '[x] Milk', '- Butter', 'P Salt'];
  assert.deepStrictEqual(outline(fromHtml(G.renderHtml(groups, { headings: false }))), want);
  assert.deepStrictEqual(outline(fromMarkdown(G.renderMarkdown(groups, { headings: false }))), want);
});
t('special characters come through literally', () => {
  const groups = [{ name: 'Snacks & <sweets>', items: [{ text: 'Ben & Jerry\'s *cookie_dough* <1l>', kind: 'check', checked: true }] }];
  const want = ['h2 Snacks & <sweets>', '[x] Ben & Jerry\'s *cookie_dough* <1l>'];
  assert.deepStrictEqual(outline(fromHtml(G.renderHtml(groups, { headings: true }))), want);
  assert.deepStrictEqual(outline(fromMarkdown(G.renderMarkdown(groups, { headings: true }))), want);
});
console.log(n + ' passed');
