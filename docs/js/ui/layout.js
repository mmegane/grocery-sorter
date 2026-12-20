/* Grocery Sorter: panel layout. Owns the collapsed/open state and the height the plugin asks
   Standard Notes for (a toolbar plugin sizes its own panel), including the draggable handle.
   ctx: { el, relay(), sheet() } */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};
  GS.ui = GS.ui || {};

  var COLLAPSED = 30, GRAB = 12, MIN = 140;

  GS.ui.createLayout = function (ctx) {
    var el = ctx.el, open = false, userH = 0, lastH = 0, drag = null, raf = 0, latest = 0;

    function screenH() { return (window.screen && screen.height) || 800; }
    function maxHeight() { return Math.max(400, Math.min(720, Math.round(screenH() * 0.6))); }
    function dragMax() { return Math.round(screenH() * 0.85); }
    function formKey() { return Math.min((window.screen && screen.width) || 1000, screenH()) < 700 ? 'm' : 'd'; }

    function wanted() {
      if (!open) return COLLAPSED;
      if (ctx.sheet()) return Math.max(userH, maxHeight());
      if (userH) return userH;
      var extra = GRAB + (el.saveBar.hidden ? 0 : el.saveBar.offsetHeight);
      return Math.max(MIN, Math.min(el.inner.offsetHeight + extra + 4, maxHeight()));
    }
    function currentHeight() { return lastH || wanted(); }

    function fit() {
      var relay = ctx.relay();
      if (!relay) return;
      var h = wanted();
      if (h === lastH) return;
      lastH = h;
      try { relay.setSize('100%', h); } catch (e) { /* not available */ }
    }

    function setOpen(v) {
      open = !!v;
      el.strip.hidden = open; el.panel.hidden = !open;
      el.grab.hidden = !ctx.relay() || window.parent === window;   // nothing to resize outside Standard Notes
      fit();
    }
    function setUserHeight(h) {
      userH = h ? Math.max(MIN, Math.min(dragMax(), Math.round(h))) : 0;
      fit();
    }

    // The panel grows upward while you drag, so the iframe moves under the pointer and clientY alone
    // would drift. screenY does not move with the iframe, but some environments (touch emulation,
    // some WebViews) report it in a different scale. So the first move decides: before any resize has
    // landed the iframe hasn't moved, and a trustworthy screenY changes exactly like clientY. If it
    // doesn't, clientY is used, corrected by the iframe's own height change (the pointer's distance
    // from the panel's bottom edge is clientY - innerHeight, which only the pointer changes).
    function heightFor(e) {
      var d = drag;
      if (!d.mode) {
        var ds = e.screenY - d.sy, dc = e.clientY - d.cy;
        if (!ds && !dc) return d.h;
        d.mode = typeof e.screenY === 'number' && d.sy && Math.abs(ds - dc) <= 1 ? 'screen' : 'client';
      }
      return d.mode === 'screen' ? d.h + (d.sy - e.screenY)
                                 : d.h + (d.cy - d.ih) - (e.clientY - window.innerHeight);
    }
    function flush() { if (raf) { cancelAnimationFrame(raf); raf = 0; setUserHeight(latest); } }

    el.grab.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = { pid: e.pointerId, h: currentHeight(), sy: e.screenY, cy: e.clientY, ih: window.innerHeight, mode: null };
      el.grab.classList.add('dragging');
      try { el.grab.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      e.preventDefault();
    });
    el.grab.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.pid) return;
      latest = heightFor(e);
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; setUserHeight(latest); });
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.pid)) return;
      flush(); drag = null; el.grab.classList.remove('dragging');
    }
    el.grab.addEventListener('pointerup', endDrag);
    el.grab.addEventListener('pointercancel', endDrag);
    el.grab.addEventListener('dblclick', function () { setUserHeight(0); });
    el.grab.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 80 : 24;
      if (e.key === 'ArrowUp') { setUserHeight(currentHeight() + step); e.preventDefault(); }
      else if (e.key === 'ArrowDown') { setUserHeight(currentHeight() - step); e.preventDefault(); }
      else if (e.key === 'Home' || e.key === 'Escape') { setUserHeight(0); e.preventDefault(); }
    });

    return { fit: fit, setOpen: setOpen, isOpen: function () { return open; },
             setUserHeight: setUserHeight, getUserHeight: function () { return userH; },
             currentHeight: currentHeight, formKey: formKey, COLLAPSED: COLLAPSED };
  };
})(typeof self !== 'undefined' ? self : globalThis);
