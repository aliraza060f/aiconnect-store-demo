// Draws the store page and connects the assistant to it.
import { PRODUCTS, DELIVERY, RETURNS } from './store-data.js';
import { APPROVAL, createTools, findSize } from './tools.js';

const $ = (selector, root = document) => root.querySelector(selector);
const euro = (amount) => '€' + amount;
const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

let statusTimer;
function say(text) {
  $('#status').textContent = text;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $('#status').textContent = ''; }, 3500);
}

function sizePicker(fieldset, product, name) {
  for (const size of Object.keys(product.sizes)) {
    const input = make('input', { type: 'radio', name, value: size, disabled: product.soldOut.includes(size) });
    input.setAttribute('aria-label', product.soldOut.includes(size) ? `${size}, sold out` : size);
    fieldset.append(make('label', {}, input, make('span', { textContent: size })));
  }
}

// ---------- The t-shirt at the top ----------
const tee = PRODUCTS[0];
sizePicker($('#hero-sizes'), tee, 'hero-size');
const showHero = (size) => {
  $('#hero-chest').textContent = `${tee.sizes[size].width} cm`;
  $('#hero-length').textContent = `${tee.sizes[size].length} cm`;
};
$('#hero-sizes').addEventListener('change', (event) => showHero(event.target.value));
$('#hero-sizes input[value="M"]').checked = true;
showHero('M');

// ---------- The bag ----------
const bag = [];
const bagTotal = () => bag.reduce((sum, entry) => sum + entry.product.price, 0);

function addToBag(product, size) {
  if (bag.length >= 20) throw new Error('The bag is full');
  bag.push({ product, size });
  drawBag();
  say(`Added ${product.title}, ${size}`);
}

function drawBag() {
  $('#count').textContent = bag.length;
  $('#bag-list').replaceChildren(...(bag.length ? bag.map((entry, index) => {
    const remove = make('button', { className: 'plain', type: 'button', textContent: 'Remove' });
    remove.setAttribute('aria-label', `Remove ${entry.product.title}, ${entry.size}`);
    remove.addEventListener('click', () => { bag.splice(index, 1); drawBag(); });
    const picture = make('img', { src: entry.product.image, alt: '', width: 48, height: 60 });
    return make('li', {}, picture, make('span', { textContent: `${entry.product.title}, ${entry.size}, ${euro(entry.product.price)}` }), remove);
  }) : [make('li', { textContent: 'Nothing here yet. Pick a size and add a piece.' })]));
  $('#bag-total').textContent = euro(bagTotal());
}
drawBag();
$('#open-bag').addEventListener('click', () => $('#bag').showModal());

// ---------- The shop ----------
for (const product of PRODUCTS) {
  const picture = make('img', { src: product.image, alt: `${product.title} in ${product.colour}`, width: 960, height: 1200, loading: 'lazy' });
  const sizes = make('fieldset', { className: 'sizes' }, make('legend', { textContent: 'Size' }));
  const add = make('button', { className: 'solid', type: 'button', textContent: 'Add to bag' });
  add.setAttribute('aria-label', `Add to bag: ${product.title}`);
  const card = make('li', { className: 'item', id: product.handle }, picture,
    make('div', { className: 'name' }, make('h3', { textContent: product.title }), make('span', { textContent: euro(product.price) })),
    make('p', { className: 'about', textContent: `${product.about} ${product.material}.` }), sizes, add);
  sizePicker(sizes, product, `size-${product.handle}`);
  const open = card.querySelectorAll('input:not(:disabled)');
  if (open.length === 1) open[0].checked = true;
  add.addEventListener('click', () => {
    const picked = $('input:checked', card);
    if (!picked) return say('Pick a size first');
    addToBag(product, picked.value);
  });
  $('#grid').append(card);
  $('#guide-pick').append(make('option', { value: product.handle, textContent: product.title }));
}

function showProducts(handles) {
  const picked = handles.length < PRODUCTS.length;
  for (const card of $('#grid').children) card.hidden = !handles.includes(card.id);
  $('#shop-note').textContent = picked
    ? `Showing ${handles.length} of ${PRODUCTS.length}, picked for your question.`
    : 'Six pieces. A size with a line through it is sold out.';
  $('#show-all').hidden = !picked;
}
$('#show-all').addEventListener('click', () => {
  showProducts(PRODUCTS.map((product) => product.handle));
  $('#shop').focus?.();
});

// ---------- The size guide ----------
const guideProduct = () => PRODUCTS.find((each) => each.handle === $('#guide-pick').value);
const capital = (text) => text[0].toUpperCase() + text.slice(1);

function drawGuide() {
  const product = guideProduct();
  const columns = Object.keys(Object.values(product.sizes)[0]);
  const cell = (tag, textContent, scope) => {
    const node = make(tag, { textContent });
    if (scope) node.setAttribute('scope', scope);
    return node;
  };
  $('#guide').replaceChildren(
    make('thead', {}, make('tr', {}, ...['Size', ...columns.map((name) => `${capital(name)} (cm)`)].map((text) => cell('th', text, 'col')))),
    make('tbody', {}, ...Object.entries(product.sizes).map(([size, row]) => make('tr', {}, cell('th', size, 'row'), ...columns.map((name) => cell('td', String(row[name])))))),
  );
  const sized = Boolean(product.sizes.M);
  for (const id of ['#size-a', '#size-b', '#size-go']) $(id).disabled = !sized;
  $('#size-answer').textContent = sized ? '' : 'This piece has one size.';
  if (sized) [$('#label-a').textContent, $('#label-b').textContent] = columns.map(capital);
}
$('#guide-pick').addEventListener('change', drawGuide);
drawGuide();

$('#size-go').addEventListener('click', () => {
  const answer = $('#size-answer');
  if (!$('#size-a').value) {
    answer.textContent = `Type the ${$('#label-a').textContent.toLowerCase()} first.`;
    return;
  }
  try {
    const found = findSize({ handle: guideProduct().handle, first: $('#size-a').value, second: $('#size-b').value || undefined });
    if (!found.recommended_size) answer.textContent = found.note;
    else if (found.sold_out) answer.textContent = `${found.recommended_size} is closest, but it is sold out. Next closest in stock: ${found.closest_in_stock}.`;
    else answer.textContent = `Your size is ${found.recommended_size}.`;
  } catch (error) {
    answer.textContent = `${capital(error.message)}.`;
  }
});

// ---------- Delivery and returns ----------
const drawRules = (list, rules) => {
  for (const [name, text] of Object.entries(rules)) list.append(make('div', {}, make('dt', { textContent: name }), make('dd', { textContent: text })));
};
drawRules($('#delivery-list'), DELIVERY);
drawRules($('#returns-list'), RETURNS);

// ---------- Behind the answers ----------
// Everything here is written with textContent, so nothing the AI sends can become HTML.
function logCall(who, { name, args, result, failed, ms }) {
  const text = (value) => (typeof value === 'string' ? value : JSON.stringify(value, null, 2));
  // AI Connect may add its own note to the arguments, which is not part of the store's tool.
  const { aiconnect_changes_data: ignored, ...shown } = args;
  const detail = make('details', {}, make('summary', { textContent: failed ? 'Failed' : 'Result' }), make('pre', { textContent: text(result) }));
  const entry = make('li', { className: failed ? 'failed' : '' },
    make('p', {}, make('strong', { textContent: name }), make('span', { textContent: `${who}, ${ms < 1 ? 'under 1' : Math.round(ms)} ms` })),
    make('pre', { textContent: Object.keys(shown).length ? JSON.stringify(shown) : 'No input' }), detail);
  $('#log').prepend(entry);
  while ($('#log').children.length > 12) $('#log').lastElementChild.remove();
  $('#log-empty').hidden = true;
  $('#log-clear').hidden = false;
}
$('#log-clear').addEventListener('click', () => {
  $('#log').replaceChildren();
  $('#log-empty').hidden = false;
  $('#log-clear').hidden = true;
});

const page = {
  show: showProducts,
  add: addToBag,
  bag: () => ({ items: bag.map(({ product, size }) => ({ title: product.title, size, price_eur: product.price })), total_eur: bagTotal() }),
};
const toolsFor = (who, options) => createTools({ page, onCall: (call) => logCall(who, call), ...options });

const mine = toolsFor('You');
const RUNS = [
  ['Size for a 54 by 71 cm t-shirt', 'find_size', { handle: 'everyday-tee', first: 54, second: 71 }],
  ['Warm things under 80 euros', 'search_products', { query: 'warm', max_price: 80 }],
  ['Show the accessories', 'show_products', { handles: ['window-seat-cap', 'carry-on-tote'] }],
];
for (const [label, name, args] of RUNS) {
  const button = make('button', { className: 'outline', type: 'button', textContent: label });
  button.addEventListener('click', () => mine.callTool(name, args));
  $('#runs').append(button);
}

// ---------- The assistant ----------
// This file runs before the AI Connect script, so both modules find their tools when they start.
$('#search').tools = toolsFor('Search bar');
$('#chat').tools = toolsFor('Chat', { bag: true });
$('#chat').approval = APPROVAL;

// A copy of this project with the placeholder key takes it out, so the assistant does not promise free
// answers it cannot give. AI Wallet and OpenRouter still work without a key.
const keyTag = $('script[data-site-key]');
if (keyTag.dataset.siteKey === 'tpk_YOUR_SITE_KEY') {
  keyTag.removeAttribute('data-site-key');
  $('#setup').hidden = false;
}

// If the AI Connect script did not load, say so instead of leaving an empty space.
addEventListener('load', () => {
  if (!customElements.get('aiconnect-search')) {
    $('#search').replaceWith(make('p', { className: 'missing', textContent: 'The assistant did not load. Refresh the page or check your ad blocker. The shop below still works.' }));
  }
});
