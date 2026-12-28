// Draws the store page and connects the chat to the store data.
import { PRODUCTS, DELIVERY, RETURNS } from './store-data.js';
import { chatTools } from './chat-tools.js';

const $ = (selector, root = document) => root.querySelector(selector);
const euro = (amount) => '€' + amount;
const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

// Simple flat drawings, so the page needs no image files.
const line = 'stroke="#18242e" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';
const SHAPES = {
  tee: (c) => `<g ${line}><path fill="${c}" d="M74 24 44 34 12 72l24 20 16-16v112h96V76l16 16 24-20-32-38-30-10q-26 20-52 0Z"/><path fill="none" d="M69 26q31 28 62 0M52 182h96M17 66l24 21M183 66l-24 21"/></g>`,
  hoodie: (c) => `<g ${line}><path fill="${c}" d="M70 40 44 48 22 92 12 164l22 5 18-66v77h96v-77l18 66 22-5-10-72-22-44-26-8Z"/><path fill="${c}" d="M70 40q-2-28 30-28t30 28q-8 22-30 32-22-10-30-32Z"/><path fill="#18242e" fill-opacity=".25" d="M80 40q0-16 20-16t20 16q-6 14-20 21-14-7-20-21Z"/><path fill="none" d="M92 66v26M108 66v26M52 170h96M70 160l10-32h40l10 32ZM15 154l22 5M185 154l-22 5"/></g>`,
  overshirt: (c) => `<g ${line}><path fill="${c}" d="M78 20 46 32 24 78 12 162l22 4 18-68v88h96V98l18 68 22-4-12-84-22-46-32-12Z"/><path fill="none" d="M96 40v146M104 40v146M62 78h26v28l-13 7-13-7ZM112 78h26v28l-13 7-13-7ZM62 86h26M112 86h26M14 150l22 5M186 150l-22 5"/><path fill="${c}" d="M78 20q22 10 44 0l10 14-22 20-10-14-10 14-22-20Z"/><g fill="#fff"><circle cx="100" cy="62" r="2"/><circle cx="100" cy="90" r="2"/><circle cx="100" cy="118" r="2"/><circle cx="100" cy="146" r="2"/><circle cx="100" cy="172" r="2"/></g></g>`,
  trousers: (c) => `<g ${line}><path fill="${c}" d="M62 14h76l14 174h-38L100 70 86 188H48Z"/><path fill="none" d="M61 28h78M100 28v42M100 54q12-2 11-26M64 30q0 18-9 24M136 30q0 18 9 24M49 180h38M113 180h38M78 14v14M122 14v14"/></g>`,
  cap: (c) => `<g ${line}><path fill="${c}" d="M40 118q0-66 62-66 58 0 60 62-60-14-122 4Z"/><path fill="${c}" d="M40 118q62-18 122-4 22 12 26 26-40-14-78-12-46 2-70-10Z"/><path fill="none" d="M102 52q-24 22-26 58M102 52q26 20 30 57M46 122q62-16 118-3"/><ellipse fill="${c}" cx="102" cy="51" rx="7" ry="3"/></g>`,
  tote: (c) => `<g ${line}><path fill="none" stroke-width="7" d="M72 74V40q0-22 28-22t28 22v34"/><path fill="none" stroke="${c}" stroke-width="4" d="M72 74V40q0-22 28-22t28 22v34"/><path fill="${c}" d="M42 70h116l6 116H36Z"/><path fill="none" d="M42 80h116M66 70v20h12V70M122 70v20h12V70"/></g>`,
};
const drawing = (product) => `<svg viewBox="0 0 200 200" role="img" aria-label="Drawing of the ${product.title} in ${product.colour}">${SHAPES[product.shape](product.fill)}</svg>`;

function sizePicker(fieldset, product, name) {
  for (const size of Object.keys(product.sizes)) {
    const input = make('input', { type: 'radio', name, value: size, disabled: product.soldOut.includes(size) });
    input.setAttribute('aria-label', product.soldOut.includes(size) ? `${size}, sold out` : size);
    fieldset.append(make('label', {}, input, make('span', { textContent: size })));
  }
}

// ---------- The page ----------
const tee = PRODUCTS[0];
$('#hero-tee').innerHTML = SHAPES.tee(tee.fill);
sizePicker($('#hero-sizes'), tee, 'hero-size');
const showHero = (size) => {
  $('#hero-chest').textContent = `${tee.sizes[size].width} cm`;
  $('#hero-length').textContent = `${tee.sizes[size].length} cm`;
};
$('#hero-sizes').addEventListener('change', (event) => showHero(event.target.value));
$('#hero-sizes input[value="M"]').checked = true;
showHero('M');

const bag = [];
let statusTimer;
function say(text) {
  $('#status').textContent = text;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { $('#status').textContent = ''; }, 3500);
}

for (const product of PRODUCTS) {
  const card = make('li', { className: 'item', id: product.handle });
  card.innerHTML = `<div class="flat">${drawing(product)}</div>
    <div class="name"><h3></h3><span></span></div><p class="about"></p>
    <fieldset class="sizes"><legend>Size</legend></fieldset>
    <button class="solid" type="button">Add to bag</button>`;
  $('h3', card).textContent = product.title;
  $('.name span', card).textContent = euro(product.price);
  $('.about', card).textContent = `${product.about} ${product.material}.`;
  sizePicker($('.sizes', card), product, `size-${product.handle}`);
  const open = card.querySelectorAll('input:not(:disabled)');
  if (open.length === 1) open[0].checked = true;
  $('.solid', card).setAttribute('aria-label', `Add to bag: ${product.title}`);
  $('.solid', card).addEventListener('click', () => {
    const picked = $('input:checked', card);
    if (!picked) return say('Pick a size first');
    bag.push({ product, size: picked.value });
    drawBag();
    say(`Added ${product.title}, ${picked.value}`);
  });
  $('#grid').append(card);
  $('#guide-pick').append(make('option', { value: product.handle, textContent: product.title }));
}

function drawBag() {
  $('#count').textContent = bag.length;
  $('#bag-list').replaceChildren(...(bag.length ? bag.map((entry, index) => {
    const remove = make('button', { className: 'plain', type: 'button', textContent: 'Remove' });
    remove.setAttribute('aria-label', `Remove ${entry.product.title}, ${entry.size}`);
    remove.addEventListener('click', () => { bag.splice(index, 1); drawBag(); });
    return make('li', {}, make('span', { textContent: `${entry.product.title}, ${entry.size}, ${euro(entry.product.price)}` }), remove);
  }) : [make('li', { textContent: 'Nothing here yet. Pick a size and add a piece.' })]));
  $('#bag-total').textContent = euro(bag.reduce((sum, entry) => sum + entry.product.price, 0));
}
drawBag();
$('#open-bag').addEventListener('click', () => $('#bag').showModal());

function drawGuide() {
  const product = PRODUCTS.find((each) => each.handle === $('#guide-pick').value);
  const columns = Object.keys(Object.values(product.sizes)[0]);
  const cell = (tag, textContent, scope) => {
    const node = make(tag, { textContent });
    if (scope) node.setAttribute('scope', scope);
    return node;
  };
  $('#guide').replaceChildren(
    make('thead', {}, make('tr', {}, ...['Size', ...columns.map((name) => `${name[0].toUpperCase()}${name.slice(1)} (cm)`)].map((text) => cell('th', text, 'col')))),
    make('tbody', {}, ...Object.entries(product.sizes).map(([size, row]) => make('tr', {}, cell('th', size, 'row'), ...columns.map((name) => cell('td', String(row[name])))))),
  );
}
$('#guide-pick').addEventListener('change', drawGuide);
drawGuide();

const drawRules = (list, rules) => {
  for (const [name, text] of Object.entries(rules)) list.append(make('div', {}, make('dt', { textContent: name }), make('dd', { textContent: text })));
};
drawRules($('#delivery-list'), DELIVERY);
drawRules($('#returns-list'), RETURNS);

// ---------- The chat ----------
// This file runs before the AI Connect script, so the chat finds its tools when it starts.
$('#chat').tools = chatTools;

// With the placeholder key still there, take it out, so the chat does not promise free answers
// it cannot give. AI Wallet and OpenRouter still work without a key.
const keyTag = $('script[data-site-key]');
if (keyTag.dataset.siteKey === 'tpk_YOUR_SITE_KEY') {
  keyTag.removeAttribute('data-site-key');
  $('#setup').hidden = false;
}

// If the chat script did not load (ad blocker, no internet) say so instead of doing nothing.
document.querySelectorAll('[data-ask]').forEach((button) => button.addEventListener('click', () => {
  if ($('#chat').show) $('#chat').show();
  else say('The chat did not load. Refresh the page or check your ad blocker.');
}));
