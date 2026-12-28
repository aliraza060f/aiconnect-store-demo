// Checks the chat's lookups and the security settings of the page. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chatTools } from '../chat-tools.js';
import { PRODUCTS } from '../store-data.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const search = async (args) => {
  const result = await chatTools.callTool('search_products', args);
  return result.startsWith('[') ? JSON.parse(result).map((product) => product.handle) : result;
};

test('search finds products by words, price, category and size in stock', async () => {
  assert.equal((await search({})).length, PRODUCTS.length);
  assert.deepEqual(await search({ query: 'T-shirts' }), ['everyday-tee']);
  assert.deepEqual(await search({ query: 'something warm', max_price: 80 }), ['platform-hoodie']);
  assert.deepEqual(await search({ category: 'accessories', max_price: 20 }), ['carry-on-tote']);
  assert.match(await search({ query: 'hoodie', size: 'S' }), /No product matches/);
});

test('bad input is refused', async () => {
  await assert.rejects(search({ category: 'orders' }));
  await assert.rejects(search({ max_price: 'abc' }));
  await assert.rejects(search({ size: 'XXXL' }));
  await assert.rejects(chatTools.callTool('get_size_guide', { handle: '__proto__' }));
  await assert.rejects(chatTools.callTool('delete_everything', {}));
  assert.equal(typeof await search({ query: 'x'.repeat(100000) }), 'string');
});

test('only the listed fields reach the AI', async () => {
  const [first] = JSON.parse(await chatTools.callTool('search_products', {}));
  assert.deepEqual(Object.keys(first), ['handle', 'title', 'category', 'price_eur', 'colour', 'about', 'material',
    'sizes_in_stock', 'sold_out_sizes']);
});

test('the chat script has a fixed version and a fingerprint, on the page and in the Shopify snippet', () => {
  for (const file of ['index.html', 'shopify/aiconnect-chat.liquid']) {
    assert.match(read(file), /aiconnect-elements@\d+\.\d+\.\d+\/dist\/aiconnect-elements\.js"\s+integrity="sha384-[A-Za-z0-9+/]{64}"/);
  }
});

test('the page has a content security policy and no inline script', () => {
  const page = read('index.html');
  assert.match(page, /Content-Security-Policy" content="default-src 'none'/);
  assert.doesNotMatch(page, /script-src[^;]*unsafe/);
  assert.doesNotMatch(page, /<script>/);
});

test('no secret key is in the files', () => {
  for (const file of ['index.html', 'app.js', 'chat-tools.js', 'store-data.js', 'shopify/aiconnect-chat.liquid']) {
    assert.doesNotMatch(read(file), /sk-[A-Za-z0-9_-]{16,}|shpat_|shpss_|ghp_|github_pat_/);
  }
});
