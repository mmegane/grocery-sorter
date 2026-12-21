/* Grocery Sorter: the list a note holds, as the editor keeps it. No DOM access.

   A list is an array of { text, checked }, in the order it was written. In the note it is stored
   as a Markdown checklist, one item per line:
     - [ ] Milk
     - [x] Bananas
   which every Standard Notes editor (and any Markdown app) can show, and which Standard Notes'
   own converter produces when a Super note is switched to this note type. Anything else a note
   may hold (a Super note's JSON, plain lines, bullets, nested lists, headings) is read by
   notes.js; it is rewritten in this form only once the list is changed. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};

  function oneLine(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  // note -> { items: [{text, checked}], format }   (format as notes.js reports it)
  function read(note, opts) {
    var p = GS.parseNote(note, opts);
    return { items: p.items.map(function (it) { return { text: oneLine(it.text), checked: !!it.checked }; }), format: p.format };
  }

  // A backslash is doubled, since notes.js reads "\x" as an escaped "x".
  function serialize(items) {
    return items.map(function (it) {
      return '- [' + (it.checked ? 'x' : ' ') + '] ' + oneLine(it.text).replace(/\\/g, '\\\\');
    }).join('\n') + (items.length ? '\n' : '');
  }

  // What the notes list shows under the title: what is still to buy.
  function preview(items) {
    var left = items.filter(function (it) { return !it.checked; }).map(function (it) { return it.text; });
    var s = left.join(', ');
    return s.length > 160 ? s.slice(0, 157).replace(/[ ,]+[^ ,]*$/, '') + '…' : s;
  }

  // Standard Notes refuses changes to a note with "Prevent editing" on.
  function isLocked(note) {
    var app = note && note.content && note.content.appData && note.content.appData['org.standardnotes.sn'];
    return !!(app && app.locked);
  }

  // Adds new items at the end. Something already on the list isn't added twice: if it was checked
  // off, it is unchecked instead. -> { items, added: [texts], back: [texts], already: [texts] }
  function addItems(items, texts) {
    var out = items.map(function (it) { return { text: it.text, checked: it.checked }; });
    var res = { items: out, added: [], back: [], already: [] };
    texts.map(oneLine).filter(Boolean).forEach(function (text) {
      var key = GS.norm(text), hit = null;
      for (var i = 0; i < out.length; i++) if (GS.norm(out[i].text) === key) { hit = out[i]; break; }
      if (!hit) { out.push({ text: text, checked: false }); res.added.push(text); }
      else if (hit.checked) { hit.checked = false; res.back.push(hit.text); }
      else res.already.push(hit.text);
    });
    return res;
  }

  // What was typed or pasted into the add box: one item per line, Markdown checkboxes, bullets and
  // numbers allowed (they are dropped), commas splitting items when that option is on.
  function textsFrom(input, splitCommas) {
    var items = GS.parseText(input);
    if (splitCommas) items = GS.splitItems(items);
    return items.map(function (it) { return it.text; });
  }

  GS.list = { read: read, serialize: serialize, preview: preview, isLocked: isLocked, addItems: addItems, textsFrom: textsFrom, oneLine: oneLine };
  if (typeof module === 'object' && module.exports) module.exports = GS;
})(typeof self !== 'undefined' ? self : globalThis);
