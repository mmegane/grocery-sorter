/* Grocery Sorter: clipboard and file-download helpers (these need the DOM). */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};

  // Copy with both flavours: rich HTML (pastes as real Super checkboxes) and Markdown text.
  // Uses a copy event on a selected, read-only textarea, which works inside sandboxed iframes.
  function copyRich(html, text) {
    var ta = document.createElement('textarea'), ok = false;
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select(); try { ta.setSelectionRange(0, text.length); } catch (e) { /* ignore */ }
    function onCopy(e) {
      if (html != null) e.clipboardData.setData('text/html', html);
      e.clipboardData.setData('text/plain', text);
      e.preventDefault();
    }
    document.addEventListener('copy', onCopy, true);
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.removeEventListener('copy', onCopy, true);
    document.body.removeChild(ta);
    return ok;
  }

  // Calls onDone() on success, onFail() when the browser refuses both ways of copying.
  function copyOut(html, text, onDone, onFail) {
    if (copyRich(html, text)) { onDone(); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(onDone, onFail);
    else onFail();
  }

  function downloadText(name, text) {
    var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
  }

  GS.clip = { copyRich: copyRich, copyOut: copyOut, downloadText: downloadText };
})(typeof self !== 'undefined' ? self : globalThis);
