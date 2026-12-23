# QStore Website: owner's guide

You don't need to know code. Each part is a short list. Do the parts in order the first time.

- [Where everything lives](#where-everything-lives)
- [1. What is waiting on you](#1-what-is-waiting-on-you)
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

## 1. What is waiting on you

The shop is live on <https://qstoreiq.com>. Your admin page is <https://qstoreiq.com/admin>. On iPhone: open it in Safari > Share > **Add to Home Screen**.

- [ ] 1. Confirm your email for the domain, if you haven't: open Cloudflare's email and press the link. Without it the domain stops working.
- [ ] 2. Make one test order on the real address and find it in the admin > **الطلبات**.
- [ ] 3. Add products with clean photos. A category without products looks empty.
- [ ] 4. Do the iPhone test (part 6). Ask a friend to do the Android one (part 7).
- [ ] 5. Save your Instagram link: admin > **المزيد > الإعدادات > رابط الإنستغرام**.
- [ ] 6. Put the new link in the Instagram bio, the WhatsApp profile and your saved replies. The admin has a ready link for each place: **المزيد > روابط جاهزة**.

---

## 2. Google script

### Put the new script in
Your products, photos and password stay as they are. The first thing the script does is make a dated copy of the Sheet in your Drive.

1. Open the Sheet "QStore Website" on the computer > **Extensions > Apps Script**.
2. Click inside the code, select all (⌘A) and delete it.
3. Paste the new code (⌘V) and save (⌘S).
4. In the bar above the code choose **setup**, then **Run**. If Google asks for permission: **Review permissions** > your account > **Advanced > Go to (project name)** > **Allow**. If there are boxes, tick all of them. Do this before step 6, or the shop can't reach the script.
5. Wait for "Setup finished" at the bottom. Only the first time, a line under it holds `ORDER_KEY`: copy the long text after the colon. Don't send it to anyone, not in a chat either. Later the key is in the gear (**Project Settings**) > **Script properties**.
6. **Deploy > Manage deployments** > pencil (**Edit**) > Version: **New version** > **Deploy**.
   Don't use "New deployment": it makes a different link.

### Give the key to Cloudflare
Without this key the shop works and WhatsApp opens, but orders are not saved in the Sheet.

1. Open <https://dash.cloudflare.com> > **Workers & Pages** > `qstore` > **Settings**.
2. Under **Variables and Secrets** press **Add**.
3. Name: `ORDER_KEY`. Value: paste the key. Tick **Secret**: without it, the next upload of the shop erases the key.
4. Press deploy. Ignore a yellow message about the "Wrangler configuration".

### Starting from zero (a new Sheet)
1. Make a new Sheet named exactly `QStore Website`, then do "Put the new script in". Ask Claude for the copy with your phone and delivery prices already filled in. At step 6 choose **New deployment** > **Web app**, **Execute as: Me**, **Who has access: Anyone**.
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

Done on 23 December 2026. It renews by itself every year if the card or PayPal in Cloudflare still works.

---

## 4. Put a new version online

Products, prices, photos, texts and offers never need this. They change from the admin page and show within a minute or so.

For a change in the code (Claude or a developer does this), from the project folder:

1. `wrangler deploy`
2. Open the shop and do the short test.

Customers see it at once. To look at a version before them: `wrangler versions upload` gives a private link. That link is only for you: never send it to a customer.

If only `apps-script/Code.gs` changed: paste it again as in part 2, steps 1 to 3 and 6.

---

## 5. Go back to the previous version

**The shop, in two steps:**
1. <https://dash.cloudflare.com> > **Workers & Pages** > `qstore` > **Deployments**.
2. Next to the version before the last one: **⋯ > Rollback**.

Products and orders are not touched.

**The Google script:** Apps Script > **Deploy > Manage deployments** > pencil > Version: the older number > **Deploy**.
**The Sheet:** the script makes a copy every night and at every `setup`, in the folder "QStore Backups" in your Drive. The last 14 stay.
**The old GitHub site:** it is saved in the code under the name `before-upgrade`.

---

## 6. Test on an iPhone

Open <https://qstoreiq.com>.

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
| WhatsApp opens, but the order is not in the admin | The key is missing or old. Do "Give the key to Cloudflare" again (the key is in the script's **Project Settings > Script properties**), and check that **Secret** is ticked |
| Delivery says "نأكده وياك بالواتساب" | No delivery price for that governorate: admin > **المزيد > الإعدادات > التوصيل** |
| You changed the Sheet by hand and the site is old | Admin > **المزيد > حدّث بيانات الموقع هسه** |
| Photos don't show | In Drive, the photo folder must be "Anyone with the link: Viewer" |
| "صار خلل بسيط" on every page | Open the `/exec` link with `?action=catalog` at the end in a private window. If Google asks you to sign in, access is not set to **Anyone** |
| Admin says setup is not finished | Run `setup` again and check the spelling of `ADMIN_PASSWORD` |
| You archived a product by mistake | In the Sheet, change its `status` from `archived` to `active`, then refresh the site data |
| A new version broke something | Part 5, two steps |

---

## Status

23 December 2026: the shop is live on `qstoreiq.com`. All six phases of the upgrade are built and tested. The old GitHub address sends people to the same page on the new one. What is left is in part 1.
