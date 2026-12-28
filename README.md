# Clothing store demo with AI Connect

A demo page for a small clothing brand, with an [AI Connect](https://github.com/tensorpass/aiconnect) chat in the corner. You can ask it about products, sizes, delivery and returns.

The brand is called Fermata 12. It is not real, and the products and prices are made up.

![The store page with the chat open](images/store-with-chat.png)

## Why I made it

I build and manage Shopify stores for small brands. Shoppers often want to know the same things: will this fit me, when does it arrive, can I send it back. I wanted to see how AI Connect handles that on a clothing store.

What I like about it is that the store does not pay for the answers. They run on the visitor's own AI account (ChatGPT, Claude, Gemini and others) through AI Wallet, so the store does not need an API key from an AI company.

I am not a full-time developer. I made this with help from an AI model, Claude Opus 5.6.

## What is in here

| File | What it is |
|---|---|
| `index.html`, `styles.css` | The store page. No build step. |
| `store-data.js` | The products, delivery and return rules. Change this to make it your own store. |
| `chat-tools.js` | What the chat can look up. |
| `app.js` | Draws the page and connects the chat. |
| `shopify/aiconnect-chat.liquid` | A snippet to add the same kind of chat to a real Shopify theme. |
| `privacy.html`, `404.html` | Privacy page and error page. |
| `tests/` | Automatic checks. GitHub runs them on every change. |
| `SECURITY.md` | How the page is protected, and what is not covered. |

## How to run it

1. Download this repository.
2. Get a free site key at [plan.tensorpass.app/sites](https://plan.tensorpass.app/sites). Use the domain where you will put the page, for example `yourname.github.io`.
3. Open `index.html`, find **YOUR SITE KEY GOES HERE** and replace `tpk_YOUR_SITE_KEY` with your key. The key is public, so it is fine to commit it.
4. Start a small local server in the folder:

   ```bash
   python3 -m http.server 8000
   ```

5. Open http://localhost:8000 and click "Ask the shop".

It also works without a key, but then visitors need AI Wallet or an OpenRouter account. With a key, new visitors get 3 free answers in 24 hours, as the AI Connect README says. Those free answers use free AI models, and their providers may use the questions for training.

To put it online with GitHub Pages, go to Settings, Pages, pick the `main` branch and save.

To run the checks you need Node.js 22 or newer. There is nothing to install:

```bash
npm test
```

## How the chat knows the products

This page has no server. AI Connect lets a page like this give the chat its own "tools", which are small functions the AI can call. I made three:

- `search_products` finds products by words, category, price or size in stock
- `get_size_guide` gives the measurements of one product in cm
- `get_delivery_info` gives the delivery and return rules

They read the same `store-data.js` as the page, so if you change a price it changes in the chat too.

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

The chat script is fixed to version 0.1.27 with a fingerprint (`integrity`), so nobody can change the file without the browser noticing. It does not update by itself. To move to a new version:

1. Change the version number in `index.html` (the script tag and the policy at the top) and in the Shopify snippet.
2. Make the new fingerprint and paste it after `sha384-` in both files:

   ```bash
   curl -s https://cdn.jsdelivr.net/npm/@tensorpass/aiconnect-elements@VERSION/dist/aiconnect-elements.js | openssl dgst -sha384 -binary | base64
   ```

3. Run `npm test` and ask the chat a few questions.

Check for new versions now and then, because security fixes come that way.

## What was tested and what was not

- The page, the three lookups and the protections in `SECURITY.md` were tested in Chromium with AI Connect 0.1.27. The AI's side was a scripted stand-in, so this shows that the lookups work, not how good the answers are.
- The Shopify snippet was tested with sample store data, not on a live store. Please use a copy of your theme first.

## Credits

- [AI Connect](https://github.com/tensorpass/aiconnect) by TensorPass, Apache 2.0
- [Archivo](https://github.com/Omnibus-Type/Archivo) font, by Omnibus-Type
- Store design and demo by Ali Raza: [portfolio](https://aliraza-design.netlify.app), [GitHub](https://github.com/aliraza060f)

This is my own demo. It is not an official TensorPass project. The code is under the [MIT license](LICENSE).
