# Pondo — Community Savings System

A single-file, offline-first savings and loan management system for informal groups. No install, no server, no internet needed.

## Quick start
1. Double-click `index.html` — opens in any browser
2. Create your admin PIN on the setup screen (or try the demo first)
3. Add members, record contributions, issue loans
4. **Money → Add account** for each bank or e-wallet that holds group money (the Cash box is already there)
5. **After every meeting: Settings → Download backup**, and keep a copy off this device (for example, email it to a second officer). On a phone it opens the share menu.

## Security & privacy
- **PIN required before real records:** a new device opens to a setup screen. You create an admin PIN (at least 6 digits; repeated or in-order PINs like 111111 or 123456 are refused), restore a backup, or try the demo. Records found on a device without a PIN are hidden until a PIN is created. Restoring a backup always needs a PIN first.
- **Demo mode:** the demo needs no PIN because its members and figures are made up. A banner says so on every page; **Start for real** deletes the demo and goes to setup.
- **No outside connections:** a Content Security Policy built into the app blocks it from sending anything to other websites (only Google Fonts may load). Even if harmful text got into a name or note, the records could not be sent anywhere.
- **Encryption at rest:** once a PIN is set, the data saved on this device is encrypted with AES-256-GCM, using a key derived from the PIN (PBKDF2-SHA256, 310,000 rounds, random salt). The PIN itself is never stored.
- **Auto-lock:** the app locks after inactivity (default 10 min) and clears the decrypted data from memory.
- **Wrong-PIN lockout:** 5 wrong PINs give a 15-minute lockout, which survives a page reload.
- **No PIN recovery:** a forgotten PIN means the data on this device cannot be opened. Use "Forgot PIN?" to erase it, then restore your latest downloaded backup.
- **Proof photos** are stored on this device with the data and are encrypted with the same PIN key. Setting, changing or removing the PIN re-encrypts them.
- **Backup files are not encrypted** (photos included). Store them somewhere private.
- **Ledger fingerprint:** every backup carries a fingerprint (SHA-256) of the books. When a backup is restored, the app checks it and warns loudly if the figures were edited outside the app. The fingerprint is not a password: someone who understands it could recompute it, so keep a printed or signed monthly review as the real record.
- **Limits of a PIN:** a short numeric PIN can be guessed by someone who copies the browser's files. Use 6 or more digits.
- **Secure wipe:** Settings → 🗑 Secure wipe deletes all data, the PIN and the auto-backup on this device.
- **Upgrades:** data saved by earlier versions of this app (plain, or PIN-protected) is loaded and upgraded automatically.

## Pages
Dashboard · Members · Contributions · Loans · Distributions · Reports · Money · Future Fund · Ledger · Settings

## Money & proof (where the money is now)
- **Accounts:** the Cash box plus any bank, e-wallet (GCash, Maya…) or co-op account. Only the last 4 digits of an account number are kept, and the Group page shows only the kind and provider. Every peso in or out is tagged to an account, so the Money page always shows how much sits where. The accounts must add up to the books, and no account can go below zero, or the entry is refused.
- **Move money:** a deposit or withdrawal between accounts (for example, cash box → bank). It doesn't change anyone's savings. Add the slip number and a photo.
- **Bank / e-wallet charge** and **Bank interest:** fees are paid from interest earned, never from savings, and need a note. Bank interest adds to the interest pool.
- **Proof on every entry:** contributions, loans, repayments, withdrawals, transfers and fund spending can carry a reference number (deposit slip, GCash ref) and photos or PDFs (photos are shrunk to save space). Proof can be added later with the camera button in the Ledger. It cannot be removed once added. The Money page can filter "missing proof".
- **Money counts:** **Count money now** lists every account with its book balance. The counter enters what is really there (cash counted, bank or e-wallet app balance), attaches a photo of each, and writes their name. A difference needs an explanation and stays flagged on the Dashboard until a later count matches.
- **How often:** recommended **every week, on Monday** (bank and e-wallet balances have settled after the weekend, and it is one week since the last count), **plus a count at every monthly meeting** in front of the members. You can change it to every 2 weeks or monthly, on any day, in Money → Count schedule. The Dashboard and the Money tab show a red badge when a count is overdue.
- **Receipts:** every money entry gets a number: **OR** for money in, **PV** for money out. **Receipt** shows the amount in figures and words, with a signature line. You can print it, copy it or send it by SMS.
- **Monthly review (sign-off):** after a month ends, two officers record that they checked the figures. The app saves the month's figures and the ledger fingerprint, and **Print** gives a sheet for wet signatures. Signing is typed in the app, so the printed, hand-signed sheet is the stronger proof.
- **Proof report:** one shareable page with the account balances, the latest count with photos, and the month's money movements with their proof. It contains no member names.
- **Reminders** (Contributions → Send reminders): one ready-made message per member who hasn't paid this month, opened in SMS or copied, in the page language.

## Reports & presentations
- **Reports** page: choose the current cycle, a past cycle or all time. It shows headline figures, savings growth, monthly collections against expected, interest earned, savings by member, loan outcomes and a member scorecard. Hover or tap any chart for details. The chart data is also available as a table.
- **▶ Present:** full-screen slides for the group meeting. Use the arrow keys, click, or swipe; Esc exits. Charts resize for phones.
- **🖨 Print report:** a printable report with all the charts, the scorecard, the month-by-month table and signature lines. **🖨 Print slides** (inside Present) prints one slide per landscape page. Choose "Save as PDF" to share a file.
- **⬇ CSV:** the member scorecard as a spreadsheet.
- **Always current:** reports, slides and pages are rebuilt from the ledger every time you open them, with an "updated" time stamp. An open presentation refreshes when you record something. Files that were already sent or printed do not update, so send fresh ones after each meeting.

## Group page & member pages (Reports → tabs)
- **🌐 Group page:** a website-style page for people who might join. It covers how the group works, why money is safe, the track record chart, FAQs, the meeting schedule and the contact person. It shows group totals only, never member names or personal amounts. You can hide the totals. Fill in the tagline, about, contact and meeting details on that tab.
- **👤 Member pages:** each member's own page. It shows savings, free and locked amounts, what they can borrow, a month-by-month paid/missed calendar, loans (including ones they sponsor), recent entries, their estimated profit share and the group's health. It contains only that member's details. Open it from the tab or with **📤 Member page** in a member's profile.
- **One, many or all:** tick the members you want. **📤 Send** on a row sends that member's page. **Send one by one** steps through everyone ticked, one member per tap, so each page goes only to its owner. **⬇ ZIP** saves all the ticked pages in one file. Never post member pages in the group chat; share the Group page or Group report there instead.
- **Member codes (optional):** with "Lock each page" on, each page is encrypted and opens only with that member's code (6 or 8 digits, chosen with "Code length"), even if the file is forwarded. Tell members their codes in person or print **Code slips**. ↻ makes a new code; pages already sent keep working with the old code. Changing the code length makes new codes for everyone. A 6-digit code stops casual snooping, not a determined hacker; 8 digits is much harder to guess.
- **Last sent:** the member pages list shows when each page was last sent, and "N new" when there are entries since then, so you know who needs a fresh page.
- **Languages:** the Group page, member pages, locked pages and reminders can be in **English, Tagalog or Cebuano** (Group page tab → "Language of the pages members read"). The app itself stays in English. The Tagalog and Cebuano text should be checked by a native speaker before you rely on it.
- **Where the money is:** the Group page and member pages show the group's accounts by kind (cash, bank, e-wallet) with a bar for each and the date of the last count. Untick "Show where the money is" to hide it. Locked pages need a real browser (Chrome, Safari); some in-app file previews can't open them. Without the lock, anyone who has the file can open it.
- **Look & feel of the pages:** same design as the app, with line icons, a light/dark toggle (remembered per phone), figures that count up and a chart that draws itself as you scroll, a "Live figures / Up to date" badge with the time the page was made, and Call / Send a message buttons for the contact person. The Group page has a **savings calculator** (sliders for monthly amount and months) that estimates the interest share from the group's real record; it is hidden until there is at least 3 months of history with interest. Member pages show a savings sparkline, a months-paid ring, colour-and-icon month cells, and loan cards with a repaid bar. Locked pages show a matching code screen that shakes on a wrong code. Pages still work with JavaScript off and respect reduced motion.
- **Sharing:** on a phone, **📤 Share / Send** opens the share menu (Messenger, Viber, email); on a computer it downloads a single HTML file that opens in any browser, offline. You can also print or save as PDF, or open the page full-size. To have a real website, upload the group page file to any static host (Netlify Drop, GitHub Pages).

## Rules (adjustable in Settings)
- Borrow up to **60%** of your free savings (more with a sponsor)
- Total lending capped at **70%** of all savings
- Interest: **3%/month flat**, terms 1–3 months
- Loan balance locks the borrower's (and sponsor's) savings until repaid
- Payments: late fees → interest → principal
- Default: auto-deducted from borrower's savings, then sponsor's pledge
- Year-end: all loans close; **15%** of interest to Future Fund, rest shared

## Management fee & Future Fund money
- **Management fee** (Settings, off by default): pays whoever keeps the books. Either **a % of the interest**, taken automatically at each share-out, or **a fixed amount per month**, paid with **Payouts → Pay fee** whenever interest is available (anything unpaid is settled at the next share-out). It is **always paid from loan interest, never from members' savings**. The app warns when the fee is bigger than the interest earned.
- **Order at each share-out:** interest → management fee → Future Fund % → dividends to members.
- **Collect from savings** (Future Fund page): a one-time contribution the members voted for. Either the same amount from each member or a % of each member's savings. It previews each member's amount and refuses savings locked for loans. It requires a note of when it was approved, shows on each member's statement, and can be voided if it was a mistake.
- **Using the fund later:** record what it is spent on and any income it earns on the Future Fund page. Every entry needs a description, so members can see how the money was used.
- All of these appear in the ledger, reports, the distribution printout and (the fee) on the Group page, so members can see them.

## ⚠️ Limitations
- Single device only — no multi-user, no cloud sync
- Clearing browser data = total loss (download backups!)
- Proof photos make backups bigger (about 150–300 KB per photo)
- Tested up to 30 members × 5 years (about 2,400 entries): about 15 ms per save and 0.6 MB of data before photos
- Philippine Peso (₱) formatting only
- For informal groups — not a licensed financial institution

## Design
Mercury-style foundation:
- **Look:** neutral surfaces, Source Serif headlines, Inter text, IBM Plex Mono figures, and Stripe-style tables with hairline dividers.
- **One accent:** indigo, kept to well under 5% of the screen. It appears only on the live dot, the active page, focus rings and links. Primary buttons are ink-black. Green, red and amber are used only for meaning (paid, overdue, warning).
- **Live pulse:** the "Live" status in the header shows total savings, whether the books balance, and the time. It flashes when the figures change, and turns red if the books don't balance.
- **Logo:** a coin marked P with a two-leaf sprout (savings that grow), on an ink tile, with one indigo leaf. It is used for the app, the favicon, the home-screen icon and the group and member pages. The files are in `assets/`.
- **Lock screen:** an illustrated panel (coin stacks rising through the year) beside the PIN card, with an on-screen keypad (on phones, the keypad replaces the phone keyboard). A wrong PIN shakes the card and vibrates the phone.
- **Illustrations:** the welcome card for a new group, and a small empty-tray picture wherever a list is empty.
- **Icons:** one set of thin line icons in the navigation and header buttons (some shapes follow Lucide, ISC licence).
- **Motion (Linear-style):** pages ease in when you change page (not on every save): the top figures count up to their exact value, chart lines draw in and bars grow. Cards lift slightly on hover. Pop-ups and notices pop in quickly. All motion stops if the device asks for reduced motion.
- **Texture:** a 3% grain overlay, which is not printed.
- **Light / dark:** Auto, Light or Dark, in the sidebar or **Settings → Appearance**.
- **Offline:** fonts load from Google when online, with system fonts as the offline fallback.
- **Charts:** colors are checked for color-blind separation in both modes.

## Files
- `index.html` — Full application (one file). Open it directly; it needs nothing else.
- `landing.html`: the website's home page (features, proof of funds, how it works, safety, FAQ). Opened from the folder, its "Open the app" button opens `index.html`.
- `assets/`: logo, app icons, the social-preview picture (`og.png`) and the screenshots used on the landing page. Rebuild them after a design change with `node <browser-automation>/browser.mjs "file:///<full path>/index.html" --script tools/make-assets.mjs`.
- `tools/build-site.sh`: puts the website together in `_site/`: the landing page at the top, the app at `/app/`.
- `.github/workflows/pages.yml`: publishes the website on GitHub Pages every time changes are pushed to GitHub.
- `manifest.json`, `sw.js`: let the app be installed and work offline when it is served from a website (http/https). They do nothing when you open `index.html` directly.
- `pledge.pdf`: a printout of the Loans page. It is kept out of version history and the website, because it may contain real names.
- `tests/`: automated checks. Run `node tests/run.mjs` (all), or name the ones you want, for example `node tests/run.mjs evidence scale`. The browser checks use the browser-automation runner; set `PONDO_BROWSER` to its path if it lives elsewhere. Output goes to `tests/out/` (not saved in version history).

## Version history
The folder is a git repository. After each change: `git add -A` then `git commit -m "what changed"`. To see older versions: `git log`. This keeps the app's code safe, not the group's data: backups are still the only copy of the records.

## Website (going live)
- **What goes online:** the landing page and the app itself. **No group records go online.** Anyone who opens the website gets an empty app in their own browser. Each device keeps its own records, so use one device as the official book and move between devices with a backup.
- **Address:** on GitHub Pages it looks like `https://<username>.github.io/pondo/` (landing page) and `.../pondo/app/` (the app). Treasurers can install the app on their phone from there (browser menu → Add to Home screen / Install app). It then works offline.
- **Updating:** change the files, commit, and `git push`. The website updates by itself in about a minute (see the Actions tab on GitHub).
- **Moving to the website:** the website is a different place from the file on your computer, so its app starts empty. Download a backup from the old copy and restore it in the website copy.
- **Not published:** the Group page and member pages. Share those by message as before. The group page file can be uploaded separately if you want it public.
