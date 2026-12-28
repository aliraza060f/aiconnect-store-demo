// Checks the assistant's tools and the security settings of the page. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { APPROVAL, createTools } from '../tools.js';
import { PRODUCTS } from '../store-data.js';

const file = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => readFileSync(file(path), 'utf8');

function store(options = { bag: true }) {
  const seen = { shown: [], added: [], calls: [] };
  const page = {
    show: (handles) => { seen.shown = handles; },
    add: (product, size) => { seen.added.push([product.handle, size]); },
    bag: () => ({ items: seen.added.length }),
  };
  const tools = createTools({ page, onCall: (call) => seen.calls.push(call), ...options });
  return { seen, tools, call: async (name, args) => JSON.parse(await tools.callTool(name, args)) };
}
const search = async (args) => (await store().call('search_products', args)).products.map((product) => product.handle);

test('search finds products by words, price, category and size in stock', async () => {
  assert.equal((await search({})).length, PRODUCTS.length);
  assert.deepEqual(await search({ query: 'T-shirts' }), ['everyday-tee']);
  assert.deepEqual(await search({ query: 'something warm', max_price: 80 }), ['platform-hoodie']);
  assert.deepEqual(await search({ category: 'accessories', max_price: 20 }), ['carry-on-tote']);
  assert.deepEqual(await search({ query: 'hoodie', size: 'S' }), []);
});

test('find_size picks the closest size and says when it is sold out or out of range', async () => {
  const { call } = store();
  const size = async (args) => call('find_size', args);
  assert.equal((await size({ handle: 'everyday-tee', first: 54, second: 71 })).recommended_size, 'M');
  assert.equal((await size({ handle: 'everyday-tee', first: 53, fit: 'looser' })).recommended_size, 'L');
  assert.equal((await size({ handle: 'corner-trousers', first: 87, second: 80 })).recommended_size, 'L');
  const soldOut = await size({ handle: 'platform-hoodie', first: 55 });
  assert.deepEqual([soldOut.recommended_size, soldOut.sold_out, soldOut.closest_in_stock], ['S', true, 'M']);
  assert.equal((await size({ handle: 'everyday-tee', first: 90 })).recommended_size, null);
});

test('show_products filters the page, and add_to_bag adds only what is in stock', async () => {
  const { seen, call } = store();
  await call('show_products', { handles: ['carry-on-tote', 'carry-on-tote', 'window-seat-cap'] });
  assert.deepEqual(seen.shown, ['carry-on-tote', 'window-seat-cap']);
  await call('add_to_bag', { handle: 'platform-hoodie', size: 'L' });
  await assert.rejects(call('add_to_bag', { handle: 'platform-hoodie', size: 'S' }), /sold out/);
  await assert.rejects(call('add_to_bag', { handle: 'platform-hoodie', size: 'constructor' }));
  assert.deepEqual(seen.added, [['platform-hoodie', 'L']]);
});

test('only add_to_bag changes something, it always asks, and the search bar does not have it', async () => {
  const names = async (options) => (await store(options).tools.listTools());
  const changing = (await names({ bag: true })).filter((tool) => !tool.annotations.readOnlyHint).map((tool) => tool.name);
  assert.deepEqual(changing, ['add_to_bag']);
  assert.deepEqual(APPROVAL.rules, [{ tool: 'add_to_bag', effect: 'ask' }]);
  assert.equal((await names({})).some((tool) => tool.name.includes('bag')), false);
  await assert.rejects(store({}).call('add_to_bag', { handle: 'everyday-tee', size: 'M' }), /Unknown tool/);
});

test('bad input is refused, and the panel hears about it', async () => {
  const { seen, call } = store();
  await assert.rejects(call('search_products', { category: 'orders' }));
  await assert.rejects(call('search_products', { max_price: 'abc' }));
  await assert.rejects(call('find_size', { handle: 'everyday-tee', first: 'wide' }));
  await assert.rejects(call('find_size', { handle: '__proto__', first: 50 }));
  await assert.rejects(call('show_products', { handles: '../orders' }));
  await assert.rejects(call('delete_everything', {}));
  assert.equal(seen.calls.length, 6);
  assert.ok(seen.calls.every((each) => each.failed));
  await call('search_products', { query: 'x'.repeat(100000) });
});

test('only the listed fields reach the AI', async () => {
  const { products: [first] } = await store().call('search_products', {});
  assert.deepEqual(Object.keys(first), ['handle', 'title', 'category', 'price_eur', 'colour', 'about', 'material',
    'sizes_in_stock', 'sold_out_sizes']);
});

test('the AI Connect file in this project is the one its fingerprint names', () => {
  const page = read('index.html');
  const [, src, hash] = page.match(/<script src="(vendor\/[^"]+)"\s+integrity="sha384-([^"]+)"/);
  assert.equal(createHash('sha384').update(readFileSync(file(src))).digest('base64'), hash);
  assert.ok(read('shopify/aiconnect-chat.liquid').includes(`integrity="sha384-${hash}"`));
});

test('the page has a content security policy, no inline script and no outside script', () => {
  const page = read('index.html');
  assert.match(page, /Content-Security-Policy" content="default-src 'none'; script-src 'self';/);
  assert.doesNotMatch(page, /<script>/);
  assert.doesNotMatch(page, /<script[^>]+src="http/);
});

test('every picture exists, and no secret key is in the files', () => {
  for (const product of PRODUCTS) assert.ok(existsSync(file(product.image)), product.image);
  for (const path of ['index.html', 'app.js', 'tools.js', 'store-data.js', 'shopify/aiconnect-chat.liquid']) {
    assert.doesNotMatch(read(path), /sk-[A-Za-z0-9_-]{16,}|shpat_|shpss_|ghp_|github_pat_/);
  }
});
