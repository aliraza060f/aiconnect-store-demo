// What the chat can look up. AI Connect calls listTools to learn the tools and callTool to run one.
// All three only read public store data. None of them can buy, send, change or fetch anything.
import { PRODUCTS, DELIVERY, RETURNS } from './store-data.js';

const CATEGORIES = [...new Set(PRODUCTS.map((product) => product.category))];
const HANDLES = PRODUCTS.map((product) => product.handle);
const SIZES = ['S', 'M', 'L', 'XL'];
const MAX_QUERY = 80;

// Only these fields go to the AI. A new field in store-data.js stays out until it is added here.
const forAi = (product) => ({
  handle: product.handle, title: product.title, category: product.category, price_eur: product.price,
  colour: product.colour, about: product.about, material: product.material,
  sizes_in_stock: Object.keys(product.sizes).filter((size) => !product.soldOut.includes(size)),
  sold_out_sizes: product.soldOut,
});

const plain = (text) => String(text).toLowerCase().replace(/t-shirt/g, 'tshirt');
const SKIP = ['the', 'and', 'for', 'with', 'something', 'under', 'euro'];

function searchProducts({ query = '', category, max_price: maxPrice, size }) {
  if (category !== undefined && !CATEGORIES.includes(category)) throw new Error('Unknown category');
  if (maxPrice !== undefined && !(Number(maxPrice) >= 0)) throw new Error('max_price must be a number');
  const wantedSize = size === undefined ? undefined : String(size).toUpperCase();
  if (wantedSize !== undefined && !SIZES.includes(wantedSize)) throw new Error('Unknown size');
  const words = (plain(String(query).slice(0, MAX_QUERY)).match(/[\p{L}\p{N}]+/gu) ?? [])
    .map((word) => word.replace(/s$/, '')).filter((word) => word.length > 2 && !SKIP.includes(word));
  const found = PRODUCTS
    .filter((product) => !category || product.category === category)
    .filter((product) => maxPrice === undefined || product.price <= Number(maxPrice))
    .filter((product) => !wantedSize || forAi(product).sizes_in_stock.includes(wantedSize))
    .map((product) => {
      const text = plain([product.title, product.category, product.colour, product.about, product.material, product.words].join(' '))
        .split(/[^\p{L}\p{N}]+/u);
      return { product, hits: words.filter((word) => text.some((each) => each.startsWith(word))).length };
    })
    .filter(({ hits }) => !words.length || hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .map(({ product }) => forAi(product));
  return found.length ? found : 'No product matches. Call the tool with no query to see the whole collection.';
}

export const chatTools = {
  async listTools() {
    return [
      {
        name: 'search_products',
        description: 'Find products of the store with price, colour, material and stock by size. Leave everything empty to get the whole collection.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', maxLength: MAX_QUERY, description: 'Words in English, such as "warm" or "navy t-shirt"' },
            category: { type: 'string', enum: CATEGORIES },
            max_price: { type: 'number', minimum: 0, maximum: 10000, description: 'Highest price in euros' },
            size: { type: 'string', enum: SIZES, description: 'Only products with this size in stock' },
          },
        },
        annotations: { readOnlyHint: true },
      },
      {
        name: 'get_size_guide',
        description: 'Get the measurements in centimetres of each size of one product. Width is chest width, laid flat. Waist is all the way around.',
        inputSchema: {
          type: 'object',
          properties: { handle: { type: 'string', enum: HANDLES } },
          required: ['handle'],
        },
        annotations: { readOnlyHint: true },
      },
      {
        name: 'get_delivery_info',
        description: 'Get delivery times, delivery costs and the return rules.',
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: true },
      },
    ];
  },

  async callTool(name, args) {
    if (name === 'search_products') {
      const result = searchProducts(args ?? {});
      return typeof result === 'string' ? result : JSON.stringify(result);
    }
    if (name === 'get_size_guide') {
      const product = PRODUCTS.find((each) => each.handle === args?.handle);
      if (!product) throw new Error('No product with that handle');
      return JSON.stringify({ title: product.title, unit: 'cm', sizes: product.sizes, sold_out_sizes: product.soldOut });
    }
    if (name === 'get_delivery_info') {
      return JSON.stringify({ delivery: DELIVERY, returns: RETURNS });
    }
    throw new Error('Unknown tool');
  },
};
