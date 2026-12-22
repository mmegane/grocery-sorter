// Boots a page of docs/ (editor.html by default) in jsdom with all its scripts inlined, behind a
// mock Standard Notes host that behaves like the real one where it matters:
// - registers the plugin and answers stream-context-item with the note;
// - save-items replaces the note's content with what the plugin sent (as ComponentViewer's
//   setCustomContent does), keeps the note type, refuses locked notes, and replies (the relay
//   alerts after 5 s without a reply); like Standard Notes, it doesn't echo a plugin's own save;
// - set-component-data replaces the plugin's data.
// Every message is kept, so tests can prove exactly what was written and when.
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs'), path = require('path');
const DOCS = path.join(__dirname, '..', '..', 'docs');

const pages = {};
function inlinedHtml(page) {
  if (!pages[page]) {
    pages[page] = fs.readFileSync(path.join(DOCS, page), 'utf8')
      .replace(/<link rel="stylesheet"[^>]*>/, '')
      .replace(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g, (m, src) =>
        '<script>' + fs.readFileSync(path.join(DOCS, src), 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
  }
  return pages[page];
}
const ORIGIN = 'https://app.standardnotes.test';
const WRITE_ACTIONS = ['save-items', 'create-item', 'create-items', 'delete-items', 'delete-item', 'associate-item', 'deassociate-item'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const copy = o => JSON.parse(JSON.stringify(o));

function noteWith(text, title = 'Groceries', extra = {}, uuid = 'note-1') {
  return { uuid, content_type: 'Note', isMetadataUpdate: false,
    content: Object.assign({ title, text, noteType: 'task', editorIdentifier: 'io.github.test.grocery-sorter', references: [],
      appData: { 'org.standardnotes.sn': { locked: false } } }, extra) };
}

// silent: the host never answers stream-context-item (a note that never arrives).
// framed: false runs the page on its own, as when it is opened in a browser.
function boot({ page = 'editor.html', navLang = 'en-US', note, componentData = {}, query = '', silent = false, framed = true } = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(String(e.stack || e)));
  vc.on('error', e => errors.push(String(e)));
  const host = { sent: [], sizes: [], alerts: [], saves: [], componentData: copy(componentData), streamMsg: null, note: note || noteWith('') };
  const fakeParent = {
    postMessage(msg) {
      host.sent.push(msg);
      if (msg.action === 'stream-context-item') { host.streamMsg = msg; if (!silent) host.pushNote(); }
      else if (msg.action === 'set-size') host.sizes.push(msg.data.height);
      else if (msg.action === 'set-component-data') host.componentData = copy(msg.data.componentData);
      else if (msg.action === 'save-items') {
        const items = msg.data.items;
        host.saves.push(copy(items));
        items.forEach(it => {
          if (it.uuid !== host.note.uuid) throw new Error('saved an item that is not the note: ' + it.uuid);
          if (host.note.content.appData['org.standardnotes.sn'].locked) return;   // Standard Notes refuses, with its own alert
          const kept = { noteType: host.note.content.noteType, editorIdentifier: host.note.content.editorIdentifier };
          host.note = Object.assign({}, host.note, { content: Object.assign(copy(it.content), kept) });
        });
        host.reply(msg, 'reply', {});
      }
    },
  };
  const captured = { copies: [], downloads: [], clipboardOk: true };
  const dom = new JSDOM(inlinedHtml(page), {
    url: 'https://plugins.example.test/grocery-sorter/' + page + query,
    runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      if (framed) Object.defineProperty(w, 'parent', { configurable: true, get: () => fakeParent });
      Object.defineProperty(w.navigator, 'language', { configurable: true, get: () => navLang });
      Object.defineProperty(w.navigator, 'languages', { configurable: true, get: () => [navLang] });
      w.alert = m => host.alerts.push(String(m));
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
      w.HTMLElement.prototype.scrollIntoView = function () {};
    },
  });
  const w = dom.window, d = w.document;
  const toPlugin = data => w.dispatchEvent(new w.MessageEvent('message', { data, origin: ORIGIN }));
  host.reply = (orig, action, data) => toPlugin({ action, data, original: { messageId: orig.messageId } });
  host.register = () => toPlugin({ action: 'component-registered', sessionKey: 'sess-1', componentData: host.componentData,
    data: { uuid: 'comp-1', environment: 'web', platform: 'web-desktop', activeThemeUrls: [] } });
  // A change made elsewhere (another device, Standard Notes itself): the newest note is streamed.
  host.pushNote = n => { if (n) host.note = n; if (host.streamMsg) host.reply(host.streamMsg, 'reply', { item: copy(host.note) }); };
  host.edit = fn => { const n = copy(host.note); fn(n.content, n); host.pushNote(n); };
  host.text = () => host.note.content.text;
  host.dataWrites = () => host.sent.filter(m => m.action === 'set-component-data').length;
  host.settings = () => host.componentData.settings;

  const $ = id => d.getElementById(id);
  const el = x => (typeof x === 'string' ? (d.getElementById(x) || d.querySelector(x)) : x);
  const click = x => el(x).dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const change = (x, value) => {
    const e = el(x);
    if (value !== undefined) { if (e.type === 'checkbox') e.checked = value; else e.value = value; }
    e.dispatchEvent(new w.Event('change', { bubbles: true }));
  };
  const input = (x, value) => { const e = el(x); e.value = value; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const text = x => el(x).textContent.trim();
  const key = (target, k, extra) => el(target).dispatchEvent(new w.KeyboardEvent('keydown', Object.assign({ key: k, bubbles: true, cancelable: true }, extra)));
  const submit = () => $('addForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  const add = value => { $('addInput').value = value; submit(); };
  const paste = (x, data) => {
    const ev = new w.Event('paste', { bubbles: true, cancelable: true });
    ev.clipboardData = { getData: type => (type === 'text/plain' ? data : '') };
    el(x).dispatchEvent(ev);
    return ev.defaultPrevented;
  };
  const readBlob = blob => new Promise(res => { const r = new w.FileReader(); r.onload = () => res(r.result); r.readAsText(blob); });
  const writes = () => host.sent.filter(m => WRITE_ACTIONS.includes(m.action));
  // the list as shown: '# Group' headings and '[ ] item' / '[x] item' rows
  const shown = () => [...d.querySelectorAll('#list .gh .gname, #list .it')].map(e =>
    e.classList.contains('it') ? (e.classList.contains('checked') ? '[x] ' : '[ ] ') + (e.querySelector('.tx') ? e.querySelector('.tx').textContent : '(editing)') : '# ' + e.textContent);
  const row = name => [...d.querySelectorAll('#list .it')].find(li => li.querySelector('.tx') && li.querySelector('.tx').textContent === name);
  const toast = () => ($('toast').hidden ? '' : $('toastText').textContent);
  const menu = act => { click('menuBtn'); click(d.querySelector('#menu [data-act="' + act + '"]')); };
  return { w, d, $, host, errors, captured, click, change, input, text, key, submit, add, paste, readBlob, writes, shown, row, toast, menu, close: () => w.close() };
}

// Boots and waits until the plugin has registered and drawn the note.
async function ready(opts) {
  const p = boot(opts);
  await sleep(30);
  p.host.register();
  await sleep(60);
  return p;
}

module.exports = { boot, ready, noteWith, sleep, ORIGIN };
