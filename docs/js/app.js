/* Grocery Sorter: wiring. Builds the shared context, talks to Standard Notes through the
   official ComponentRelay, loads/saves settings and starts the screens in js/ui/.

   Three behaviours here exist because of how Standard Notes treats toolbar plugins:
   - It loads every toolbar plugin on every note, and has no way to turn one on for some notes
     only. So the plugin does that itself: it opens by itself on the notes you choose ("Open
     automatically on this note") and, once there is one, hides on all the others. To know which
     note it is on, it reads the note (it never asks for that, or reads anything, before a note
     has been chosen or the panel opened).
   - Every settings write makes it reload its toolbar, which closes an open panel until you switch
     notes. So edits are kept in memory and written once, when you press Save.
   - This plugin never saves, creates or deletes notes. */
(function () {
  'use strict';

  var GS = window.GS;
  var LS_KEY = 'grocery-sorter:settings:v3';
  var EMPTY = { items: [], format: 'empty', title: '' };

  function $(id) { return document.getElementById(id); }
  var el = {};
  ['app', 'strip', 'openBtn', 'panel', 'fullBtn', 'inner', 'noteName', 'noteMeta', 'itemsBtn', 'catBtn', 'closeBtn', 'presetRow',
   'presetMain', 'autoRow', 'autoChk', 'sortBtn', 'result', 'titleInput', 'copyTitleBtn', 'copyBtn', 'downloadBtn', 'preview',
   'manual', 'manualText', 'hint', 'demoBtn', 'catSheet', 'catDone', 'presetSel', 'presetNew', 'presetRename', 'presetDelete',
   'presetCard', 'presetCardTitle', 'presetInput', 'presetErr', 'presetOk', 'presetCancel', 'cats', 'editCard', 'editInput',
   'editErr', 'editSave', 'editCancel', 'editDelete', 'newInput', 'newAdd', 'newErr', 'langSel', 'headsChk', 'azChk', 'splitChk',
   'othersSel', 'resetBtn', 'forgetBtn', 'itemSheet', 'itemDone', 'onlyUnknown', 'itemRows', 'saveBar',
   'saveText', 'saveBtn', 'discardBtn'].forEach(function (id) { el[id] = $(id); });

  var relay = null, demo = false, streaming = false, sheet = null, waitTimer = 0, openedBy = null;
  var initial = GS.sanitizeSettings(null);
  var ctx = { el: el, S: initial, savedKey: GS.definitionsKey(initial), savedJson: JSON.stringify(initial),
              raw: null, parsed: EMPTY, model: GS.sortItems([], {}), result: null };

  // ---------- helpers shared with the screens ----------
  ctx.relay = function () { return relay; };
  ctx.sheet = function () { return sheet; };
  ctx.lang = function () {
    if (ctx.S.lang === 'sv' || ctx.S.lang === 'en') return ctx.S.lang;
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    return /^sv/i.test(l) ? 'sv' : 'en';
  };
  ctx.t = function (key, params) { return GS.i18n.t(ctx.lang(), key, params); };
  ctx.plural = function (n, one, many) { return GS.i18n.plural(ctx.lang(), n, one, many); };
  ctx.nameOf = function (id) { return GS.catName(id, ctx.lang(), ctx.S.cats); };
  ctx.presetLabel = function (p) { return p.name || ctx.t('presetDefault'); };
  ctx.setHint = function (msg) { el.hint.textContent = msg || ''; };
  ctx.sortOpts = function () {
    var S = ctx.S;
    return { lang: ctx.lang(), order: GS.orderOf(S), az: S.az, custom: S.custom, cats: S.cats };
  };

  var layout = GS.ui.createLayout(ctx);
  ctx.layout = layout; ctx.fit = layout.fit;
  var panel = GS.ui.createPanel(ctx);
  var categories = GS.ui.createCategories(ctx);
  var items = GS.ui.createItems(ctx);

  // Settings changes happen in memory only; see save().
  ctx.update = function (S) {
    var before = ctx.lang();
    ctx.S = S;
    if (ctx.lang() !== before) applyLang();
    ctx.recompute();
  };
  ctx.edit = function (fn) {
    var s = JSON.parse(JSON.stringify(ctx.S));
    fn(s);
    ctx.update(GS.sanitizeSettings(s));
  };
  ctx.recompute = function () {
    ctx.parsed = ctx.raw ? GS.parseNote(ctx.raw, { splitCommas: ctx.S.splitCommas }) : EMPTY;
    ctx.model = GS.sortItems(ctx.parsed.items, ctx.sortOpts());
    panel.render();
    if (sheet === 'cats') categories.render();
    if (sheet === 'items') items.render();
    updateSaveBar();
    layout.fit();
  };

  function applyLang() {
    var lang = ctx.lang();
    function each(sel, fn) { [].forEach.call(document.querySelectorAll(sel), fn); }
    document.documentElement.lang = lang;
    each('[data-i]', function (n) { n.textContent = GS.i18n.t(lang, n.getAttribute('data-i')); });
    each('[data-ip]', function (n) { n.placeholder = GS.i18n.t(lang, n.getAttribute('data-ip')); });
    each('[data-ia]', function (n) { n.setAttribute('aria-label', GS.i18n.t(lang, n.getAttribute('data-ia'))); });
    each('[data-it]', function (n) { n.title = GS.i18n.t(lang, n.getAttribute('data-it')); });
    el.demoBtn.textContent = GS.i18n.t(lang, 'demoBtn');
    layout.setFull(layout.isFull());   // its label depends on its state
  }

  // ---------- saving ----------
  function updateSaveBar() { el.saveBar.hidden = GS.definitionsKey(ctx.S) === ctx.savedKey; }

  // The one place settings are written. In Standard Notes this makes the host reload its toolbar,
  // which closes this panel until you switch notes, so the save bar says so first.
  function save() {
    var S = ctx.S;
    ctx.savedKey = GS.definitionsKey(S); ctx.savedJson = JSON.stringify(S);
    try { localStorage.setItem(LS_KEY, ctx.savedJson); } catch (e) { /* storage is blocked inside the sandboxed frame */ }
    if (relay) { try { relay.setComponentDataValueForKey('settings', S); } catch (e) { /* host without component data */ } }
    updateSaveBar();
    ctx.setHint(ctx.t('saved'));
    layout.fit();
  }
  function discard() {
    var s = GS.setActivePreset(GS.sanitizeSettings(JSON.parse(ctx.savedJson)), ctx.S.preset);   // keep the store order picked for this trip
    ctx.update(s);
  }

  function loadSettings() {
    var stored = null;
    if (relay) { try { stored = relay.getComponentDataValueForKey('settings'); } catch (e) { stored = null; } }
    if (!stored) { try { stored = JSON.parse(localStorage.getItem(LS_KEY)); } catch (e) { stored = null; } }
    ctx.S = GS.sanitizeSettings(stored);
    ctx.savedKey = GS.definitionsKey(ctx.S); ctx.savedJson = JSON.stringify(ctx.S);
    // Hidden until the note turns out to be one of the chosen ones, so other notes never flash the bar.
    if (GS.hidesOtherNotes(ctx.S)) layout.setHidden(true);
    applyLang();
    ctx.recompute();
    if (ctx.S.autoOpen.length) startStreaming();      // to learn which note this is
  }

  // ---------- the working note (read-only) ----------
  function startStreaming() {
    if (!relay || streaming) return;
    streaming = true;
    relay.streamContextItem(onNote);        // read-only: this plugin never calls any save/create API
    waitTimer = setTimeout(function () {   // no note: show the Open bar, never stay hidden for good
      if (!ctx.raw && !demo) { layout.setHidden(false); ctx.setHint(ctx.t('waiting')); el.demoBtn.hidden = false; layout.fit(); }
    }, 3500);
  }

  function onNote(item) {
    if (!item || item.isMetadataUpdate) return;
    var fresh = !ctx.raw || item.uuid !== ctx.raw.uuid;
    ctx.raw = item;
    if (fresh) { panel.hideResult(); ctx.setHint(''); }
    el.demoBtn.hidden = true; clearTimeout(waitTimer);
    ctx.recompute();
    if (fresh) {
      var auto = GS.isAutoOpen(ctx.S, item.uuid);
      if (auto && !layout.isOpen()) openPanel('auto');
      else if (!auto && openedBy === 'auto') closePanel(true);
      if (!auto && !layout.isOpen()) layout.setHidden(GS.hidesOtherNotes(ctx.S));
    }
  }

  // ---------- opening and closing ----------
  function openSheet(name) {
    sheet = name;
    el.catSheet.hidden = name !== 'cats'; el.itemSheet.hidden = name !== 'items';
    if (name === 'cats') { categories.open(); el.catDone.focus(); } else { items.render(); el.itemDone.focus(); }
    layout.fit();
  }
  function closeSheet(silent) {
    var was = sheet;
    if (!was) return;
    categories.close();
    sheet = null; el.catSheet.hidden = true; el.itemSheet.hidden = true;
    layout.fit();
    if (!silent) (was === 'cats' ? el.catBtn : el.itemsBtn).focus();
  }
  // Opening never moves keyboard focus, so an automatic open doesn't steal it from the editor.
  function openPanel(by) {
    openedBy = by;
    layout.setOpen(true);
    startStreaming();
    layout.fit();
  }
  function closePanel(silent) {
    closeSheet(true);
    layout.setOpen(false);
    openedBy = null;
    if (!silent) el.openBtn.focus();
  }

  // Match the host theme's light/dark mode for native controls (select popups, scrollbars).
  function syncColorScheme() {
    var v = getComputedStyle(document.documentElement).getPropertyValue('--sn-stylekit-theme-type').trim();
    if (v === 'dark' || v === 'light') document.documentElement.style.colorScheme = v;
  }
  document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'LINK') syncColorScheme(); }, true);

  function startDemo() {
    demo = true; el.demoBtn.hidden = true; clearTimeout(waitTimer);
    loadSettings();
    openPanel('user');
    var sv = ctx.lang() === 'sv';
    onNote({ uuid: 'demo', content: { title: sv ? 'Veckohandling' : 'Groceries', text: sv
      ? 'Veckohandling\n- [ ] Pasta\n    - [ ] Penne\n    - [x] Tomatsås\n- [x] Mjölk\n- [ ] Bananer\n    - [ ] Äpplen\nToalettpapper\nTandkräm\nPresent till Anna\n'
      : 'Groceries\n- [ ] Pasta\n    - [ ] Penne\n    - [x] Tomato sauce\n- [x] Milk\n- [ ] Bananas\n    - [ ] Apples\nToilet paper\nToothpaste\nPresent for Anna\n' } });
    ctx.setHint(ctx.t('demo'));
  }

  // ---------- wiring ----------
  el.openBtn.addEventListener('click', function () { openPanel('user'); });
  el.closeBtn.addEventListener('click', function () { closePanel(false); });
  el.catBtn.addEventListener('click', function () { openSheet('cats'); });
  el.itemsBtn.addEventListener('click', function () { openSheet('items'); });
  el.catDone.addEventListener('click', function () { closeSheet(false); });
  el.itemDone.addEventListener('click', function () { closeSheet(false); });
  el.saveBtn.addEventListener('click', save);
  el.discardBtn.addEventListener('click', discard);
  el.demoBtn.addEventListener('click', startDemo);
  // Escape closes an open sheet, or else puts a full-size panel back to its smaller size.
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (sheet) closeSheet(false);
    else if (layout.isFull()) { layout.setFull(false); el.fullBtn.focus(); }
  });

  function init() {
    applyLang();
    layout.setOpen(false);
    panel.render();
    if (/[?&]demo\b/.test(location.search)) { startDemo(); return; }
    relay = new window.ComponentRelay({
      targetWindow: window,
      options: { coallesedSaving: false, debug: false },
      onReady: function () { loadSettings(); syncColorScheme(); layout.fit(); },
      onThemesChange: function () { setTimeout(syncColorScheme, 60); }
    });
    // Deliberately no streamContextItem here: nothing is read until the panel is opened
    // (or loadSettings finds notes that should open automatically).
    window.addEventListener('resize', layout.fit);
    if (window.ResizeObserver) new ResizeObserver(layout.fit).observe(el.inner);
  }
  init();
})();
