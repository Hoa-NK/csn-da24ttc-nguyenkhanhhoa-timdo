const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../thesis/js/storage.js'), 'utf8');
const helpers = vm.runInNewContext(source + '\n;({ ITEM_CATEGORIES, PUBLIC_POST_FIELDS, POST_FIELDS, inferItemCategory, mapPostRow, savePostWithCategory })');

test('public queries omit contact information', () => {
  assert.ok(helpers.POST_FIELDS.split(', ').includes('contact'));
  assert.ok(!helpers.PUBLIC_POST_FIELDS.split(', ').includes('contact'));
});

test('lists study items immediately after electronics', () => {
  const ids = Array.from(helpers.ITEM_CATEGORIES, (category) => category.id);
  assert.equal(ids[ids.indexOf('electronics') + 1], 'study');
});

test('recognizes Vietnamese item names and common accessories', () => {
  for (const [title, expected] of [
    ['Thẻ giữ xe màu xanh', 'cards'],
    ['Thẻ sinh viên', 'cards'],
    ['Điện thoại iPhone', 'electronics'],
    ['Tai nghe AirPods', 'electronics'],
    ['Chuột laptop', 'electronics'],
    ['Laptop MacBook', 'electronics'],
    ['Sạc điện thoại', 'electronics'],
    ['Ví tiền màu đen', 'personal'],
    ['Balo', 'personal'],
    ['Kính cận', 'personal'],
    ['Lược nhỏ', 'personal'],
    ['Giáo trình toán', 'study'],
    ['Vở ghi chép', 'study'],
    ['Bút bi màu xanh', 'study'],
    ['Máy tính cầm tay Casio', 'study'],
    ['Balo học tập', 'study'],
    ['Bình nước', 'other'],
  ]) assert.equal(helpers.inferItemCategory(title), expected, title);
});

test('uses saved categories and infers categories for older posts', () => {
  assert.equal(helpers.mapPostRow({ title: 'Túi', item_category: 'backpack' }).itemCategory, 'personal');
  assert.equal(helpers.mapPostRow({ title: 'Thẻ sinh viên' }).itemCategory, 'cards');
  assert.equal(helpers.mapPostRow({ title: 'Túi', item_category: 'electronics' }).itemCategory, 'electronics');
  assert.equal(helpers.mapPostRow({ title: 'Sách', item_category: 'study' }).itemCategory, 'study');
});

test('legacy writes preserve the selected category or report the migration requirement', async () => {
  const calls = [];
  const save = async (row) => {
    calls.push(row);
    return 'item_category' in row
      ? { error: { code: 'PGRST204', message: 'Missing item_category column' } }
      : { data: row };
  };
  const result = await helpers.savePostWithCategory({ title: 'Laptop', item_category: 'electronics' }, save);
  assert.equal(result.data.title, 'Laptop');
  assert.equal(calls.length, 2);
  await assert.rejects(
    helpers.savePostWithCategory({ title: 'Đồ của tôi', item_category: 'electronics' }, save),
    /item_category/
  );
});
