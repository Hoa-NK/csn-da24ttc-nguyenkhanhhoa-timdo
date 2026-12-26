const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const htmlDir = path.join(root, 'thesis', 'html');
const pages = [path.join(root, 'index.html'), ...fs.readdirSync(htmlDir)
  .filter((name) => name.endsWith('.html')).map((name) => path.join(htmlDir, name))];

test('local HTML links and assets exist and IDs are unique', () => {
  for (const file of pages) {
    const html = fs.readFileSync(file, 'utf8');
    const base = file === path.join(root, 'index.html') ? htmlDir : path.dirname(file);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length, `Duplicate ID in ${file}`);
    for (const [, ref] of html.replace(/<base\b[^>]*>/gi, '').matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      if (/^(?:[a-z]+:|\/\/|#)/i.test(ref)) continue;
      const target = ref.split(/[?#]/)[0];
      if (!target) continue;
      assert.ok(fs.existsSync(path.resolve(base, target)), `${file}: missing ${ref}`);
    }
  }
});

test('form dates reject invalid dates and accept leap days', () => {
  const app = fs.readFileSync(path.join(root, 'thesis/js/app.js'), 'utf8');
  const helpers = app.slice(app.indexOf('function parseFormDate('), app.indexOf('async function bindPostDetail('));
  const parse = vm.runInNewContext(helpers + '\n;parseFormDate');
  assert.equal(parse('29/02/2024'), '2024-02-29');
  assert.equal(parse('29/02/2025'), null);
  assert.equal(parse('31/04/2026'), null);
  assert.equal(parse('1/1/2026'), null);
});

test('login returns to allowed local pages only', () => {
  const app = fs.readFileSync(path.join(root, 'thesis/js/app.js'), 'utf8');
  const helpers = app.slice(app.indexOf('const safeNext ='), app.indexOf('function maskContact('));
  for (const [next, expected] of [
    ['post-form.html?id=abc-123', 'post-form.html?id=abc-123'],
    ['post-form.html?type=lost', 'post-form.html?type=lost'],
    ['https://example.com', 'index.html'],
    ['//example.com', 'index.html'],
  ]) {
    assert.equal(vm.runInNewContext(helpers + '\n;safeNext()', { queryParam: () => next }), expected);
  }
});
