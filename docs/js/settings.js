/* Grocery Sorter: the settings model. Pure functions, no DOM access.

   Settings shape (this whole object is what gets synced through Standard Notes):
     { v, lang: 'auto'|'en'|'sv', headings, az, splitCommas,
       custom:   { <item key>: <category id> | 'skip' },              item choices made in the Items list
       cats:     [ { id: 'u_xxxx', name } ],                          your own categories
       presets:  [ { id: 'p_xxxx', name, order: [category ids] } ],   store orders (name '' = "Default")
       preset:   <id of the preset in use>,
       autoOpen: [ <note uuid> ],                                     notes where the panel opens by itself
       others:   'hide'|'show',                                       what the other notes show, once a note is chosen
       height:   { d, m } }                                           remembered panel height (desktop / mobile)

   Every mutator returns { ok, error?, settings, id? } (or new settings) and never changes its input. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};
  var CATS = GS.CATS, DEFAULT_ORDER = GS.DEFAULT_ORDER, words = GS.tokenWords;

  var DEFAULT_PRESET = 'p_default';
  var CAT_ID = /^u_[a-z0-9]{4,16}$/, PRESET_ID = /^p_[a-z0-9]{3,16}$/, NOTE_ID = /^[A-Za-z0-9-]{1,64}$/;
  var MAX_PRESETS = 30, MAX_AUTO_OPEN = 500;

  var BUILTIN_NAMES = {};
  CATS.forEach(function (c) { BUILTIN_NAMES[words(c.en).join(' ')] = 1; BUILTIN_NAMES[words(c.sv).join(' ')] = 1; });

  function cleanName(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 40); }
  function nameKey(s) { return words(s).join(' ') || String(s).toLowerCase(); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function rand(prefix) { return prefix + (Math.random().toString(36) + '00000000').slice(2, 10); }
  function validIds(S) {
    var v = {};
    DEFAULT_ORDER.forEach(function (id) { v[id] = 1; });
    S.cats.forEach(function (c) { v[c.id] = 1; });
    return v;
  }

  // Every category exactly once: the given order first, then missing built-ins in their default
  // order, then missing custom categories just before "other".
  function normalizeOrder(raw, valid, cats) {
    var seen = {}, order = [];
    (Array.isArray(raw) ? raw : []).forEach(function (id) { if (valid[id] && !seen[id]) { seen[id] = 1; order.push(id); } });
    DEFAULT_ORDER.forEach(function (id) { if (!seen[id]) { seen[id] = 1; order.push(id); } });
    cats.forEach(function (c) {
      if (seen[c.id]) return;
      seen[c.id] = 1;
      var at = order.indexOf('other');
      if (at < 0) order.push(c.id); else order.splice(at, 0, c.id);
    });
    return order;
  }

  function heightOf(x) { var n = Math.round(Number(x)); return n >= 140 && n <= 3000 ? n : 0; }

  function sanitizeSettings(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var s = { v: 3, lang: 'auto', headings: true, az: false, splitCommas: false,
              custom: {}, cats: [], presets: [], preset: '', autoOpen: [], others: 'hide', height: { d: 0, m: 0 } };
    if (raw.lang === 'en' || raw.lang === 'sv') s.lang = raw.lang;
    if (raw.others === 'show') s.others = 'show';
    if (typeof raw.headings === 'boolean') s.headings = raw.headings;
    if (typeof raw.az === 'boolean') s.az = raw.az;
    if (typeof raw.splitCommas === 'boolean') s.splitCommas = raw.splitCommas;
    if (raw.height && typeof raw.height === 'object') s.height = { d: heightOf(raw.height.d), m: heightOf(raw.height.m) };

    var ids = {}, names = {};
    (Array.isArray(raw.cats) ? raw.cats : []).forEach(function (c) {
      if (!c || typeof c.id !== 'string' || typeof c.name !== 'string') return;
      var name = cleanName(c.name), k = nameKey(name);
      if (!CAT_ID.test(c.id) || !name || ids[c.id] || names[k] || BUILTIN_NAMES[k]) return;
      ids[c.id] = 1; names[k] = 1; s.cats.push({ id: c.id, name: name });
    });
    var valid = validIds(s);

    // Presets. Settings saved by the previous version had a single `order`; it becomes the default preset.
    var pids = {}, pnames = {};
    (Array.isArray(raw.presets) ? raw.presets : []).slice(0, MAX_PRESETS).forEach(function (p) {
      if (!p || typeof p.id !== 'string' || !PRESET_ID.test(p.id) || pids[p.id]) return;
      var name = cleanName(p.name), k = nameKey(name);
      if ((!name && p.id !== DEFAULT_PRESET) || (name && pnames[k])) return;
      pids[p.id] = 1; if (name) pnames[k] = 1;
      s.presets.push({ id: p.id, name: name, order: normalizeOrder(p.order, valid, s.cats) });
    });
    if (!s.presets.length) s.presets.push({ id: DEFAULT_PRESET, name: '', order: normalizeOrder(raw.order, valid, s.cats) });
    s.preset = s.presets.some(function (p) { return p.id === raw.preset; }) ? raw.preset : s.presets[0].id;

    if (raw.custom && typeof raw.custom === 'object') {
      Object.keys(raw.custom).slice(0, 3000).forEach(function (k) {
        var v = raw.custom[k];
        if (typeof v === 'string' && (valid[v] || v === 'skip')) s.custom[k] = v;
      });
    }

    (Array.isArray(raw.autoOpen) ? raw.autoOpen : []).forEach(function (id) {
      if (typeof id === 'string' && NOTE_ID.test(id) && s.autoOpen.indexOf(id) < 0) s.autoOpen.push(id);
    });
    if (s.autoOpen.length > MAX_AUTO_OPEN) s.autoOpen = s.autoOpen.slice(-MAX_AUTO_OPEN);
    return s;
  }

  // What counts as a change that still has to be saved. Which store order is in use is session
  // state and never makes the settings "unsaved".
  function definitionsKey(S) {
    var o = clone(S);
    delete o.preset;
    o.autoOpen = o.autoOpen.slice().sort();
    return JSON.stringify(o);
  }

  // ---------- presets ----------
  function activePreset(S) {
    for (var i = 0; i < S.presets.length; i++) if (S.presets[i].id === S.preset) return S.presets[i];
    return S.presets[0];
  }
  function orderOf(S) { return activePreset(S).order; }

  function setOrder(S, order) {
    var s = clone(S);
    activePreset(s).order = normalizeOrder(order, validIds(s), s.cats);
    return s;
  }
  function resetOrder(S) { return setOrder(S, DEFAULT_ORDER); }
  function setActivePreset(S, id) {
    if (!S.presets.some(function (p) { return p.id === id; })) return S;
    var s = clone(S);
    s.preset = id;
    return s;
  }
  function presetProblem(S, name, exceptId) {
    var clean = cleanName(name);
    if (!clean) return 'empty';
    var k = nameKey(clean);
    for (var i = 0; i < S.presets.length; i++) {
      if (S.presets[i].id !== exceptId && S.presets[i].name && nameKey(S.presets[i].name) === k) return 'duplicate';
    }
    return null;
  }
  // A new preset starts as a copy of the order in use and becomes the active one.
  function addPreset(S, name, makeId) {
    var problem = presetProblem(S, name);
    if (problem) return { ok: false, error: problem, settings: S };
    if (S.presets.length >= MAX_PRESETS) return { ok: false, error: 'limit', settings: S };
    var s = clone(S), id = (makeId || function () { return rand('p_'); })();
    while (!PRESET_ID.test(id) || s.presets.some(function (p) { return p.id === id; })) id = rand('p_');
    s.presets.push({ id: id, name: cleanName(name), order: orderOf(S).slice() });
    s.preset = id;
    return { ok: true, settings: s, id: id };
  }
  function renamePreset(S, id, name) {
    var problem = presetProblem(S, name, id);
    if (problem) return { ok: false, error: problem, settings: S };
    var s = clone(S), p = s.presets.filter(function (x) { return x.id === id; })[0];
    if (!p) return { ok: false, error: 'missing', settings: S };
    p.name = cleanName(name);
    return { ok: true, settings: s, id: id };
  }
  function deletePreset(S, id) {
    if (S.presets.length < 2) return { ok: false, error: 'last', settings: S };
    var s = clone(S);
    s.presets = s.presets.filter(function (p) { return p.id !== id; });
    if (s.preset === id) s.preset = s.presets[0].id;
    return { ok: true, settings: s };
  }

  // ---------- your own categories (shared by every preset) ----------
  function categoryProblem(S, name, exceptId) {
    var clean = cleanName(name);
    if (!clean) return 'empty';
    var k = nameKey(clean);
    if (BUILTIN_NAMES[k]) return 'duplicate';
    for (var i = 0; i < S.cats.length; i++) if (S.cats[i].id !== exceptId && nameKey(S.cats[i].name) === k) return 'duplicate';
    return null;
  }
  function addCategory(S, name, makeId) {
    var problem = categoryProblem(S, name);
    if (problem) return { ok: false, error: problem, settings: S };
    var s = clone(S), id = (makeId || function () { return rand('u_'); })();
    while (!CAT_ID.test(id) || s.cats.some(function (c) { return c.id === id; })) id = rand('u_');
    s.cats.push({ id: id, name: cleanName(name) });
    s.presets.forEach(function (p) {
      var at = p.order.indexOf('other');
      if (at < 0) p.order.push(id); else p.order.splice(at, 0, id);
    });
    return { ok: true, settings: s, id: id };
  }
  function renameCategory(S, id, name) {
    var problem = categoryProblem(S, name, id);
    if (problem) return { ok: false, error: problem, settings: S };
    var s = clone(S), c = s.cats.filter(function (x) { return x.id === id; })[0];
    if (!c) return { ok: false, error: 'missing', settings: S };
    c.name = cleanName(name);
    return { ok: true, settings: s, id: id };
  }
  function deleteCategory(S, id) {
    var s = clone(S);
    s.cats = s.cats.filter(function (c) { return c.id !== id; });
    s.presets.forEach(function (p) { p.order = p.order.filter(function (x) { return x !== id; }); });
    Object.keys(s.custom).forEach(function (k) { if (s.custom[k] === id) delete s.custom[k]; });
    return { ok: true, settings: s };
  }
  // [{id, name, builtin}] in the order of the preset in use, names in the given language
  function categoryList(S, lang) {
    return orderOf(S).map(function (id) { return { id: id, name: GS.catName(id, lang, S.cats), builtin: !!GS.CATS_BY_ID[id] }; });
  }

  // ---------- per-note auto-open ----------
  function isAutoOpen(S, noteId) { return !!noteId && S.autoOpen.indexOf(noteId) >= 0; }
  // Notes not set to open automatically hide the plugin, once at least one note is set to (until
  // then every note shows the Open bar, or there would be nowhere to start).
  function hidesOtherNotes(S) { return S.others === 'hide' && S.autoOpen.length > 0; }
  function setAutoOpen(S, noteId, on) {
    if (typeof noteId !== 'string' || !NOTE_ID.test(noteId) || isAutoOpen(S, noteId) === !!on) return S;
    var s = clone(S);
    if (on) { s.autoOpen.push(noteId); if (s.autoOpen.length > MAX_AUTO_OPEN) s.autoOpen.shift(); }
    else s.autoOpen = s.autoOpen.filter(function (x) { return x !== noteId; });
    return s;
  }

  GS.DEFAULT_PRESET = DEFAULT_PRESET;
  GS.sanitizeSettings = sanitizeSettings; GS.definitionsKey = definitionsKey;
  GS.activePreset = activePreset; GS.orderOf = orderOf; GS.setOrder = setOrder; GS.resetOrder = resetOrder;
  GS.setActivePreset = setActivePreset; GS.addPreset = addPreset; GS.renamePreset = renamePreset; GS.deletePreset = deletePreset;
  GS.addCategory = addCategory; GS.renameCategory = renameCategory; GS.deleteCategory = deleteCategory; GS.categoryList = categoryList;
  GS.isAutoOpen = isAutoOpen; GS.setAutoOpen = setAutoOpen; GS.hidesOtherNotes = hidesOtherNotes;
  if (typeof module === 'object' && module.exports) module.exports = GS;
})(typeof self !== 'undefined' ? self : globalThis);
