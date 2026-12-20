// Generates tests/fixtures/super-*.json: real Super-note documents (serialized Lexical editor
// states) built with the same Lexical version Standard Notes' Super editor uses (0.49).
// Usage: npm run fixtures
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHeadlessEditor } from '@lexical/headless';
import { $getRoot, $createParagraphNode, $createTextNode, $createLineBreakNode } from 'lexical';
import { HeadingNode, QuoteNode, $createHeadingNode } from '@lexical/rich-text';
import { ListNode, ListItemNode, $createListNode, $createListItemNode } from '@lexical/list';
import { LinkNode, $createLinkNode } from '@lexical/link';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tests', 'fixtures');

// spec: blocks of { t: 'h', text } | { t: 'p', text | lines[] } | { t: 'list', type: 'check'|'bullet'|'number', items[] }
// list items: { text, checked?, indent?, bold?, link? }; `lines` are joined by soft line breaks (Shift+Enter).
function build(spec) {
  const editor = createHeadlessEditor({ namespace: 'BlocksEditor', nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode, LinkNode], onError: e => { throw e; } });
  editor.update(() => {
    const root = $getRoot();
    root.clear();
    for (const b of spec) {
      if (b.t === 'h') {
        const h = $createHeadingNode(b.tag || 'h2'); h.append($createTextNode(b.text)); root.append(h);
      } else if (b.t === 'p') {
        const p = $createParagraphNode();
        if (b.lines) b.lines.forEach((l, i) => { if (i) p.append($createLineBreakNode()); p.append($createTextNode(l)); });
        else if (b.text) { const tn = $createTextNode(b.text); if (b.bold) tn.toggleFormat('bold'); p.append(tn); }
        root.append(p);
      } else if (b.t === 'list') {
        const list = $createListNode(b.type);
        root.append(list);
        for (const it of b.items) {
          const li = $createListItemNode(b.type === 'check' ? !!it.checked : undefined);
          if (it.link) { const a = $createLinkNode('https://example.com'); a.append($createTextNode(it.text)); li.append(a); }
          else { const tn = $createTextNode(it.text); if (it.bold) tn.toggleFormat('bold'); li.append(tn); }
          list.append(li);
          if (it.indent) li.setIndent(it.indent);   // Lexical turns this into a nested list, like Tab in Super
        }
      }
    }
  }, { discrete: true });
  return JSON.stringify(editor.getEditorState().toJSON());
}

const FIXTURES = {
  'flat-check': [{ t: 'h', text: 'Groceries' }, { t: 'list', type: 'check', items: [{ text: 'Milk' }, { text: 'Eggs', checked: true }, { text: 'Bananas' }] }],
  'nested-check': [{ t: 'list', type: 'check', items: [{ text: 'Pasta' }, { text: 'Penne', indent: 1 }, { text: 'Tomato sauce', indent: 1, checked: true }, { text: 'Basil', indent: 2 }, { text: 'Cheese', checked: true }, { text: 'Parmesan', indent: 1 }] }],
  'mixed': [{ t: 'h', text: 'Fridge' }, { t: 'list', type: 'bullet', items: [{ text: 'Butter' }, { text: 'Yoghurt', indent: 1 }] }, { t: 'p', text: 'A note in between' }, { t: 'list', type: 'number', items: [{ text: 'Step one' }, { text: 'Step two' }] }, { t: 'list', type: 'check', items: [{ text: 'Soap', checked: true }] }],
  'paragraphs-only': [{ t: 'p', text: 'Milk' }, { t: 'p', text: 'Bananas' }, { t: 'p', text: '' }, { t: 'p', text: 'Toothpaste' }],
  'formatting': [{ t: 'list', type: 'check', items: [{ text: 'Bold milk', bold: true }, { text: 'Linked cheese', link: true }] }],
  'empty': [{ t: 'p', text: '' }],
  // items that are not checkboxes, mixed with checkboxes; the first paragraph repeats the title
  'mixed-blocks': [{ t: 'h', text: 'Groceries' }, { t: 'p', text: 'Groceries' },
    { t: 'list', type: 'check', items: [{ text: 'Milk' }, { text: 'Eggs', checked: true }] },
    { t: 'p', text: 'Bread' }, { t: 'p', text: 'Butter' }, { t: 'p', lines: ['Soap', 'Shampoo'] }, { t: 'p', text: '' },
    { t: 'h', text: 'Notes' }, { t: 'p', text: 'Call mom' }],
  'paragraph-lines': [{ t: 'p', lines: ['Milk', 'Eggs', 'Bananas'] }],
  'comma-paragraph': [{ t: 'p', text: 'Milk, eggs, bread (organic, 2 packs); 1,5 l juice' }],
};

fs.mkdirSync(OUT, { recursive: true });
for (const [name, spec] of Object.entries(FIXTURES)) {
  const json = build(spec);
  fs.writeFileSync(path.join(OUT, 'super-' + name + '.json'), json);
  console.log(('super-' + name + '.json').padEnd(30), json.length + ' bytes');
}
