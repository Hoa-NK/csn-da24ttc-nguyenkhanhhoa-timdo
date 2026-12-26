const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../thesis/js/storage.js'), 'utf8');

test('post workflows write categories, update status and delete through the client', async () => {
  const calls = [];
  let operation;
  const row = { id: 'post-1', type: 'lost', title: 'Sách', item_category: 'study' };
  const query = {
    insert(value) { operation = 'insert'; calls.push(value); return this; },
    update(value) { operation = 'update'; calls.push(value); return this; },
    delete() { operation = 'delete'; return this; },
    select() { return this; },
    eq(field, value) { calls.push({ field, value, operation }); return this; },
    single() { return Promise.resolve({ data: row, error: null }); },
    then(resolve) { return Promise.resolve({ error: null }).then(resolve); },
  };
  const sb = { from(table) { assert.equal(table, 'posts'); return query; } };
  const api = vm.runInNewContext(source + '\n;({ createPost, updatePost, updatePostStatus, deletePostById })', { sb });
  const payload = { type: 'lost', itemCategory: 'study', title: 'Sách', contact: 'test', owner: 'user-1' };
  assert.equal((await api.createPost(payload)).itemCategory, 'study');
  assert.equal(calls[0].item_category, 'study');
  await api.updatePost('post-1', payload);
  await api.updatePostStatus('post-1', 'done');
  assert.ok(calls.some((call) => call.status === 'done'));
  await api.deletePostById('post-1');
  assert.ok(calls.some((call) => call.operation === 'delete' && call.value === 'post-1'));
});

test('anonymous detail requests omit contact and authenticated requests include it', async () => {
  const fields = [];
  const sb = { from() { return { select(value) {
    fields.push(value);
    return { eq() { return { maybeSingle: async () => ({ data: null, error: null }) }; } };
  } }; } };
  const { fetchPostById } = vm.runInNewContext(source + '\n;({ fetchPostById })', { sb });
  await fetchPostById('post-1');
  await fetchPostById('post-1', { includeContact: true });
  assert.ok(!fields[0].split(', ').includes('contact'));
  assert.ok(fields[1].split(', ').includes('contact'));
});
