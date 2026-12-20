/* Grocery Sorter: the main panel (note summary, store order, auto-open, sorted copy with
   copy/download). ctx is the shared context built in app.js. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};
  GS.ui = GS.ui || {};

  GS.ui.createPanel = function (ctx) {
    var el = ctx.el, t = ctx.t;

    function renderHeader() {
      var raw = ctx.raw, p = ctx.parsed, m = ctx.model, meta = '';
      if (!raw) el.noteName.textContent = t('stripTitle');
      else {
        el.noteName.textContent = p.title || t('untitled');
        if (p.format === 'unsupported') meta = t('unsupported');
        else if (!p.items.length) meta = t('noItems');
        else {
          var parts = [p.format === 'super' ? t('fmtSuper') : t('fmtText'), ctx.plural(p.items.length, 'nItem', 'nItems')];
          if (m.skipped) parts.push(t('skippedCount', { n: m.skipped }));
          if (m.unknown.length) parts.push(t('unknownCount', { n: m.unknown.length }));
          meta = parts.join(' · ');
        }
      }
      el.noteMeta.textContent = meta;
      el.sortBtn.disabled = !(raw && m.count > 0);
      el.itemsBtn.disabled = !(raw && p.items.length > 0);
    }

    function renderPresetRow() {
      var S = ctx.S;
      el.presetRow.hidden = S.presets.length < 2;
      el.presetMain.textContent = '';
      S.presets.forEach(function (p) {
        var o = document.createElement('option');
        o.value = p.id; o.textContent = ctx.presetLabel(p);
        el.presetMain.appendChild(o);
      });
      el.presetMain.value = S.preset;
    }

    function renderAutoOpen() {
      var id = ctx.raw && ctx.raw.uuid;
      el.autoRow.hidden = !id;
      el.autoChk.checked = GS.isAutoOpen(ctx.S, id);
    }

    function renderPreview() {
      var box = el.preview;
      box.textContent = '';
      ctx.model.groups.forEach(function (g) {
        if (ctx.S.headings) { var h = document.createElement('h3'); h.textContent = g.name; box.appendChild(h); }
        var ul = document.createElement('ul');
        g.items.forEach(function (it) {
          var li = document.createElement('li'), mark = document.createElement('span'), txt = document.createElement('span');
          mark.className = it.kind === 'check' ? 'box' + (it.checked ? ' on' : '') : it.kind === 'bullet' ? 'dot' : 'gap';
          txt.className = 't'; txt.textContent = it.text;
          if (it.kind === 'check' && it.checked) li.className = 'done';
          li.appendChild(mark); li.appendChild(txt); ul.appendChild(li);
        });
        box.appendChild(ul);
      });
    }

    function hideResult() { ctx.result = null; el.result.hidden = true; el.manual.hidden = true; }

    function render() {
      renderHeader();
      renderPresetRow();
      renderAutoOpen();
      if (ctx.result && ctx.model.count === 0) hideResult();
      if (ctx.result) renderPreview();
    }

    function makeCopy() {
      if (el.sortBtn.disabled) return;
      ctx.result = { when: new Date() };
      el.titleInput.value = GS.sortedTitle(ctx.parsed.title, ctx.result.when, ctx.lang());
      el.result.hidden = false; el.manual.hidden = true;
      ctx.setHint('');
      renderPreview();
      ctx.fit();
    }

    function manualCopy(text) {
      el.manual.hidden = false; el.manualText.value = text;
      el.manualText.focus(); el.manualText.select();
      ctx.setHint(t('copyFailed')); ctx.fit();
    }
    function copyList() {
      var groups = ctx.model.groups, opts = { headings: ctx.S.headings }, text = GS.renderMarkdown(groups, opts);
      el.manual.hidden = true;
      GS.clip.copyOut(GS.renderHtml(groups, opts), text, function () { ctx.setHint(t('copiedList')); }, function () { manualCopy(text); });
    }
    function copyTitle() {
      var title = el.titleInput.value.trim() || GS.sortedTitle(ctx.parsed.title, (ctx.result && ctx.result.when) || new Date(), ctx.lang());
      el.titleInput.value = title;
      GS.clip.copyOut(null, title, function () { ctx.setHint(t('copiedTitle')); }, function () { manualCopy(title); });
    }
    function download() {
      var name = GS.fileName(el.titleInput.value || GS.sortedTitle(ctx.parsed.title, new Date(), ctx.lang()));
      GS.clip.downloadText(name, GS.renderMarkdown(ctx.model.groups, { headings: ctx.S.headings }));
      ctx.setHint(t('downloaded', { name: name }));
    }

    el.sortBtn.addEventListener('click', makeCopy);
    el.copyBtn.addEventListener('click', copyList);
    el.copyTitleBtn.addEventListener('click', copyTitle);
    el.downloadBtn.addEventListener('click', download);
    // Picking a store order is session state: it is not saved by itself, so it never reloads the toolbar.
    el.presetMain.addEventListener('change', function () { ctx.update(GS.setActivePreset(ctx.S, el.presetMain.value)); });
    // The first note set to open automatically also makes the other notes hide the plugin: say so.
    el.autoChk.addEventListener('change', function () {
      if (!ctx.raw) return;
      var hidBefore = GS.hidesOtherNotes(JSON.parse(ctx.savedJson));
      ctx.update(GS.setAutoOpen(ctx.S, ctx.raw.uuid, el.autoChk.checked));
      if (!hidBefore && GS.hidesOtherNotes(ctx.S)) ctx.setHint(t('autoHint'));
    });

    return { render: render, hideResult: hideResult, makeCopy: makeCopy };
  };
})(typeof self !== 'undefined' ? self : globalThis);
