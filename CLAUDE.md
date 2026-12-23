# QStore Website

Arabic-first storefront for QStore (DIY craft kits, Mosul). Plain HTML + CSS + JS modules, Google Apps Script + Google Sheet backend, GitHub Pages.
The owner is not a developer: explain anything they must do in plain, numbered steps.

This is a separate project from "QStore Stock" (the inventory app described in a CLAUDE.md higher up). That file's rules, including "no RTL", do not apply here.

## Hard rules
1. No frameworks, build step, TypeScript or npm packages in the site.
2. Backend is one file, `apps-script/Code.gs`, bound to the Sheet "QStore Website". Never touch the sheets "Q store product" or "QStore Stock".
3. Reads = GET. Writes = POST, `Content-Type: text/plain;charset=utf-8`, JSON string body, no custom headers (avoids CORS preflight).
4. `index.html` stays at the root. Keep `.nojekyll`. Use relative URLs (the site may live in a subfolder).
5. Arabic + RTL by default. CSS logical properties only, never left/right for layout. Directional icons get class `flip`.
6. Design at 375px first. Inputs ≥ 16px, tap targets ≥ 44px, `100dvh`, safe-area insets.
7. No secrets in the repo. Admin password and token secret live in Apps Script Script Properties.
8. Never hard-delete products: "delete" = `status: archived`.
9. Never copy assets, text or code from the reference site (sulayman-roastery.com).
10. Never invent business facts (reviews, numbers, claims). They come from the Settings tab.
11. Build only what the brief lists. Extra ideas go under "Suggestions" in the report.
12. Ask before: installing anything, deleting files, `git push`, creating a repo, renaming/removing Sheet columns.
13. Find Sheet columns by header name, never by index.
14. WhatsApp orders are always in Arabic, no emojis or arrows.

## File map
- `index.html` / `category.html` / `product.html`: thin shells; content comes from `home.js` / `category.js` / `product.js` via `startPage()`. `category.html` without `?c` lists all products
- `admin.html` + `admin.js`: owner's page. `api()` re-asks for the password when the session ends, then repeats the request. Views are hidden, not destroyed, so typed text survives
- `404.html` + `notfound.js`: sets `<base>` because GitHub Pages serves it at any path
- `apps-script/Code.gs`: the whole backend
- `SETUP.md`: owner's guide: Google, GitHub, test list
- `styleguide.html`: every component, AR + EN (noindex)
- `assets/css/styles.css`: tokens, then components (numbered sections)
- `assets/js/config.js`: Apps Script URL + fallback contact (the only file the owner edits)
- `assets/js/i18n.js`: all UI strings, `t()`, `pick()`, `formatPrice()`, language switch (event `qs:lang`)
- `assets/js/data.js`: catalog loading, image URLs (only place), `esc()`, placeholder tiles, search + Arabic normalization
- `assets/js/ui.js`: header, footer, menu, cards, waves, drawer, toast, `startPage()`, search overlay. Header fires `qs:search` / `qs:cart`
- `assets/js/cart.js`: cart state, 2-step drawer, WhatsApp order message. `send()` must stay synchronous (iPhone blocks WhatsApp otherwise)
- `data/sample-catalog.json`: sample data, used only when `APPS_SCRIPT_URL` is empty
- `assets/img/`: `logo.png`, `qman.png` (placeholder drawing until the owner replaces it), `share.jpg` (link preview, 1200×630)

## Conventions
- Sheet text goes through `esc()` before entering HTML. Sizes go through `sizeText()` so 30×40 isn't reversed in Arabic.
- Category colors: `tileStyle(color)` sets `--tile` and a readable `--on-tile`.

## Run
`python3 -m http.server 8080` from this folder, then http://localhost:8080/styleguide.html

## Status
The site is being upgraded from a catalog to a store, in phases 0 to 6. The brief, the owner's answers and the plan are on the owner's Mac only (`QStore_Upgrade_Prompt.md`, `notes/answers.md`, `notes/plan.md`; ignored by git). Read them first.
- Work happens in this clone, on the branch `upgrade`. `main` keeps serving https://qstoreiq.github.io/qstore-website/ until Phase 6.
- **Phase 0 (look first): done on 23 December 2026.** Nothing on the live site, the Sheet or GitHub was changed. "Before" screenshots are in `notes/before/`.
- **Next: Phase 1, after the owner says go.** Start by bringing in the newer files from the older folder next to this one (`../qstore-website`): the three page heads and `assets/img/qman.png`.
- Waiting on the owner: the WhatsApp number in the live admin's Settings, products, a yes to installing `wrangler`.
