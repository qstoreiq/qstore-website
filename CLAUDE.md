# QStore Website

Arabic-first online store for QStore (DIY craft kits, Mosul). Plain HTML + CSS + JS modules on a Cloudflare Worker called `qstore`. Google Apps Script + Google Sheet is the backend.
The owner is not a developer: explain anything they must do in plain, numbered steps.

This is a separate project from "QStore Stock" (the inventory app described in a CLAUDE.md higher up). That file's rules, including "no RTL", do not apply here.

## Hard rules
1. No frameworks, build step, TypeScript or npm packages in the site. `wrangler` is the only developer tool and lives outside this repo.
2. Backend is one file, `apps-script/Code.gs`, bound to the Sheet "QStore Website". Never touch the sheets "Q store product" or "QStore Stock".
3. Reads = GET. Writes = POST, `Content-Type: text/plain;charset=utf-8`, JSON string body, no custom headers (avoids CORS preflight).
4. Site files live in `public/` and use root URLs such as `/assets/js/ui.js`. Everything outside `public/` is never served.
5. Arabic + RTL by default. CSS logical properties only, never left/right for layout. Directional icons get class `flip`.
6. Design at 375px first. Inputs ≥ 16px, tap targets ≥ 44px, `100dvh`, safe-area insets.
7. No secrets in the repo (it is public): no phone numbers, customer data, passwords or keys. Admin password, token secret and `ORDER_KEY` live in Apps Script Script Properties; the Worker's copy of `ORDER_KEY`, and `VAPID_PRIVATE` for the alerts, are wrangler secrets.
8. Never hard-delete products: "delete" = `status: archived`. Never delete or rename a tab, column, product, code or photo. Only add. Orders too: "delete" fills `deleted_at`, and the row stays in the Sheet with its step.
9. Never copy assets, text or code from the reference site (sulayman-roastery.com).
10. Never invent business facts (reviews, numbers, prices, delivery times, claims). They come from the Settings tab. An empty setting hides its feature.
11. Extra ideas go under "Suggestions" in the report, three at most.
12. Ask before: installing anything, deleting files, `git push`, changing the live site, creating a repo. Only the owner buys the domain.
13. Find Sheet columns by header name, never by index.
14. WhatsApp orders are always in Arabic, no emojis or arrows. `send()` in `cart.js` stays synchronous (iPhone blocks WhatsApp otherwise).
15. All money comes from `quote()` in `pricing.js`: product page, cart, the team's form for orders from chats, saved order and WhatsApp text. The order page, an opened order in the admin, the ready messages and Excel only show what was saved. `moneyMarks()` adds a note for the team when a new order takes off more than the offer gives.
16. The same Cloudflare account holds other projects. Never read, change, deploy to or name them. Never give anyone a `workers.dev` address.
17. The Sheet holds customers' names and phones: never share it by link. The public catalog never contains anything from `Orders`, `Searches` or `PrivateSettings`. Alerts and emails never hold a name, phone, address, note or account.

## File map
- `public/index.html`: home. The hero, its artwork and the four trust points are in the HTML in both languages (`.ar` / `.en` spans); `home.js` fills the rest
- `public/category.html` (`/c/<slug>`), `all.html` (`/all`), `product.html` (`/p/<CODE>`), `gifts.html`, `offers.html` (`/offers`), `about.html`, `delivery.html`, `faq.html`, `privacy.html`, `404.html`: thin shells
- `public/admin.html` + `admin.js` + `admin-text.js` (its own texts, never loaded by customers): owner's page. `api()` re-asks for the password when the session ends, then repeats the request. Views are hidden, not destroyed, so typed text survives. The orders stand under their day (`days()`), always Baghdad's day (`baghdadDay()`), wherever the phone is. An order opens from the list (`openOrder()`): one question at a time at the bottom, a change shows at once and is saved behind it. `chatView()` is the form for an order from a chat: it stays on the phone until it is saved, and trying again keeps the number and the secret, so nothing is saved twice. The search and Excel ask the script, which looks through all orders. `unsureOf()` decides which new order gets the yellow note to check the customer. `copyReply()` puts the customer's Instagram into the copied link and empties its box. `moveOrders()` deletes orders or brings them back: a deleted one is left out of the list, the numbers, the search, Excel, the reminder and "returned before", and is found under المحذوفة
- `public/order.html` + `order.js` (`/o/<secret>-<CODE>`): the customer's own order with its photos and saved sums. Its steps, the button to it after an order and the follow line in the ready messages show only while the setting `track_on` is on. The owner wants it off: nobody has the time to update every order. The Worker sends no step at all while it is off. The address is a secret: never import `cart.js` or `track.js` there (they bring the Meta Pixel), and nothing about the order goes into its HTML except the first product's photo, for WhatsApp's preview. Its copy buttons take their texts from `orderTexts()`, always in Arabic. Our server never sends this page the phone, the address or the notes: only a phone that is logged in to the admin asks the script for them (`team()`, `getOrder` with the admin's login)
- `public/admin.webmanifest` + `admin-sw.js`: the admin as an app on the team's phones. The service worker only shows alerts and opens the order, it never stores pages
- `public/styleguide.html`: every component, AR + EN (noindex)
- `public/assets/css/styles.css`: tokens, then components (numbered sections)
- `public/assets/js/`
  - `config.js`: Apps Script URL, site address, fallback contact
  - `i18n.js`: all UI strings, `t()`, `pick()`, `formatPrice()`, language switch (event `qs:lang`)
  - `data.js`: catalog loading, image addresses (only place), `withCategory()` (a product inherits from its category), `filled()` (menus and lists skip a department without products), search + Arabic normalization, favorites, price bands, line drawings, `cleanPhone()`, `cleanSocial()` (the same as `social_()` in Code.gs), `instagramName()` (stricter: what the cart, an `ig=` link and the admin's box accept as an Instagram account)
  - `pricing.js`: `quote()`, its lines (`lineOf()`), the formats of delivery prices, days and offers, and every rule of the offer: `offerOn()` (it has a number, and today is one of its days, Baghdad's), `chosen()` (departments, products left out, reduced ones), `inOffer()` (both), `offerSteps()`, `offer_max`
  - `content.js`: sentences built from Settings (delivery, days, opening the parcel, FAQ, the next step of the offer: `offerNow()`, the offer in a few words: `offerWords()`), and what the cart, the order page and the admin share: `sumRows()`, `savedSums()`, `savedLines()`, `orderTexts()` (what can be copied), `orderNumber()`, `newToken()`, `orderParts()` (what is saved about the products), `dayWords()`, the steps of an order
  - `ui.js`: header, footer, menu, cards, drawer, toast, `startPage()`, `stepper()`, favorites, search overlay
  - `search.js`: the search of the shop: crafts, sizes, everyday Iraqi words, English, one wrong letter. Loaded only when someone searches. The words people use live in its lists `SAME` and `CRAFT`
  - `cart.js`: cart, 3-step drawer (products, delivery, confirm), order message, saving the order. Step 2 only checks the boxes. Step 3 shows the number and the account very big, and only its button saves the order and opens WhatsApp, in the same tap. While `social_on` is on, the Instagram is mandatory: the only way around it is the link to WhatsApp after a refused try, which saves nothing and has no order number. The Worker still takes orders without an account, from pages that stayed open. Buttons ignore a tap in the first 0.8 seconds of a new screen (`tooSoon()`: the second half of a double tap). An order stays on the phone (`qs_unsent`, 48 hours at most) until `/api/order` answers 202, and is sent again with the same number and secret: on every page load, when the page is visible again, when the phone is online again
  - `track.js`: where a visitor came from (7 days), the customer's account in a link of ours (`?ig=sara.art`: taken out of the address before the Pixel starts, and used only when the phone knows no account) and the Meta Pixel
  - `admin-orders.js`: reads the phone, governorate, name and address out of a customer's message, and writes the Excel file. `orderPhone()` and `tidySize()` are the same as `phone_()` and `tidySize_()` in Code.gs. Only the admin loads it
  - `admin-alert.js`: switches the alert on and off for this one phone
  - `admin-form.js`: the small form pieces every page of the admin uses
  - `admin-offer.js`: the Offers page of the admin. Nothing reaches customers before "start" or "save". Its preview is the shop's own `offerBox()` and `quote()` with a pretended cart, so it can't differ from the shop. The settings page never sends an offer setting (`MINE`)
  - `home.js`, `category.js`, `product.js`, `quiz.js`, `gifts.js`, `offers.js`, `page.js`, `notfound.js`: one per page
  - `offer.js`: the offer box on the home page, on `/offers` and in the admin's preview, for the offers `tiers` and `third_free`. The pieces in the cart fill a tray (event `qs:lines` from `cart.js`), a brush paints its way to the next step. It gets the cart as `{quote(), pieces()}` and never imports `cart.js`, because the admin must not load it. It shows only what `quote()` gives. Playful in the picture, plain in the words: no countdown, no wheel, no code to type
  - `figure.js` + `figures/<slug>.js`: the picture a visitor finishes by tapping, at the top of a department page (`placeFigure()` in `category.js`) and under "شلون تسويها؟" on a product page. A page loads only its own. `figures/draw.js` holds the seven colors and the shared drawing tools. The three steps under it come from the Sheet; a figure only lights them. A new one: add `figures/<slug>.js` and its slug to `READY`. Which figure a product gets, and which extra search words, says `craftOf()` in `data.js`: nearly always its department. The pixel sticker books stand in `kids-sheets`, so there the word بكسل in the name or a tag decides, and that department shows their figure (`figureFor()`) with its own three steps (`stepsOf()`). The minaret on the home page is a separate copy inside `index.html`. Giiker has one figure for the department and one for each game: `craftOf()` picks it from the product's name or a tag (slide, block, tic tac toe, also in Arabic), and `figures/giiker-table.js` holds what they share
- `public/_headers`: how long phones keep fonts and pictures
- `index.html`, `category.html`, `product.html`, `admin.html`, `404.html` in the root: only send the old GitHub address to the new one. The shop is in `public/`
- `worker/index.js`: catalog copy, link previews (`/p/`, `/c/`, `/o/`), photos (`/img/`), orders, one order for its own page (`/api/o/`: kept 30 seconds, 30 a minute per address), orders Google didn't save in time (KV `late:`), missed searches, sitemap, redirects of old addresses
- `worker/push.js`: the alerts: their texts, encryption, and the list of phones (KV `push`)
- `wrangler.jsonc`: Worker settings
- `apps-script/Code.gs`: the whole backend. `SCRIPT_VERSION` goes into the catalog as `script`: the site hides what an older script can't do. `tick` runs every 30 minutes
- `SETUP.md`: owner's guide
- `notes/` and the prompt file: private, ignored by git. Tests live in `notes/test/`

## Conventions
- Sheet text goes through `esc()` before entering HTML. Sizes go through `sizeText()` so 30×40 isn't reversed in Arabic.
- Category colors: `tileStyle(color)` sets `--tile`. Text on every tile is `--ink`.
- Photos hang in a `.frame` and are never cut, except when their shape is within 10% of the frame.
- Sheet formats: lists use `|` (`contents`, `steps`, `faq` as `سؤال؟ جواب | سؤال؟ جواب`), codes and slugs use `,`, prices per place use `نينوى=3000; *=5000`. The steps of an offer use `2=5; 3=10; 4=6000`: pieces = discount, or `50000=5; 100000=10`: the amount of the order = discount. On the left, 1,000 and more is dinars. On the right, under 100 is a percentage. An offer that is off keeps its numbers: only `offer_type` is empty.

## Brand: playful, never goofy (the owner's words)

QStore's promise is a quiet hour away from the phone and the pride of making something yourself. The tone in our staff handbook is friendly, calm and clear. The logo is an artist's brush stroke. So the site is **warm, calm and lightly funny**. It is not a children's cartoon, and not a copy of a coffee shop. Our Instagram already looks right: finished pieces in real homes, hands at work, wood, plants, purple. The site must feel like the same shop.

**One rule decides everything: play with the hobby, be plain about money.**

| Playful is welcome | Plain words only |
|---|---|
| headlines, category lines, quiz, empty cart, lost page, order sent | price, delivery, returns, forms, errors, safety, the WhatsApp order |

**Voice**
- Iraqi dialect that works in Mosul, Baghdad and Basra: شنو، شلون، هسه، ماكو، براحتك. No Egyptian or Gulf words, no stiff formal Arabic.
- Talk to an adult. Prefer lines that read the same for a man or a woman: إلك، إيدك، براحتك.
- At most one light line per screen. Short sentences.
- Never: "الأفضل", "لفترة محدودة" without a real end date, fake urgency, rows of exclamation marks, jokes near money or complaints.
- No emojis on the site, except 💞 in the thank-you line after an order. That is how we sign our real messages.
- An error says what happened and what to do next.

**Qman**
- He is a craft hero: purple suit, pink cape, **paintbrush in hand**. He helps, he doesn't sell.
- He appears in the quiz, the empty cart, the lost page and the order-sent screen, 140 px at most, with one short line.
- He never appears in the hero, on product pages, or near prices, delivery, returns, errors or safety notes.
- The floating help button shows a chat icon, not Qman, because a real person answers.
- If I give you a new Qman picture, use it. If not, redraw the current flat character as four small SVGs: `qman-guide` (points), `qman-empty` (holds an empty basket), `qman-lost` (looks through a magnifier), `qman-done` (holds a parcel).

**Colours: the logo leads.** The product photo must be the loudest thing on the screen.

```css
--bg:#FFFBF5; --bg-2:#FFFFFF; --bg-3:#F4EDFA; --line:#E9E1EE;
--ink:#2A2438; --ink-2:#433C54; --muted:#645C72;
--brand:#564B8F; --brand-d:#433A70; --brand-soft:#F4EDFA;
--purple:#9F569F; --pink:#FD84AD; --navy:#303B51;
--badge:#FD84AD; --on-badge:#2A2438;
/* category names stay as they are in the Sheet, only softer. Text on all of them: --ink */
--t-coral:#F6D5C1; --t-mustard:#FBE6C0; --t-teal:#CFE6E3; --t-sky:#DDE3EE;
--t-pink:#F9C9D9;  --t-sage:#DCE8D6;    --t-lilac:#D9D3F0; --t-brick:#EBC9BE;
```

- White text only on `--brand`, `--brand-d`, `--ink` and `--navy`. Pink always carries `--ink` text.
- **Fonts:** Marhey for the hero, section titles and Qman's lines. Readex Pro for everything else, including product names, prices, buttons and forms. Host both yourself (woff2, Arabic and Latin, `font-display: swap`).
- **Shapes:** keep the pill buttons and the arch top on category tiles. Keep one wave, above the footer. Remove the thick black wave between sections, the full-colour cards and the full-colour category band.

Note: the owner later chose a flying Qman (`qman.webp`); use that one everywhere Qman is allowed.

## Run
1. `wrangler dev` from this folder (or `python3 -m http.server -d public 8080` for the pages alone, without clean addresses).
2. The site answers on http://localhost:8787. It reads the real catalog. Never log in to the admin locally unless `APPS_SCRIPT_URL` points at a test backend: it writes to the real Sheet.

## Deploy
1. The shop is live: `wrangler deploy` from this folder reaches customers at once. Do it only after the owner says "go", and only for the Worker `qstore`. wrangler lives in `~/.qstore-tools/node_modules/.bin/`.
2. A private look first: `wrangler versions upload`. Give its link to the owner only, never write it in a file. It saves real orders in the real Sheet. After the "go", `wrangler versions deploy <version>@100%` puts exactly that copy online. For the first seconds some requests still get the old version: check again after a minute.
3. `ORDER_KEY` and `VAPID_PRIVATE` are Secrets in Cloudflare. A deploy keeps them. Never put them in `wrangler.jsonc`. After a new `VAPID_PRIVATE`, the alert has to be switched off and on again on every phone.
4. After a deploy, push `main` too, so GitHub holds what is live. The pages in the root of `main` run the old GitHub address: they only redirect.
5. The first photos of `/c/` and `/p/` are also named in `worker/index.js` (`preloadPhoto`). Keep their sizes and order the same as in `ui.js`, `product.js` and `recommended()`.
6. Going back: `SETUP.md`, part 5.

## Status
See the end of `SETUP.md`.
