# Pondo — Community Savings System

A single-file, offline-first savings and loan management system for informal groups. No install, no server, no internet needed.

## Quick start
1. Double-click `index.html` — opens in any browser
2. **Settings → Set admin PIN** (locks the app on this device)
3. **Settings → Load demo data** to explore safely
4. Add members, record contributions, issue loans
5. **After every meeting: Settings → Download backup** (keep a copy off this device)

## Security & privacy
- **Encryption at rest:** once a PIN is set, the data saved on this device is encrypted with AES-256-GCM, using a key derived from the PIN (PBKDF2-SHA256, 310,000 rounds, random salt). The PIN itself is never stored.
- **Auto-lock:** the app locks after inactivity (default 10 min) and clears the decrypted data from memory.
- **Wrong-PIN lockout:** 5 wrong PINs give a 15-minute lockout, which survives a page reload.
- **No PIN recovery:** a forgotten PIN means the data on this device cannot be opened. Use "Forgot PIN?" to erase it, then restore your latest downloaded backup.
- **Backup files are not encrypted.** Store them somewhere private.
- **Limits of a PIN:** a short numeric PIN can be guessed by someone who copies the browser's files. Use 6 or more digits.
- **Secure wipe:** Settings → 🗑 Secure wipe deletes all data, the PIN and the auto-backup on this device.
- **Upgrades:** data saved by earlier versions of this app (plain, or PIN-protected) is loaded and upgraded automatically.

## Pages
Dashboard · Members · Contributions · Loans · Distributions · Reports · Future Fund · Ledger · Settings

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
- **Member codes (optional):** with "Lock each page" on, each page is encrypted and opens only with that member's 6-digit code, even if the file is forwarded. Tell members their codes in person or print **Code slips**. ↻ makes a new code; pages already sent keep working with the old code. A 6-digit code stops casual snooping, not a determined hacker. Locked pages need a real browser (Chrome, Safari); some in-app file previews can't open them. Without the lock, anyone who has the file can open it.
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
- Philippine Peso (₱) formatting only
- For informal groups — not a licensed financial institution

## Design
Mercury-style foundation:
- **Look:** neutral surfaces, Source Serif headlines, Inter text, IBM Plex Mono figures, and Stripe-style tables with hairline dividers.
- **One accent:** indigo, kept to well under 5% of the screen. It appears only on the live dot, the active page, focus rings and links. Primary buttons are ink-black. Green, red and amber are used only for meaning (paid, overdue, warning).
- **Live pulse:** the "Live" status in the header shows total savings, whether the books balance, and the time. It flashes when the figures change, and turns red if the books don't balance.
- **Icons:** one set of thin line icons in the navigation and header buttons (some shapes follow Lucide, ISC licence).
- **Motion (Linear-style):** pages ease in when you change page (not on every save): the top figures count up to their exact value, chart lines draw in and bars grow. Cards lift slightly on hover. Pop-ups and notices pop in quickly. All motion stops if the device asks for reduced motion.
- **Texture:** a 3% grain overlay, which is not printed.
- **Light / dark:** Auto, Light or Dark, in the sidebar or **Settings → Appearance**.
- **Offline:** fonts load from Google when online, with system fonts as the offline fallback.
- **Charts:** colors are checked for color-blind separation in both modes.

## Files
- `index.html` — Full application (one file)
- `manifest.json`, `sw.js`: let the app be installed and work offline when it is served from a website (http/https). They do nothing when you open `index.html` directly.
- `pledge.pdf`: a sample printout of the Group Report
