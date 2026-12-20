/* Grocery Sorter: the Categories sheet: store orders (presets), the category list with
   drag-and-drop ordering, your own categories, panel size, and options. ctx is the shared context. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};
  GS.ui = GS.ui || {};

  var ICON_UP = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 14l6-6 6 6"/></svg>';
  var ICON_DOWN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10l6 6 6-6"/></svg>';
  var ICON_EDIT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>';
  var ICON_GRIP = '<svg width="14" height="22" viewBox="0 0 14 22" fill="currentColor" aria-hidden="true"><circle cx="4" cy="5" r="1.6"/><circle cx="10" cy="5" r="1.6"/><circle cx="4" cy="11" r="1.6"/><circle cx="10" cy="11" r="1.6"/><circle cx="4" cy="17" r="1.6"/><circle cx="10" cy="17" r="1.6"/></svg>';

  GS.ui.createCategories = function (ctx) {
    var el = ctx.el, t = ctx.t, editingId = null, presetMode = null, drag = null;

    function errText(code) {
      return code === 'empty' ? t('errEmpty') : code === 'duplicate' ? t('errDuplicate') : code === 'limit' ? t('errLimit') : '';
    }

    // Two-step confirmation without alert()/confirm(), which are blocked in sandboxed frames.
    function armed(btn, label, action) {
      if (btn._armed) {
        clearTimeout(btn._timer); btn._armed = false; btn.classList.remove('warn');
        action(); btn.textContent = label(); return;
      }
      btn._armed = true; btn.classList.add('warn'); btn.textContent = t('confirm');
      btn._timer = setTimeout(function () { btn._armed = false; btn.classList.remove('warn'); btn.textContent = label(); }, 3000);
    }

    // ---------- store orders (presets) ----------
    function renderPresets() {
      var S = ctx.S;
      el.presetSel.textContent = '';
      S.presets.forEach(function (p) {
        var o = document.createElement('option');
        o.value = p.id; o.textContent = ctx.presetLabel(p);
        el.presetSel.appendChild(o);
      });
      el.presetSel.value = S.preset;
      if (!el.presetDelete._armed) el.presetDelete.textContent = t('presetDelete');
      el.presetDelete.disabled = S.presets.length < 2;
    }
    function startPreset(mode) {
      presetMode = mode;
      el.presetCardTitle.textContent = t(mode === 'new' ? 'presetNewTitle' : 'presetRenameTitle');
      el.presetOk.textContent = t(mode === 'new' ? 'presetCreate' : 'save');
      el.presetInput.value = mode === 'rename' ? GS.activePreset(ctx.S).name : '';
      el.presetErr.textContent = '';
      el.presetCard.hidden = false;
      el.presetInput.focus(); el.presetInput.select();
    }
    function stopPreset() { presetMode = null; el.presetCard.hidden = true; el.presetErr.textContent = ''; }
    function okPreset() {
      if (!presetMode) return;
      var r = presetMode === 'new' ? GS.addPreset(ctx.S, el.presetInput.value) : GS.renamePreset(ctx.S, ctx.S.preset, el.presetInput.value);
      if (!r.ok) { el.presetErr.textContent = errText(r.error); return; }
      stopPreset(); ctx.update(r.settings);
    }
    el.presetSel.addEventListener('change', function () { ctx.update(GS.setActivePreset(ctx.S, el.presetSel.value)); });
    el.presetNew.addEventListener('click', function () { startPreset('new'); });
    el.presetRename.addEventListener('click', function () { startPreset('rename'); });
    el.presetOk.addEventListener('click', okPreset);
    el.presetCancel.addEventListener('click', stopPreset);
    el.presetInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); okPreset(); } });
    el.presetDelete.addEventListener('click', function () {
      armed(el.presetDelete, function () { return t('presetDelete'); }, function () { ctx.update(GS.deletePreset(ctx.S, ctx.S.preset).settings); });
    });

    // ---------- category list ----------
    function renderList() {
      var list = el.cats, cats = GS.categoryList(ctx.S, ctx.lang());
      list.textContent = '';
      cats.forEach(function (c, i) {
        var li = document.createElement('li');
        li.setAttribute('data-id', c.id);
        li.innerHTML = '<span class="grip" aria-hidden="true">' + ICON_GRIP + '</span><span class="name"></span><span class="count"></span>' +
          (c.builtin ? '<span class="icon-sp"></span>' : '<button type="button" class="icon edit">' + ICON_EDIT + '</button>') +
          '<button type="button" class="icon up">' + ICON_UP + '</button><button type="button" class="icon down">' + ICON_DOWN + '</button>';
        li.querySelector('.grip').title = t('grip');
        var nm = li.querySelector('.name');
        nm.textContent = c.name; if (!c.builtin) nm.className = 'name mine';
        li.querySelector('.count').textContent = ctx.model.counts[c.id] ? String(ctx.model.counts[c.id]) : '';
        var edit = li.querySelector('.edit');
        if (edit) { edit.setAttribute('aria-label', t('edit') + ': ' + c.name); edit.title = t('edit'); }
        var up = li.querySelector('.up'), down = li.querySelector('.down');
        up.setAttribute('aria-label', t('moveUp') + ': ' + c.name); up.title = t('moveUp');
        down.setAttribute('aria-label', t('moveDown') + ': ' + c.name); down.title = t('moveDown');
        up.disabled = i === 0; down.disabled = i === cats.length - 1;
        list.appendChild(li);
      });
    }

    function move(id, dir) {
      var order = GS.orderOf(ctx.S).slice(), i = order.indexOf(id), j = i + dir;
      if (i < 0 || j < 0 || j >= order.length) return;
      order.splice(i, 1); order.splice(j, 0, id);
      ctx.update(GS.setOrder(ctx.S, order));
      var row = el.cats.querySelector('li[data-id="' + id + '"]');
      var b = row && row.querySelector(dir < 0 ? '.up' : '.down');
      if (b && b.disabled) b = row.querySelector(dir < 0 ? '.down' : '.up');
      if (b) b.focus();
    }
    el.cats.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b || b.disabled) return;
      var id = b.parentNode.getAttribute('data-id');
      if (b.classList.contains('edit')) startEdit(id); else move(id, b.classList.contains('up') ? -1 : 1);
    });

    // Pointer-based drag and drop (mouse, pen, touch). Capture sits on the list, not the row,
    // so moving rows around in the DOM can't drop the capture.
    el.cats.addEventListener('pointerdown', function (e) {
      var g = e.target.closest ? e.target.closest('.grip') : null;
      if (!g || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag = { row: g.parentNode, pid: e.pointerId };
      drag.row.classList.add('dragging');
      try { el.cats.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      e.preventDefault();
    });
    el.cats.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.pid) return;
      var body = el.cats.parentNode, box = body.getBoundingClientRect();
      if (e.clientY < box.top + 40) body.scrollTop -= 14;
      else if (e.clientY > box.bottom - 40) body.scrollTop += 14;
      var hit = document.elementFromPoint(e.clientX, e.clientY);
      var over = hit && hit.closest ? hit.closest('#cats > li') : null;
      if (!over || over === drag.row) return;
      var r = over.getBoundingClientRect();
      el.cats.insertBefore(drag.row, e.clientY > r.top + r.height / 2 ? over.nextSibling : over);
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.pid)) return;
      drag.row.classList.remove('dragging');
      drag = null;
      ctx.update(GS.setOrder(ctx.S, [].map.call(el.cats.children, function (li) { return li.getAttribute('data-id'); })));
    }
    el.cats.addEventListener('pointerup', endDrag);
    el.cats.addEventListener('pointercancel', endDrag);

    // ---------- your own categories ----------
    function addCat() {
      var r = GS.addCategory(ctx.S, el.newInput.value);
      el.newErr.textContent = r.ok ? '' : errText(r.error);
      if (!r.ok) { el.newInput.focus(); return; }
      el.newInput.value = '';
      ctx.update(r.settings);
      var row = el.cats.querySelector('li[data-id="' + r.id + '"]');
      if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
    }
    function startEdit(id) {
      var c = ctx.S.cats.filter(function (x) { return x.id === id; })[0];
      if (!c) return;
      editingId = id;
      el.editInput.value = c.name; el.editErr.textContent = '';
      el.editCard.hidden = false;
      el.editInput.focus(); el.editInput.select();
      if (el.editCard.scrollIntoView) el.editCard.scrollIntoView({ block: 'nearest' });
    }
    function stopEdit() { editingId = null; el.editCard.hidden = true; el.editErr.textContent = ''; }
    function saveEdit() {
      if (!editingId) return;
      var r = GS.renameCategory(ctx.S, editingId, el.editInput.value);
      if (!r.ok) { el.editErr.textContent = errText(r.error); return; }
      stopEdit(); ctx.update(r.settings);
    }
    function deleteEdit() {
      if (!editingId) return;
      var id = editingId;
      stopEdit(); ctx.update(GS.deleteCategory(ctx.S, id).settings);
    }
    el.newAdd.addEventListener('click', addCat);
    el.newInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addCat(); } });
    el.editSave.addEventListener('click', saveEdit);
    el.editCancel.addEventListener('click', stopEdit);
    el.editInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveEdit(); } });
    el.editDelete.addEventListener('click', function () { armed(el.editDelete, function () { return t('del'); }, deleteEdit); });

    // ---------- options ----------
    function syncOptions() {
      var S = ctx.S;
      el.langSel.value = S.lang; el.headsChk.checked = S.headings; el.azChk.checked = S.az; el.splitChk.checked = S.splitCommas;
      el.othersSel.value = S.others;
      if (!el.resetBtn._armed) el.resetBtn.textContent = t('resetOrder');
      if (!el.forgetBtn._armed) el.forgetBtn.textContent = t('forget', { n: Object.keys(S.custom).length });
      if (!el.editDelete._armed) el.editDelete.textContent = t('del');
    }
    el.langSel.addEventListener('change', function () { ctx.edit(function (s) { s.lang = el.langSel.value; }); });
    el.headsChk.addEventListener('change', function () { ctx.edit(function (s) { s.headings = el.headsChk.checked; }); });
    el.azChk.addEventListener('change', function () { ctx.edit(function (s) { s.az = el.azChk.checked; }); });
    el.splitChk.addEventListener('change', function () { ctx.edit(function (s) { s.splitCommas = el.splitChk.checked; }); });
    el.othersSel.addEventListener('change', function () { ctx.edit(function (s) { s.others = el.othersSel.value; }); });
    el.resetBtn.addEventListener('click', function () {
      armed(el.resetBtn, function () { return t('resetOrder'); }, function () { ctx.update(GS.resetOrder(ctx.S)); });
    });
    el.forgetBtn.addEventListener('click', function () {
      armed(el.forgetBtn, function () { return t('forget', { n: Object.keys(ctx.S.custom).length }); }, function () { ctx.edit(function (s) { s.custom = {}; }); });
    });
    el.sizeRemember.addEventListener('click', function () {
      var h = ctx.layout.getUserHeight() || ctx.layout.currentHeight(), key = ctx.layout.formKey();
      ctx.edit(function (s) { s.height[key] = h; });
    });
    el.sizeReset.addEventListener('click', function () {
      var key = ctx.layout.formKey();
      ctx.layout.setUserHeight(0);
      ctx.edit(function (s) { s.height[key] = 0; });
    });

    function render() { renderPresets(); renderList(); syncOptions(); }
    function open() { stopEdit(); stopPreset(); el.newErr.textContent = ''; render(); }
    function close() { stopEdit(); stopPreset(); }
    return { render: render, open: open, close: close };
  };
})(typeof self !== 'undefined' ? self : globalThis);
