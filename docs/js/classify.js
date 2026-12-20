/* Grocery Sorter: turns an item's text into a category.
   Tokenizer (accent-insensitive, quantities/units ignored), dictionary index built from
   words.js, scoring, and classify(). No DOM access. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};
  var CATS = GS.wordlist.categories, WORDS = GS.wordlist.dictionary;
  var CATS_BY_ID = {}, DEFAULT_ORDER = [];
  CATS.forEach(function (c) { CATS_BY_ID[c.id] = c; DEFAULT_ORDER.push(c.id); });

  // ---------- text helpers ----------
  var SEP = /[\s,.;:!?\/\\&+\-–—_()\[\]{}"'“”‘’´`*#|<>=~^%@]+/;
  var MARKER = /^\s*(?:[-*+•·▪◦]\s+|\d{1,3}[.)]\s+)?(?:\[[ xX✓✔]?\]\s*|[☐☑☒✓✔✅⬜]\s*)?/;
  var INFL = /^(?:s|es|r|n|en|et|na|ar|er|or|ena|arna|erna|orna)$/;
  var UNITS = {};
  ('st stk kg g hg l dl cl ml msk tsk krm pkt paket forp forpackning forpackningar burk burkar flaska flaskor ' +
   'pase pasar pack x pcs pc bag bags box boxes can cans jar jars bottle bottles bunch lb lbs oz gal tbsp tsp ' +
   'cup cups carton cartons dozen tub tubs packet packets ca').split(' ')
    .forEach(function (u) { UNITS[u] = 1; });

  function norm(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function words(s) { return norm(s).split(SEP).filter(Boolean); }

  var CUT = { till: 1, 'for': 1 };           // "svamp till pasta" -> only "svamp" describes the item
  var MEDIA = {};                             // "tonfisk i vatten", "tuna in oil": the medium is not the item
  ['vatten', 'olja', 'lag', 'tomatsas', 'water', 'oil', 'brine', 'tomato sauce', 'spring water', 'olive oil',
   'sunflower oil', 'salt water'].forEach(function (m) { MEDIA[m] = 1; });

  function tokenize(line) {
    var s = String(line).replace(MARKER, '').replace(/\([^)]*\)/g, ' ');
    var raw = s.toLowerCase().split(SEP).filter(Boolean), out = [], i, k;
    for (i = 0; i < raw.length; i++) {
      var n = norm(raw[i]);
      if (/^\d/.test(n)) continue;
      out.push({ r: raw[i], n: n, u: !!UNITS[n] });   // u: quantity unit (st, kg, bags ...)
    }
    for (k = 1; k < out.length; k++) {
      if (CUT[out[k].n]) { out = out.slice(0, k); break; }
    }
    for (k = out.length - 2; k >= 1; k--) {
      if ((out[k].n === 'i' || out[k].n === 'in') &&
          MEDIA[out.slice(k + 1).map(function (t) { return t.n; }).join(' ')]) { out = out.slice(0, k); break; }
    }
    return out;
  }

  // ---------- dictionary index ----------
  var INDEX = [];
  Object.keys(WORDS).forEach(function (id) {
    ['en', 'sv'].forEach(function (lang) {
      WORDS[id][lang].split(',').forEach(function (raw) {
        raw = raw.trim();
        var boost = 0, exact = false, pre = false;
        for (;;) {
          if (raw.charAt(0) === '!') { boost = 50; raw = raw.slice(1); }
          else if (raw.charAt(0) === '=') { exact = true; raw = raw.slice(1); }
          else if (raw.charAt(0) === '^') { pre = true; raw = raw.slice(1); }
          else break;
        }
        var kw = words(raw).join(' ');
        if (!kw) return;
        INDEX.push({ id: id, lang: lang, kw: kw, boost: boost, exact: exact, pre: pre });
        if (kw.indexOf(' ') > -1 && /[^s]s$/.test(kw) && !/(?:us|is)$/.test(kw)) {
          INDEX.push({ id: id, lang: lang, kw: kw.slice(0, -1), boost: boost, exact: exact, pre: pre });
        }
      });
    });
  });

  function scoreEntry(e, toks, joined, last) {
    var kw = e.kw;
    if (kw.indexOf(' ') > -1) {
      var needle = ' ' + kw, from = 0, p;
      while ((p = joined.indexOf(needle, from)) > -1) {
        var end = p + needle.length, rest = joined.slice(end, joined.indexOf(' ', end));
        if (rest === '' || INFL.test(rest)) return 120 + kw.length + e.boost;
        from = p + 1;
      }
      return 0;
    }
    var best = 0, L = kw.length;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i], s = 0;
      if (t === kw) s = 100;
      else if (t.length > L && t.lastIndexOf(kw, 0) === 0 && INFL.test(t.slice(L))) s = 90;
      else if (!e.exact && t.length > L) {
        if (L >= 3 && t.slice(-L) === kw) s = 60;
        else if ((L >= 4 || e.pre) && t.lastIndexOf(kw, 0) === 0) s = 40;
        else if (L >= 6 && t.indexOf(kw) > -1) s = 20;
      }
      if (s) {
        s += L + (i === last ? 10 : 0);
        if (s > best) best = s;
      }
    }
    return best ? best + e.boost : 0;
  }

  function validId(id, cats) {
    if (CATS_BY_ID[id] || id === 'skip') return true;   // 'skip' = leave this item out of the copy
    for (var i = 0; cats && i < cats.length; i++) if (cats[i].id === id) return true;
    return false;
  }

  // opts: { lang:'en'|'sv', custom:{key:categoryId}, cats:[{id,name}] }
  function classify(line, opts) {
    opts = opts || {};
    var toks = tokenize(line);
    var core = toks.filter(function (t) { return !t.u; });
    var n = core.map(function (t) { return t.n; });
    var key = n.join(' ');
    var res = { id: 'other', known: false, key: key, toks: core };
    if (!key) return res;
    var custom = opts.custom;
    if (custom && custom[key] && validId(custom[key], opts.cats)) {
      res.id = custom[key]; res.known = true; return res;
    }
    var joined = ' ' + toks.map(function (t) { return t.n; }).join(' ') + ' ';
    var last = n.length - 1, lang = opts.lang === 'sv' ? 'sv' : 'en';
    var best = 0, bestId = null;
    for (var i = 0; i < INDEX.length; i++) {
      var s = scoreEntry(INDEX[i], n, joined, last);
      if (!s) continue;
      if (INDEX[i].lang === lang) s += 3;
      if (s > best) { best = s; bestId = INDEX[i].id; }
    }
    if (bestId) { res.id = bestId; res.known = true; }
    return res;
  }

  function catName(id, lang, cats) {
    var c = CATS_BY_ID[id];
    if (c) return lang === 'sv' ? c.sv : c.en;
    for (var i = 0; cats && i < cats.length; i++) if (cats[i].id === id) return cats[i].name;
    return id;
  }

  GS.CATS = CATS; GS.CATS_BY_ID = CATS_BY_ID; GS.DEFAULT_ORDER = DEFAULT_ORDER;
  GS.classify = classify; GS.catName = catName; GS.norm = norm; GS.tokenWords = words;
  GS._index = INDEX;
  if (typeof module === 'object' && module.exports) module.exports = GS;
})(typeof self !== 'undefined' ? self : globalThis);
