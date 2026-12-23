# QStore Website: owner's guide

You don't need to know code. Each part is a short list. Do the parts in order the first time.

- [Where everything lives](#where-everything-lives)
- [1. Launch list: what is waiting on you](#1-launch-list-what-is-waiting-on-you)
- [2. Google script](#2-google-script)
- [3. Buy the address](#3-buy-the-address)
- [4. Put a new version online](#4-put-a-new-version-online)
- [5. Go back to the previous version](#5-go-back-to-the-previous-version)
- [6. Test on an iPhone](#6-test-on-an-iphone) and [on an Android](#7-test-on-an-android)
- [8. If something goes wrong](#8-if-something-goes-wrong)
- [Status](#status)

---

## Where everything lives

| What | Where | Who changes it |
|---|---|---|
| Products, categories, prices, texts, delivery prices, offers | Google Sheet "QStore Website" | You, from the admin page |
| Orders and customers' phones | The same Sheet, tab `Orders` | Fills itself. You change the status in the admin |
| Photos | The photo folder in your Google Drive | You, from the admin page |
| The shop itself | Cloudflare, project `qstore` | Claude or a developer |
| The code | GitHub, repository `qstore-website`. Site files are in `public/` | Claude or a developer |
| The address `qstoreiq.com` | Cloudflare | Only you buy it |

**The Sheet holds customers' names and phones. Never share it by link.** In the Sheet press **Share**: "General access" must say **Restricted**. The photo folder is different: it stays "Anyone with the link: Viewer", or photos won't show.

---

## 1. Launch list: what is waiting on you

- [ ] 1. Look at the private preview on your iPhone. Read the texts of the story, delivery, questions and privacy pages.
- [ ] 2. Put the new Google script in (part 2, about 10 minutes).
- [ ] 3. Buy `qstoreiq.com` (part 3).
- [ ] 4. Add products with clean photos. A category without products looks empty.
- [ ] 5. Say "go". Then the shop goes live, and the old GitHub address sends people to the new one.
- [ ] 6. After it is live: put the new link in the Instagram bio, the WhatsApp profile and your saved replies. The admin has a ready link for each place: **المزيد > روابط جاهزة**.
- [ ] 7. Save your Instagram link: admin > **المزيد > الإعدادات > رابط الإنستغرام**.

---

## 2. Google script

### Put the new script in
Your products, photos and password stay as they are. The first thing the script does is make a dated copy of the Sheet in your Drive.

1. Open the Sheet "QStore Website" on the computer > **Extensions > Apps Script**.
2. Click inside the code, select all (⌘A) and delete it.
3. Paste the new code (⌘V) and save (⌘S). Claude gives you a copy with your phone and delivery prices already filled in.
4. In the bar above the code choose **setup**, then **Run**. If Google asks for permission: **Review permissions** > your account > **Advanced > Go to (project name)** > **Allow**.
5. Wait for "Setup finished" at the bottom. Under it is a line with `ORDER_KEY`. Copy the long text after the colon. Don't send it to anyone, not in a chat either.
6. **Deploy > Manage deployments** > pencil (**Edit**) > Version: **New version** > **Deploy**.
   Don't use "New deployment": it makes a different link.

### Give the key to Cloudflare
Without this key the shop works and WhatsApp opens, but orders are not saved in the Sheet.

1. Open <https://dash.cloudflare.com> > **Workers & Pages** > `qstore` > **Settings**.
2. Under **Variables and Secrets** press **Add**.
3. Type: **Secret**. Name: `ORDER_KEY`. Value: paste the key.
4. Press **Deploy**.

### Starting from zero (a new Sheet)
1. Make a new Sheet named exactly `QStore Website`, then do "Put the new script in". At step 6 choose **New deployment** > **Web app**, **Execute as: Me**, **Who has access: Anyone**.
2. In Apps Script: gear (**Project Settings**) > **Script properties** > add `ADMIN_PASSWORD` with a long password you don't use anywhere else.
3. Put the web app link (it ends with `/exec`) in `public/assets/js/config.js`.

Changing `ADMIN_PASSWORD` logs everyone out. Leave the other script properties alone.

---

## 3. Buy the address

1. Open <https://dash.cloudflare.com> > **Domain Registration > Register domains**.
2. Search for `qstoreiq.com` > **Purchase**. Check the spelling and the yearly price. A domain can't be returned.
3. Fill in your real details in English letters. They stay hidden from the public.
4. Pay by card or PayPal. Leave **Auto-renew** on.
5. Open your email and press the link that confirms your address. Without it the domain stops working.

Buying it changes nothing on the site. It goes live only after your "go".

---

## 4. Put a new version online

Products, prices, photos, texts and offers never need this. They change from the admin page and show within a minute or so.

For a change in the code (Claude or a developer does this), from the project folder:

1. `wrangler deploy`
2. Open the shop and do the short test.

The first launch also needs the `routes` line in `wrangler.jsonc`: remove the two slashes in front of it. Before that, the shop has no public address.
To look at a version before customers see it: `wrangler versions upload` gives a private link. That link is only for you: never send it to a customer.

If only `apps-script/Code.gs` changed: paste it again as in part 2, steps 1 to 3 and 6.

---

## 5. Go back to the previous version

**The shop, in two steps:**
1. <https://dash.cloudflare.com> > **Workers & Pages** > `qstore` > **Deployments**.
2. Next to the version before the last one: **⋯ > Rollback**.

Products and orders are not touched.

**The Google script:** Apps Script > **Deploy > Manage deployments** > pencil > Version: the older number > **Deploy**.
**The Sheet:** every run of `setup` leaves a dated copy, "QStore Website backup …", in your Drive.
**The old GitHub site:** it is saved in the code under the name `before-upgrade`.

---

## 6. Test on an iPhone

Use the preview link before the launch, and `qstoreiq.com` after it. Do part 2 first, then ask Claude for a fresh link: an older link doesn't know the key, so it can't save orders.

- [ ] 1. Open the link in Safari. The page shows quickly and nothing moves sideways.
- [ ] 2. Tap a colour under the painting. Its parts fill with that colour.
- [ ] 3. Tap **ساعدني أختار** and answer the three questions. You get suggestions.
- [ ] 4. Open a category, then a product. You see the price without scrolling.
- [ ] 5. Change the governorate next to **التوصيل لـ**. The delivery price and the total change.
- [ ] 6. Tap **أضف للسلة** and open **السلة**. The total is the same as on the product page.
- [ ] 7. Tap **كمّل لبيانات التوصيل** and fill in the form. The screen doesn't zoom in when you tap a box.
- [ ] 8. Tap **أرسل الطلب بالواتساب**. WhatsApp opens to **your** number with the order in Arabic and the right total.
- [ ] 9. Don't send it. Open the admin > **الطلبات**: the order is there anyway. Change it to **ملغي**.
- [ ] 10. Menu > **English**: the page flips and stays English when you open it again. Then send a product link to yourself in WhatsApp: its photo, name and price show.

## 7. Test on an Android

For a friend with an Android phone. Send them the link in an Instagram message.

- [ ] 1. Open the link from inside Instagram. The page and photos show.
- [ ] 2. Scroll the home page to the end. Nothing moves sideways.
- [ ] 3. Tap the search button and type part of a product's name, then its code. Both find it.
- [ ] 4. Open a product and swipe its photos.
- [ ] 5. Tap the heart, then open **المفضلة** from the menu. The product is there.
- [ ] 6. Add two different products. Change a quantity. The total changes.
- [ ] 7. In the order form, tap the phone box: the number keyboard opens. Write `0770` only. A clear message says what is wrong.
- [ ] 8. Write a right phone and send. WhatsApp opens with the order. Close it without sending.
- [ ] 9. Go back to the shop. It says the order is ready, and offers to open WhatsApp again or copy the text.
- [ ] 10. Open a wrong address, for example `/abc`. The friendly "lost page" shows.

---

## 8. If something goes wrong

| What you see | What to do |
|---|---|
| WhatsApp opens, but the order is not in the admin | On a private link: ask for a fresh one. On the real address: the key is missing or old, so do "Give the key to Cloudflare" again |
| Delivery says "نأكده وياك بالواتساب" | No delivery price for that governorate: admin > **المزيد > الإعدادات > التوصيل** |
| You changed the Sheet by hand and the site is old | Admin > **المزيد > حدّث بيانات الموقع هسه** |
| Photos don't show | In Drive, the photo folder must be "Anyone with the link: Viewer" |
| "صار خلل بسيط" on every page | Open the `/exec` link with `?action=catalog` at the end in a private window. If Google asks you to sign in, access is not set to **Anyone** |
| Admin says setup is not finished | Run `setup` again and check the spelling of `ADMIN_PASSWORD` |
| You archived a product by mistake | In the Sheet, change its `status` from `archived` to `active`, then refresh the site data |
| A new version broke something | Part 5, two steps |

---

## Status

23 December 2026: all six phases of the upgrade are built and tested on the branch `upgrade`. A private preview runs on Cloudflare without a public address. The live site is still the old one. The launch waits for the list in part 1.
