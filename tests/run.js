// Runs every tests/*.test.js file (Node only, no browser needed) and exits non-zero on failure.
// The real-browser tests live in tests/browser and run with `npm run test:browser`.
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js')).sort();
let failed = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  const bad = r.status !== 0 || /^FAIL/m.test(out);
  const summary = (out.trim().split('\n').filter(l => /passed|TOTAL/.test(l)).pop() || '').trim();
  console.log((bad ? 'FAIL ' : 'ok   ') + f.padEnd(22) + summary);
  if (bad) { failed++; console.log(out.split('\n').filter(l => /^FAIL|^ {5}|Error/.test(l)).slice(0, 40).join('\n')); }
}
console.log(failed ? `\n${failed} test file(s) failed` : `\nall ${files.length} test files passed`);
process.exit(failed ? 1 : 0);
