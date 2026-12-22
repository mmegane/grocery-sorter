/* Grocery Sorter: index.html. Inside Standard Notes this page is what the retired toolbar version
   (2.x) shows: a note that Grocery Sorter is now a note type, and a button that copies the
   settings that version kept (Standard Notes keeps a plugin's settings with the plugin, so the
   note type can't read them itself). Opened in a browser, it is the site's front page. */
(function () {
  'use strict';

  var GS = window.GS;
  function $(id) { return document.getElementById(id); }
  var lang = /^sv/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'sv' : 'en';
  function t(key) { return GS.i18n.t(lang, key); }
  var relay = null, shown = false;

  function applyLang() {
    document.documentElement.lang = lang;
    [].forEach.call(document.querySelectorAll('[data-i]'), function (n) { n.textContent = t(n.getAttribute('data-i')); });
  }

  // The README's section on switching, when the plugin is served from GitHub Pages.
  function readmeUrl() {
    var m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname), repo = location.pathname.split('/')[1];
    return m && repo ? 'https://github.com/' + m[1] + '/' + repo + '#switching-from-the-toolbar-version' : '';
  }

  function stored() {
    var s = null;
    try { s = relay && relay.getComponentDataValueForKey('settings'); } catch (e) { s = null; }
    return s && typeof s === 'object' ? s : null;
  }

  function showMigration() {
    if (shown) return;
    shown = true;
    $('site').hidden = true;
    $('mig').hidden = false;
    $('howBtn').hidden = !readmeUrl();
    var lang2 = stored() && stored().lang;
    if (lang2 === 'sv' || lang2 === 'en') { lang = lang2; applyLang(); }
    fit();
  }
  function showSite() {
    if (shown) return;
    shown = true;
    $('mig').hidden = true;
    $('site').hidden = false;
    $('extUrl').textContent = location.origin + location.pathname.replace(/[^/]*$/, '') + 'ext.json';
  }

  // Ask for the height this needs (the desktop app may keep the frame at its own height anyway).
  function fit() {
    if (!relay) return;
    var h = Math.min(400, Math.ceil(document.getElementById('mig').scrollHeight) + 2);
    try { relay.setSize('100%', h + 'px'); } catch (e) { /* not in Standard Notes */ }
  }

  $('copyBtn').addEventListener('click', function () {
    var s = stored(), msg = $('msg');
    if (!s) { msg.textContent = t('migNothing'); return; }
    var text = JSON.stringify(s);
    GS.clip.copyOut(null, text, function () { msg.textContent = t('migCopied'); fit(); }, function () {
      var box = $('manual');
      box.hidden = false; box.value = text; box.focus(); box.select();
      msg.textContent = t('copyFailed'); fit();
    });
  });
  $('howBtn').addEventListener('click', function () { var u = readmeUrl(); if (u) window.open(u, '_blank', 'noopener'); });

  applyLang();
  if (window.parent === window) { showSite(); return; }
  relay = new window.ComponentRelay({ targetWindow: window, options: { acceptsThemes: true }, onReady: showMigration });
  setTimeout(function () { if (!shown) showSite(); }, 3000);   // framed, but not by Standard Notes
})();
