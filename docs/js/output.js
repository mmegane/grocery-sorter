/* Grocery Sorter: writes the sorted copy (Markdown for files and plain-text notes, Lexical-style
   HTML so that pasting into a Super note creates real checkboxes) and builds titles and file names.
   No DOM access. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};

  // ---------- writing the sorted copy ----------
  function mdEscape(s) { return s.replace(/([\\`*_])/g, '\\$1'); }
  function mdLine(it) {
    var t = mdEscape(it.text);
    if (it.kind === 'check') return '- [' + (it.checked ? 'x' : ' ') + '] ' + t;
    if (it.kind === 'bullet') return '- ' + t;
    return /^(?:[#>+-]|\d+[.)]\s)/.test(t) ? '\\' + t : t;
  }
  // o: { headings:bool, title:string|undefined }
  function renderMarkdown(groups, o) {
    o = o || {};
    var out = [];
    if (o.title) out.push('# ' + mdEscape(o.title), '');
    groups.forEach(function (g) {
      if (o.headings !== false) {
        if (out.length && out[out.length - 1] !== '') out.push('');
        out.push('## ' + mdEscape(g.name));
      }
      g.items.forEach(function (it) { out.push(mdLine(it)); });
    });
    return out.length ? out.join('\n') + '\n' : '';
  }

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // Markup in the shape Lexical itself exports, so pasting into a Super note creates real checkboxes.
  function renderHtml(groups, o) {
    o = o || {};
    var out = [];
    if (o.title) out.push('<h1>' + esc(o.title) + '</h1>');
    groups.forEach(function (g) {
      if (o.headings !== false) out.push('<h2>' + esc(g.name) + '</h2>');
      var i = 0;
      while (i < g.items.length) {
        var kind = g.items[i].kind, run = [];
        while (i < g.items.length && g.items[i].kind === kind) run.push(g.items[i++]);
        if (kind === 'check') {
          out.push('<ul __lexicallisttype="check">' + run.map(function (it, n) {
            return '<li role="checkbox" tabindex="-1" aria-checked="' + (it.checked ? 'true' : 'false') + '" value="' + (n + 1) + '">' + esc(it.text) + '</li>';
          }).join('') + '</ul>');
        } else if (kind === 'bullet') {
          out.push('<ul>' + run.map(function (it) { return '<li>' + esc(it.text) + '</li>'; }).join('') + '</ul>');
        } else {
          run.forEach(function (it) { out.push('<p>' + esc(it.text) + '</p>'); });
        }
      }
    });
    return out.join('');
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // 2026-12-08 14.32 : no colon, so the same text works as a file name on Windows
  function stamp(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + '.' + pad(d.getMinutes());
  }
  function sortedTitle(title, d, lang) {
    var base = String(title || '').replace(/\s+/g, ' ').trim() || (lang === 'sv' ? 'Namnlös' : 'Untitled');
    return (lang === 'sv' ? 'Sorterad ' : 'Sorted ') + base + ' ' + stamp(d);
  }
  function fileName(title) {
    var base = String(title).replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '');
    return (base.slice(0, 120).replace(/[. ]+$/, '') || 'Sorted list') + '.md';
  }

  GS.renderMarkdown = renderMarkdown; GS.renderHtml = renderHtml;
  GS.stamp = stamp; GS.sortedTitle = sortedTitle; GS.fileName = fileName;
  if (typeof module === 'object' && module.exports) module.exports = GS;
})(typeof self !== 'undefined' ? self : globalThis);
