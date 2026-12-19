/* Entry comments and entry details: text in Ukrainian, English and Polish.
   I18n.t() below uses these keys too. Loaded after i18n.js and theme.js. */
(() => {
  'use strict';

  const DICTS = {
    uk: {
      'field.comment': 'Коментар',
      'add.commentHint': 'Необов’язково. До 500 знаків.',
      'add.commentPlaceholder': 'Наприклад: замінив стояк у ванній, старі крани залишив',
      'home.openEntryAria': 'Відкрити запис: {name}, {qty} {unit}',
      'entry.kicker': 'Запис роботи',
      'entry.amount': 'Сума',
      'entry.commentTitle': 'Коментар',
      'entry.noComment': 'Без коментаря',
      'entry.delete': 'Видалити запис',
      'entry.editHint': 'Натисніть на дату, будову, кількість або коментар, щоб змінити.',
      'entry.editAria': 'Змінити: {field}',
      'entry.saved': 'Запис змінено.',
      'entry.otherTitle': 'Інші записи із цієї будови',
      'entry.othersEmpty': 'Інших записів із цієї будови немає.',
      'entry.othersMore': 'Показано 20 найновіших. Інші ({more}) — на сторінці будови.'
    },
    en: {
      'field.comment': 'Comment',
      'add.commentHint': 'Optional. Up to 500 characters.',
      'add.commentPlaceholder': 'For example: replaced the riser in the bathroom, kept the old taps',
      'home.openEntryAria': 'Open entry: {name}, {qty} {unit}',
      'entry.kicker': 'Work entry',
      'entry.amount': 'Amount',
      'entry.commentTitle': 'Comment',
      'entry.noComment': 'No comment',
      'entry.delete': 'Delete entry',
      'entry.editHint': 'Tap the date, site, quantity or comment to change it.',
      'entry.editAria': 'Edit: {field}',
      'entry.saved': 'Entry changed.',
      'entry.otherTitle': 'Other entries from this site',
      'entry.othersEmpty': 'There are no other entries from this site.',
      'entry.othersMore': 'Showing the 20 newest. The rest ({more}) are on the site page.'
    },
    pl: {
      'field.comment': 'Komentarz',
      'add.commentHint': 'Opcjonalnie. Do 500 znaków.',
      'add.commentPlaceholder': 'Na przykład: wymieniłem pion w łazience, stare krany zostawiłem',
      'home.openEntryAria': 'Otwórz wpis: {name}, {qty} {unit}',
      'entry.kicker': 'Wpis pracy',
      'entry.amount': 'Kwota',
      'entry.commentTitle': 'Komentarz',
      'entry.noComment': 'Brak komentarza',
      'entry.delete': 'Usuń wpis',
      'entry.editHint': 'Dotknij daty, budowy, ilości lub komentarza, aby to zmienić.',
      'entry.editAria': 'Zmień: {field}',
      'entry.saved': 'Wpis zmieniony.',
      'entry.otherTitle': 'Inne wpisy z tej budowy',
      'entry.othersEmpty': 'Nie ma innych wpisów z tej budowy.',
      'entry.othersMore': 'Pokazano 20 najnowszych. Pozostałe ({more}) są na stronie budowy.'
    }
  };

  const I18n = window.SantehnikI18n;
  if (I18n && typeof I18n.t === 'function') {
    const baseT = I18n.t;
    I18n.t = (key, params) => {
      const lang = I18n.getLang();
      const dict = DICTS[lang] || DICTS.uk;
      if (Object.prototype.hasOwnProperty.call(dict, key)) {
        return String(dict[key]).replace(/\{(\w+)\}/g, (match, name) => (
          params && params[name] != null ? String(params[name]) : match
        ));
      }
      return baseT(key, params);
    };
  }
})();
