// Standard Notes' side of the component protocol for a note type ("editor-editor") plugin, as
// ComponentViewer does it: registers the plugin with its data and the active themes, streams the
// note, applies saves by replacing the note's content (keeping the note type), refuses saves on a
// locked note, replies to every save, and stores set-component-data. It doesn't echo a plugin's
// own save back, as Standard Notes doesn't.
// ?locked=1 locks the note. ?theme=1 activates a dark theme. ?platform=ios says it is the iPhone app.
window.__sent = []; window.__saves = []; window.__data = {}; window.__paste = null; window.__refused = 0;
var q = new URLSearchParams(location.search), ed = document.getElementById('editor-iframe'), streamMsg = null;
try { window.__data = JSON.parse(q.get('data') || '{}'); } catch (e) { /* none */ }
window.__note = { uuid: 'n1', content_type: 'Note', isMetadataUpdate: false,
  content: { title: 'Groceries', text: q.get('text') || '', noteType: 'task', editorIdentifier: 'io.github.test.grocery-sorter', references: [],
    appData: { 'org.standardnotes.sn': { locked: q.get('locked') === '1' } } } };
function toPlugin(m) { ed.contentWindow.postMessage(m, '*'); }
function reply(orig, action, data) { toPlugin({ action: action, data: data, original: { messageId: orig.messageId } }); }
window.__push = function () { if (streamMsg) reply(streamMsg, 'reply', { item: JSON.parse(JSON.stringify(window.__note)) }); };
window.__changeElsewhere = function (text) { window.__note.content.text = text; window.__push(); };
window.addEventListener('message', function (e) {
  if (e.source !== ed.contentWindow) return;
  var m = e.data; window.__sent.push(m.action);
  if (m.action === 'stream-context-item') { streamMsg = m; window.__push(); }
  else if (m.action === 'set-component-data') window.__data = m.data.componentData;
  else if (m.action === 'save-items') {
    m.data.items.forEach(function (it) {
      if (window.__note.content.appData['org.standardnotes.sn'].locked) { window.__refused++; return; }
      var kept = { noteType: window.__note.content.noteType, editorIdentifier: window.__note.content.editorIdentifier };
      window.__note = Object.assign({}, window.__note, { content: Object.assign(it.content, kept) });
      window.__saves.push(it.content.text);
    });
    reply(m, 'reply', {});
  }
});
document.getElementById('paste').addEventListener('paste', function (e) {
  window.__paste = { html: e.clipboardData.getData('text/html'), text: e.clipboardData.getData('text/plain') };
  e.preventDefault();
});
ed.addEventListener('load', function () {
  toPlugin({ action: 'component-registered', sessionKey: 'k1', componentData: window.__data,
    data: { uuid: 'comp', environment: q.get('platform') === 'ios' ? 'native-mobile-web' : 'desktop', platform: q.get('platform') || 'windows-desktop',
            activeThemeUrls: q.get('theme') ? [location.origin + '/theme.css'] : [] } });
});
ed.src = q.get('plugin');   // set last, so the load listener above always exists first
