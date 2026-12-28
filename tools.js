// What the assistant can look up and do. AI Connect calls listTools to learn the tools and callTool to
// run one. Every tool checks its input, because the arguments come from an AI model.
import { PRODUCTS, DELIVERY, RETURNS } from './store-data.js';

const CATEGORIES = [...new Set(PRODUCTS.map((product) => product.category))];
const HANDLES = PRODUCTS.map((product) => product.handle);
const SIZED = PRODUCTS.filter((product) => product.sizes.M).map((product) => product.handle);
const SIZES = ['S', 'M', 'L', 'XL'];
const MAX_QUERY = 80;

const inStock = (product) => Object.keys(product.sizes).filter((size) => !product.soldOut.includes(size));

// Only these fields go to the AI. A new field in store-data.js stays out until it is added here.
const forAi = (product) => ({
  handle: product.handle, title: product.title, category: product.category, price_eur: product.price,
  colour: product.colour, about: product.about, material: product.material,
  sizes_in_stock: inStock(product), sold_out_sizes: product.soldOut,
});

function productOf(handle) {
  const product = PRODUCTS.find((each) => each.handle === handle);
  if (!product) throw new Error('No product with that handle');
  return product;
}

const plain = (text) => String(text).toLowerCase().replace(/t-shirt/g, 'tshirt');
const SKIP = ['the', 'and', 'for', 'with', 'something', 'under', 'euro'];

function searchProducts({ query = '', category, max_price: maxPrice, size }) {
  if (category !== undefined && !CATEGORIES.includes(category)) throw new Error('Unknown category');
  if (maxPrice !== undefined && !(Number(maxPrice) >= 0)) throw new Error('max_price must be a number');
  const wantedSize = size === undefined ? undefined : String(size).toUpperCase();
  if (wantedSize !== undefined && !SIZES.includes(wantedSize)) throw new Error('Unknown size');
  const words = (plain(String(query).slice(0, MAX_QUERY)).match(/[\p{L}\p{N}]+/gu) ?? [])
    .map((word) => word.replace(/s$/, '')).filter((word) => word.length > 2 && !SKIP.includes(word));
  const products = PRODUCTS
    .filter((product) => !category || product.category === category)
    .filter((product) => maxPrice === undefined || product.price <= Number(maxPrice))
    .filter((product) => !wantedSize || inStock(product).includes(wantedSize))
    .map((product) => {
      const text = plain([product.title, product.category, product.colour, product.about, product.material, product.words].join(' '))
        .split(/[^\p{L}\p{N}]+/u);
      return { product, hits: words.filter((word) => text.some((each) => each.startsWith(word))).length };
    })
    .filter(({ hits }) => !words.length || hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .map(({ product }) => forAi(product));
  return products.length
    ? { products }
    : { products, note: 'No product matches. Call the tool with no query to see the whole collection.' };
}

const centimetres = (value, name) => {
  const number = Number(value);
  if (!(number >= 10 && number <= 200)) throw new Error(`${name} must be between 10 and 200 cm`);
  return number;
};

// Finds the size closest to a garment the visitor owns. Width (or waist) counts more than length,
// because length is easier to live with. "looser" aims 3 cm wider, or 4 cm more at the waist.
export function findSize({ handle, first, second, fit = 'same' }) {
  const product = productOf(handle);
  if (!product.sizes.M) throw new Error('This product has one size');
  if (!['same', 'looser'].includes(fit)) throw new Error('fit must be same or looser');
  const [a, b] = Object.keys(product.sizes.M);
  const target = centimetres(first, a) + (fit === 'looser' ? (a === 'waist' ? 4 : 3) : 0);
  const length = second === undefined || second === null ? undefined : centimetres(second, b);
  const compared = Object.entries(product.sizes).map(([size, row]) => ({
    size, [a]: row[a], [b]: row[b], in_stock: !product.soldOut.includes(size),
    [`${a}_difference`]: Math.round((row[a] - Number(first)) * 10) / 10,
    ...(length === undefined ? {} : { [`${b}_difference`]: Math.round((row[b] - length) * 10) / 10 }),
    distance: Math.abs(row[a] - target) + (length === undefined ? 0 : Math.abs(row[b] - length) * 0.35),
  })).sort((x, y) => x.distance - y.distance);
  const [best] = compared;
  // The sizes go up in even steps, so half a step past the last one still fits. Further out does not.
  const widths = Object.values(product.sizes).map((row) => row[a]);
  const step = widths[1] - widths[0];
  const outOfRange = target < Math.min(...widths) - step || target > Math.max(...widths) + step;
  const other = compared.find((each) => each.in_stock);
  return {
    title: product.title, unit: 'cm', recommended_size: outOfRange ? null : best.size,
    ...(outOfRange ? { note: 'None of our sizes is close to that.' } : {}),
    ...(!outOfRange && !best.in_stock ? { sold_out: true, closest_in_stock: other.size } : {}),
    sizes: compared.map(({ distance, ...row }) => row),
  };
}

const measurement = (description) => ({ type: 'number', minimum: 10, maximum: 200, description });

const LOOKUPS = [
  {
    name: 'search_products', title: 'Search products',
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
    run: (args) => searchProducts(args),
  },
  {
    name: 'find_size', title: 'Find a size',
    description: 'Compare a garment the visitor owns with one product and get the closest size, with the difference in cm for every size. Works for tops and trousers.',
    inputSchema: {
      type: 'object',
      properties: {
        handle: { type: 'string', enum: SIZED },
        first: measurement('Tops: chest width laid flat. Trousers: waist all the way around. In cm.'),
        second: measurement('Tops: length from the shoulder. Trousers: inseam. In cm. Leave out if unknown.'),
        fit: { type: 'string', enum: ['same', 'looser'], description: 'Fit like their own garment, or looser' },
      },
      required: ['handle', 'first'],
    },
    annotations: { readOnlyHint: true },
    run: (args) => findSize(args),
  },
  {
    name: 'get_delivery_info', title: 'Delivery and returns',
    description: 'Get delivery times, delivery costs and the return rules.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    run: () => ({ delivery: DELIVERY, returns: RETURNS }),
  },
  {
    name: 'show_products', title: 'Show products on the page',
    description: 'Show only these products in the shop on the page, so the visitor sees what you talk about. It changes nothing else.',
    inputSchema: {
      type: 'object',
      properties: { handles: { type: 'array', minItems: 1, maxItems: PRODUCTS.length, items: { type: 'string', enum: HANDLES } } },
      required: ['handles'],
    },
    annotations: { readOnlyHint: true },
    run: ({ handles }, page) => {
      if (!Array.isArray(handles) || !handles.length) throw new Error('handles must be a list');
      const products = [...new Set(handles)].map(productOf);
      page.show(products.map((product) => product.handle));
      return { showing: products.map((product) => product.title) };
    },
  },
];

const BAG = [
  {
    name: 'view_bag', title: 'Look in the bag',
    description: 'Get what is in the visitor\'s bag and the total.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
    run: (args, page) => page.bag(),
  },
  {
    name: 'add_to_bag', title: 'Add to your bag',
    description: 'Put one piece in the visitor\'s bag. The visitor approves it first. Nothing is ordered or paid.',
    inputSchema: {
      type: 'object',
      properties: { handle: { type: 'string', enum: HANDLES }, size: { type: 'string', enum: [...SIZES, 'One size'] } },
      required: ['handle', 'size'],
    },
    annotations: { readOnlyHint: false, destructiveHint: false },
    run: ({ handle, size }, page) => {
      const product = productOf(handle);
      if (!Object.hasOwn(product.sizes, String(size))) throw new Error('This product does not have that size');
      if (product.soldOut.includes(size)) throw new Error('That size is sold out');
      page.add(product, size);
      return { added: product.title, size, ...page.bag() };
    },
  },
];

// The tools of one module. `page` is what the tools may do on the page, `onCall` hears about each call,
// and only a module with `bag: true` gets the bag tools.
export function createTools({ page, onCall = () => {}, bag = false }) {
  const tools = bag ? [...LOOKUPS, ...BAG] : LOOKUPS;
  return {
    async listTools() {
      return tools.map(({ run, ...tool }) => tool);
    },
    async callTool(name, args) {
      const started = performance.now();
      const report = (result, failed) => onCall({ name, args: args ?? {}, result, failed, ms: performance.now() - started });
      try {
        const tool = tools.find((each) => each.name === name);
        if (!tool) throw new Error('Unknown tool');
        const result = tool.run(args ?? {}, page);
        report(result, false);
        return JSON.stringify(result);
      } catch (error) {
        report(error.message, true);
        throw error;
      }
    },
  };
}

// add_to_bag always waits for the visitor's click. The other tools only read or filter, so they run at once.
export const APPROVAL = { mode: 'ask', rules: [{ tool: 'add_to_bag', effect: 'ask' }] };
