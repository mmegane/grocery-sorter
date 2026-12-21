/* Grocery Sorter: the note type (editor). Wiring: builds the shared context, talks to Standard
   Notes through the official ComponentRelay, reads and saves the note, keeps the settings, and
   starts the screens in js/ui/.

   How it treats your note:
   - It shows the note as a list and writes nothing until you change something. Then it saves the
     whole list as a plain Markdown checklist ("- [ ] Milk"), which any Standard Notes editor can
     show (js/listdoc.js).
   - Each change is saved at once, on top of the newest copy of the note Standard Notes has sent.
     (Standard Notes makes a new editor frame for every note it opens, so a save held back for
     later could be lost when you switch notes.)
   - A note with "Prevent editing" on, or content that can't be read as a list, is only shown. */
(function () {
  'use strict';

  var GS = window.GS;
  var LS_KEY = 'grocery-sorter:settings:v3';   // demo only: plugin frames in Standard Notes have no storage
  var TOAST_MS = 4500, UNDO_MS = 8000, WAIT_MS = 4000;

  function $(id) { return document.getElementById(id); }
  var el = {};
  ['app', 'addForm', 'addInput', 'addBtn', 'viewSeg', 'viewAisle', 'viewWritten', 'presetMain', 'count', 'menuBtn',
   'notice', 'noticeText', 'noticeBtn', 'list', 'menu', 'toast', 'toastText', 'toastUndo',
   'catSheet', 'catDone', 'presetSel', 'presetNew', 'presetRename', 'presetDelete', 'presetCard', 'presetCardTitle',
   'presetInput', 'presetErr', 'presetOk', 'presetCancel', 'cats', 'editCard', 'editInput', 'editErr', 'editSave',
   'editCancel', 'editDelete', 'newInput', 'newAdd', 'newErr', 'langSel', 'headsChk', 'azChk', 'splitChk', 'resetBtn',
   'forgetBtn', 'exportBtn', 'importBtn', 'itemSheet', 'itemDone', 'onlyUnknown', 'itemRows',
   'textSheet', 'textTitle', 'textCancel', 'textOk', 'textHelp', 'textArea', 'textErr'].forEach(function (id) { el[id] = $(id); });

  var framed = window.parent !== window;
  var relay = null, demo = false, ready = false, sheet = null, textMode = null, menuOpen = false;
  var waitTimer = 0, waiting = false, toastTimer = 0, undoItems = null;
  var sentTexts = [];   // what this frame saved lately: Standard Notes sends each save back, and those echoes are not news
  var initial = GS.sanitizeSettings(null);
  var ctx = {
    el: el, S: initial, savedJson: JSON.stringify(initial),
    note: null,          // the newest copy of the note, as Standard Notes sent it
    text: '',            // the note's text as it is now (as received, or as last saved here)
    items: [],           // [{ text, checked }] in written order
    format: 'empty',     // what the note held when it was read: 'text' | 'super' | 'empty' | 'unsupported'
    lossy: false,        // saving would drop headings or indentation
    model: GS.sortItems([], {}),
    flash: null          // indices to highlight after the next draw (items just added)
  };

  // ---------- helpers shared with the screens ----------
  ctx.lang = function () {
    if (ctx.S.lang === 'sv' || ctx.S.lang === 'en') return ctx.S.lang;
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    return /^sv/i.test(l) ? 'sv' : 'en';
  };
  ctx.t = function (key, params) { return GS.i18n.t(ctx.lang(), key, params); };
  ctx.nameOf = function (id) { return GS.catName(id, ctx.lang(), ctx.S.cats); };
  ctx.presetLabel = function (p) { return p.name || ctx.t('presetDefault'); };
  ctx.sortOpts = function () {
    var S = ctx.S;
    return { lang: ctx.lang(), order: GS.orderOf(S), az: S.az, custom: S.custom, cats: S.cats };
  };
  // Nothing can be changed without a note to save to, on a locked note, or on content that isn't a list.
  ctx.locked = function () {
    if (demo) return false;
    return !ctx.note || GS.list.isLocked(ctx.note) || ctx.format === 'unsupported';
  };
  var t = ctx.t;

  // ---------- settings (saved at once; Standard Notes keeps them with the plugin and syncs them) ----------
  ctx.update = function (S) {
    var before = ctx.lang(), splitBefore = ctx.S.splitCommas;
    ctx.S = S;
    if (ctx.lang() !== before) applyLang();
    if (S.splitCommas !== splitBefore && ctx.note) readNote();   // how the note's lines become items changed
    ctx.recompute();
    saveSettings();
  };
  ctx.edit = function (fn) {
    var s = JSON.parse(JSON.stringify(ctx.S));
    fn(s);
    ctx.update(GS.sanitizeSettings(s));
  };
  function saveSettings() {
    var json = JSON.stringify(ctx.S);
    if (json === ctx.savedJson) return;
    ctx.savedJson = json;
    if (demo) { try { localStorage.setItem(LS_KEY, json); } catch (e) { /* storage blocked */ } }
    if (relay && ready) { try { relay.setComponentDataValueForKey('settings', ctx.S); } catch (e) { /* host without component data */ } }
  }
  function loadSettings() {
    var stored = null;
    if (relay) { try { stored = relay.getComponentDataValueForKey('settings'); } catch (e) { stored = null; } }
    if (!stored && demo) { try { stored = JSON.parse(localStorage.getItem(LS_KEY)); } catch (e) { stored = null; } }
    ctx.S = GS.sanitizeSettings(stored);
    ctx.savedJson = JSON.stringify(ctx.S);
  }

  // ---------- the note ----------
  function readNote() {
    var c = (ctx.note && ctx.note.content) || {};
    var r = GS.list.read({ content: { text: ctx.text, title: c.title, noteType: c.noteType } }, { splitCommas: ctx.S.splitCommas });
    ctx.items = r.items;
    ctx.format = r.format;
    ctx.lossy = r.format === 'text' && /^(?:\s*#{1,6}\s+\S|\s*([-*_])(?:\s*\1){2,}\s*$|[ \t]+(?:[-*+•]|\d{1,3}[.)])\s)/m.test(ctx.text);
  }

  function onNote(item) {
    if (!item || !item.content) return;
    clearTimeout(waitTimer);
    var fresh = !ctx.note || item.uuid !== ctx.note.uuid;
    ctx.note = item;
    var text = typeof item.content.text === 'string' ? item.content.text : '';
    if (fresh) {
      sentTexts = []; undoItems = null; hideToast();
      ctx.text = text;
      readNote();
    } else if (text !== ctx.text && sentTexts.indexOf(text) < 0) {
      // Changed somewhere else (another device, the note's history, ...). An item being edited
      // could now be a different item, so that edit stops.
      if (list.isEditing()) { list.cancelEditing(); toast(t('remoteChanged')); }
      ctx.text = text;
      readNote();
    }
    // else: the echo of a save from this frame, or only the note's metadata changed (pinned,
    // locked, synced, ...). The list stays as it is; the lock state may have changed.
    ctx.recompute();
  }

  // Every change to the list goes through here. opts: { undo: true, message }
  function commit(items, opts) {
    if (ctx.locked()) return false;
    opts = opts || {};
    var before = ctx.items;
    ctx.items = items;
    saveNote();
    ctx.recompute();
    if (opts.undo) { undoItems = before; toast(opts.message, true); }
    else if (opts.message) toast(opts.message);
    else if (undoItems) { undoItems = null; hideToast(); }
    return true;
  }
  function saveNote() {
    var text = GS.list.serialize(ctx.items), preview = GS.list.preview(ctx.items);
    ctx.text = text;
    ctx.format = ctx.items.length ? 'text' : 'empty';
    ctx.lossy = false;
    sentTexts.push(text);
    if (sentTexts.length > 50) sentTexts.shift();
    if (!relay || !ctx.note || demo) return;
    var note = ctx.note;
    relay.saveItemWithPresave(note, function () {
      note.content.text = text;
      note.content.preview_plain = preview;
      delete note.content.preview_html;
    });
  }

  ctx.toggle = function (i) {
    var items = clone(ctx.items);
    if (!items[i]) return;
    items[i].checked = !items[i].checked;
    commit(items);
  };
  ctx.change = function (i, text) {
    var items = clone(ctx.items);
    if (!items[i]) return;
    items[i].text = text;
    commit(items);
  };
  ctx.remove = function (i) {
    var items = clone(ctx.items);
    if (!items[i]) return;
    var gone = items.splice(i, 1)[0];
    commit(items, { undo: true, message: t('deleted', { item: gone.text }) });
  };
  ctx.setCategory = function (key, id) {
    ctx.edit(function (s) { if (id) s.custom[key] = id; else delete s.custom[key]; });
  };
  function clone(items) { return items.map(function (it) { return { text: it.text, checked: it.checked }; }); }

  function addFromText(raw) {
    var texts = GS.list.textsFrom(raw, ctx.S.splitCommas);
    if (!texts.length || ctx.locked()) return false;
    var r = GS.list.addItems(ctx.items, texts), msg = [];
    function part(list, one, many) {
      if (list.length === 1) msg.push(t(one, { item: list[0] }));
      else if (list.length > 1) msg.push(t(many, { n: list.length }));
    }
    part(r.added, 'added1', 'addedN'); part(r.back, 'back1', 'backN'); part(r.already, 'already1', 'alreadyN');
    // Show where the items went: new ones, ones put back, and ones that were already there.
    var flash = [];
    r.items.forEach(function (it, i) {
      var old = ctx.items[i];
      if (!old || (old.checked && !it.checked) || r.already.indexOf(it.text) >= 0) flash.push(i);
    });
    ctx.flash = flash;
    if (r.added.length || r.back.length) commit(r.items, { message: msg.join(' ') });
    else { ctx.recompute(); toast(msg.join(' ')); }
    return true;
  }

  // ---------- drawing ----------
  ctx.recompute = function () {
    ctx.model = GS.sortItems(ctx.items.map(function (it) { return { text: it.text, kind: 'check', checked: it.checked }; }), ctx.sortOpts());
    list.render();
    renderBar();
    renderNotice();
    if (sheet === 'cats') categories.render();
    if (sheet === 'items') items.render();
  };

  function renderBar() {
    var S = ctx.S, locked = ctx.locked();
    el.addInput.disabled = locked; el.addBtn.disabled = locked;
    el.addForm.hidden = !demo && !!ctx.note && locked;
    el.viewAisle.setAttribute('aria-pressed', String(S.view === 'aisle'));
    el.viewWritten.setAttribute('aria-pressed', String(S.view === 'written'));
    el.presetMain.hidden = S.presets.length < 2;
    el.presetMain.textContent = '';
    S.presets.forEach(function (p) {
      var o = document.createElement('option');
      o.value = p.id; o.textContent = ctx.presetLabel(p);
      el.presetMain.appendChild(o);
    });
    el.presetMain.value = S.preset;
    var total = ctx.items.length, left = ctx.items.filter(function (it) { return !it.checked; }).length;
    el.count.textContent = !total ? '' : left ? t('countLeft', { n: left, total: total }) : t('allDone') + ' ✓';
    el.count.className = 'count' + (total && !left ? ' done' : '');
  }

  function renderNotice() {
    var key = null, btn = null;
    if (ctx.note && GS.list.isLocked(ctx.note)) key = 'locked';
    else if (ctx.note && ctx.format === 'unsupported') key = 'unsupported';
    else if (demo) key = 'demo';
    else if (!ctx.note && waiting) { key = 'waiting'; if (!ready) btn = 'demoBtn'; }   // not even registered: not inside Standard Notes
    else if (ctx.note && ctx.format === 'super' && ctx.items.length) key = 'rewriteSuper';
    else if (ctx.note && ctx.lossy) key = 'rewrite';
    el.notice.hidden = !key;
    el.notice.className = 'notice' + (key === 'locked' || key === 'unsupported' ? ' warn' : '');
    el.noticeText.textContent = key ? t(key) : '';
    el.noticeBtn.hidden = !btn;
    if (btn) el.noticeBtn.textContent = t(btn);
  }

  function applyLang() {
    var lang = ctx.lang();
    function each(sel, fn) { [].forEach.call(document.querySelectorAll(sel), fn); }
    document.documentElement.lang = lang;
    each('[data-i]', function (n) { n.textContent = GS.i18n.t(lang, n.getAttribute('data-i')); });
    each('[data-ip]', function (n) { n.placeholder = GS.i18n.t(lang, n.getAttribute('data-ip')); });
    each('[data-ia]', function (n) { n.setAttribute('aria-label', GS.i18n.t(lang, n.getAttribute('data-ia'))); });
    each('[data-it]', function (n) { n.title = GS.i18n.t(lang, n.getAttribute('data-it')); });
    if (textMode) setTextLabels();
  }

  // ---------- messages at the bottom ----------
  function toast(msg, withUndo) {
    if (!msg) return;
    clearTimeout(toastTimer);
    el.toastText.textContent = msg;
    el.toastUndo.hidden = !withUndo;
    el.toast.hidden = false;
    toastTimer = setTimeout(hideToast, withUndo ? UNDO_MS : TOAST_MS);
  }
  function hideToast() {
    clearTimeout(toastTimer);
    el.toast.hidden = true;
    undoItems = null;
  }
  ctx.toast = toast;

  // ---------- the ⋯ menu ----------
  function menuButtons() { return [].slice.call(el.menu.querySelectorAll('[role=menuitem]')); }
  function openMenu() {
    var locked = ctx.locked(), has = ctx.items.length > 0, checked = ctx.items.some(function (it) { return it.checked; });
    menuButtons().forEach(function (b) {
      var act = b.getAttribute('data-act');
      b.disabled = ((act === 'text' || act === 'uncheck' || act === 'clear') && locked) ||
        ((act === 'copy' || act === 'download' || act === 'items') && !has) || ((act === 'uncheck' || act === 'clear') && !checked);
    });
    menuOpen = true;
    el.menu.style.top = (el.menuBtn.offsetTop + el.menuBtn.offsetHeight + 4) + 'px';
    el.menu.hidden = false;
    el.menuBtn.setAttribute('aria-expanded', 'true');
    var first = menuButtons().filter(function (b) { return !b.disabled; })[0];
    if (first) first.focus();
  }
  function closeMenu(focusButton) {
    if (!menuOpen) return;
    menuOpen = false;
    el.menu.hidden = true;
    el.menuBtn.setAttribute('aria-expanded', 'false');
    if (focusButton) el.menuBtn.focus();
  }
  function runAction(act) {
    closeMenu(false);
    if (act === 'items' || act === 'cats') openSheet(act);
    else if (act === 'text') openText('edit');
    else if (act === 'copy') copySorted();
    else if (act === 'download') downloadSorted();
    else if (act === 'uncheck') uncheckAll();
    else if (act === 'clear') removeChecked();
  }

  // The sorted list for copying and downloading: the order on screen (still to get first).
  function sortedGroups() {
    return ctx.model.groups.map(function (g) {
      var open = g.items.filter(function (it) { return !it.checked; }), done = g.items.filter(function (it) { return it.checked; });
      return { id: g.id, name: g.name, items: open.concat(done) };
    });
  }
  function copySorted() {
    var groups = sortedGroups(), opts = { headings: ctx.S.headings }, text = GS.renderMarkdown(groups, opts);
    GS.clip.copyOut(GS.renderHtml(groups, opts), text, function () { toast(t('copiedList')); }, function () { openText('copy', text); });
  }
  function downloadSorted() {
    var title = (ctx.note && ctx.note.content && ctx.note.content.title) || '';
    var name = GS.fileName(GS.sortedTitle(title, new Date(), ctx.lang()));
    GS.clip.downloadText(name, GS.renderMarkdown(sortedGroups(), { headings: ctx.S.headings }));
    toast(t('downloaded', { name: name }));
  }
  function uncheckAll() {
    var n = ctx.items.filter(function (it) { return it.checked; }).length;
    if (!n) { toast(t('nothingChecked')); return; }
    commit(ctx.items.map(function (it) { return { text: it.text, checked: false }; }), { undo: true, message: n === 1 ? t('unchecked1') : t('uncheckedN', { n: n }) });
  }
  function removeChecked() {
    var keep = ctx.items.filter(function (it) { return !it.checked; }), n = ctx.items.length - keep.length;
    if (!n) { toast(t('nothingChecked')); return; }
    commit(clone(keep), { undo: true, message: n === 1 ? t('removed1') : t('removedN', { n: n }) });
  }

  // ---------- sheets ----------
  function openSheet(name) {
    list.stopEditing();
    sheet = name;
    el.catSheet.hidden = name !== 'cats'; el.itemSheet.hidden = name !== 'items'; el.textSheet.hidden = name !== 'text';
    if (name === 'cats') { categories.open(); el.catDone.focus(); }
    else if (name === 'items') { items.render(); el.itemDone.focus(); }
  }
  function closeSheet() {
    if (!sheet) return;
    if (sheet === 'cats') categories.close();
    sheet = null; textMode = null;
    el.catSheet.hidden = true; el.itemSheet.hidden = true; el.textSheet.hidden = true;
    el.menuBtn.focus();
  }

  // The text sheet: 'edit' (the list as text), 'copy' (copy by hand), 'export', 'import'
  function setTextLabels() {
    var m = textMode;
    el.textTitle.textContent = t({ edit: 'textEditTitle', copy: 'textCopyTitle', export: 'exportTitle', import: 'importTitle' }[m]);
    el.textHelp.textContent = t({ edit: 'textEditHelp', copy: 'copyFailed', export: 'exportHelp', import: 'importHelp' }[m]);
    el.textOk.textContent = t({ edit: 'save', copy: 'close', export: 'copy', import: 'importOk' }[m]);
    el.textCancel.hidden = m === 'copy';
  }
  function openText(mode, text) {
    if (mode === 'edit' && ctx.locked()) return;
    if (sheet === 'cats') categories.close();
    openSheet('text');
    textMode = mode;
    setTextLabels();
    el.textErr.textContent = '';
    el.textArea.readOnly = mode === 'copy' || mode === 'export';
    el.textArea.value = mode === 'edit' ? GS.list.serialize(ctx.items)
      : mode === 'export' ? JSON.stringify(ctx.S, null, 1) : mode === 'copy' ? text : '';
    if (mode === 'copy' || mode === 'export') { el.textArea.focus(); el.textArea.select(); }
    else if (mode === 'import') el.textArea.focus();
    else el.textOk.focus();
  }
  function textOk() {
    var m = textMode, v = el.textArea.value;
    if (m === 'edit') {
      var parsed = GS.parseText(v);
      if (ctx.S.splitCommas) parsed = GS.splitItems(parsed);
      var next = parsed.map(function (it) { return { text: GS.list.oneLine(it.text), checked: it.checked }; });
      closeSheet();
      if (GS.list.serialize(next) !== GS.list.serialize(ctx.items)) commit(next, { undo: true, message: t('textSaved') });
    } else if (m === 'export') {
      GS.clip.copyOut(null, v, function () { closeSheet(); toast(t('copied')); }, function () {
        el.textErr.textContent = t('copyFailed'); el.textArea.focus(); el.textArea.select();
      });
    } else if (m === 'import') {
      var raw = null;
      try { raw = JSON.parse(v); } catch (e) { raw = null; }
      if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !(raw.presets || raw.cats || raw.custom || raw.lang)) {
        el.textErr.textContent = t('importBad'); el.textArea.focus(); return;
      }
      var view = ctx.S.view;
      closeSheet();
      ctx.update(GS.sanitizeSettings(raw));
      if (ctx.S.view !== view && raw.view == null) ctx.edit(function (s) { s.view = view; });
      toast(t('imported'));
    } else closeSheet();
  }
  ctx.exportSettings = function () { openText('export'); };
  ctx.importSettings = function () { openText('import'); };

  // ---------- screens ----------
  var list = GS.ui.createList(ctx);
  var categories = GS.ui.createCategories(ctx);
  var items = GS.ui.createItems(ctx);

  // ---------- wiring ----------
  el.addForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (addFromText(el.addInput.value)) el.addInput.value = '';
    el.addInput.focus();
  });
  // Pasting several lines adds them all (a one-line text box would join them into one).
  el.addInput.addEventListener('paste', function (e) {
    var data = e.clipboardData && e.clipboardData.getData('text/plain');
    if (!data || !/[\r\n]/.test(data.trim())) return;
    e.preventDefault();
    var v = el.addInput.value, a = el.addInput.selectionStart || 0, b = el.addInput.selectionEnd || 0;
    if (addFromText(v.slice(0, a) + data + v.slice(b))) el.addInput.value = '';
  });
  el.viewAisle.addEventListener('click', function () { ctx.edit(function (s) { s.view = 'aisle'; }); });
  el.viewWritten.addEventListener('click', function () { ctx.edit(function (s) { s.view = 'written'; }); });
  el.presetMain.addEventListener('change', function () { ctx.update(GS.setActivePreset(ctx.S, el.presetMain.value)); });
  el.menuBtn.addEventListener('click', function () { if (menuOpen) closeMenu(true); else openMenu(); });
  el.menu.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[role=menuitem]') : null;
    if (b && !b.disabled) runAction(b.getAttribute('data-act'));
  });
  el.menu.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    var bs = menuButtons().filter(function (b) { return !b.disabled; }), i = bs.indexOf(document.activeElement);
    var next = bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length];
    if (next) next.focus();
  });
  document.addEventListener('pointerdown', function (e) {
    if (menuOpen && !el.menu.contains(e.target) && !el.menuBtn.contains(e.target)) closeMenu(false);
  }, true);
  el.toastUndo.addEventListener('click', function () {
    var back = undoItems;
    hideToast();
    if (back && commit(back)) toast(t('undone'));
  });
  el.noticeBtn.addEventListener('click', function () { startDemo(); });
  el.catDone.addEventListener('click', closeSheet);
  el.itemDone.addEventListener('click', closeSheet);
  el.textCancel.addEventListener('click', closeSheet);
  el.textOk.addEventListener('click', textOk);
  // Escape closes the menu, else an open sheet. (An item being edited handles its own Escape.)
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (menuOpen) { e.preventDefault(); closeMenu(true); }
    else if (sheet) { e.preventDefault(); closeSheet(); }
  });

  // Match the host theme's light/dark mode for native controls (select popups, scrollbars,
  // checkboxes). Not every theme says which it is, so otherwise go by its background color.
  function syncColorScheme() {
    var root = document.documentElement, v = getComputedStyle(root).getPropertyValue('--sn-stylekit-theme-type').trim();
    if (v !== 'dark' && v !== 'light') {
      var themed = getComputedStyle(root).getPropertyValue('--sn-stylekit-background-color').trim();
      var m = themed && /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(document.body).backgroundColor);
      v = m ? (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3] < 110 ? 'dark' : 'light') : '';
    }
    root.style.colorScheme = v;
  }
  document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'LINK') syncColorScheme(); }, true);

  function startDemo() {
    demo = true; relay = null; waiting = false; clearTimeout(waitTimer);
    loadSettings();
    applyLang();
    var sv = ctx.lang() === 'sv';
    ctx.note = null;
    ctx.text = sv
      ? '- [ ] Pasta\n- [x] Mjölk\n- [ ] Bananer\n- [ ] Toalettpapper\n- [ ] Krossade tomater\n- [ ] Äpplen\n- [ ] Tandkräm\n- [ ] Lax\n- [ ] Present till Anna\n'
      : '- [ ] Pasta\n- [x] Milk\n- [ ] Bananas\n- [ ] Toilet paper\n- [ ] Chopped tomatoes\n- [ ] Apples\n- [ ] Toothpaste\n- [ ] Salmon\n- [ ] Present for Anna\n';
    readNote();
    ctx.recompute();
  }

  function init() {
    if (framed) document.documentElement.classList.add('in-sn');
    applyLang();
    ctx.recompute();
    if (/[?&]demo\b/.test(location.search) || !framed) { startDemo(); return; }
    relay = new window.ComponentRelay({
      targetWindow: window,
      options: { coallesedSaving: false, acceptsThemes: true, debug: false },
      onReady: function () {
        ready = true;
        loadSettings();
        applyLang();
        syncColorScheme();
        ctx.recompute();
        relay.streamContextItem(onNote);
      },
      onThemesChange: function () { setTimeout(syncColorScheme, 60); }
    });
    waitTimer = setTimeout(function () {
      if (!ctx.note && !demo) { waiting = true; renderNotice(); }
    }, WAIT_MS);
  }
  init();
})();
