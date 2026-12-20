/* Grocery Sorter: panel layout. Owns the panel's state and the height the plugin asks Standard
   Notes for (a toolbar plugin sizes its own frame):
     hidden     0px, on notes the plugin isn't used on (see app.js)
     collapsed  the 30px Open bar
     open       as tall as its content, up to a limit, so the note's text keeps most of the room
     full       all the room Standard Notes gives the note, the note's text out of view: for the
                Categories and Items screens, and whenever the ⤢ button is on
   A toolbar plugin can't see how much room that is. So for full size it asks for more than any
   window has: Standard Notes then gives it the editor's space and cuts off the rest, and an
   IntersectionObserver sees the cut and shrinks the frame to exactly what is visible. The same
   observer keeps the open panel from ever being taller than the window has room for.
   (Earlier versions had a drag handle. Standard Notes runs a plugin in a frame of its own, which
   gets no pointer events once the pointer leaves it, so in the desktop app the drag stopped at
   Standard Notes' own bar above the panel.)
   ctx: { el, relay(), sheet() } */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};
  GS.ui = GS.ui || {};

  var COLLAPSED = 30, MIN = 140;

  GS.ui.createLayout = function (ctx) {
    var el = ctx.el, open = false, hidden = false, full = false, wasFull = false;
    var lastH = -1;                  // -1: no size sent yet
    var fitCap = Infinity;           // the room there is, once a cut-off frame has shown it
    var lastW = window.innerWidth;

    function screenH() { return (window.screen && screen.height) || 800; }
    function maxHeight() { return Math.max(320, Math.min(560, Math.round(screenH() * 0.45))); }
    function bigger() { return Math.max(1200, screenH() + 200); }   // more than any window has room for
    function isFull() { return open && (full || !!ctx.sheet()); }

    function wanted() {
      if (hidden) return 0;
      if (!open) return COLLAPSED;
      if (isFull()) return Math.min(bigger(), fitCap);
      var extra = el.saveBar.hidden ? 0 : el.saveBar.offsetHeight;
      return Math.max(MIN, Math.min(el.inner.offsetHeight + extra + 4, maxHeight(), fitCap));
    }

    function send(h) {
      var relay = ctx.relay();
      if (!relay || h === lastH) return;
      lastH = h;
      try { relay.setSize('100%', h); } catch (e) { /* not available */ }
    }
    function fit() {
      var f = isFull();
      if (f && !wasFull) fitCap = Infinity;   // going full: measure the room again, the window may have changed
      wasFull = f;
      el.app.classList.toggle('full', f);
      send(wanted());
    }

    function show() { el.strip.hidden = hidden || open; el.panel.hidden = hidden || !open; }
    function setOpen(v) {
      open = !!v;
      if (open) hidden = false;
      else { full = false; showFull(); }   // it opens at the smaller size next time
      show();
      fit();
    }
    // Only a collapsed plugin hides: an open panel stays until it is closed.
    function setHidden(v) {
      hidden = !!v && !open;
      show();
      fit();
    }
    function showFull() {
      var label = ctx.t(full ? 'fullOff' : 'fullOn');
      el.fullBtn.setAttribute('aria-pressed', String(full));
      el.fullBtn.setAttribute('aria-label', label); el.fullBtn.title = label;
    }
    function setFull(v) { full = !!v; showFull(); fit(); }

    // ---------- never taller than the window has room for ----------
    // Right after the frame changes size the observer can briefly report the old size as the visible
    // part, so a cut only counts when it is still there a moment later.
    if (window.IntersectionObserver && window.parent !== window) {
      var steps = [], seen = { cut: 0, visible: 0 }, cutTimer = 0;
      for (var i = 0; i <= 100; i++) steps.push(i / 100);
      new IntersectionObserver(function (entries) {
        var en = entries[entries.length - 1];
        seen = { cut: en.isIntersecting ? en.boundingClientRect.height - en.intersectionRect.height : 0, visible: en.intersectionRect.height };
        if (seen.cut > 2) { if (!cutTimer) cutTimer = setTimeout(applyCut, 150); return; }
        clearTimeout(cutTimer); cutTimer = 0;
      }, { threshold: steps }).observe(document.documentElement);
      var applyCut = function () {
        cutTimer = 0;
        if (!open || seen.cut <= 2 || lastH <= COLLAPSED) return;
        fitCap = Math.max(MIN, Math.floor(seen.visible));
        fit();
      };
    }
    // A wider or narrower frame means the window was resized: look for the room again.
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth; fitCap = Infinity;
      fit();
    });

    el.fullBtn.addEventListener('click', function () { setFull(!full); });
    setFull(false);

    return { fit: fit, setOpen: setOpen, isOpen: function () { return open; },
             setHidden: setHidden, isHidden: function () { return hidden; },
             setFull: setFull, isFull: function () { return full; } };
  };
})(typeof self !== 'undefined' ? self : globalThis);
