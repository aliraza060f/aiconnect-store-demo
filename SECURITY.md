# Security

## What protects this page

| Risk | What is done |
|---|---|
| Someone changes the chat script on the CDN | Fixed version with a fingerprint. The browser refuses a changed file. |
| Another script gets into the page | A content security policy only allows this site's files and the AI Connect script. Inline scripts are blocked. |
| Someone tries to trick the AI | AI Connect's own guards, plus a 500 character limit, no outside links or emails in answers, and extra Italian patterns. |
| The AI asks for something it should not get | The tools are read only and check their input. Only listed public fields are returned. |
| Secret keys leak | There are none. The TensorPass site key is public by design. A test looks for common secret keys in the code. |
| Personal data | No forms, no analytics, no checkout. The chat asks people not to type personal details. |

## What is not covered

- GitHub Pages does not let me set server headers, so I cannot stop other sites from showing this page in a frame. A real store should send `frame-ancestors` from its server.
- All GitHub Pages projects of one user share the same browser storage. A sign in to OpenRouter or TensorPass from the chat is kept there, so only put trusted code on other pages under the same `github.io` address.
- Styles set inside the page are allowed, because the AI Connect chat needs them.
- The guards lower the risk of prompt tricks. No guard stops all of them, and AI answers can be wrong.
- On Shopify, the theme and other apps can read the page too, including the chat. The policy in `index.html` does not apply there.

## Report a problem

Please don't put details in a public issue. Use "Report a vulnerability" in the Security tab of this repository if it is there, or contact me through my [portfolio](https://aliraza-design.netlify.app).

For problems in AI Connect itself, follow [their security policy](https://github.com/tensorpass/aiconnect/blob/main/SECURITY.md).
