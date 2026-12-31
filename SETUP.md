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
- [9. Orders, day by day](#9-orders-day-by-day)
- [10. The alert on your phones](#10-the-alert-on-your-phones)
- [11. Bring something back from a copy](#11-bring-something-back-from-a-copy)
- [12. Delete a customer's details](#12-delete-a-customers-details)
- [13. Offers](#13-offers)
- [Status](#status)

---

## Where everything lives

| What | Where | Who changes it |
|---|---|---|
| Products, categories, prices, texts, delivery prices, offers | Google Sheet "QStore Website" | You, from the admin page |
| Orders and customers' phones | The same Sheet, tab `Orders` | Fills itself. You change the steps in the admin |
| Copies of the Sheet, the last 14 | The folder "QStore Backups" in your Google Drive | Every night, by itself |
| Photos | The photo folder in your Google Drive | You, from the admin page |
| The shop itself | Cloudflare, project `qstore` | Claude or a developer |
| The code | GitHub, repository `qstore-website`. Site files are in `public/` | Claude or a developer |
| The address `qstoreiq.com` | Cloudflare | Only you buy it |

**The Sheet holds customers' names and phones. Never share it by link.** In the Sheet press **Share**: "General access" must say **Restricted**. The same goes for the folder "QStore Backups". The photo folder is different: it stays "Anyone with the link: Viewer", or photos won't show.

---

## 1. What is waiting on you

The shop is live on <https://qstoreiq.com>. Your admin page is <https://qstoreiq.com/admin>. On iPhone: open it in Safari > Share > **Add to Home Screen**.

- [ ] 1. Confirm your email for the domain, if you haven't: open Cloudflare's email and press the link. Without it the domain stops working.
- [ ] 2. Switch the alert on, on every phone of the team (part 10).
- [ ] 3. Write the names of the team in the admin > **المزيد > الإعدادات > التنبيهات والفريق**. Then every order shows who changed what.
- [ ] 4. Make one test order on the real address: the phones ring, and WhatsApp shows the photo above the text. Then open the order and tap **احذف**.
- [ ] 5. Add products with clean photos. A category without products looks empty.
- [ ] 6. Do the iPhone test (part 6). Ask a friend to do the Android one (part 7).
- [ ] 7. Save your Instagram link: admin > **المزيد > الإعدادات > رابط الإنستغرام**.
- [ ] 8. Put the new link in the Instagram bio, the WhatsApp profile and your saved replies. The admin has a ready link for each place: **الأرقام > روابط جاهزة**, at the end of the page.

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

Changing `ADMIN_PASSWORD` logs everyone out. Do it when a phone is lost or someone leaves the team. Leave the other script properties alone.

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

If only `apps-script/Code.gs` changed: paste it again as in part 2, steps 1 to 3 and 6. Claude tells you when steps 4 and 5 are needed too.

The key for the alert is in Cloudflare under the name `VAPID_PRIVATE`. Leave it alone: with a new key, every phone has to switch the alert off and on again.

---

## 5. Go back to the previous version

**The shop, in two steps:**
1. <https://dash.cloudflare.com> > **Workers & Pages** > `qstore` > **Deployments**.
2. Next to the version before the last one: **⋯ > Rollback**.

Products and orders are not touched. While a version from before the alert is on, the phones don't ring and the links to the order pages don't open. Going forward again works the same way, and then both work by themselves.

**The Google script:** Apps Script > **Deploy > Manage deployments** > pencil > Version: the older number > **Deploy**. The shop works with the older ones too, it only hides what they can't do.
**The Sheet:** part 11.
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
- [ ] 8. Tap **كمّل للتأكيد**. The phone number and the Instagram account show very big. Tap **صحيح، أرسل الطلب بالواتساب**. WhatsApp opens to **your** number with the order in Arabic and the right total. Wait up to 10 seconds: the photo shows above the text.
- [ ] 9. Don't send it. The phones with the alert ring anyway, and the order is in the admin > **الطلبات**. Open it and tap **احذف**.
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
- [ ] 8. Write a right phone, leave the Instagram box empty and tap **كمّل للتأكيد**. A message and the link **ما عندك انستغرام؟ اطلب بالواتساب** show. Then write an account, go on, and send. WhatsApp opens with the order. Close it without sending.
- [ ] 9. Go back to the shop. It says one step is left, and offers to open WhatsApp again or copy the text.
- [ ] 10. Open a wrong address, for example `/abc`. The friendly "lost page" shows.

---

## 8. If something goes wrong

| What you see | What to do |
|---|---|
| WhatsApp opens, but the order is not in the admin | Wait half an hour: if Google didn't answer, the order comes by itself. If no order arrives at all, the key is missing or old. Do "Give the key to Cloudflare" again (the key is in the script's **Project Settings > Script properties**), and check that **Secret** is ticked |
| Delivery says "نأكده وياك بالواتساب" | No delivery price for that governorate: admin > **المزيد > الإعدادات > التوصيل** |
| You changed the Sheet by hand and the site is old | Admin > **المزيد > حدّث بيانات الموقع هسه** |
| Photos don't show | In Drive, the photo folder must be "Anyone with the link: Viewer" |
| "ما گدرنا نحمّل المنتجات" on every page | Open the `/exec` link with `?action=catalog` at the end in a private window. If Google asks you to sign in, access is not set to **Anyone** |
| Admin says setup is not finished | Run `setup` again and check the spelling of `ADMIN_PASSWORD` |
| You archived a product by mistake | In the Sheet, change its `status` from `archived` to `active`, then refresh the site data |
| A new version broke something | Part 5, two steps |
| A phone doesn't ring | Part 10, "If a phone doesn't ring" |
| WhatsApp shows no photo above the text | Wait up to 10 seconds before you send. On an iPhone, "Disable link previews" must be off: WhatsApp > Settings > Privacy > Advanced. The order is fine without it, the link in the text opens the photos |
| The same order from a chat is there twice | The internet dropped while it was saved, and it was changed before the next try. Cancel the older one |

---

## 9. Orders, day by day

Admin > **الطلبات**. The orders stand under their day, with the date and the number of orders of that day. The newest order is on top. Tap it to open it. At the bottom there is always only the next question.

1. A new order: talk to the customer, then tap **الخطوة الجاية: مؤكد**.
   A yellow note **تأكد من معلومات الزبون قبل ما تجهّز الطلب** means: the order has no Instagram account, or its number repeats one digit seven times, like 07700000000. Reach the customer before you pack. An order from a chat gets the note only for its number, because there the account is optional.
2. Go on the same way: **تجهّز**, **انشحن**, **وصل**. Or **راجع** and **ملغي**. After a wrong tap: **رجّع خطوة**.

The steps are for your team only. Changing a step never tells the customer anything.

**To tell the customer something:**

1. Open the order. Under the customer's details stands **رسالة للزبون**, with the ready message for the step where the order is.
2. Tap **انسخ الرسالة**. It says **انتسخت الرسالة**.
3. Tap **افتح واتساب الزبون**. The chat with the customer opens empty.
4. Paste the message, and press send. Nothing is ever sent or filled in by itself.

- **For the courier's form:** the small buttons beside the name, the phone and the address copy them.
- **From the photos page** (the link **صور الطلب** in the WhatsApp order): **انسخ الطلب كله** copies everything in one tap. The smaller buttons copy only the number, the products or the total. The name, phone and address show there only on a phone that is logged in to the admin. On an iPhone, log in once in Safari too: links from WhatsApp open in Safari, and the admin's icon on the home screen has a login of its own. It lasts 30 days.
- **عدّل المعلومات** corrects the name, phone, address, account and notes. It also holds a note that only the team sees.
- **The Instagram account:** every customer writes it in the cart, and confirms it together with the number before the order goes out. It is where you reach them when the number doesn't answer. To stop asking for it: admin > **المزيد > الإعدادات**, the switch **اطلب حساب الانستغرام من كل زبون بالسلة**.
- **When you answer someone on Instagram:** write their account in the box **انستغرام الزبون (اختياري)** before you tap **انسخ الرد**. It is above the products, and inside each department. The link you paste then fills in the account in their cart. The box empties itself after every copy, so the next customer never gets this name.
- **An order from a chat or a call:** tap **طلب من محادثة**. Paste the customer's message, check what was filled in, add the products and save.
- **A gift:** it has the same two buttons. The number in the order is the one the customer wrote for the delivery, so it can belong to the person who gets the gift.
- **Delete cancelled and test orders:** **احذف الملغية** deletes all the cancelled ones at once. For tests: **حدّد للحذف**, tick them, then **احذف المحدد**. Or open one order and tap **احذف** at the bottom. The question names every order that isn't cancelled: read the names before you say yes.
- **Deleted by mistake?** Tap **المحذوفة**, the last button in the row of steps, open the order and tap **رجّعه للطلبات**. It comes back as it was.
- **What deleting does:** the order leaves the list, the numbers, the search, Excel and the reminder. Its row stays in the Sheet, so don't delete rows there.
- **An old order:** write a name, phone, account, order number or product in the search box. Days and the Excel file are under **التاريخ وإكسل**. The file holds names and phones: keep it inside the team.
- **"انتبه: هذا الرقم رجّع طلبات قبل"** means that the same number sent back an order before. It is only a warning, and the customer never sees it.
- **Customers can't follow their order.** Their link shows only the products, photos and prices. To show the steps one day: **المزيد > الإعدادات > المتجر**. Then the team has to change the step of every order in time.

---

## 10. The alert on your phones

Every phone that is switched on rings for each new order, ten phones at most. The alert shows the pieces, the total and the governorate, never a name or a phone number.

**iPhone** (iOS 16.4 or newer)
1. Open <https://qstoreiq.com/admin> in Safari > Share > **Add to Home Screen**. If it shows "Open as Web App", keep it on.
2. Open it from the new icon and log in.
3. **المزيد > التنبيه** > switch on **نبّهني بكل طلب جديد على هذا التلفون** > **Allow**.
4. Tap **جرّب التنبيه** and lock the phone. It rings within a few seconds.

**Android**
1. Open <https://qstoreiq.com/admin> in Chrome and log in.
2. Do steps 3 and 4 from above.

- **Who works on which phone:** first write the names in **المزيد > الإعدادات > التنبيهات والفريق**, then choose one on each phone in **المزيد > التنبيه**.
- **Orders that nobody confirms:** the phones ring once more after 60 minutes, but not between 23:00 and 9:00. Both can be changed in the same settings.
- **A lost phone, or someone who left:** **المزيد > التنبيه > شيله من القائمة**, then change the password (end of part 2).

**If a phone doesn't ring**
1. Is it on the list in **المزيد > التنبيه**? On an iPhone, open the admin from its icon, not in Safari.
2. Check the phone itself: silent, Focus or Do Not Disturb, and Settings > Notifications > QStore.
3. Switch the alert off and on again, then tap **جرّب التنبيه**.

---

## 11. Bring something back from a copy

Every night after 3:00 the script copies the whole Sheet into the folder "QStore Backups" in your Google Drive. The date is in the name.

**A product, a setting or an order was changed by mistake**
1. Just now? Press ⌘Z in the Sheet. That is enough.
2. Otherwise open the copy from the day before, and beside it the Sheet "QStore Website".
3. In both, open the same tab and find the row by its code or number (⌘F). It can stand in a different line.
4. In the copy, click the number at the edge of the row and press ⌘C. In the Sheet, click the number of the same row and press ⌘V.
5. Admin > **المزيد > حدّث بيانات الموقع هسه**.

**A whole tab is broken**
- `Products`, `Categories`, `Settings` or `Reviews`: in the copy, click the empty corner above row 1 and press ⌘C. In the Sheet, click the same corner of the same tab and press ⌘V.
- `Orders`: never paste the whole tab. The orders since that night would be lost. Bring back single rows, or ask Claude.

Don't rename the Sheet, its tabs or the first row: the shop finds everything by these names.

---

## 12. Delete a customer's details

When a customer asks for it, and the order is finished:

1. Admin > **الطلبات**: search the phone number and write down the order numbers. Then tap **المحذوفة**, if it is there, and do the same: a normal search leaves out deleted orders, and their rows still hold the details.
2. In the Sheet, tab `Orders`, find each number (⌘F). In its row, empty these cells: `name`, `phone`, `social`, `area`, `notes`, `gift_note`, `team_note`. Don't delete the row, because your numbers need the amounts.
3. Delete the chat with the customer, and Excel files that hold the order.
4. The nightly copies still have the details. After 14 nights they go to Drive's bin by themselves, and Google empties the bin 30 days later. The privacy page says the same: about a month and a half.

Google also keeps older states of the Sheet (**File > Version history**). Only people who can edit the Sheet see them.

---

## 13. Offers

Admin > **المزيد > العروض**. Everything about the offer is your choice, on this one page. Customers see nothing before you tap **شغّل العرض**.

1. **شنو العرض؟** Choose one:
   - **حسب عدد القطع**: the more pieces, the bigger the discount.
   - **حسب مبلغ الطلب**: the bigger the order, the bigger the discount.
   - **الثالثة ببلاش**: of every 3 pieces, the cheapest is free.
   - **نفس الخصم للكل**: one discount on everything in the offer.
2. **شكد ينزل؟** Write the numbers, in percent or in dinars. **أضف درجة** adds a step, the × removes one.
3. Look at **هيچ يشوفه الزبون** and **وهيچ يدفع**. They show the offer with the numbers you typed, before anyone else sees it. A yellow note warns you when 40% of a price or more would go.
4. Tap **شغّل العرض**. It shows you the offer once more and asks. The shop has it within a minute.

**احفظ بس** keeps your numbers and leaves the offer off. **وقّف العرض** stops it at once, and your numbers stay for the next time. Orders that are already sent keep their price.

What else you decide on this page:

- **Departments:** tap one to put it in or take it out. For only one or two, tap **كل الأقسام** first: it takes them all out. **مستلزمات التلوين** (link name `stands`) is out until you put it in.
- **Single products that stay out:** search by name or code, then **خارج العرض**. In the cart they say so.
- **Products that are already reduced:** one switch keeps them out, so a price doesn't go down twice.
- **First day and last day:** empty means from now, and until you stop it. The offer comes and goes by itself, by the clock of Baghdad.
- **Free delivery** (الإعدادات > التوصيل) follows the same days. A switch under the days keeps it on every day.
- **The biggest discount in one order:** a safety limit in dinars. Customers see it in the offer.
- **الكلام والمكان:** a title of your own, and a switch that keeps the offer away from the home page. While the offer is off, your title is a banner on the home page.

**Where customers see it:** the home page, <https://qstoreiq.com/offers>, a line on every product that takes part, and the cart.

**One product is cheaper now:** open the product and write the price from before in **السعر القديم**. It shows crossed out, and under **نزل سعرها** on the offers page. Write only a price you really sold it for.

**A yellow note on a new order:** the order takes more off than your offer gives, or a price in it is lower than on the site. Then a page stayed open since you changed something, or someone played with the numbers. Check it before you confirm the order.

The first day, single products, reduced products, the biggest discount, the home page switch and free delivery on every day need the Google script version 5. Until it is pasted (part 2, steps 1 to 3 and 6) the page hides them, and everything else works.

---

## Status

23 December 2026: the shop is live on `qstoreiq.com`. All six phases of the upgrade are built and tested. The old GitHub address sends people to the same page on the new one. What is left is in part 1.

24 December 2026: round 2, the order system, is online: the alert on the phones, a page with photos for every order, orders from chats, ready messages, search, Excel and a copy of the Sheet every night.

27 December 2026: the figures are online. Each of the 8 departments with products has a picture that visitors finish by tapping, and so do its product pages. Departments without products stay out of the lists until they get some.

27 December 2026: orders can be deleted in the admin and brought back (script version 4). A deleted order waits under المحذوفة, and its row always stays in the Sheet.

27 December 2026: the better search is online. It understands crafts, sizes, everyday Iraqi words, English and one wrong letter, for example بازل, بزونة and 40×50.

28 December 2026: an order that does not arrive at once stays on the phone and is sent again for up to 48 hours, with the same number, so it is saved only once.

29 December 2026: the figures for water beads and the three Giiker games are online. The Giiker department shows how each game is played, and each product page has its own game to try.

29 December 2026: the message to a customer is copied by hand. An opened order shows the ready message with a copy button and a button that opens an empty WhatsApp chat. Changing a step asks nothing about the customer.

31 December 2026: the Offers page is online (Admin > المزيد > العروض, Google script version 5), with the offer box on the home page and the page /offers. Nothing shows as an offer until it is started there.

31 December 2026: the orders in the admin stand under their day, by the clock of Baghdad.

31 December 2026: the order page has copy buttons. A phone that is logged in to the admin also sees and copies the name, phone and address there. The customer's page never shows the phone or the address.

31 December 2026: the figures for the pixel sticker books and embroidery are online.

31 December 2026: the order form has 3 steps. The customer confirms the phone number and the Instagram account before the order is saved, a link with `ig=` fills the Instagram box, and a new order without an account, or with a phone like 07700000000, gets a yellow note in the admin.
