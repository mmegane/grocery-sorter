/* Grocery Sorter: panel layout. Owns the hidden/collapsed/open state and the height the plugin
   asks Standard Notes for (a toolbar plugin sizes its own panel), including the resize handle.
   Hidden means a height of 0: on notes it isn't used on, nothing of the plugin shows but the
   bar with its name that Standard Notes draws above every toolbar plugin.

   How the handle works, and why:
   In Standard Notes the plugin is an iframe from another site. Chrome and the desktop app run such
   an iframe in a process of its own, and stop sending it pointer events as soon as the pointer
   leaves it, pointer capture or not. The handle sits at the top edge of the panel, so a drag upward
   leaves the frame on its first movement. So pressing the handle first grows the frame upward,
   giving the pointer room, while the panel stays drawn at its own size at the bottom of it. The
   panel's top edge then follows the pointer inside the frame, the frame grows again whenever the
   pointer nears its top, and the real size is set when the button is released. Standard Notes keeps
   the frame's bottom edge in place, so heights are measured from there.
   An IntersectionObserver notices when the frame has become taller than the window has room for
   (its bottom is cut off) and shrinks it to what fits.
   ctx: { el, relay(), sheet() } */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};
  GS.ui = GS.ui || {};

  var COLLAPSED = 30, GRAB = 18, MIN = 140;
  var PRESS_ROOM = 150;   // room added above the panel the moment the handle is pressed
  var HEADROOM = 300;     // room kept above the panel's edge whenever the frame has to grow
  var EDGE = 150;         // grow when the panel's edge comes this close to the frame's top

  GS.ui.createLayout = function (ctx) {
    var el = ctx.el, open = false, hidden = false, userH = 0, lastH = -1;   // -1: no size sent yet
    var fitCap = Infinity;          // tallest frame the window has room for, once it has been found
    var drag = null, settleTimer = 0, watchdog = 0, lastW = window.innerWidth;

    function screenH() { return (window.screen && screen.height) || 800; }
    function maxHeight() { return Math.max(400, Math.min(720, Math.round(screenH() * 0.6))); }
    function dragMax() { return Math.round(screenH() * 0.85); }
    function capped(h) { return Math.max(MIN, Math.min(h, fitCap, dragMax())); }
    function formKey() { return Math.min((window.screen && screen.width) || 1000, screenH()) < 700 ? 'm' : 'd'; }

    function wanted() {
      if (hidden) return 0;
      if (!open) return COLLAPSED;
      if (drag) return drag.frameH;
      if (ctx.sheet()) return capped(Math.max(userH, maxHeight()));
      if (userH) return capped(userH);
      var extra = GRAB + (el.saveBar.hidden ? 0 : el.saveBar.offsetHeight);
      return capped(Math.min(el.inner.offsetHeight + extra + 4, maxHeight()));
    }
    function currentHeight() { return lastH > 0 ? lastH : wanted(); }

    function send(h) {
      var relay = ctx.relay();
      if (!relay || h === lastH) return;
      lastH = h;
      try { relay.setSize('100%', h); } catch (e) { /* not available */ }
    }
    function fit() { send(wanted()); }

    function show() { el.strip.hidden = hidden || open; el.panel.hidden = hidden || !open; }
    function setOpen(v) {
      open = !!v;
      if (open) hidden = false;
      else endDrag(false);
      show();
      el.grab.hidden = !ctx.relay() || window.parent === window;   // nothing to resize outside Standard Notes
      fit();
    }
    // Only a collapsed plugin hides: an open panel stays until it is closed.
    function setHidden(v) {
      hidden = !!v && !open;
      show();
      fit();
    }
    function setUserHeight(h) {
      userH = h ? Math.max(MIN, Math.min(dragMax(), Math.round(h))) : 0;
      fit();
    }

    // ---------- dragging the handle ----------
    // Heights are in the units the host is asked for; the host may draw a border on the iframe
    // outside our document (Standard Notes draws 1px), which `border` accounts for.
    function showPanel(h) { el.panel.style.height = Math.max(0, h - drag.border) + 'px'; }

    function growTo(h) {
      h = capped(h);
      if (h <= drag.frameH) return;
      drag.frameH = h;
      send(h);
    }

    function startDrag(e) {
      var h0 = currentHeight(), now = Date.now();
      clearTimeout(settleTimer);
      drag = {
        pid: e.pointerId, h0: h0, h: h0, frameH: h0, moved: false,
        border: Math.max(0, Math.min(4, h0 - window.innerHeight)),
        d0: window.innerHeight - e.clientY,      // the pointer's distance from the frame's bottom edge
        dist: window.innerHeight - e.clientY, top: e.clientY, up: 0, seen: now, retries: 0,
        inner: window.innerHeight, shift: 0, shiftAt: 0
      };
      el.app.classList.add('resizing');
      el.grab.classList.add('dragging');
      showPanel(h0);
      growTo(h0 + PRESS_ROOM);
      clearInterval(watchdog);
      watchdog = setInterval(checkLost, 100);
    }

    // Events stop arriving when the pointer gets above the frame faster than the frame grows. If
    // the last events were a quick move up near the frame's top, grow it again to catch the pointer.
    // If the button was released out there, no event says so; the next move over the panel does,
    // and after a long silence the drag simply ends.
    function checkLost() {
      var d = drag, quiet = d ? Date.now() - d.seen : 0;
      if (!d) return;
      if (quiet > 6000) { endDrag(true); return; }
      if (quiet > 120 && d.top < EDGE + 40 && d.up > 0.25 && d.retries < 4) { d.retries++; growTo(d.frameH + HEADROOM); }
    }

    // The pointer's distance from the frame's bottom edge, which stays put while the frame grows upward.
    // Just after the frame changes size, Chrome can deliver an event measured against the frame's old
    // position (or its old size). Such a reading is off by exactly the change, so the plausible readings
    // are compared and the one closest to where the pointer just was is kept: real movement between
    // two events is far smaller than a growth of 100-300px.
    function pointerDist(e, now) {
      var d = drag, inner = window.innerHeight, dist = inner - e.clientY;
      if (inner !== d.inner) { d.shift = inner - d.inner; d.shiftAt = now; d.inner = inner; }
      var options = [dist], pending = d.frameH - d.border - inner;
      if (d.shift && now - d.shiftAt < 80) options.push(dist - d.shift);
      if (pending > 1) options.push(dist + pending);
      return options.reduce(function (best, o) { return Math.abs(o - d.dist) < Math.abs(best - d.dist) ? o : best; });
    }

    function moveDrag(e, last) {
      var d = drag, now = Date.now(), inner = window.innerHeight;
      var dist = pointerDist(e, now), raw = d.h0 + dist - d.d0;
      d.up = (dist - d.dist) / Math.max(1, now - d.seen);   // upward speed, px per ms
      d.dist = dist; d.top = e.clientY; d.seen = now; d.retries = 0;
      var h = Math.round(capped(raw));
      if (Math.abs(h - d.h0) >= 2) d.moved = true;
      d.h = h;
      showPanel(Math.min(h, inner + d.border));   // never taller than the frame is right now
      if (!last && h > d.frameH - EDGE) growTo(h + HEADROOM);
    }

    function endDrag(commit) {
      if (!drag) return;
      var d = drag;
      drag = null;
      clearInterval(watchdog);
      el.grab.classList.remove('dragging');
      try { if (el.grab.hasPointerCapture && el.grab.hasPointerCapture(d.pid)) el.grab.releasePointerCapture(d.pid); } catch (x) { /* ignore */ }
      if (commit && d.moved) userH = Math.max(MIN, Math.min(dragMax(), d.h));
      fit();
      settle(d.border);
    }

    // Keep drawing the panel at its final size at the bottom of the frame until the frame has
    // actually shrunk to it, so nothing flickers; then return to the normal layout.
    function settle(border) {
      var h = lastH;
      el.panel.style.height = Math.max(0, h - border) + 'px';
      function done() {
        clearTimeout(settleTimer);
        window.removeEventListener('resize', check);
        if (drag) return;                        // a new drag started meanwhile
        el.app.classList.remove('resizing');
        el.panel.style.height = '';
      }
      function check() { if (Math.abs(window.innerHeight + border - h) <= 1) done(); }
      clearTimeout(settleTimer);
      window.addEventListener('resize', check);
      settleTimer = setTimeout(done, 600);
      check();
    }

    el.grab.addEventListener('pointerdown', function (e) {
      if (!open || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      try { el.grab.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      startDrag(e);
      e.preventDefault();
    });
    // On the whole document: once the frame has grown, the pointer is over other parts of the panel.
    document.addEventListener('pointermove', function (e) {
      if (!drag || (e.pointerType !== 'mouse' && e.pointerId !== drag.pid)) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) { endDrag(true); return; }   // released outside the frame
      moveDrag(e);
    }, true);
    document.addEventListener('pointerup', function (e) {
      if (!drag || (e.pointerType !== 'mouse' && e.pointerId !== drag.pid)) return;
      moveDrag(e, true);    // where the button came up is where the edge goes
      endDrag(true);
    }, true);
    document.addEventListener('pointercancel', function (e) { if (drag && e.pointerId === drag.pid) endDrag(true); }, true);
    window.addEventListener('blur', function () { if (drag) endDrag(true); });
    // Escape during a drag puts the size back. It runs first, so it doesn't also close a sheet.
    window.addEventListener('keydown', function (e) {
      if (drag && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endDrag(false); }
    }, true);

    el.grab.addEventListener('dblclick', function () { setUserHeight(0); });
    el.grab.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 80 : 24;
      if (e.key === 'ArrowUp') { setUserHeight(currentHeight() + step); e.preventDefault(); }
      else if (e.key === 'ArrowDown') { setUserHeight(currentHeight() - step); e.preventDefault(); }
      else if (e.key === 'Home' || e.key === 'Escape') { setUserHeight(0); e.preventDefault(); }
    });

    // ---------- never taller than the window has room for ----------
    // Standard Notes lets the toolbar grow into the editor's space; past that, the frame's bottom is
    // cut off. Right after the frame changes size the observer can briefly report the old size as
    // the visible part, so a cut only counts when it is still there a moment later.
    if (window.IntersectionObserver && window.parent !== window) {
      var steps = [], seen = { cut: 0, visible: 0 }, cutTimer = 0;
      for (var i = 0; i <= 100; i++) steps.push(i / 100);
      new IntersectionObserver(function (entries) {
        var en = entries[entries.length - 1], whole = en.boundingClientRect.height;
        seen = { cut: en.isIntersecting ? whole - en.intersectionRect.height : 0, visible: en.intersectionRect.height };
        if (seen.cut > 2) { if (!cutTimer) cutTimer = setTimeout(applyCut, 150); return; }
        clearTimeout(cutTimer); cutTimer = 0;
        if (en.isIntersecting && whole + 1 > fitCap) fitCap = Infinity;   // shown whole at this size: the cap was wrong
      }, { threshold: steps }).observe(document.documentElement);
      var applyCut = function () {
        cutTimer = 0;
        if (!open || seen.cut <= 2 || lastH <= COLLAPSED) return;   // also nothing to do while hidden
        fitCap = Math.max(MIN, Math.floor(seen.visible));
        if (drag) {
          drag.frameH = Math.min(drag.frameH, fitCap);
          if (drag.h > drag.frameH) { drag.h = drag.frameH; showPanel(drag.h); }
          send(drag.frameH);
        } else fit();
      };
    }
    // A wider or narrower frame means the window was resized: look for the room again.
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth; fitCap = Infinity;
      if (!drag) fit();
    });

    return { fit: fit, setOpen: setOpen, isOpen: function () { return open; },
             setHidden: setHidden, isHidden: function () { return hidden; },
             setUserHeight: setUserHeight, getUserHeight: function () { return userH; },
             currentHeight: currentHeight, formKey: formKey, COLLAPSED: COLLAPSED };
  };
})(typeof self !== 'undefined' ? self : globalThis);
