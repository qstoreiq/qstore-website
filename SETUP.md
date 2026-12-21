# QStore Website: setup guide

From zero to live, in order. Use a computer for parts 1 and 2. You don't need to know code.

- **Part 1:** connect the Google Sheet (where products, photos and settings live)
- **Part 2:** put the site on the internet with GitHub
- **Part 3:** the test list, to do before you share the link

---

## Part 1: Google Sheet and Apps Script

### A. Make the Sheet
1. Sign in to the Google account that should own the store's data and photos.
2. Open <https://sheets.new>. A new empty Sheet opens.
3. Click the title (top corner) and name it exactly: `QStore Website`
   The script stops if the name is different. This protects your other Sheets.

### B. Paste the code
1. In that Sheet: **Extensions > Apps Script**. A new tab opens.
2. Delete everything in the editor.
3. Open `apps-script/Code.gs` from this folder with TextEdit, select all (⌘A), copy (⌘C).
4. Paste into the editor (⌘V) and save (⌘S).

### C. Run setup once
1. In the bar above the code, choose **setup** in the function menu, then click **Run**.
2. Google asks for permission: **Review permissions** > choose your account.
3. Google says "Google hasn't verified this app". That's normal: the app is your own script.
   Click **Advanced > Go to (project name)**, then **Allow**.
4. Wait for "Setup finished" at the bottom. Your Sheet now has the tabs for products, categories and settings, and your Drive has a photo folder.

### D. Choose the admin password
1. In Apps Script, click the gear (**Project Settings**) on the side.
2. Scroll to **Script properties** > **Add script property** (or **Edit script properties** first).
3. Property: `ADMIN_PASSWORD`
   Value: a long password you don't use anywhere else.
4. Click **Save script properties**. Leave the other properties there alone.

Anyone with this password can change your products. Never put it in a file or on GitHub. Changing it here logs everyone out.

### E. Publish the script
1. **Deploy > New deployment**.
2. Click the gear next to "Select type" > **Web app**.
3. **Execute as: Me**. **Who has access: Anyone**.
   ("Anyone with a Google account" will not work: customers would have to sign in.)
4. Click **Deploy** and copy the **Web app URL**. It ends with `/exec`.

### F. Connect the site
1. Open `assets/js/config.js` with TextEdit.
2. Paste the URL between the quotes:
   `export const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/.../exec';`
3. In the same file, write your number in `whatsapp_number: ''` as `9647XXXXXXXXX`. It's used only if the Sheet can't load, so customers can still reach you.
4. Save. The quotes must stay straight (`'`), not curly.

### When Code.gs changes later
Do this so the URL stays the same:
1. Paste the new code in Apps Script and save.
2. **Deploy > Manage deployments** > pencil (**Edit**).
3. Version: **New version** > **Deploy**.

Don't use "New deployment" for updates. It makes a different URL.

---

## Part 2: GitHub Pages

### A. Upload
1. Make a free account at <https://github.com>.
2. Click **+ > New repository**. Name: `qstore-website`. Choose **Public** > **Create repository**.
   (Free GitHub Pages needs a public repository. There are no passwords in these files.)
3. Click **uploading an existing file**.
4. In Finder, open the `qstore-website` folder and press **⌘ + Shift + .** to show hidden files, so `.nojekyll` appears.
5. Select everything **inside** the folder (not the folder itself) and drag it to the GitHub page.
   `index.html` must be at the top level of the list. If there is a `.DS_Store` file, leave it out.
6. Click **Commit changes**.

### B. Turn the site on
1. In the repository: **Settings > Pages**.
2. Source: **Deploy from a branch**. Branch: **main**, folder **/ (root)** > **Save**.
3. Wait a few minutes and refresh. Your address appears:
   `https://YOUR-NAME.github.io/qstore-website/`
4. The admin page is the same address with `admin.html` at the end. On iPhone: open it in Safari > Share > **Add to Home Screen**.

### C. Turn on the picture for shared links
WhatsApp and Facebook need the full address of the preview picture.
1. On GitHub open `index.html` > pencil (**Edit**).
2. Replace `SITE-ADDRESS` in the line with `share.jpg` by your address, without `https://` and without the last `/`.
   Example: `https://YOUR-NAME.github.io/qstore-website/assets/img/share.jpg`
3. **Commit changes**. Do the same in `category.html` and `product.html`.

### D. Changing files later
Open the repository > **Add file > Upload files** > drag the changed file into the same folder it belongs to > **Commit changes**. Wait a few minutes.
Products, photos, categories and settings never need this. They change from the admin page.

### E. Your own domain (optional, later)
1. Buy the domain from any registrar.
2. GitHub: **Settings > Pages > Custom domain** > type it > **Save**. GitHub shows the DNS records you need.
3. Add those records at the registrar, wait until GitHub accepts them, then tick **Enforce HTTPS**.
4. Update the address from step C.

---

## Part 3: Test list

Tick each one. Use a product you don't mind, and archive it at the end.

### On the computer
- [ ] 1. Open your site. The "sample data" ribbon is gone.
- [ ] 2. Open `admin.html` and type a wrong password. It refuses.
- [ ] 3. Type the right password. You see four tabs at the bottom.
- [ ] 4. **الإعدادات**: write your WhatsApp number, Instagram link, address and the rest. Save.

### On the iPhone, admin page
- [ ] 5. **إضافة**: choose 3 photos from the camera roll, write a name, price and category, press **احفظ** once.
- [ ] 6. Press **شوفه بالموقع**. The product is there, with its photos the right way up.
- [ ] 7. **المنتجات**: tap **متوفر** off. Refresh the site: the product is gone. Turn it on again and refresh: it's back.
- [ ] 8. Edit the product: add two sizes with different prices. Save.
- [ ] 9. **أضف تصاميم بالجملة**: add 10 photos. They stay hidden until you rename them and press **نشر الكل**.
- [ ] 10. Start adding a product, turn on airplane mode, press **احفظ**. You get a clear message and lose nothing. Turn the internet on and press again.
- [ ] 11. **الأقسام**: move one category up, change its color, save. Check the home page.

### On the iPhone, as a customer
- [ ] 12. Home > category > product > choose a size > add to cart.
- [ ] 13. Tap each box in the order form. The screen doesn't zoom in.
- [ ] 14. Press send. WhatsApp opens to **your** number with the order number, size and correct total. Send it to check it arrives.
- [ ] 15. Search for the product by name and by code.
- [ ] 16. Press **English**: text and layout flip. Close and reopen the page: it remembers.
- [ ] 17. Send the site link to yourself in WhatsApp. The preview picture shows (after part 2, step C).
- [ ] 18. Open a wrong address, for example `/qstore-website/abc`. You get the friendly "lost page" screen.
- [ ] 19. Ask someone with an Android phone to do 12 to 14.
- [ ] 20. Archive the test products.

---

## If something goes wrong

| What you see | What to do |
|---|---|
| "Sample data" ribbon on the live site | The URL in `config.js` is empty, or the changed file wasn't uploaded |
| "صار خلل بسيط" on every page | Open the `/exec` URL with `?action=catalog` at the end in a private window. If Google asks you to sign in, access is not set to **Anyone** |
| Admin says setup is not finished | Run `setup` again and check the spelling of `ADMIN_PASSWORD` |
| Products show but photos don't | In Drive, the photo folder must be shared as "Anyone with the link: Viewer" |
| I edited the Sheet by hand and the site is old | Admin > **الإعدادات** > **حدّث بيانات الموقع هسه** |
| I archived a product by mistake | In the Sheet, change its `status` from `archived` to `active` |
