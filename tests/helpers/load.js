// Loads the browser modules (docs/js/*.js) in dependency order and returns the shared GS namespace.
// Pass a module name to stop after it, e.g. load('classify').
const path = require('path');
const dir = path.join(__dirname, '..', '..', 'docs', 'js');
const ORDER = ['words', 'classify', 'notes', 'sorter', 'output', 'settings', 'i18n'];
module.exports = function load(only) {
  delete globalThis.GS;
  ORDER.slice(0, only ? ORDER.indexOf(only) + 1 : ORDER.length).forEach(m => {
    const file = path.join(dir, m + '.js');
    delete require.cache[require.resolve(file)];
    require(file);
  });
  return globalThis.GS;
};
