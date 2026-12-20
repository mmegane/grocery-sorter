// Boots docs/index.html in jsdom with all its scripts inlined, behind a mock Standard Notes host.
// The host registers the plugin, answers stream-context-item, records set-size and component data,
// and keeps every message so tests can prove the plugin never writes a note.
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs'), path = require('path');
const DOCS = path.join(__dirname, '..', '..', 'docs');

function inlinedHtml() {
  return fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8')
    .replace(/<link rel="stylesheet"[^>]*>/, '')
    .replace(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g, (m, src) =>
      '<script>' + fs.readFileSync(path.join(DOCS, src), 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
}
const HTML = inlinedHtml();
const ORIGIN = 'https://app.standardnotes.test';
const WRITE_ACTIONS = ['save-items', 'create-item', 'create-items', 'delete-items', 'delete-item', 'associate-item', 'deassociate-item'];
const sleep = ms => new Promise(r => setTimeout(r, ms));

function noteWith(text, title = 'Groceries', extra = {}, uuid = 'note-1') {
  return { uuid, content_type: 'Note', isMetadataUpdate: false,
    content: Object.assign({ title, text, appData: { 'org.standardnotes.sn': { locked: false } } }, extra) };
}

// silent: the host never answers stream-context-item (a note that never arrives).
function boot({ navLang = 'en-US', note, componentData = {}, query = '', silent = false } = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String(e.stack || e)));
  vc.on('error', e => errors.push(String(e)));
  const host = { sent: [], sizes: [], componentData: JSON.parse(JSON.stringify(componentData)), streamMsg: null, note: note || noteWith('') };
  const fakeParent = {
    postMessage(msg) {
      host.sent.push(msg);
      if (msg.action === 'stream-context-item') { host.streamMsg = msg; if (!silent) host.pushNote(); }
      else if (msg.action === 'set-size') host.sizes.push(msg.data.height);
      else if (msg.action === 'set-component-data') host.componentData = JSON.parse(JSON.stringify(msg.data.componentData));
    },
  };
  const captured = { copies: [], downloads: [], clipboardOk: true };
  const dom = new JSDOM(HTML, {
    url: 'https://plugins.example.test/grocery-sorter/index.html' + query,
    runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, 'parent', { configurable: true, get: () => fakeParent });
      Object.defineProperty(w.navigator, 'language', { configurable: true, get: () => navLang });
      Object.defineProperty(w.navigator, 'languages', { configurable: true, get: () => [navLang] });
      w.document.execCommand = cmd => {   // clipboard: a copy event the page fills in
        if (cmd !== 'copy' || !captured.clipboardOk) return false;
        const data = {}, ev = new w.Event('copy', { bubbles: true, cancelable: true });
        ev.clipboardData = { setData: (type, v) => { data[type] = v; } };
        w.document.dispatchEvent(ev);
        captured.copies.push(data);
        return true;
      };
      const blobs = new Map();               // downloads: recorded instead of navigating
      w.URL.createObjectURL = blob => { const u = 'blob:test/' + blobs.size; blobs.set(u, blob); return u; };
      w.URL.revokeObjectURL = () => {};
      w.HTMLAnchorElement.prototype.click = function () { if (this.download) captured.downloads.push({ name: this.download, blob: blobs.get(this.href) }); };
    },
  });
  const w = dom.window, d = w.document;
  const toPlugin = data => w.dispatchEvent(new w.MessageEvent('message', { data, origin: ORIGIN }));
  host.reply = (orig, action, data) => toPlugin({ action, data, original: { messageId: orig.messageId } });
  host.register = () => toPlugin({ action: 'component-registered', sessionKey: 'sess-1', componentData: host.componentData,
    data: { uuid: 'comp-1', environment: 'web', platform: 'web-desktop', activeThemeUrls: [] } });
  host.pushNote = n => { if (n) host.note = n; if (host.streamMsg) host.reply(host.streamMsg, 'reply', { item: JSON.parse(JSON.stringify(host.note)) }); };
  host.streams = () => host.sent.filter(m => m.action === 'stream-context-item').length;
  host.dataWrites = () => host.sent.filter(m => m.action === 'set-component-data').length;
  host.lastSize = () => host.sizes[host.sizes.length - 1];

  const $ = id => d.getElementById(id);
  const click = x => (typeof x === 'string' ? $(x) : x).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const change = (x, value) => {
    const e = typeof x === 'string' ? $(x) : x;
    if (value !== undefined) { if (e.type === 'checkbox') e.checked = value; else e.value = value; }
    e.dispatchEvent(new w.Event('change', { bubbles: true }));
  };
  const text = id => $(id).textContent.trim();
  // jsdom has no PointerEvent constructor: decorate a MouseEvent. The left button is held while
  // pressing and moving, unless `buttons` says otherwise.
  const pointer = (target, type, props) => {
    const held = type === 'pointerdown' || type === 'pointermove' ? 1 : 0;
    const ev = new w.MouseEvent(type, Object.assign({ bubbles: true, cancelable: true, button: 0, buttons: held }, props));
    Object.defineProperty(ev, 'pointerId', { value: (props && props.pointerId) || 1 });
    Object.defineProperty(ev, 'pointerType', { value: (props && props.pointerType) || 'mouse' });
    (typeof target === 'string' ? $(target) : target).dispatchEvent(ev);
  };
  const key = (target, k, extra) => (typeof target === 'string' ? $(target) : target)
    .dispatchEvent(new w.KeyboardEvent('keydown', Object.assign({ key: k, bubbles: true, cancelable: true }, extra)));
  const readBlob = blob => new Promise(res => { const r = new w.FileReader(); r.onload = () => res(r.result); r.readAsText(blob); });
  const writes = () => host.sent.filter(m => WRITE_ACTIONS.includes(m.action));
  const headings = () => [...d.querySelectorAll('#preview h3')].map(h => h.textContent);
  return { w, d, $, host, errors, captured, click, change, text, pointer, key, readBlob, writes, headings, close: () => w.close() };
}

module.exports = { boot, noteWith, sleep, ORIGIN };
