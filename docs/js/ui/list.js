/* Grocery Sorter: the list itself. Draws the items grouped by store order ("By aisle") or as
   written, and handles checking items off and editing them in place. It changes nothing itself:
   it asks the editor through ctx (toggle, change, remove, setCategory), which saves and redraws.
   ctx: { el, t, S, lang(), nameOf(id), model, items, flash, locked(), toggle(i), change(i, text),
          remove(i), setCategory(key, id) } */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};
  GS.ui = GS.ui || {};

  var ICON_CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  GS.ui.createList = function (ctx) {
    var el = ctx.el, t = ctx.t;
    var editing = null;   // { idx, text } while an item is being edited

    function h(tag, cls, text) {
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }

    // What to draw: [{ title?, rows: [{ idx, text, checked, key }] }]
    function sections() {
      var items = ctx.items, rows = ctx.model.rows;
      function rec(i) { return { idx: i, text: items[i].text, checked: items[i].checked, key: rows[i] && rows[i].key }; }
      if (ctx.S.view === 'written') return [{ rows: items.map(function (it, i) { return rec(i); }) }];
      var out = ctx.model.groups.map(function (g) {
        var list = g.items.map(function (r) { return rec(r.idx); });
        // what is still to get first, then what is already in the cart
        list = list.filter(function (r) { return !r.checked; }).concat(list.filter(function (r) { return r.checked; }));
        return { title: g.name, rows: list };
      });
      var skipped = [];
      rows.forEach(function (r, i) { if (r.id === 'skip') skipped.push(rec(i)); });
      if (skipped.length) out.push({ title: t('skipGroup'), rows: skipped, skip: true });
      if (!ctx.S.headings) {   // one list in store order, without headings
        return [{ rows: out.reduce(function (all, s) { return all.concat(s.rows); }, []) }];
      }
      return out;
    }

    function render() {
      var list = el.list, keepScroll = list.scrollTop, focusKey = null, flash = ctx.flash;
      var active = document.activeElement;
      if (active && list.contains(active)) focusKey = active.getAttribute('data-focus');
      ctx.flash = null;
      list.textContent = '';
      if (!ctx.items.length) {
        var empty = h('div', 'empty');
        empty.appendChild(h('p', 'empty-title', t('emptyTitle')));
        empty.appendChild(h('p', 'help', t(ctx.locked() ? 'emptyLocked' : 'emptyHelp')));
        list.appendChild(empty);
        return;
      }
      sections().forEach(function (sec) {
        var box = h('section', 'group' + (sec.skip ? ' skipped' : ''));
        if (sec.title != null) {
          var left = sec.rows.filter(function (r) { return !r.checked; }).length;
          var head = h('h2', 'gh' + (left ? '' : ' done'));
          head.appendChild(h('span', 'gname', sec.title));
          head.appendChild(h('span', 'gcount', left ? String(left) : '✓'));
          box.appendChild(head);
        }
        var ul = h('ul', 'items');
        sec.rows.forEach(function (r) { ul.appendChild(editing && editing.idx === r.idx ? editRow(r) : row(r)); });
        box.appendChild(ul);
        list.appendChild(box);
      });
      list.scrollTop = keepScroll;
      if (focusKey) {
        var again = list.querySelector('[data-focus="' + focusKey + '"]');
        if (again) again.focus();
      }
      var target = editing ? list.querySelector('li.editing') : null;
      if (flash && flash.length) {
        flash.forEach(function (i) {
          var li = list.querySelector('li[data-idx="' + i + '"]');
          if (li) { li.classList.add('flash'); if (!target) target = li; }
        });
      }
      if (target && target.scrollIntoView) target.scrollIntoView({ block: 'nearest' });
    }

    function row(r) {
      var li = h('li', 'it' + (r.checked ? ' checked' : ''));
      li.setAttribute('data-idx', String(r.idx));
      var cb = h('button', 'cb');
      cb.type = 'button';
      cb.setAttribute('role', 'checkbox');
      cb.setAttribute('aria-checked', String(r.checked));
      cb.setAttribute('aria-label', r.text);
      cb.setAttribute('data-focus', 'cb' + r.idx);
      cb.innerHTML = '<span class="box">' + ICON_CHECK + '</span>';
      cb.disabled = ctx.locked();
      cb.addEventListener('click', function () { ctx.toggle(r.idx); });
      var tx = h('button', 'tx', r.text);
      tx.type = 'button';
      tx.title = t('editItem');
      tx.setAttribute('data-focus', 'tx' + r.idx);
      tx.disabled = ctx.locked();
      tx.addEventListener('click', function () { startEdit(r.idx); });
      li.appendChild(cb); li.appendChild(tx);
      return li;
    }

    function editRow(r) {
      var li = h('li', 'it editing'), box = h('div', 'edit');
      li.setAttribute('data-idx', String(r.idx));
      var input = h('input', 'ein');
      input.type = 'text'; input.value = editing.text; input.maxLength = 500;
      input.setAttribute('aria-label', t('itemText'));
      input.setAttribute('data-focus', 'in' + r.idx);
      input.setAttribute('enterkeyhint', 'done'); input.autocomplete = 'off';
      input.addEventListener('input', function () { editing.text = input.value; });
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); commit(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); }
      });
      var sel = h('select', 'ecat');
      sel.setAttribute('aria-label', t('itemCategory'));
      var auto = GS.classify(r.text, { lang: ctx.lang(), cats: ctx.S.cats });   // what the word list alone would decide
      var first = h('option', null, auto.known ? t('autoCat', { cat: ctx.nameOf(auto.id) }) : t('autoUnknown'));
      first.value = '';
      sel.appendChild(first);
      GS.categoryList(ctx.S, ctx.lang()).forEach(function (c) { var o = h('option', null, c.name); o.value = c.id; sel.appendChild(o); });
      var skip = h('option', null, t('skipItem')); skip.value = 'skip'; sel.appendChild(skip);
      sel.value = (r.key && ctx.S.custom[r.key]) || '';
      sel.disabled = !r.key;
      sel.setAttribute('data-focus', 'cat' + r.idx);
      sel.addEventListener('change', function () { if (r.key) ctx.setCategory(r.key, sel.value); });
      var del = h('button', 'btn', t('del')); del.type = 'button';
      del.addEventListener('click', function () { var i = editing.idx; editing = null; ctx.remove(i); });
      var ok = h('button', 'btn primary', t('done')); ok.type = 'button';
      ok.addEventListener('click', function () { commit(); });
      var bar = h('div', 'erow');
      bar.appendChild(sel); bar.appendChild(del); bar.appendChild(ok);
      box.appendChild(input); box.appendChild(bar);
      li.appendChild(box);
      return li;
    }

    function startEdit(idx) {
      if (ctx.locked() || !ctx.items[idx]) return;
      if (editing) {   // finish the other edit first; if that removed an item above, this one moved up
        var prev = editing.idx, n = ctx.items.length;
        commit(true);
        if (ctx.items.length < n && prev < idx) idx--;
        if (!ctx.items[idx]) return;
      }
      editing = { idx: idx, text: ctx.items[idx].text };
      render();
      var input = el.list.querySelector('li.editing .ein');
      if (input) { input.focus(); try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) { /* ignore */ } }
    }
    // An empty text removes the item.
    function commit(quiet) {
      if (!editing) return;
      var e = editing;
      editing = null;
      var text = GS.list.oneLine(e.text), item = ctx.items[e.idx];
      if (!item) { render(); return; }
      if (!text) ctx.remove(e.idx);
      else if (text !== item.text) ctx.change(e.idx, text);
      else render();
      if (!quiet) focusRow(e.idx);
    }
    function cancel() {
      if (!editing) return;
      var idx = editing.idx;
      editing = null;
      render();
      focusRow(idx);
    }
    function focusRow(idx) {
      var b = el.list.querySelector('[data-focus="tx' + idx + '"]');
      if (b) b.focus();
    }

    return {
      render: render,
      isEditing: function () { return !!editing; },
      stopEditing: function () { if (editing) commit(true); },
      cancelEditing: function () { if (editing) { editing = null; render(); } }
    };
  };
})(typeof self !== 'undefined' ? self : globalThis);
