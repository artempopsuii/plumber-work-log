<p align="center">
  <a href="README.md">🇺🇦 Українська</a> · <b>🇬🇧 English</b> · <a href="README.pl.md">🇵🇱 Polski</a>
</p>

<p align="center">
  <img src="docs/banner-en.svg" alt="Work Log — track jobs, prices and earnings" width="100%">
</p>

<h3 align="center">A work log in your phone. No paper, no spreadsheets, no internet.</h3>

<p align="center">
  <a href="https://artempopsuii.github.io/plumber-work-log/"><img src="https://img.shields.io/badge/OPEN%20APP-2F6BFF?style=for-the-badge" alt="Open app"></a>
  <img src="https://img.shields.io/badge/PWA-works%20offline-4FD1B5?style=for-the-badge" alt="Works offline">
  <img src="https://img.shields.io/badge/UK%20%7C%20EN%20%7C%20PL-B794F6?style=for-the-badge" alt="Three languages">
  <img src="https://img.shields.io/badge/CURRENCY-any-FFB454?style=for-the-badge" alt="Any currency">
</p>

<p align="center">
  <a href="https://artempopsuii.github.io/plumber-work-log/"><b>👉 Open the app</b></a>
</p>

---

**Work Log** is a small app for a tradesperson. Write down what you did, where and for how much. The app adds up the cost, the monthly total and the yearly total. It works in your phone and offline.

Your data stays in your phone. There is no sign-up, no server and nothing is sent anywhere.

## ✨ Features

- 📋 **Work types and prices.** Name, unit (metre, piece, hour…) and price per unit. You can change a price at any time.
- ➕ **Work entries.** Date, work type, site, quantity and comment. The app calculates the cost: quantity × price.
- ✏️ **Edit a saved entry.** Open the entry and tap a field: date, site, quantity or comment.
- 🏗️ **Sites.** A list of places, totals for each site and a filter on the home screen. You can pick the name of the tab: site, object, flat, salon, office, shop, house, client or your own word.
- 📊 **Totals.** Month and year, number of jobs, a breakdown by work type.
- 💱 **Currency.** Hryvnia, złoty, euro, dollar and any other currency in the world. The sign shows in every amount.
- 🌗 **Theme.** Light, dark or automatic (same as your phone).
- 🌍 **Languages.** Ukrainian, English and Polish.
- 📶 **Offline.** Works without internet. You can add it to the Home screen.
- 💾 **Backup.** One file with all your data. Automatic copy every week or every month.
- 🪄 **Motion and gestures.** Smooth sheets, tap feedback, swipe between tabs.

## 📱 Screenshots

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/home-light.webp" alt="Home screen" width="210"><br><sub><b>Home</b><br>Month and year totals</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/entries-light.webp" alt="Entry list" width="210"><br><sub><b>Entries</b><br>Site, comment, cost</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/add-light.webp" alt="Add work form" width="210"><br><sub><b>Add work</b><br>Date, type, quantity</sub></td>
  </tr>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/entry-detail-light.webp" alt="Entry details" width="210"><br><sub><b>Entry details</b><br>Comment and edit fields</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/sites-light.webp" alt="Sites tab" width="210"><br><sub><b>Sites</b><br>Totals per site</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/types-light.webp" alt="Work types tab" width="210"><br><sub><b>Work types</b><br>Price per unit</sub></td>
  </tr>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/settings-data-light.webp" alt="Settings: currency" width="210"><br><sub><b>Currency</b><br>Search all currencies</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/home-dark.webp" alt="Home in dark theme" width="210"><br><sub><b>Dark theme</b><br>Home at night</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/entry-detail-dark.webp" alt="Entry details in dark theme" width="210"><br><sub><b>Dark theme</b><br>Entry details</sub></td>
  </tr>
</table>

## 🚀 Install on iPhone

1. Open [artempopsuii.github.io/plumber-work-log](https://artempopsuii.github.io/plumber-work-log/) in **Safari**.
2. Tap **Share** (the square with an arrow).
3. Choose **Add to Home Screen** and tap **Add**.

The app appears on your Home screen like a normal app. It opens full screen and works offline.

> On Android: browser menu → "Install app" or "Add to Home screen".

## 💱 Currency

- **Settings** has a **Currency** block: four common currencies (₴, zł, €, $), a search across all currencies of the world and a field for any three-letter code, for example `CHF`.
- The currency sign shows everywhere there is money: prices, month and year totals, site totals, the entry list and the details sheet.
- **Amounts are not converted.** Only the sign and the number format change. The default is złoty, so old data looks the same.
- The choice is saved in the phone and included in the backup file.

## 💾 Data and backup

- **Save data:** Settings → Data → "Save or move data" → "Save data". The app makes a file `santehnik-YYYY-MM-DD.json` with the name, language, theme, currency, work types, sites, the tab name and entries. File format version 7.
- **Move to a new phone:** Settings → Data → "Move data", pick the file and tap "Replace". Older files also load.
- **Automatic copy:** every week or every month (default). The app keeps one latest copy inside itself. You make the file yourself when you need it.
- The file is created and read only on the phone.

## 🎨 Theme, language and name

- **Log name:** a profession from the list (plumber, electrician, tiler…) or your own name up to 40 characters.
- **Tab name:** site, object, flat, salon, office, shop, house or client. You can type your own word up to 40 characters. The chosen word replaces "site" everywhere: the tab, titles, fields, filter, totals and hints. Names you already saved do not change. The "Reset" button brings back "Site".
- **Theme:** Light, Dark or Automatic. Default is light.
- **Language:** Ukrainian, English, Polish. Buttons, labels, profession names, common units and starting examples are translated. Your own names stay as written.
- All of this is included in the backup file.

## 🛠️ For developers

```sh
git clone https://github.com/artempopsuii/plumber-work-log.git
cd plumber-work-log
python3 -m http.server 3000   # open http://localhost:3000
```

| File | What it does |
| --- | --- |
| `index.html` | The app page |
| `app.js` | Work types, entries, totals, filters |
| `screens.js` | Sites and Settings screens, forms, details sheet |
| `currency.js` | Currency choice, search, sign and money format |
| `tabname.js` | Name of the sites tab: ready words, your own word, word forms |
| `backup.js` | Backup, restore, automatic copy |
| `i18n.js` | Translations (uk, en, pl) |
| `theme.js` | Themes and phone theme |
| `motion.js` | Sheet animations, swipes, nav highlight |
| `sw.js` | Offline cache. Bump `CACHE` when app files change |
| `icons/` | App icons |
| `docs/` | Banners and screenshots for this README |

All paths in the app are relative (`./`), so it works at the root and in a subfolder such as `/plumber-work-log/`.

---

<p align="center">
  <a href="https://artempopsuii.github.io/plumber-work-log/"><b>Open the work log →</b></a>
</p>
