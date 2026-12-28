// The products and the rules of the store. The page and the chat both read this file.
// Change this file to make it your own store. Put only public facts here.
// "sizes" holds the measurements in centimetres. "soldOut" lists sizes with no stock.
export const PRODUCTS = [
  {
    handle: 'everyday-tee', title: 'Everyday Tee', category: 't-shirts', price: 28, colour: 'navy', fill: '#27415f', shape: 'tee',
    about: 'Heavy cotton t-shirt with a straight cut.', material: '100% cotton, 220 gsm', words: 'tshirt shirt top basic summer blue',
    sizes: { S: { width: 50, length: 68 }, M: { width: 53, length: 70 }, L: { width: 56, length: 72 }, XL: { width: 59, length: 74 } }, soldOut: [],
  },
  {
    handle: 'platform-hoodie', title: 'Platform Hoodie', category: 'hoodies', price: 69, colour: 'grey', fill: '#9aa6ae', shape: 'hoodie',
    about: 'Brushed inside, with a double hood and no logo.', material: '80% cotton, 20% recycled polyester, 400 gsm', words: 'warm winter sweatshirt jumper gray',
    sizes: { S: { width: 55, length: 66 }, M: { width: 58, length: 68 }, L: { width: 61, length: 70 }, XL: { width: 64, length: 72 } }, soldOut: ['S'],
  },
  {
    handle: 'late-bus-overshirt', title: 'Late Bus Overshirt', category: 'overshirts', price: 89, colour: 'olive', fill: '#69704a', shape: 'overshirt',
    about: 'Thick twill shirt you can wear as a light jacket.', material: '100% cotton twill, 320 gsm', words: 'warm jacket shirt layer green autumn',
    sizes: { S: { width: 56, length: 71 }, M: { width: 59, length: 73 }, L: { width: 62, length: 75 }, XL: { width: 65, length: 77 } }, soldOut: ['XL'],
  },
  {
    handle: 'corner-trousers', title: 'Corner Trousers', category: 'trousers', price: 74, colour: 'stone', fill: '#cdc6b4', shape: 'trousers',
    about: 'Straight leg, with an elastic back waist.', material: '98% cotton, 2% elastane', words: 'pants chinos bottoms beige',
    sizes: { S: { waist: 76, inseam: 78 }, M: { waist: 82, inseam: 79 }, L: { waist: 88, inseam: 80 }, XL: { waist: 94, inseam: 81 } }, soldOut: [],
  },
  {
    handle: 'window-seat-cap', title: 'Window Seat Cap', category: 'accessories', price: 24, colour: 'brick', fill: '#a4483a', shape: 'cap',
    about: 'Washed cotton cap with a metal buckle at the back.', material: '100% cotton', words: 'hat red gift',
    sizes: { 'One size': { 'head from': 55, 'head to': 61 } }, soldOut: [],
  },
  {
    handle: 'carry-on-tote', title: 'Carry On Tote', category: 'accessories', price: 19, colour: 'ecru', fill: '#ebe3cd', shape: 'tote',
    about: 'Canvas bag with long handles. Fits a 15 inch laptop.', material: '100% cotton canvas, 340 gsm', words: 'shopper white cream gift',
    sizes: { 'One size': { width: 38, height: 42 } }, soldOut: [],
  },
];

export const DELIVERY = {
  Italy: '2 to 3 working days. 5 euros, free from 80 euros.',
  'Rest of the EU': '4 to 7 working days. 12 euros, free from 150 euros.',
  'Outside the EU': 'We do not ship outside the EU.',
};
export const RETURNS = {
  'How long you have': '30 days from the day the parcel arrives.',
  'What we take back': 'Unworn pieces with the tag still on.',
  'Who pays': 'Size exchanges inside Italy are free. For other returns you pay the postage.',
};
