<p align="center">
  <a href="README.md">🇺🇦 Українська</a> · <b>🇬🇧 English</b> · <a href="README.pl.md">🇵🇱 Polski</a>
</p>

<p align="center">
  <img src="docs/banner-en.svg" alt="Work Log" width="100%">
</p>

<h3 align="center">A work log in your phone. No paper, no spreadsheets, no internet.</h3>

<p align="center">
  <a href="https://artempopsuii.github.io/plumber-work-log/"><img src="https://img.shields.io/badge/OPEN%20APP-2F6BFF?style=for-the-badge" alt="Open app"></a>
  <img src="https://img.shields.io/badge/PWA-offline-4FD1B5?style=for-the-badge" alt="Works offline">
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

- 📋 **Work types and prices.** Name, unit and price per unit.
- ➕ **Work entries.** Date, work type, site, quantity and comment. The app calculates the cost.
- ✏️ **Edit a saved entry.** Tap a field in the entry sheet and change it.
- 🏗️ **Sites.** A list of places, totals for each site and a filter on the home screen.
- 📊 **Totals.** Month and year, number of jobs, a breakdown by work type.
- 💱 **Currency.** Hryvnia, złoty, euro, dollar and any other currency in the world.
- 🌗 **Theme.** Light, dark or automatic (same as your phone).
- 🌍 **Languages.** Ukrainian, English and Polish.
- 📶 **Offline.** Works without internet. You can add it to the Home screen.
- 💾 **Backup.** One file with all your data. Automatic copy every week or every month.
- 🪄 **Motion and gestures.** Smooth sheets, tap feedback, swipe between tabs.

## 📱 Screenshots

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/home-light.webp" alt="Home" width="200"><br><sub><b>Home</b><br>Month and year totals</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/entries-light.webp" alt="Entries" width="200"><br><sub><b>Entries</b><br>Site, comment, cost</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/add-light.webp" alt="Add work" width="200"><br><sub><b>Add work</b><br>Date, type, quantity</sub></td>
  </tr>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/entry-detail-light.webp" alt="Entry details" width="200"><br><sub><b>Entry details</b><br>Comment and edit fields</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/sites-light.webp" alt="Sites" width="200"><br><sub><b>Sites</b><br>Totals per site</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/types-light.webp" alt="Work types" width="200"><br><sub><b>Work types</b><br>Price per unit</sub></td>
  </tr>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/settings-data-light.webp" alt="Currency" width="200"><br><sub><b>Currency</b><br>Search all currencies</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/home-dark.webp" alt="Home in dark theme" width="200"><br><sub><b>Dark theme</b><br>Home</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/entry-detail-dark.webp" alt="Entry details in dark theme" width="200"><br><sub><b>Dark theme</b><br>Entry details</sub></td>
  </tr>
</table>

## 🚀 Install on iPhone

1. Open [artempopsuii.github.io/plumber-work-log](https://artempopsuii.github.io/plumber-work-log/) in **Safari**.
2. Tap **Share** (the square with an arrow).
3. Choose **“Add to Home Screen”** and tap **“Add”**.

The app appears on your Home screen like a normal app and works offline.

> On Android: browser menu → “Install app”.

## 💱 Currency

- **Settings** has a **Currency** block: four common currencies (₴, zł, €, $), a search field for all world currencies and a field for any three-letter code, for example `CHF`.
- The currency sign shows everywhere money appears: prices, totals, the entry list and the entry sheet.
- **Amounts are not converted.** Only the sign and the number format change. The default is złoty.
- Your choice is saved in the phone and included in the backup file.

## 💾 Data and backup

- **Save data:** Settings → Data → “Save data”. The file is `santehnik-YYYY-MM-DD.json`, format version 6.
- **Move to a new phone:** Settings → Data → “Transfer data”, pick the file and tap “Replace”.
- **Automatic copy:** every week or every month. The app keeps one latest copy inside itself (IndexedDB).
- The file is created and read only on your phone.

## 🎨 Theme, language and name

- **Work log name:** a profession from the list or your own name, up to 40 characters.
- **Theme:** Light, Dark or Automatic.
- **Language:** Ukrainian, English, Polish. Your own names stay as you wrote them.

## 🛠️ For developers

```sh
git clone https://github.com/artempopsuii/plumber-work-log.git
cd plumber-work-log
python3 -m http.server 3000
```

| File | What it does |
| --- | --- |
| `index.html` | The app page |
| `app.js` | Work types, entries, totals, filters |
| `screens.js` | Sites and Settings screens, forms, entry sheet |
| `currency.js` | Currency choice, sign and money format |
| `backup.js` | Backup, restore, automatic copy |
| `i18n.js` | Translations (uk, en, pl) |
| `theme.js` | Themes and the phone theme |
| `motion.js` | Sheet animations, swipes, tab highlight |
| `sw.js` | Offline cache. Increase `CACHE` when app files change |
| `docs/` | Banners and screenshots for this README |

All app paths are relative (`./`), so the app works in a subfolder such as `/plumber-work-log/`.

---

<p align="center">
  <a href="https://artempopsuii.github.io/plumber-work-log/"><b>Open Work Log →</b></a>
</p>
