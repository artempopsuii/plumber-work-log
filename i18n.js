/* Languages for the plumber work log: Ukrainian (default), English, Polish.
   The choice is kept on the phone in localStorage and never goes to a server. */
(() => {
  'use strict';

  const LANG_KEY = 'santehnik.lang';
  const SUPPORTED = ['uk', 'en', 'pl'];
  const DEFAULT_LANG = 'uk';
  const LANG_NAMES = { uk: 'Українська', en: 'English', pl: 'Polski' };

  // Built-in work-log names (professions). The id is kept in the saved data; the text is translated.
  const WORKLOG_PRESETS = ['plumber', 'electrician', 'nail_female', 'nail_male', 'tiler', 'painter', 'carpenter', 'builder'];
  const DEFAULT_WORKLOG_PRESET = 'plumber';
  const WORKLOG_CUSTOM_MAX = 40;

  const MONTHS = {
    uk: ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    pl: ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień']
  };
  const MONTHS_GEN = {
    uk: ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    pl: ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia']
  };
  const WEEKDAYS = {
    uk: ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П\u2019ятниця', 'Субота'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    pl: ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota']
  };

  // Built-in units. The Ukrainian form is the key kept in the saved data.
  const UNITS = [
    { key: 'метр', forms: { uk: 'метр', en: 'meter', pl: 'metr' }, plural: { uk: { few: 'метри', many: 'метрів', frac: 'метра' }, en: { other: 'meters' }, pl: { few: 'metry', many: 'metrów', frac: 'metra' } } },
    { key: 'штука', forms: { uk: 'штука', en: 'piece', pl: 'sztuka' }, plural: { uk: { few: 'штуки', many: 'штук', frac: 'штуки' }, en: { other: 'pieces' }, pl: { few: 'sztuki', many: 'sztuk', frac: 'sztuki' } } },
    { key: 'точка', forms: { uk: 'точка', en: 'point', pl: 'punkt' }, plural: { uk: { few: 'точки', many: 'точок', frac: 'точки' }, en: { other: 'points' }, pl: { few: 'punkty', many: 'punktów', frac: 'punktu' } } },
    { key: 'комплект', forms: { uk: 'комплект', en: 'set', pl: 'zestaw' }, plural: { uk: { few: 'комплекти', many: 'комплектів', frac: 'комплекту' }, en: { other: 'sets' }, pl: { few: 'zestawy', many: 'zestawów', frac: 'zestawu' } } },
    { key: 'секція', forms: { uk: 'секція', en: 'section', pl: 'sekcja' }, plural: { uk: { few: 'секції', many: 'секцій', frac: 'секції' }, en: { other: 'sections' }, pl: { few: 'sekcje', many: 'sekcji', frac: 'sekcji' } } },
    { key: 'квадратний метр', forms: { uk: 'квадратний метр', en: 'square meter', pl: 'metr kwadratowy' }, plural: { uk: { few: 'квадратні метри', many: 'квадратних метрів', frac: 'квадратного метра' }, en: { other: 'square meters' }, pl: { few: 'metry kwadratowe', many: 'metrów kwadratowych', frac: 'metra kwadratowego' } } },
    { key: 'погонний метр', forms: { uk: 'погонний метр', en: 'running meter', pl: 'metr bieżący' }, plural: { uk: { few: 'погонні метри', many: 'погонних метрів', frac: 'погонного метра' }, en: { other: 'running meters' }, pl: { few: 'metry bieżące', many: 'metrów bieżących', frac: 'metra bieżącego' } } }
  ];
  const UNIT_CHIPS = ['метр', 'штука', 'точка', 'комплект'];

  // Built-in example work types. IDs stay the same in every language, so entries keep their type.
  const SEED = {
    'seed-pipe-16': { names: { uk: 'Труба 16 мм', en: 'Pipe 16 mm', pl: 'Rura 16 mm' } },
    'seed-pipe-20': { names: { uk: 'Труба 20 мм', en: 'Pipe 20 mm', pl: 'Rura 20 mm' } },
    'seed-pipe-25': { names: { uk: 'Труба 25 мм', en: 'Pipe 25 mm', pl: 'Rura 25 mm' } },
    'seed-battery': { names: { uk: 'Батарея', en: 'Radiator', pl: 'Grzejnik' } },
    'seed-water-point': { names: { uk: 'Точка води', en: 'Water point', pl: 'Punkt wody' } },
    'seed-sewer-point': { names: { uk: 'Точка каналізації', en: 'Sewer point', pl: 'Punkt kanalizacji' } }
  };

  const DICTS = {
    uk: {
      'app.title': '{name} — щоденник робіт',
      'app.description': '{name} — щоденник робіт і заробітку. Працює без інтернету.',
      'brand.kicker': 'Щоденник робіт',
      'brand.name': 'Сантехнік',
      'nav.label': 'Розділи',
      'nav.home': 'Головна',
      'nav.add': 'Додати',
      'nav.types': 'Види робіт',
      'nav.sites': 'Будови',
      'nav.noscript': 'Для роботи застосунку потрібно увімкнути JavaScript.',

      'count.entries': ['{n} запис', '{n} записи', '{n} записів'],
      'count.types': ['{n} вид робіт', '{n} види робіт', '{n} видів робіт'],
      'count.sites': ['{n} будова', '{n} будови', '{n} будов'],

      'date.today': 'Сьогодні, {date}',
      'date.yesterday': 'Вчора, {date}',
      'date.long': '{d} {month} {year} року',

      'home.modeGroup': 'Як показати',
      'home.month': 'Місяць',
      'home.year': 'Рік',
      'home.now': 'Зараз',
      'home.goCurrentMonth': 'Перейти до поточного місяця',
      'home.goCurrentYear': 'Перейти до поточного року',
      'home.prevMonth': 'Попередній місяць',
      'home.prevYear': 'Попередній рік',
      'home.nextMonth': 'Наступний місяць',
      'home.nextYear': 'Наступний рік',
      'home.yearTitle': '{year} рік',
      'home.earnedMonth': 'Зароблено за місяць',
      'home.earnedYear': 'Зароблено за рік',
      'home.jobs': 'Робіт',
      'home.workTypes': 'Видів робіт',
      'home.done': 'Скільки зроблено',
      'home.amount': 'Сума',
      'home.emptyMonth': 'За цей місяць робіт ще немає.',
      'home.emptyYear': 'За цей рік робіт ще немає.',
      'home.monthEntries': 'Записи за місяць',
      'home.monthsOfYear': 'Місяці {year} року',
      'home.noEntries': 'Немає записів',
      'home.currentMonth': 'поточний місяць',
      'home.emptyTitle': 'Тут з’являться ваші роботи',
      'home.emptyText': 'Додайте перший запис за цей місяць. Кількість і вартість порахуємо самі.',
      'home.addWork': 'Додати роботу',
      'home.deleteEntryAria': 'Видалити запис: {name}, {qty} {unit}',
      'home.siteFilterAria': 'Фільтр за будовою',
      'home.allSites': 'Усі будови',

      'add.title': 'Додати роботу',
      'add.desc': 'Виберіть роботу, вкажіть кількість — вартість порахується сама.',
      'add.noTypesTitle': 'Ще немає видів робіт',
      'add.noTypesText': 'Створіть перший вид робіт: назву, одиницю і ціну. Наприклад, «Труба 16 мм».',
      'add.createType': 'Створити вид робіт',
      'add.price': 'Ціна: {price} / {unit}',
      'add.chooseTypeFirst': 'Спочатку виберіть вид роботи.',
      'add.chooseTypeFromList': 'Виберіть вид роботи зі списку',
      'add.enterQty': 'Вкажіть кількість',
      'add.defaultUnit': 'од.',
      'add.typePlaceholder': 'Оберіть вид роботи',
      'field.date': 'Дата',
      'field.workType': 'Вид роботи',
      'field.site': 'Будова',
      'add.siteHint': 'Необов’язково. Нову будову можна додати зі списку.',
      'site.none': 'Без будови',
      'site.newOption': '+ Нова будова…',
      'site.deletedName': 'Видалена будова',
      'field.quantity': 'Кількість',
      'add.qtyHelp': 'Наприклад: 12 або 12,5',
      'add.cost': 'Вартість роботи',
      'add.submit': 'Додати запис',
      'add.note': 'Ціна запам’ятається в записі. Якщо потім змінити ціну виду робіт, старі записи не зміняться.',
      'add.added': 'Додано: {name}, {qty} {unit}',

      'err.chooseDate': 'Виберіть дату.',
      'err.chooseType': 'Виберіть вид роботи.',
      'err.qty': 'Вкажіть кількість більше нуля. Наприклад: 12,5.',
      'err.nameRequired': 'Напишіть назву роботи.',
      'err.nameLong': 'Назва задовга. Скоротіть її до 60 символів.',
      'err.nameExists': 'Такий вид робіт уже є. Змініть назву або відредагуйте наявний.',
      'err.unitRequired': 'Напишіть одиницю. Наприклад: метр, штука, точка.',
      'err.unitLong': 'Назва одиниці задовга. Скоротіть її до 24 символів.',
      'err.price': 'Вкажіть ціну більше нуля. Наприклад: 15 або 15,50.',
      'err.siteNameRequired': 'Напишіть назву будови.',
      'err.siteNameLong': 'Назва задовга. Скоротіть її до 80 символів.',
      'err.siteNameExists': 'Така будова вже є. Змініть назву або відредагуйте наявну.',

      'sites.title': 'Будови',
      'sites.desc': 'Місця, де ви виконуєте роботи. Додайте будову, щоб бачити її підсумки та фільтрувати записи.',
      'sites.add': 'Додати будову',
      'sites.emptyTitle': 'Будов ще немає',
      'sites.emptyText': 'Натисніть «Додати будову» і вкажіть назву — наприклад, «ЖК Сонячний, корпус 2» або адресу. Потім будову можна буде вибрати в записі роботи.',
      'sites.note': 'Старі записи зберігають назву будови, яка була в них на момент додавання. Після видалення будови її записи залишаються.',
      'sites.editAria': 'Змінити будову: {name}',
      'sites.deleteAria': 'Видалити будову: {name}',
      'sites.summaryLabel': 'Разом за період',
      'sites.mySites': 'Мої будови',
      'sites.listTitle': 'Будови за період',
      'sites.noEntriesPeriod': 'Немає записів за період',
      'sites.entriesTitle': 'Роботи на будові',
      'sites.emptyPeriodTitle': 'За цей період робіт немає',
      'sites.emptyPeriodText': 'Виберіть інший місяць чи рік або додайте роботу на цю будову.',
      'sites.addWorkHere': 'Додати роботу сюди',
      'sites.back': 'До будов',
      'sites.deletedTag': 'Видалена',

      'types.title': 'Види робіт',
      'types.desc': 'Назва, одиниця і ціна за одну одиницю. Ціну можна змінювати будь-коли.',
      'types.note': 'Ціна в уже доданих записах не змінюється. Нова ціна діє тільки для нових записів.',
      'types.emptyTitle': 'Видів робіт ще немає',
      'types.emptyText': 'Натисніть «Додати вид робіт» і вкажіть назву, одиницю та ціну. Наприклад: «Батарея», штука, 150 zł.',
      'types.add': 'Додати вид робіт',
      'types.editAria': 'Змінити вид робіт: {name}',
      'types.deleteAria': 'Видалити вид робіт: {name}',
      'common.edit': 'Змінити',
      'common.cancel': 'Скасувати',
      'common.save': 'Зберегти',
      'common.show': 'Показати',

      'modal.deleteTypeTitle': 'Видалити вид робіт?',
      'modal.deleteTypeText': '«{name}» зникне зі списку. Записи, які вже додані, залишаться, але додати цю роботу знову буде неможливо.',
      'modal.delete': 'Видалити',
      'modal.deleteEntryTitle': 'Видалити запис?',
      'modal.deleteEntryLine': 'Сума {money} зникне з підсумку.',
      'modal.new': 'Новий',
      'modal.newTypeTitle': 'Новий вид робіт',
      'modal.editTypeTitle': 'Змінити вид робіт',
      'modal.newSiteTitle': 'Нова будова',
      'modal.editSiteTitle': 'Змінити будову',
      'modal.close': 'Закрити',
      'field.siteName': 'Назва будови',
      'site.namePlaceholder': 'Наприклад, ЖК Сонячний, корпус 2',
      'modal.editSiteNote': 'Назва в уже доданих записах не зміниться. Нова назва діятиме для нових записів і списку будов.',
      'modal.deleteSiteTitle': 'Видалити будову?',
      'modal.deleteSiteText': '«{name}» зникне зі списку будов. Записи робіт не зміняться.',
      'modal.deleteSiteUsed': 'Цю будову використано в записах: {count}. Вони залишаться з назвою «{name}», але вибрати її для нових робіт буде неможливо.',
      'field.workName': 'Назва роботи',
      'type.namePlaceholder': 'Наприклад, Труба 16 мм',
      'field.unit': 'Одиниця',
      'type.unitPlaceholder': 'Наприклад, метр',
      'unit.popular': 'Популярні одиниці',
      'field.pricePerUnit': 'Ціна за одну одиницю',
      'type.priceHint': 'Наприклад: 15 або 15,50',
      'modal.editNote': 'Старі записи збережуть свою ціну. Нова ціна діятиме тільки для нових записів.',

      'err.saveFailed': 'Не вдалося зберегти дані. Перевірте пам’ять телефона.',
      'toast.typeDeletedAlready': 'Цей вид робіт уже видалено.',
      'toast.typeUpdated': 'Вид робіт змінено',
      'toast.typeAdded': 'Вид робіт додано',
      'toast.typeDeleted': 'Вид робіт «{name}» видалено',
      'toast.entryDeleted': 'Запис видалено',
      'toast.siteAdded': 'Будову додано',
      'toast.siteUpdated': 'Будову змінено',
      'toast.siteDeleted': 'Будову «{name}» видалено',
      'toast.siteDeletedAlready': 'Цю будову вже видалено.',

      'worklog.plumber': 'Сантехнік',
      'worklog.electrician': 'Електрик',
      'worklog.nail_female': 'Майстриня манікюру',
      'worklog.nail_male': 'Майстер манікюру',
      'worklog.tiler': 'Плиточник',
      'worklog.painter': 'Маляр',
      'worklog.carpenter': 'Столяр',
      'worklog.builder': 'Будівельник',

      'settings.title': 'Налаштування',
      'settings.desc': 'Назва щоденника, мова й дані.',
      'settings.buttonAria': 'Налаштування',
      'settings.nameTitle': 'Назва щоденника робіт',
      'settings.nameDesc': 'Ця назва показується вгорі екрана, у вкладці браузера та на головній.',
      'settings.professionLabel': 'Професія',
      'settings.customLabel': 'Своя назва',
      'settings.customHint': 'Напишіть будь-яку назву. Вона показується так, як ви написали.',
      'settings.customPlaceholder': 'Наприклад: Сантехнік Олександр',
      'settings.customApply': 'Застосувати',
      'settings.homeIconNote': 'Назва значка на екрані «Додому» не змінюється сама. Щоб оновити її на iPhone, приберіть значок і додайте застосунок знову.',
      'settings.langDesc': 'Мова кнопок, підписів і типових назв.',
      'settings.dataDesc': 'Резервна копія й перенесення на інший телефон.',
      'settings.dataRow': 'Зберегти або перенести дані',
      'settings.dataRowDesc': 'Один файл з усіма даними.',
      'settings.nameToast': 'Назву щоденника змінено',
      'settings.langToast': 'Мову змінено',

      'err.worklogEmpty': 'Напишіть назву щоденника.',
      'err.worklogLong': 'Назва може мати до 40 знаків.',

      'lang.buttonAria': 'Змінити мову. Зараз: {language}',
      'lang.kicker': 'Мова',
      'lang.title': 'Виберіть мову',

      'data.button': 'Дані',
      'data.kicker': 'Дані',
      'data.title': 'Зберегти або перенести',
      'data.typesStat': 'Види робіт',
      'data.entriesStat': 'Записи робіт',
      'data.sitesStat': 'Будови',
      'data.save': 'Зберегти дані',
      'data.transfer': 'Перенести дані',
      'data.note': '«Зберегти дані» створить один файл із назвою щоденника, мовою, видами робіт, будовами й записами. «Перенести дані» прочитає такий файл. Файл не йде в інтернет.',
      'data.fileReady': 'Файл «{fileName}» готовий',
      'data.fileDownloaded': 'Файл «{fileName}» завантажено',
      'data.errNotBackupFile': 'Це не файл резервної копії. Виберіть файл santehnik-…json.',
      'data.errNotAppBackup': 'Це не файл резервної копії застосунку «{name}».',
      'data.errNewerVersion': 'Цей файл створено новішою версією застосунку. Оновіть застосунок.',
      'data.errNoTypes': 'У файлі немає правильних видів робіт.',
      'data.errNoEntries': 'У файлі немає правильних записів робіт.',
      'data.dateUnknown': 'Дата невідома',
      'data.backupDate': 'Дата збереження: {date}',
      'data.restoreKicker': 'Перенести дані',
      'data.restoreTitle': 'Замінити дані в телефоні?',
      'data.noName': 'без назви',
      'data.restoreDesc': 'Файл: {fileName}. Зараз у телефоні: {types}, {entries} і {sites}. Якщо натиснути «Замінити», вони зникнуть, і залишаться дані з файлу.',
      'data.restoreSettings': 'У файлі: щоденник «{name}», мова: {language}.',
      'data.replace': 'Замінити',
      'data.readError': 'Не вдалося прочитати файл. Спробуйте ще раз.'
    },

    en: {
      'app.title': '{name} — work log',
      'app.description': '{name} — work and earnings log. Works offline.',
      'brand.kicker': 'Work log',
      'brand.name': 'Plumber',
      'nav.label': 'Sections',
      'nav.home': 'Home',
      'nav.add': 'Add',
      'nav.types': 'Work types',
      'nav.sites': 'Sites',
      'nav.noscript': 'The app needs JavaScript to work.',

      'count.entries': ['{n} entry', '{n} entries'],
      'count.types': ['{n} work type', '{n} work types'],
      'count.sites': ['{n} site', '{n} sites'],

      'date.today': 'Today, {date}',
      'date.yesterday': 'Yesterday, {date}',
      'date.long': '{d} {month} {year}',

      'home.modeGroup': 'Show as',
      'home.month': 'Month',
      'home.year': 'Year',
      'home.now': 'Now',
      'home.goCurrentMonth': 'Go to the current month',
      'home.goCurrentYear': 'Go to the current year',
      'home.prevMonth': 'Previous month',
      'home.prevYear': 'Previous year',
      'home.nextMonth': 'Next month',
      'home.nextYear': 'Next year',
      'home.yearTitle': '{year}',
      'home.earnedMonth': 'Earned this month',
      'home.earnedYear': 'Earned this year',
      'home.jobs': 'Jobs',
      'home.workTypes': 'Work types',
      'home.done': 'How much was done',
      'home.amount': 'Amount',
      'home.emptyMonth': 'No work has been added for this month yet.',
      'home.emptyYear': 'No work has been added for this year yet.',
      'home.monthEntries': 'Entries for the month',
      'home.monthsOfYear': 'Months of {year}',
      'home.noEntries': 'No entries',
      'home.currentMonth': 'current month',
      'home.emptyTitle': 'Your work will appear here',
      'home.emptyText': 'Add the first entry for this month. We will calculate the quantity and cost for you.',
      'home.addWork': 'Add work',
      'home.deleteEntryAria': 'Delete entry: {name}, {qty} {unit}',
      'home.siteFilterAria': 'Filter by site',
      'home.allSites': 'All sites',

      'add.title': 'Add work',
      'add.desc': 'Choose the work, enter the quantity — the cost is calculated automatically.',
      'add.noTypesTitle': 'No work types yet',
      'add.noTypesText': 'Create the first work type: name, unit and price. For example, “Pipe 16 mm”.',
      'add.createType': 'Create work type',
      'add.price': 'Price: {price} / {unit}',
      'add.chooseTypeFirst': 'First choose a work type.',
      'add.chooseTypeFromList': 'Choose a work type from the list',
      'add.enterQty': 'Enter the quantity',
      'add.defaultUnit': 'pcs',
      'add.typePlaceholder': 'Choose a work type',
      'field.date': 'Date',
      'field.workType': 'Work type',
      'field.site': 'Site',
      'add.siteHint': 'Optional. You can add a new site from the list.',
      'site.none': 'No site',
      'site.newOption': '+ New site…',
      'site.deletedName': 'Deleted site',
      'field.quantity': 'Quantity',
      'add.qtyHelp': 'For example: 12 or 12.5',
      'add.cost': 'Cost of work',
      'add.submit': 'Add entry',
      'add.note': 'The price is saved in the entry. If you change the work type price later, old entries do not change.',
      'add.added': 'Added: {name}, {qty} {unit}',

      'err.chooseDate': 'Choose a date.',
      'err.chooseType': 'Choose a work type.',
      'err.qty': 'Enter a quantity greater than zero. For example: 12.5.',
      'err.nameRequired': 'Enter a work name.',
      'err.nameLong': 'The name is too long. Shorten it to 60 characters.',
      'err.nameExists': 'This work type already exists. Change the name or edit the existing one.',
      'err.unitRequired': 'Enter a unit. For example: meter, piece, point.',
      'err.unitLong': 'The unit name is too long. Shorten it to 24 characters.',
      'err.price': 'Enter a price greater than zero. For example: 15 or 15.50.',
      'err.siteNameRequired': 'Enter a site name.',
      'err.siteNameLong': 'The name is too long. Shorten it to 80 characters.',
      'err.siteNameExists': 'This site already exists. Change the name or edit the existing one.',

      'sites.title': 'Sites',
      'sites.desc': 'Places where you do work. Add a site to see its totals and filter entries.',
      'sites.add': 'Add site',
      'sites.emptyTitle': 'No sites yet',
      'sites.emptyText': 'Tap “Add site” and enter a name, for example “Sunny Residence, building 2” or an address. Then you can choose the site in a work entry.',
      'sites.note': 'Old entries keep the site name saved in them when they were added. If you delete a site, its entries stay.',
      'sites.editAria': 'Edit site: {name}',
      'sites.deleteAria': 'Delete site: {name}',
      'sites.summaryLabel': 'Total for the period',
      'sites.mySites': 'My sites',
      'sites.listTitle': 'Sites for the period',
      'sites.noEntriesPeriod': 'No entries for the period',
      'sites.entriesTitle': 'Works on this site',
      'sites.emptyPeriodTitle': 'No work in this period',
      'sites.emptyPeriodText': 'Choose another month or year, or add work for this site.',
      'sites.addWorkHere': 'Add work here',
      'sites.back': 'All sites',
      'sites.deletedTag': 'Deleted',

      'types.title': 'Work types',
      'types.desc': 'Name, unit and price for one unit. You can change the price at any time.',
      'types.note': 'The price in existing entries does not change. The new price applies only to new entries.',
      'types.emptyTitle': 'No work types yet',
      'types.emptyText': 'Tap “Add work type” and enter the name, unit and price. For example: “Radiator”, piece, 150 zł.',
      'types.add': 'Add work type',
      'types.editAria': 'Edit work type: {name}',
      'types.deleteAria': 'Delete work type: {name}',
      'common.edit': 'Edit',
      'common.cancel': 'Cancel',
      'common.save': 'Save',
      'common.show': 'Show',

      'modal.deleteTypeTitle': 'Delete work type?',
      'modal.deleteTypeText': '“{name}” will disappear from the list. Entries that are already added will stay, but you cannot add this work again.',
      'modal.delete': 'Delete',
      'modal.deleteEntryTitle': 'Delete entry?',
      'modal.deleteEntryLine': 'The amount {money} will be removed from the total.',
      'modal.new': 'New',
      'modal.newTypeTitle': 'New work type',
      'modal.editTypeTitle': 'Edit work type',
      'modal.newSiteTitle': 'New site',
      'modal.editSiteTitle': 'Edit site',
      'modal.close': 'Close',
      'field.siteName': 'Site name',
      'site.namePlaceholder': 'For example, Sunny Residence, building 2',
      'modal.editSiteNote': 'The name in existing entries does not change. The new name applies to new entries and the site list.',
      'modal.deleteSiteTitle': 'Delete site?',
      'modal.deleteSiteText': '“{name}” will disappear from the site list. Work entries do not change.',
      'modal.deleteSiteUsed': 'This site is used in saved entries: {count}. Those entries will keep the name “{name}”, but you cannot choose this site for new work.',
      'field.workName': 'Work name',
      'type.namePlaceholder': 'For example, Pipe 16 mm',
      'field.unit': 'Unit',
      'type.unitPlaceholder': 'For example, meter',
      'unit.popular': 'Common units',
      'field.pricePerUnit': 'Price per unit',
      'type.priceHint': 'For example: 15 or 15.50',
      'modal.editNote': 'Old entries keep their price. The new price applies only to new entries.',

      'err.saveFailed': 'Could not save the data. Check the phone storage.',
      'toast.typeDeletedAlready': 'This work type has already been deleted.',
      'toast.typeUpdated': 'Work type updated',
      'toast.typeAdded': 'Work type added',
      'toast.typeDeleted': 'Work type “{name}” deleted',
      'toast.entryDeleted': 'Entry deleted',
      'toast.siteAdded': 'Site added',
      'toast.siteUpdated': 'Site updated',
      'toast.siteDeleted': 'Site “{name}” deleted',
      'toast.siteDeletedAlready': 'This site has already been deleted.',

      'worklog.plumber': 'Plumber',
      'worklog.electrician': 'Electrician',
      'worklog.nail_female': 'Nail technician (female)',
      'worklog.nail_male': 'Nail technician (male)',
      'worklog.tiler': 'Tiler',
      'worklog.painter': 'Painter',
      'worklog.carpenter': 'Carpenter',
      'worklog.builder': 'Builder',

      'settings.title': 'Settings',
      'settings.desc': 'Work-log name, language and data.',
      'settings.buttonAria': 'Settings',
      'settings.nameTitle': 'Work-log name',
      'settings.nameDesc': 'This name shows at the top of the screen, in the browser tab and on the main screen.',
      'settings.professionLabel': 'Profession',
      'settings.customLabel': 'Own name',
      'settings.customHint': 'Type any name. It shows exactly as you type it.',
      'settings.customPlaceholder': 'For example: Plumber Alexander',
      'settings.customApply': 'Apply',
      'settings.homeIconNote': 'The icon label on the Home Screen does not change by itself. To update it on iPhone, remove the icon and add the app again.',
      'settings.langDesc': 'Language of buttons, labels and built-in names.',
      'settings.dataDesc': 'Backup and transfer to another phone.',
      'settings.dataRow': 'Save or transfer data',
      'settings.dataRowDesc': 'One file with all the data.',
      'settings.nameToast': 'Work-log name changed',
      'settings.langToast': 'Language changed',

      'err.worklogEmpty': 'Type a work-log name.',
      'err.worklogLong': 'The name can have up to 40 characters.',

      'lang.buttonAria': 'Change language. Now: {language}',
      'lang.kicker': 'Language',
      'lang.title': 'Choose a language',

      'data.button': 'Data',
      'data.kicker': 'Data',
      'data.title': 'Save or transfer',
      'data.typesStat': 'Work types',
      'data.entriesStat': 'Work entries',
      'data.sitesStat': 'Sites',
      'data.save': 'Save data',
      'data.transfer': 'Transfer data',
      'data.note': '“Save data” creates one file with the work-log name, language, work types, sites and entries. “Transfer data” reads such a file. The file does not go to the internet.',
      'data.fileReady': 'The file “{fileName}” is ready',
      'data.fileDownloaded': 'The file “{fileName}” was downloaded',
      'data.errNotBackupFile': 'This is not a backup file. Choose a santehnik-…json file.',
      'data.errNotAppBackup': 'This is not a backup file from the “{name}” app.',
      'data.errNewerVersion': 'This file was made by a newer version of the app. Update the app.',
      'data.errNoTypes': 'The file has no valid work types.',
      'data.errNoEntries': 'The file has no valid work entries.',
      'data.dateUnknown': 'Date unknown',
      'data.backupDate': 'Saved on: {date}',
      'data.restoreKicker': 'Transfer data',
      'data.restoreTitle': 'Replace the data on the phone?',
      'data.noName': 'no name',
      'data.restoreDesc': 'File: {fileName}. On the phone now: {types}, {entries} and {sites}. If you press “Replace”, they will disappear, and the data from the file will remain.',
      'data.restoreSettings': 'In the file: work log “{name}”, language: {language}.',
      'data.replace': 'Replace',
      'data.readError': 'Could not read the file. Try again.'
    },

    pl: {
      'app.title': '{name} — dziennik pracy',
      'app.description': '{name} — dziennik pracy i zarobków. Działa bez internetu.',
      'brand.kicker': 'Dziennik pracy',
      'brand.name': 'Hydraulik',
      'nav.label': 'Sekcje',
      'nav.home': 'Główna',
      'nav.add': 'Dodaj',
      'nav.types': 'Rodzaje pracy',
      'nav.sites': 'Budowy',
      'nav.noscript': 'Aplikacja wymaga włączonego JavaScript.',

      'count.entries': ['{n} wpis', '{n} wpisy', '{n} wpisów'],
      'count.types': ['{n} rodzaj pracy', '{n} rodzaje pracy', '{n} rodzajów pracy'],
      'count.sites': ['{n} budowa', '{n} budowy', '{n} budów'],

      'date.today': 'Dzisiaj, {date}',
      'date.yesterday': 'Wczoraj, {date}',
      'date.long': '{d} {month} {year}',

      'home.modeGroup': 'Widok',
      'home.month': 'Miesiąc',
      'home.year': 'Rok',
      'home.now': 'Teraz',
      'home.goCurrentMonth': 'Przejdź do bieżącego miesiąca',
      'home.goCurrentYear': 'Przejdź do bieżącego roku',
      'home.prevMonth': 'Poprzedni miesiąc',
      'home.prevYear': 'Poprzedni rok',
      'home.nextMonth': 'Następny miesiąc',
      'home.nextYear': 'Następny rok',
      'home.yearTitle': '{year} rok',
      'home.earnedMonth': 'Zarobione w tym miesiącu',
      'home.earnedYear': 'Zarobione w tym roku',
      'home.jobs': 'Prac',
      'home.workTypes': 'Rodzaje pracy',
      'home.done': 'Ile zrobiono',
      'home.amount': 'Kwota',
      'home.emptyMonth': 'W tym miesiącu nie ma jeszcze żadnej pracy.',
      'home.emptyYear': 'W tym roku nie ma jeszcze żadnej pracy.',
      'home.monthEntries': 'Wpisy w miesiącu',
      'home.monthsOfYear': 'Miesiące roku {year}',
      'home.noEntries': 'Brak wpisów',
      'home.currentMonth': 'bieżący miesiąc',
      'home.emptyTitle': 'Tutaj pojawią się Twoje prace',
      'home.emptyText': 'Dodaj pierwszy wpis w tym miesiącu. Ilość i koszt obliczymy sami.',
      'home.addWork': 'Dodaj pracę',
      'home.deleteEntryAria': 'Usuń wpis: {name}, {qty} {unit}',
      'home.siteFilterAria': 'Filtr według budowy',
      'home.allSites': 'Wszystkie budowy',

      'add.title': 'Dodaj pracę',
      'add.desc': 'Wybierz pracę, wpisz ilość — koszt obliczy się sam.',
      'add.noTypesTitle': 'Brak jeszcze rodzajów pracy',
      'add.noTypesText': 'Utwórz pierwszy rodzaj pracy: nazwę, jednostkę i cenę. Na przykład „Rura 16 mm”.',
      'add.createType': 'Utwórz rodzaj pracy',
      'add.price': 'Cena: {price} / {unit}',
      'add.chooseTypeFirst': 'Najpierw wybierz rodzaj pracy.',
      'add.chooseTypeFromList': 'Wybierz rodzaj pracy z listy',
      'add.enterQty': 'Wpisz ilość',
      'add.defaultUnit': 'szt.',
      'add.typePlaceholder': 'Wybierz rodzaj pracy',
      'field.date': 'Data',
      'field.workType': 'Rodzaj pracy',
      'field.site': 'Budowa',
      'add.siteHint': 'Opcjonalnie. Nową budowę można dodać z listy.',
      'site.none': 'Bez budowy',
      'site.newOption': '+ Nowa budowa…',
      'site.deletedName': 'Usunięta budowa',
      'field.quantity': 'Ilość',
      'add.qtyHelp': 'Na przykład: 12 lub 12,5',
      'add.cost': 'Koszt pracy',
      'add.submit': 'Dodaj wpis',
      'add.note': 'Cena zostanie zapisana we wpisie. Jeśli później zmienisz cenę rodzaju pracy, stare wpisy się nie zmienią.',
      'add.added': 'Dodano: {name}, {qty} {unit}',

      'err.chooseDate': 'Wybierz datę.',
      'err.chooseType': 'Wybierz rodzaj pracy.',
      'err.qty': 'Wpisz ilość większą od zera. Na przykład: 12,5.',
      'err.nameRequired': 'Wpisz nazwę pracy.',
      'err.nameLong': 'Nazwa jest za długa. Skróć ją do 60 znaków.',
      'err.nameExists': 'Taki rodzaj pracy już istnieje. Zmień nazwę lub edytuj istniejący.',
      'err.unitRequired': 'Wpisz jednostkę. Na przykład: metr, sztuka, punkt.',
      'err.unitLong': 'Nazwa jednostki jest za długa. Skróć ją do 24 znaków.',
      'err.price': 'Wpisz cenę większą od zera. Na przykład: 15 lub 15,50.',
      'err.siteNameRequired': 'Wpisz nazwę budowy.',
      'err.siteNameLong': 'Nazwa jest za długa. Skróć ją do 80 znaków.',
      'err.siteNameExists': 'Taka budowa już istnieje. Zmień nazwę lub edytuj istniejącą.',

      'sites.title': 'Budowy',
      'sites.desc': 'Miejsca, w których wykonujesz pracę. Dodaj budowę, aby widzieć jej podsumowanie i filtrować wpisy.',
      'sites.add': 'Dodaj budowę',
      'sites.emptyTitle': 'Brak jeszcze budów',
      'sites.emptyText': 'Naciśnij „Dodaj budowę” i wpisz nazwę — na przykład „Osiedle Słoneczne, budynek 2” lub adres. Potem wybierzesz budowę we wpisie pracy.',
      'sites.note': 'Stare wpisy zachowują nazwę budowy zapisaną w nich w chwili dodania. Po usunięciu budowy jej wpisy zostają.',
      'sites.editAria': 'Edytuj budowę: {name}',
      'sites.deleteAria': 'Usuń budowę: {name}',
      'sites.summaryLabel': 'Razem za okres',
      'sites.mySites': 'Moje budowy',
      'sites.listTitle': 'Budowy w okresie',
      'sites.noEntriesPeriod': 'Brak wpisów w okresie',
      'sites.entriesTitle': 'Prace na tej budowie',
      'sites.emptyPeriodTitle': 'Brak pracy w tym okresie',
      'sites.emptyPeriodText': 'Wybierz inny miesiąc lub rok albo dodaj pracę dla tej budowy.',
      'sites.addWorkHere': 'Dodaj tu pracę',
      'sites.back': 'Wszystkie budowy',
      'sites.deletedTag': 'Usunięta',

      'types.title': 'Rodzaje pracy',
      'types.desc': 'Nazwa, jednostka i cena za jedną jednostkę. Cenę możesz zmienić w każdej chwili.',
      'types.note': 'Cena w już dodanych wpisach się nie zmienia. Nowa cena obowiązuje tylko w nowych wpisach.',
      'types.emptyTitle': 'Brak jeszcze rodzajów pracy',
      'types.emptyText': 'Naciśnij „Dodaj rodzaj pracy” i wpisz nazwę, jednostkę oraz cenę. Na przykład: „Grzejnik”, sztuka, 150 zł.',
      'types.add': 'Dodaj rodzaj pracy',
      'types.editAria': 'Edytuj rodzaj pracy: {name}',
      'types.deleteAria': 'Usuń rodzaj pracy: {name}',
      'common.edit': 'Edytuj',
      'common.cancel': 'Anuluj',
      'common.save': 'Zapisz',
      'common.show': 'Pokaż',

      'modal.deleteTypeTitle': 'Usunąć rodzaj pracy?',
      'modal.deleteTypeText': '„{name}” zniknie z listy. Już dodane wpisy zostaną, ale nie będzie można ponownie dodać tej pracy.',
      'modal.delete': 'Usuń',
      'modal.deleteEntryTitle': 'Usunąć wpis?',
      'modal.deleteEntryLine': 'Kwota {money} zniknie z podsumowania.',
      'modal.new': 'Nowy',
      'modal.newTypeTitle': 'Nowy rodzaj pracy',
      'modal.editTypeTitle': 'Edytuj rodzaj pracy',
      'modal.newSiteTitle': 'Nowa budowa',
      'modal.editSiteTitle': 'Edytuj budowę',
      'modal.close': 'Zamknij',
      'field.siteName': 'Nazwa budowy',
      'site.namePlaceholder': 'Na przykład, Osiedle Słoneczne, budynek 2',
      'modal.editSiteNote': 'Nazwa w już dodanych wpisach się nie zmieni. Nowa nazwa będzie obowiązywać w nowych wpisach i na liście budów.',
      'modal.deleteSiteTitle': 'Usunąć budowę?',
      'modal.deleteSiteText': '„{name}” zniknie z listy budów. Wpisy pracy się nie zmienią.',
      'modal.deleteSiteUsed': 'Ta budowa występuje w zapisanych wpisach: {count}. Te wpisy zachowają nazwę „{name}”, ale nie będzie można wybrać tej budowy w nowych pracach.',
      'field.workName': 'Nazwa pracy',
      'type.namePlaceholder': 'Na przykład, Rura 16 mm',
      'field.unit': 'Jednostka',
      'type.unitPlaceholder': 'Na przykład, metr',
      'unit.popular': 'Popularne jednostki',
      'field.pricePerUnit': 'Cena za jedną jednostkę',
      'type.priceHint': 'Na przykład: 15 lub 15,50',
      'modal.editNote': 'Stare wpisy zachowają swoją cenę. Nowa cena obowiązuje tylko w nowych wpisach.',

      'err.saveFailed': 'Nie udało się zapisać danych. Sprawdź pamięć telefonu.',
      'toast.typeDeletedAlready': 'Ten rodzaj pracy został już usunięty.',
      'toast.typeUpdated': 'Rodzaj pracy zaktualizowany',
      'toast.typeAdded': 'Rodzaj pracy dodany',
      'toast.typeDeleted': 'Rodzaj pracy „{name}” usunięty',
      'toast.entryDeleted': 'Wpis usunięty',
      'toast.siteAdded': 'Budowa dodana',
      'toast.siteUpdated': 'Budowa zaktualizowana',
      'toast.siteDeleted': 'Budowa „{name}” usunięta',
      'toast.siteDeletedAlready': 'Ta budowa została już usunięta.',

      'worklog.plumber': 'Hydraulik',
      'worklog.electrician': 'Elektryk',
      'worklog.nail_female': 'Manicurzystka',
      'worklog.nail_male': 'Manicurzysta',
      'worklog.tiler': 'Glazurnik',
      'worklog.painter': 'Malarz',
      'worklog.carpenter': 'Stolarz',
      'worklog.builder': 'Budowlaniec',

      'settings.title': 'Ustawienia',
      'settings.desc': 'Nazwa dziennika, język i dane.',
      'settings.buttonAria': 'Ustawienia',
      'settings.nameTitle': 'Nazwa dziennika pracy',
      'settings.nameDesc': 'Ta nazwa jest widoczna u góry ekranu, na karcie przeglądarki i na głównym ekranie.',
      'settings.professionLabel': 'Zawód',
      'settings.customLabel': 'Własna nazwa',
      'settings.customHint': 'Wpisz dowolną nazwę. Pokazuje się dokładnie tak, jak ją wpiszesz.',
      'settings.customPlaceholder': 'Na przykład: Hydraulik Aleksander',
      'settings.customApply': 'Zastosuj',
      'settings.homeIconNote': 'Nazwa ikony na ekranie początkowym nie zmienia się sama. Aby ją odświeżyć na iPhone, usuń ikonę i dodaj aplikację ponownie.',
      'settings.langDesc': 'Język przycisków, etykiet i wbudowanych nazw.',
      'settings.dataDesc': 'Kopia zapasowa i przeniesienie na inny telefon.',
      'settings.dataRow': 'Zapisz lub przenieś dane',
      'settings.dataRowDesc': 'Jeden plik ze wszystkimi danymi.',
      'settings.nameToast': 'Nazwa dziennika zmieniona',
      'settings.langToast': 'Język zmieniony',

      'err.worklogEmpty': 'Wpisz nazwę dziennika.',
      'err.worklogLong': 'Nazwa może mieć do 40 znaków.',

      'lang.buttonAria': 'Zmień język. Teraz: {language}',
      'lang.kicker': 'Język',
      'lang.title': 'Wybierz język',

      'data.button': 'Dane',
      'data.kicker': 'Dane',
      'data.title': 'Zapisz lub przenieś',
      'data.typesStat': 'Rodzaje pracy',
      'data.entriesStat': 'Wpisy pracy',
      'data.sitesStat': 'Budowy',
      'data.save': 'Zapisz dane',
      'data.transfer': 'Przenieś dane',
      'data.note': '„Zapisz dane” utworzy jeden plik z nazwą dziennika, językiem, rodzajami pracy, budowami i wpisami. „Przenieś dane” odczyta taki plik. Plik nie trafia do internetu.',
      'data.fileReady': 'Plik „{fileName}” jest gotowy',
      'data.fileDownloaded': 'Plik „{fileName}” został pobrany',
      'data.errNotBackupFile': 'To nie jest plik kopii zapasowej. Wybierz plik santehnik-…json.',
      'data.errNotAppBackup': 'To nie jest plik kopii zapasowej aplikacji „{name}”.',
      'data.errNewerVersion': 'Ten plik został utworzony przez nowszą wersję aplikacji. Zaktualizuj aplikację.',
      'data.errNoTypes': 'Plik nie zawiera prawidłowych rodzajów pracy.',
      'data.errNoEntries': 'Plik nie zawiera prawidłowych wpisów pracy.',
      'data.dateUnknown': 'Data nieznana',
      'data.backupDate': 'Data zapisania: {date}',
      'data.restoreKicker': 'Przenieś dane',
      'data.restoreTitle': 'Zastąpić dane w telefonie?',
      'data.noName': 'bez nazwy',
      'data.restoreDesc': 'Plik: {fileName}. Teraz w telefonie: {types}, {entries} i {sites}. Jeśli naciśniesz „Zastąp”, znikną, a pozostaną dane z pliku.',
      'data.restoreSettings': 'W pliku: dziennik „{name}”, język: {language}.',
      'data.replace': 'Zastąp',
      'data.readError': 'Nie udało się odczytać pliku. Spróbuj ponownie.'
    }
  };

  function readStoredLang() {
    try {
      const value = localStorage.getItem(LANG_KEY);
      if (SUPPORTED.includes(value)) return value;
    } catch (error) { /* storage is not available: use the default */ }
    return DEFAULT_LANG;
  }

  let current = readStoredLang();

  function getLang() {
    return current;
  }

  function pluralIndex(n, lang) {
    const abs = Math.abs(Number(n) || 0);
    if (lang === 'en') return abs === 1 ? 0 : 1;
    const mod10 = abs % 10;
    const mod100 = abs % 100;
    if (lang === 'pl') {
      if (abs === 1) return 0;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 1;
      return 2;
    }
    if (mod10 === 1 && mod100 !== 11) return 0;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 1;
    return 2;
  }

  function t(key, params) {
    const dict = DICTS[current] || DICTS[DEFAULT_LANG];
    let entry = dict[key];
    if (entry == null) entry = DICTS[DEFAULT_LANG][key];
    if (entry == null) return key;
    let text = Array.isArray(entry) ? entry[Math.min(pluralIndex(params && params.n, current), entry.length - 1)] : entry;
    if (params) {
      text = text.replace(/\{(\w+)\}/g, (match, name) => (params[name] != null ? String(params[name]) : match));
    }
    return text;
  }

  function monthName(index) {
    return MONTHS[current][index];
  }
  function monthGen(index) {
    return MONTHS_GEN[current][index];
  }
  function weekdayName(index) {
    return WEEKDAYS[current][index];
  }

  const pad2 = (n) => String(n).padStart(2, '0');
  function localDateString(date) {
    const d = date || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function parseDateParts(dateStr) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    if (!match) return null;
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    const date = new Date(y, m - 1, d);
    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
    return { y, m, d, weekday: date.getDay() };
  }

  function formatDateHeading(dateStr) {
    const parts = parseDateParts(dateStr);
    if (!parts) return dateStr;
    const now = new Date();
    const today = localDateString(now);
    const yesterday = localDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    const dayMonth = parts.d + ' ' + monthGen(parts.m - 1);
    if (dateStr === today) return t('date.today', { date: dayMonth });
    if (dateStr === yesterday) return t('date.yesterday', { date: dayMonth });
    return weekdayName(parts.weekday) + ', ' + dayMonth;
  }

  function formatDateLong(dateStr) {
    const parts = parseDateParts(dateStr);
    if (!parts) return dateStr;
    return t('date.long', { d: parts.d, month: monthGen(parts.m - 1), year: parts.y });
  }

  function formatBackupDate(isoText) {
    const date = isoText ? new Date(isoText) : null;
    if (!date || Number.isNaN(date.getTime())) return t('data.dateUnknown');
    return formatDateLong(localDateString(date));
  }

  /* ---------- Built-in work types and units ---------- */

  function typeName(type) {
    if (!type) return '';
    const seed = SEED[type.id];
    if (!seed) return type.name;
    const known = Object.keys(seed.names).some((lang) => seed.names[lang].toLowerCase() === String(type.name || '').toLowerCase());
    return known ? seed.names[current] : type.name;
  }

  function canonicalTypeName(id, name) {
    const clean = String(name == null ? '' : name).trim().replace(/\s+/g, ' ');
    const seed = SEED[id];
    if (!seed) return clean;
    const known = Object.keys(seed.names).some((lang) => seed.names[lang].toLowerCase() === clean.toLowerCase());
    return known ? seed.names.uk : clean;
  }

  function findUnit(value) {
    const text = String(value == null ? '' : value).trim().toLowerCase();
    if (!text) return null;
    return UNITS.find((info) => Object.keys(info.forms).some((lang) => info.forms[lang].toLowerCase() === text)) || null;
  }
  function unitLabel(unit) {
    const info = findUnit(unit);
    return info ? info.forms[current] : String(unit == null ? '' : unit);
  }
  function unitQtyLabel(unit, qtyMilli) {
    const info = findUnit(unit);
    if (!info) return String(unit == null ? '' : unit);
    const p = info.plural[current];
    if (!p) return info.forms[current];
    const value = Math.abs(Number(qtyMilli) || 0) / 1000;
    const isInt = Math.abs(value - Math.round(value)) < 1e-9;
    if (!isInt) return current === 'en' ? p.other : p.frac;
    const n = Math.round(value);
    if (current === 'en') return n === 1 ? info.forms.en : p.other;
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (current === 'pl') {
      if (n === 1) return info.forms.pl;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return p.few;
      return p.many;
    }
    if (mod10 === 1 && mod100 !== 11) return info.forms.uk;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return p.few;
    return p.many;
  }
  function unitKey(unit) {
    const info = findUnit(unit);
    return info ? info.key : String(unit == null ? '' : unit).trim();
  }
  function canonicalUnit(unit) {
    const info = findUnit(unit);
    if (info) return info.key;
    return String(unit == null ? '' : unit).trim().replace(/\s+/g, ' ');
  }
  function unitSuggestions() {
    return UNITS.map((info) => info.forms[current]);
  }
  function unitChips() {
    return UNIT_CHIPS.slice();
  }

  /* ---------- Work-log name (profession) ---------- */

  function normalizeWorklog(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const custom = String(src.custom == null ? '' : src.custom).trim().slice(0, WORKLOG_CUSTOM_MAX);
    let preset = src.preset == null ? '' : String(src.preset);
    if (preset === 'custom') {
      if (!custom) preset = DEFAULT_WORKLOG_PRESET;
    } else if (!WORKLOG_PRESETS.includes(preset)) {
      preset = DEFAULT_WORKLOG_PRESET;
    }
    return { preset: preset, custom: custom };
  }

  function readStoredWorklog() {
    try {
      const raw = localStorage.getItem('santehnik.v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return normalizeWorklog(parsed.worklog);
      }
    } catch (error) { /* storage is not available: use the default name */ }
    return normalizeWorklog(null);
  }

  let worklog = readStoredWorklog();

  function getWorklog() {
    return { preset: worklog.preset, custom: worklog.custom };
  }

  function worklogName(value) {
    const item = value ? normalizeWorklog(value) : worklog;
    if (item.preset === 'custom' && item.custom) return item.custom;
    return t('worklog.' + (item.preset === 'custom' ? DEFAULT_WORKLOG_PRESET : item.preset));
  }

  function setWorklog(value) {
    worklog = normalizeWorklog(value);
    applyStatic();
  }

  /* ---------- Static page text ---------- */

  function applyStatic() {
    document.documentElement.lang = current;
    const name = worklogName();
    document.title = t('app.title', { name: name });
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', t('app.description', { name: name }));
    const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (appleTitle) appleTitle.setAttribute('content', name);
    const kicker = document.querySelector('.brand-kicker');
    if (kicker) kicker.textContent = t('brand.kicker');
    const brandName = document.querySelector('.brand-name');
    if (brandName) brandName.textContent = name;
    const nav = document.getElementById('bottom-nav');
    if (nav) nav.setAttribute('aria-label', t('nav.label'));
    const noscript = document.querySelector('noscript');
    if (noscript) noscript.textContent = t('nav.noscript');
    const gear = document.getElementById('settings-open-btn');
    if (gear) gear.setAttribute('aria-label', t('settings.buttonAria'));
  }

  function setLang(lang) {
    if (!SUPPORTED.includes(lang)) return false;
    const changed = lang !== current;
    current = lang;
    try {
      localStorage.setItem(LANG_KEY, current);
    } catch (error) {
      console.warn('Не вдалося зберегти мову / Could not save the language');
    }
    applyStatic();
    if (changed) {
      window.dispatchEvent(new CustomEvent('santehnik:langchange', { detail: { lang: current } }));
    }
    return changed;
  }

  window.SantehnikI18n = {
    getLang: getLang,
    setLang: setLang,
    t: t,
    locale: getLang,
    supported: () => SUPPORTED.slice(),
    languageName: (lang) => LANG_NAMES[lang] || '',
    monthName: monthName,
    monthGen: monthGen,
    weekdayName: weekdayName,
    formatDateHeading: formatDateHeading,
    formatDateLong: formatDateLong,
    formatBackupDate: formatBackupDate,
    typeName: typeName,
    canonicalTypeName: canonicalTypeName,
    unitLabel: unitLabel,
    unitQtyLabel: unitQtyLabel,
    unitKey: unitKey,
    canonicalUnit: canonicalUnit,
    unitSuggestions: unitSuggestions,
    unitChips: unitChips,
    worklogPresets: () => WORKLOG_PRESETS.slice(),
    worklogMax: WORKLOG_CUSTOM_MAX,
    normalizeWorklog: normalizeWorklog,
    getWorklog: getWorklog,
    worklogName: worklogName,
    setWorklog: setWorklog
  };

  applyStatic();
})();
