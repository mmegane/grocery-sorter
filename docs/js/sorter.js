/* Grocery Sorter: groups items into categories in a chosen order. No DOM access. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};

  function collator(lang) {
    try { return new Intl.Collator(lang, { sensitivity: 'base', numeric: true }); }
    catch (e) { return { compare: function (a, b) { return a < b ? -1 : a > b ? 1 : 0; } }; }
  }

  // opts: { lang, order:[ids], az:bool, custom:{key:categoryId|'skip'}, cats:[{id,name}] }
  // -> { groups:[{id,name,items}], rows:[{text,key,id,known}], counts, unknown:[{text,key}], count, skipped }
  //    `count` is the number of items that end up in the copy; items chosen as "skip" are left out.
  function sortItems(items, opts) {
    opts = opts || {};
    var lang = opts.lang === 'sv' ? 'sv' : 'en', cats = opts.cats || [];
    var order = (opts.order || GS.DEFAULT_ORDER).slice();
    var groups = {}, counts = {}, unknown = [], seen = {}, rows = [], skipped = 0, count = 0;
    items.forEach(function (it, idx) {
      var c = GS.classify(it.text, { lang: lang, custom: opts.custom, cats: cats });
      rows.push({ text: it.text, key: c.key, id: c.id, known: c.known });
      if (c.id === 'skip') { skipped++; return; }
      var rec = { text: it.text, kind: it.kind, checked: !!it.checked, idx: idx,
                  sort: c.toks.map(function (t) { return t.r; }).join(' ') || it.text.toLowerCase() };
      (groups[c.id] = groups[c.id] || []).push(rec);
      counts[c.id] = (counts[c.id] || 0) + 1;
      count++;
      if (!c.known && c.key && !seen[c.key]) { seen[c.key] = 1; unknown.push({ text: it.text, key: c.key }); }
    });
    // Safety net: a category missing from the order must never swallow items.
    Object.keys(groups).forEach(function (id) { if (order.indexOf(id) < 0) order.push(id); });
    var coll = collator(lang), out = [];
    order.forEach(function (id) {
      var g = groups[id];
      if (!g) return;
      if (opts.az) g.sort(function (a, b) { return coll.compare(a.sort, b.sort) || a.idx - b.idx; });
      out.push({ id: id, name: GS.catName(id, lang, cats), items: g });
    });
    return { groups: out, rows: rows, counts: counts, unknown: unknown, count: count, skipped: skipped };
  }

  GS.sortItems = sortItems;
  if (typeof module === 'object' && module.exports) module.exports = GS;
})(typeof self !== 'undefined' ? self : globalThis);
