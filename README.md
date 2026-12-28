# Fermata 12: a clothing store with an AI Connect assistant

A demo store where the AI does more than chat. It finds your size, filters the shop and puts things in the bag, after you approve. Built with [AI Connect](https://github.com/tensorpass/aiconnect) by TensorPass.

**Live demo: https://aliraza060f.github.io/aiconnect-store-demo/**

The brand, the products and the prices are made up. The product pictures are computer drawn.

![The store page with the AI search bar and a measured t-shirt](images/store.png)

## Why I made it

I build and manage Shopify stores for small brands. "Will this fit me?" is one of the questions shoppers ask most, and a size chart does not really answer it. So here you tell the assistant the size of a shirt you already own, and it compares the centimetres.

The store does not pay for the answers. They run on the visitor's own AI account (ChatGPT, Claude, Gemini and others) through AI Wallet, so there is no AI key to pay for or to leak.

I am not a full-time developer. I made this with help from an AI model, Claude Opus 5.6.

## What to try

1. In the search bar: "My best t-shirt is 54 cm wide and 71 cm long"
2. In the chat: "Put a grey hoodie in L in my bag". A card asks you to approve first.
3. Scroll to **See what the AI looks up**. Every tool the AI used is there, with the input and the result. If you have no AI account, you can run the tools yourself with the buttons.

## Which parts of AI Connect it uses

| Part | How it is used here |
|---|---|
| `<aiconnect-search>` | The search bar at the top. It can only look things up and filter the shop. |
| `<aiconnect-chat>` | The chat. It can also use the bag. |
| `tools` | Six small functions in `tools.js`. The page has no server. |
| `approval` | `add_to_bag` always waits for the visitor's click. |
| `guards` | Short questions, store topics only, no outside links or emails. |
| `--aic-*` tokens | The assistant has the store's font and colours. |

The six tools: `search_products`, `find_size`, `get_delivery_info`, `show_products`, `view_bag` and `add_to_bag`.

The size is worked out by normal code in `find_size`, not guessed by the AI. The "Find it without AI" form on the page uses the same code.

## Files

| File | What it is |
|---|---|
| `index.html`, `styles.css`, `app.js` | The store page. No build step. |
| `tools.js` | What the assistant can look up and do. |
| `store-data.js` | Products, delivery and return rules. Change this to make it your own store. |
| `shopify/aiconnect-chat.liquid` | A simpler chat for a real Shopify theme. |
| `vendor/` | AI Connect 0.1.27, unchanged, so the page does not depend on a CDN. |
| `tests/` | Automatic checks. GitHub runs them on every change. |
| `privacy.html`, `SECURITY.md` | What happens with questions, and how the page is protected. |

## How to run it

You need Node.js 22 or newer only for the tests. There is nothing to install.

```bash
python3 -m http.server 8000   # then open http://localhost:8000
npm test
```

If you copy this project, get your own free site key at [plan.tensorpass.app/sites](https://plan.tensorpass.app/sites) for your domain and put it in `index.html`, in `data-site-key`. The key is public, so it is fine to commit it. New visitors get 3 free answers in 24 hours, as the AI Connect README says. Those use free AI models, and their providers may use the questions for training.

## How to add this to a real Shopify store

There are two ways.

### Option 1: the official app

TensorPass has a Shopify app. You switch the chat on in the theme editor under App embeds and paste your site key. When I checked on 26 December 2026 it was not on the Shopify App Store yet. See their [Shopify quickstart](https://tensorpass.app/docs/quickstart/shopify) for news. When it is there, use it. It is easier than editing theme code.

### Option 2: the snippet in this repository

It uses Shopify's own product search, so you don't have to type in your products.

1. In Shopify admin go to **Online Store**, then **Themes**.
2. Click the three dots on your theme and choose **Duplicate**. Work on the copy, not on your live theme.
3. On the copy, click the three dots and choose **Edit code**.
4. In the **snippets** folder add a new file called `aiconnect-chat.liquid`. Paste in everything from [`shopify/aiconnect-chat.liquid`](shopify/aiconnect-chat.liquid).
5. Make a site key at [plan.tensorpass.app/sites](https://plan.tensorpass.app/sites) for the domain your customers visit, for example `yourstore.com`. Paste it over `tpk_YOUR_SITE_KEY` near the end of the file.
6. Open `layout/theme.liquid`, find `</body>` near the bottom, and add this line just above it:

   ```liquid
   {% render 'aiconnect-chat' %}
   ```

7. Save and open the preview. Ask about a product you sell, a size, and your return policy. Check that the answers match your store.
8. Try it on your phone too. When you are happy, publish the theme.

To remove it, delete the line from step 6.

Some things to know:

- The chat reads your shipping and return rules from **Settings, Policies**. If they are empty, it will say there is no policy.
- If you have a size chart, put it in the product description as text. The chat can't read a size chart that is an image.
- The chat only sees what every visitor can see. It can't open orders or customer details.
- Free answers can be used for AI training, so mention the chat in your store's privacy policy. [`privacy.html`](privacy.html) shows how I explained it here.
- Your theme's language decides the chat's buttons. English, French, Hebrew, Arabic and Chinese are supported, other languages get English buttons. The AI can still answer in the visitor's language.

## Updating AI Connect

The script does not update by itself, so check for new versions now and then. Security fixes come that way.

1. Download `aiconnect-elements.js` of the new version from npm into a new folder in `vendor/`.
2. Make its fingerprint: `openssl dgst -sha384 -binary aiconnect-elements.js | base64`
3. Put the new path and the fingerprint in `index.html`, and the new version and the fingerprint in the Shopify snippet.
4. Run `npm test`. It fails if the file and the fingerprint don't match.

## What was tested and what was not

- The tools, the approval card, the guards and the layout were tested in Chromium with AI Connect 0.1.27. In those tests the AI's side was a scripted stand-in, so they show that the page works, not how good the answers are.
- The Shopify snippet was tested with sample store data, not on a live store. Please use a copy of your theme first. It can answer questions, but it does not have the bag or the size tool.

## Credits

- [AI Connect](https://github.com/tensorpass/aiconnect) by TensorPass, Apache 2.0
- [Archivo](https://github.com/Omnibus-Type/Archivo) font, by Omnibus-Type, SIL Open Font License
- Store design and demo by Ali Raza: [portfolio](https://aliraza-design.netlify.app), [GitHub](https://github.com/aliraza060f)

This is my own demo. It is not an official TensorPass project. The code is under the [MIT license](LICENSE).
