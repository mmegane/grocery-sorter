// Copies the official Standard Notes component relay into docs/js/vendor (when it is installed
// in node_modules) and stamps ?v=<version from docs/ext.json> on every local file reference in
// every HTML page in docs/, so browsers fetch changed files after an update.  Usage: npm run vendor
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const src = path.join(root, 'node_modules/@standardnotes/component-relay/dist/dist.js');
const out = path.join(root, 'docs/js/vendor/component-relay.js');
if (fs.existsSync(src)) {
  const code = fs.readFileSync(src, 'utf8').replace(/\n?\/\/# sourceMappingURL=.*$/m, '').trim();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, '/* @standardnotes/component-relay (AGPL-3.0, Standard Notes Ltd): the official library that talks to Standard Notes. Unmodified. */\n' + code + '\n');
  console.log('vendored component-relay', (code.length / 1024).toFixed(1) + ' KB');
} else {
  console.log('component-relay not installed; keeping docs/js/vendor/component-relay.js');
}
const version = JSON.parse(fs.readFileSync(path.join(root, 'docs/ext.json'), 'utf8')).version;
for (const name of fs.readdirSync(path.join(root, 'docs')).filter((f) => f.endsWith('.html'))) {
  const file = path.join(root, 'docs', name);
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(/((?:src|href)="(?:js|css)\/[^"?]+)(?:\?v=[0-9A-Za-z.-]*)?"/g, '$1?v=' + version + '"');
  fs.writeFileSync(file, after);
  console.log(name + ': stamped ?v=' + version + ' on', (after.match(/(?:src|href)="(?:js|css)\/[^"]+\?v=/g) || []).length, 'file references');
}
