/* Grocery Sorter: the Items sheet. Choose the category of any item on the list (including your
   own categories), or skip it. Choices apply to every list and are saved at once. ctx is the
   shared context built in editor.js. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};
  GS.ui = GS.ui || {};

  GS.ui.createItems = function (ctx) {
    var el = ctx.el, t = ctx.t, pendingFocus = null;

    function render() {
      var body = el.itemRows.parentNode, keep = body.scrollTop, seen = {}, rows = [];
      ctx.model.rows.forEach(function (r) { if (r.key && !seen[r.key]) { seen[r.key] = 1; rows.push(r); } });
      if (el.onlyUnknown.checked) rows = rows.filter(function (r) { return !r.known; });
      el.itemRows.textContent = '';
      if (!rows.length) {
        var e = document.createElement('li'); e.className = 'empty'; e.textContent = t('noRows'); el.itemRows.appendChild(e);
        return;
      }
      var cats = GS.categoryList(ctx.S, ctx.lang());
      rows.forEach(function (r) {
        var li = document.createElement('li'), name = document.createElement('span'), sel = document.createElement('select');
        name.className = 'item' + (r.id === 'skip' ? ' skipped' : r.known ? '' : ' unk');
        name.textContent = r.text; name.title = r.text;
        var auto = GS.classify(r.text, { lang: ctx.lang(), cats: ctx.S.cats });   // what the word list alone would decide
        var first = document.createElement('option');
        first.value = ''; first.textContent = auto.known ? t('autoCat', { cat: ctx.nameOf(auto.id) }) : t('autoUnknown');
        sel.appendChild(first);
        cats.forEach(function (c) { var o = document.createElement('option'); o.value = c.id; o.textContent = c.name; sel.appendChild(o); });
        var skip = document.createElement('option'); skip.value = 'skip'; skip.textContent = t('skipItem'); sel.appendChild(skip);
        sel.value = ctx.S.custom[r.key] || '';
        sel.setAttribute('aria-label', r.text); sel.setAttribute('data-key', r.key);
        sel.addEventListener('change', function () {
          var v = sel.value;
          pendingFocus = r.key;
          ctx.edit(function (s) { if (v) s.custom[r.key] = v; else delete s.custom[r.key]; });
        });
        li.appendChild(name); li.appendChild(sel); el.itemRows.appendChild(li);
      });
      body.scrollTop = keep;
      if (pendingFocus !== null) {   // keep working where you were after the list is redrawn
        [].forEach.call(el.itemRows.querySelectorAll('select'), function (s) { if (s.getAttribute('data-key') === pendingFocus) s.focus(); });
        pendingFocus = null;
      }
    }

    el.onlyUnknown.addEventListener('change', render);
    return { render: render };
  };
})(typeof self !== 'undefined' ? self : globalThis);
