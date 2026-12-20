/* Grocery Sorter: reads a Standard Notes note into a flat list of items. No DOM access.

   An item is { text, kind: 'check' | 'bullet' | 'plain', checked }.
   Items do not have to be checkboxes: in a text note every line is an item, in a Super note every
   list item and every paragraph is one (a soft line break inside a paragraph separates items too).
   Indentation and nesting are deliberately dropped: every item becomes a top-level item. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};
  var norm = GS.norm;

  var HEADING_ANY = /^\s*#{1,6}\s+\S/;
  var HRULE = /^\s*([-*_])(?:\s*\1){2,}\s*$/;
  var LINE = /^[ \t\u00a0]*(?:([-*+•·▪◦])(?:[ \t]+|$)|(\d{1,3}[.)])(?:[ \t]+|$))?(?:(\[[ xX✓✔]?\]|[☐☑☒✓✔✅⬜])[ \t]*)?(.*)$/;
  var CHECKED = /[xX✓✔☑☒✅]/;
  var HAS_LETTER = /[A-Za-z\u00C0-\u024F]/;

  function collapse(s) { return String(s).replace(/\s+/g, ' ').trim(); }

  // ---------- plain / Markdown text ----------
  function parseText(text) {
    var items = [];
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      if (!raw.trim() || HEADING_ANY.test(raw) || HRULE.test(raw)) return;
      var m = LINE.exec(raw), body = (m[4] || '').trim().replace(/\\([\\`*_#>+-])/g, '$1');   // undo our own Markdown escaping
      if (!body) return;
      items.push({ text: body, kind: m[3] ? 'check' : (m[1] || m[2]) ? 'bullet' : 'plain', checked: !!m[3] && CHECKED.test(m[3]) });
    });
    return items;
  }

  // ---------- Super notes (serialized Lexical editor state) ----------
  function textOf(node) {
    var out = '';
    (function walk(n) {
      if (!n) return;
      if (n.type === 'text') out += n.text || '';
      else if (n.type === 'tab' || n.type === 'linebreak') out += ' ';
      else if (Array.isArray(n.children)) n.children.forEach(walk);
    })(node);
    return collapse(out);
  }

  // A paragraph may hold several items separated by soft line breaks (Shift+Enter).
  function paragraphSegments(paragraph) {
    var out = [], cur = [];
    (paragraph.children || []).forEach(function (c) {
      if (c && c.type === 'linebreak') { out.push(cur); cur = []; } else cur.push(c);
    });
    out.push(cur);
    return out.map(function (nodes) { return textOf({ children: nodes }); }).filter(Boolean);
  }

  // Check lists are `list` nodes (listType 'check') whose `listitem` children carry `checked`.
  // Nesting is a wrapper `listitem` that contains a nested `list`; nested items are flattened.
  function parseSuper(str) {
    var doc;
    try { doc = JSON.parse(str); } catch (e) { return null; }
    if (!doc || !doc.root || !Array.isArray(doc.root.children)) return null;
    var items = [];
    function walkList(list) {
      var kind = list.listType === 'check' ? 'check' : 'bullet';
      (list.children || []).forEach(function (li) {
        if (!li) return;
        if (li.type === 'list') { walkList(li); return; }
        if (li.type !== 'listitem') return;
        var own = [], nested = [];
        (li.children || []).forEach(function (c) { (c && c.type === 'list' ? nested : own).push(c); });
        var text = textOf({ children: own });
        if (text) items.push({ text: text, kind: kind, checked: kind === 'check' && !!li.checked });
        nested.forEach(walkList);
      });
    }
    (function walk(nodes) {
      nodes.forEach(function (n) {
        if (!n || typeof n !== 'object') return;
        if (n.type === 'list') walkList(n);
        else if (n.type === 'paragraph') paragraphSegments(n).forEach(function (t) { items.push({ text: t, kind: 'plain', checked: false }); });
        else if (n.type !== 'heading' && Array.isArray(n.children)) walk(n.children);
      });
    })(doc.root.children);
    return { items: items };
  }

  function htmlToText(html) {
    return String(html)
      .replace(/<\s*(?:br|\/p|\/div|\/li|\/h[1-6])\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  }

  // ---------- optional rules ----------
  // "milk, eggs; bread" -> three items. A comma between two digits (1,5 l) and anything in brackets is kept.
  function splitList(text) {
    var out = [], cur = '', depth = 0, i, ch;
    for (i = 0; i < text.length; i++) {
      ch = text.charAt(i);
      if (ch === '(' || ch === '[') depth++;
      else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
      var between = /\d/.test(text.charAt(i - 1)) && /\d/.test(text.charAt(i + 1));
      if (depth === 0 && (ch === ';' || (ch === ',' && !between))) { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur);
    return out.map(collapse).filter(function (p) { return p && HAS_LETTER.test(p); });
  }
  function splitItems(items) {
    var out = [];
    items.forEach(function (it) {
      var parts = splitList(it.text);
      if (parts.length < 2) { out.push(it); return; }
      parts.forEach(function (p) { out.push({ text: p, kind: it.kind, checked: it.checked }); });
    });
    return out;
  }

  // People often repeat the note title as the first line; that is not an item.
  function dropTitleLine(items, title) {
    var key = norm(collapse(title || ''));
    if (!key) return items;
    for (var i = 0; i < items.length; i++) {
      if (items[i].kind === 'plain' && norm(collapse(items[i].text)) === key) return items.slice(0, i).concat(items.slice(i + 1));
    }
    return items;
  }

  // note: { content: { title, text, noteType } } as delivered by the Standard Notes component relay.
  // opts: { splitCommas }  ->  { items, format: 'super' | 'text' | 'empty' | 'unsupported', title }
  function parseNote(note, opts) {
    opts = opts || {};
    var c = (note && note.content) || {};
    var text = typeof c.text === 'string' ? c.text : '';
    var res = { items: [], format: 'empty', title: typeof c.title === 'string' ? c.title : '' };
    var t = text.trim();
    if (!t) return res;
    var items = null;
    if (c.noteType === 'super' || t.charAt(0) === '{') {
      var sup = parseSuper(text);
      if (sup) { items = sup.items; res.format = 'super'; }
      else if (c.noteType === 'super') { res.format = 'unsupported'; return res; }
    }
    if (!items) {
      if (t.charAt(0) === '{' || t.charAt(0) === '[') {
        try { JSON.parse(t); res.format = 'unsupported'; return res; } catch (e) { /* not JSON: ordinary text */ }
      }
      items = parseText(c.noteType === 'rich-text' ? htmlToText(text) : text);
      res.format = 'text';
    }
    items = dropTitleLine(items, res.title);
    res.items = opts.splitCommas ? splitItems(items) : items;
    return res;
  }

  GS.parseText = parseText; GS.parseSuper = parseSuper; GS.parseNote = parseNote;
  GS.splitItems = splitItems; GS.splitList = splitList;
  if (typeof module === 'object' && module.exports) module.exports = GS;
})(typeof self !== 'undefined' ? self : globalThis);
