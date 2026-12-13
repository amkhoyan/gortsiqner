/**
 * UI strings for the redesign chrome. Kept beside the components (not in
 * messages/*.json) while the redesign is under review; tool names and
 * descriptions still come from ToolsConfig in the message files.
 * The language menu offers only these four locales.
 */

import { useLocale } from "next-intl";

export const MENU_LOCALES = ["hy", "hy-x-armglish", "en", "ru"] as const;

type Dict = {
  search: (n: number) => string;
  searchLabel: string;
  searchOther: string;
  language: string;
  theme: string;
  themeAuto: string;
  sidebarShow: string;
  settings: string;
  filterSection: string;
  expandSection: (name: string) => string;
  sidebarHide: string;
  themeDark: string;
  themeLight: string;
  code: string;
  favorites: string;
  favoritesHint: string;
  favEmptyTitle: string;
  favEmptyBody: string;
  recent: string;
  recentlyUsed: string;
  clearHistory: string;
  sections: string;
  privacy: string;
  toolCount: (n: number) => string;
  all: string;
  less: string;
  results: (n: number) => string;
  keysHint: string;
  noResultsTitle: string;
  noResultsBody: string;
  addFav: string;
  removeFav: string;
  inFavorites: string;
  addToFavorites: string;
  share: string;
  feedback: string;
  reportProblem: string;
  copied: string;
  home: string;
  nextStep: string;
  justNow: string;
  minutesAgo: (n: number) => string;
  hoursAgo: (n: number) => string;
  yesterday: string;
  daysAgo: (n: number) => string;
  open: string;
  dropImages: string;
  orChoose: string;
  chooseFiles: string;
  imageFormats: string;
  quality: string;
  dropPdfs: string;
  pdfBody: string;
  choosePdfs: string;
  dropVideo: string;
  chooseVideo: string;
  get: string;
  translate: string;
  translateFrom: string;
  translateTo: string;
  translateIn: string;
  translateOut: string;
  onDevice: string;
  counterSample: string;
  chars: string;
  words: string;
  sentences: string;
  readMin: string;
  qrLabel: string;
  downloadPng: string;
  pctOf: string;
  pctMode: string;
  pick: string;
  copy: string;
  copiedShort: string;
  length: string;
  strong: string;
  medium: string;
  weak: string;
  validJson: (n: number) => string;
  invalidJson: string;
  format: string;
  minify: string;
  pomoWork: string;
  pomoHint: string;
  start: string;
  namesHint: string;
  spin: string;
  invoiceTitle: string;
  invoiceBody: string;
  invoiceCta: string;
  sectionNames: Record<string, string>;
};

const hy: Dict = {
  search: (n) => `Որոնել ${n} գործիքի մեջ… օր.՝ PDF, նկար, QR`,
  searchLabel: "Որոնել գործիքներ",
  searchOther: "Անցնել այլ գործիքի…",
  language: "Լեզու",
  theme: "Թեմա",
  themeAuto: "Ըստ սարքի",
  sidebarShow: "Ցույց տալ կողային վահանակը",
  settings: "Կարգավորումներ",
  filterSection: "Որոնել այս բաժնում…",
  expandSection: (name) => `Ցույց տալ «${name}» բաժնի գործիքները`,
  sidebarHide: "Թաքցնել կողային վահանակը",
  themeDark: "Մուգ",
  themeLight: "Բաց",
  code: "Կոդը",
  favorites: "Ընտրյալներ",
  favoritesHint: "Աստղանշեք ցանկացած գործիք՝ այն այստեղ ամրացնելու համար",
  favEmptyTitle: "Դեռ ընտրյալներ չկան",
  favEmptyBody: "Սեղմեք աստղիկը ցանկացած գործիքի վրա, և այն միշտ կլինի այստեղ։",
  recent: "Վերջերս",
  recentlyUsed: "Վերջերս օգտագործված",
  clearHistory: "Մաքրել պատմությունը",
  sections: "Բաժիններ",
  privacy: "Ամեն ինչ աշխատում է ձեր բրաուզերում։ Ֆայլերը չեն վերբեռնվում։",
  toolCount: (n) => `${n} գործիք`,
  all: "Բոլորը",
  less: "Քիչ",
  results: (n) => `${n} արդյունք`,
  keysHint: "↑↓ ընտրել, Enter՝ բացել, Esc՝ փակել",
  noResultsTitle: "Այդպիսի գործիք չգտանք",
  noResultsBody: "Փորձեք այլ բառ, օրինակ՝ «սեղմել» կամ «PDF»։",
  addFav: "Ավելացնել ընտրյալներին",
  removeFav: "Հեռացնել ընտրյալներից",
  inFavorites: "Ընտրյալներում",
  addToFavorites: "Ընտրյալներին",
  share: "Պատճենել հղումը",
  feedback: "Կարծիք",
  reportProblem: "Հայտնել խնդրի մասին",
  copied: "Հղումը պատճենված է",
  home: "Գլխավոր",
  nextStep: "Հաջորդ քայլը",
  justNow: "Հենց հիմա",
  minutesAgo: (n) => `${n} րոպե առաջ`,
  hoursAgo: (n) => `${n} ժամ առաջ`,
  yesterday: "Երեկ",
  daysAgo: (n) => `${n} օր առաջ`,
  open: "Բացել",
  dropImages: "Քաշեք նկարներն այստեղ",
  orChoose: "կամ",
  chooseFiles: "ընտրեք ֆայլեր",
  imageFormats: "JPG, PNG, WebP, HEIC",
  quality: "Որակ",
  dropPdfs: "Քաշեք PDF ֆայլերն այստեղ",
  pdfBody: "Դասավորեք հերթականությունը քաշելով և ստացեք մեկ ֆայլ։",
  choosePdfs: "Ընտրել PDF ֆայլեր",
  dropVideo: "Քաշեք վիդեոն այստեղ",
  chooseVideo: "Ընտրել վիդեո",
  get: "Ստանալ՝",
  translate: "Թարգմանել",
  translateFrom: "Հայերեն",
  translateTo: "English",
  translateIn: "Բարև։ Որտեղ է մոտակա դեղատունը։",
  translateOut: "Hello! Where is the nearest pharmacy?",
  onDevice: "Մոդելն աշխատում է ձեր սարքում",
  counterSample: "Գործիքները աշխատում են ձեր բրաուզերում։ Ֆայլերը ոչ մի տեղ չեն ուղարկվում։ Փորձեք գրել այստեղ ձեր տեքստը։",
  chars: "նիշ",
  words: "բառ",
  sentences: "նախադասություն",
  readMin: "րոպե ընթերցում",
  qrLabel: "Հղում",
  downloadPng: "Ներբեռնել PNG",
  pctOf: "-ի",
  pctMode: "X-ի Y%-ը",
  pick: "Սեղմեք՝ ընտրելու",
  copy: "Պատճենել",
  copiedShort: "Պատճենված է",
  length: "Երկարություն",
  strong: "Շատ ուժեղ",
  medium: "Միջին",
  weak: "Թույլ",
  validJson: (n) => `Վավեր JSON, ${n} նիշ`,
  invalidJson: "Սխալ JSON",
  format: "Ձևաչափել",
  minify: "Սեղմել",
  pomoWork: "Աշխատանք",
  pomoHint: "25 րոպե մեկ գործի վրա, հետո՝ դադար։",
  start: "Սկսել",
  namesHint: "Անուններ, ամեն տողում մեկը",
  spin: "Պտտել",
  invoiceTitle: "Լրացրեք տողերը, ներբեռնեք PDF",
  invoiceBody: "Հանրագումարը հաշվվում է ավտոմատ։",
  invoiceCta: "Ստեղծել հաշիվ",
  sectionNames: {
    image: "Նկար",
    file: "Ֆայլ և PDF",
    ai: "ԱԲ",
    text: "Տեքստ",
    media: "Աուդիո և վիդեո",
    data: "Տվյալներ",
    math: "Հաշվարկներ",
    design: "Դիզայն",
    dev: "Կոդ",
    security: "Անվտանգություն",
    productivity: "Արդյունավետություն",
    play: "Ուսուցում և խաղեր",
    business: "Բիզնես",
    gym: "Մարզասրահ",
    career: "Կարիերա",
    coffee: "Սուրճ",
  },
};

const armglish: Dict = {
  ...hy,
  search: (n) => `Search ${n} գործիքի մեջ… օր.՝ PDF, image, QR`,
  code: "Code",
  favorites: "Favorites",
  favoritesHint: "Star արեք ցանկացած tool, որ այստեղ pin լինի",
  favEmptyTitle: "Դեռ favorites չկան",
  favEmptyBody: "Սեղմեք star-ը ցանկացած tool-ի վրա, և այն միշտ այստեղ կլինի։",
  recent: "Recent",
  recentlyUsed: "Recent tools",
  clearHistory: "Clear history",
  privacy: "Ամեն ինչ աշխատում է ձեր browser-ում։ Ֆայլերը upload չեն լինում։",
  toolCount: (n) => `${n} tool`,
  results: (n) => `${n} result`,
  addFav: "Add to favorites",
  removeFav: "Remove from favorites",
  inFavorites: "Favorites-ում",
  addToFavorites: "Favorite",
  share: "Copy link",
  feedback: "Feedback",
  reportProblem: "Report անել problem-ը",
  copied: "Link-ը copy եղավ",
  dropImages: "Drag արեք նկարներն այստեղ",
  chooseFiles: "choose files",
  dropPdfs: "Drag արեք PDF-ները այստեղ",
  choosePdfs: "Choose PDF",
  dropVideo: "Drag արեք video-ն այստեղ",
  chooseVideo: "Choose video",
  onDevice: "Model-ը աշխատում է ձեր device-ում",
  downloadPng: "Download PNG",
  copy: "Copy",
  copiedShort: "Copied",
  format: "Format",
  minify: "Minify",
  start: "Start",
  spin: "Spin",
  invoiceCta: "Create invoice",
  settings: "Settings",
  filterSection: "Search այս բաժնում…",
  sectionNames: { ...hy.sectionNames, ai: "AI", media: "Audio և video", dev: "Code" },
};

const en: Dict = {
  search: (n) => `Search ${n} tools… e.g. PDF, image, QR`,
  searchLabel: "Search tools",
  searchOther: "Jump to another tool…",
  language: "Language",
  theme: "Theme",
  themeAuto: "Device",
  sidebarShow: "Show sidebar",
  settings: "Settings",
  filterSection: "Search this section…",
  expandSection: (name) => `Show tools in ${name}`,
  sidebarHide: "Hide sidebar",
  themeDark: "Dark",
  themeLight: "Light",
  code: "Code",
  favorites: "Favorites",
  favoritesHint: "Star any tool to pin it here",
  favEmptyTitle: "No favorites yet",
  favEmptyBody: "Tap the star on any tool and it will always be here.",
  recent: "Recent",
  recentlyUsed: "Recently used",
  clearHistory: "Clear history",
  sections: "Sections",
  privacy: "Everything runs in your browser. Files are never uploaded.",
  toolCount: (n) => `${n} tools`,
  all: "All",
  less: "Less",
  results: (n) => `${n} results`,
  keysHint: "↑↓ select, Enter open, Esc close",
  noResultsTitle: "No tool like that",
  noResultsBody: "Try another word, like “compress” or “PDF”.",
  addFav: "Add to favorites",
  removeFav: "Remove from favorites",
  inFavorites: "In favorites",
  addToFavorites: "Favorite",
  share: "Copy link",
  feedback: "Feedback",
  reportProblem: "Report a problem",
  copied: "Link copied",
  home: "Home",
  nextStep: "Next step",
  justNow: "Just now",
  minutesAgo: (n) => `${n} min ago`,
  hoursAgo: (n) => `${n} h ago`,
  yesterday: "Yesterday",
  daysAgo: (n) => `${n} days ago`,
  open: "Open",
  dropImages: "Drop images here",
  orChoose: "or",
  chooseFiles: "choose files",
  imageFormats: "JPG, PNG, WebP, HEIC",
  quality: "Quality",
  dropPdfs: "Drop PDF files here",
  pdfBody: "Drag to set the order and get one file.",
  choosePdfs: "Choose PDF files",
  dropVideo: "Drop a video here",
  chooseVideo: "Choose video",
  get: "Get:",
  translate: "Translate",
  translateFrom: "English",
  translateTo: "Հայերեն",
  translateIn: "Hello! Where is the nearest pharmacy?",
  translateOut: "Բարև։ Որտեղ է մոտակա դեղատունը։",
  onDevice: "The model runs on your device",
  counterSample: "These tools run in your browser. Files are never sent anywhere. Try typing your own text here.",
  chars: "characters",
  words: "words",
  sentences: "sentences",
  readMin: "min read",
  qrLabel: "Link",
  downloadPng: "Download PNG",
  pctOf: "of",
  pctMode: "Y% of X",
  pick: "Click to pick",
  copy: "Copy",
  copiedShort: "Copied",
  length: "Length",
  strong: "Very strong",
  medium: "Medium",
  weak: "Weak",
  validJson: (n) => `Valid JSON, ${n} chars`,
  invalidJson: "Invalid JSON",
  format: "Format",
  minify: "Minify",
  pomoWork: "Focus",
  pomoHint: "25 minutes on one thing, then a break.",
  start: "Start",
  namesHint: "Names, one per line",
  spin: "Spin",
  invoiceTitle: "Fill in the lines, download a PDF",
  invoiceBody: "The total adds up by itself.",
  invoiceCta: "Create invoice",
  sectionNames: {
    image: "Image",
    file: "Files & PDF",
    ai: "AI",
    text: "Text",
    media: "Audio & video",
    data: "Data",
    math: "Calculators",
    design: "Design",
    dev: "Code",
    security: "Security",
    productivity: "Productivity",
    play: "Learning & games",
    business: "Business",
    gym: "Gym",
    career: "Career",
    coffee: "Coffee",
  },
};

const ru: Dict = {
  search: (n) => `Искать среди ${n} инструментов… напр. PDF, фото, QR`,
  searchLabel: "Поиск инструментов",
  searchOther: "Перейти к другому инструменту…",
  language: "Язык",
  theme: "Тема",
  themeAuto: "Как на устройстве",
  sidebarShow: "Показать боковую панель",
  settings: "Настройки",
  filterSection: "Поиск в этом разделе…",
  expandSection: (name) => `Показать инструменты раздела «${name}»`,
  sidebarHide: "Скрыть боковую панель",
  themeDark: "Тёмная",
  themeLight: "Светлая",
  code: "Код",
  favorites: "Избранное",
  favoritesHint: "Отметьте звёздочкой любой инструмент, чтобы закрепить его здесь",
  favEmptyTitle: "Избранного пока нет",
  favEmptyBody: "Нажмите на звёздочку у любого инструмента, и он всегда будет здесь.",
  recent: "Недавние",
  recentlyUsed: "Недавно использованные",
  clearHistory: "Очистить историю",
  sections: "Разделы",
  privacy: "Всё работает в вашем браузере. Файлы никуда не загружаются.",
  toolCount: (n) => `${n} инстр.`,
  all: "Все",
  less: "Свернуть",
  results: (n) => `Найдено: ${n}`,
  keysHint: "↑↓ выбрать, Enter открыть, Esc закрыть",
  noResultsTitle: "Такого инструмента нет",
  noResultsBody: "Попробуйте другое слово, например «сжать» или «PDF».",
  addFav: "Добавить в избранное",
  removeFav: "Убрать из избранного",
  inFavorites: "В избранном",
  addToFavorites: "В избранное",
  share: "Скопировать ссылку",
  feedback: "Обратная связь",
  reportProblem: "Сообщить о проблеме",
  copied: "Ссылка скопирована",
  home: "Главная",
  nextStep: "Следующий шаг",
  justNow: "Только что",
  minutesAgo: (n) => `${n} мин назад`,
  hoursAgo: (n) => `${n} ч назад`,
  yesterday: "Вчера",
  daysAgo: (n) => `${n} дн. назад`,
  open: "Открыть",
  dropImages: "Перетащите изображения сюда",
  orChoose: "или",
  chooseFiles: "выберите файлы",
  imageFormats: "JPG, PNG, WebP, HEIC",
  quality: "Качество",
  dropPdfs: "Перетащите PDF-файлы сюда",
  pdfBody: "Расставьте порядок перетаскиванием и получите один файл.",
  choosePdfs: "Выбрать PDF",
  dropVideo: "Перетащите видео сюда",
  chooseVideo: "Выбрать видео",
  get: "Получить:",
  translate: "Перевести",
  translateFrom: "Русский",
  translateTo: "Հայերեն",
  translateIn: "Здравствуйте! Где ближайшая аптека?",
  translateOut: "Բարև։ Որտեղ է մոտակա դեղատունը։",
  onDevice: "Модель работает на вашем устройстве",
  counterSample: "Инструменты работают в вашем браузере. Файлы никуда не отправляются. Попробуйте ввести свой текст.",
  chars: "символов",
  words: "слов",
  sentences: "предложений",
  readMin: "мин чтения",
  qrLabel: "Ссылка",
  downloadPng: "Скачать PNG",
  pctOf: "от",
  pctMode: "Y% от X",
  pick: "Нажмите, чтобы выбрать",
  copy: "Копировать",
  copiedShort: "Скопировано",
  length: "Длина",
  strong: "Очень сильный",
  medium: "Средний",
  weak: "Слабый",
  validJson: (n) => `Валидный JSON, ${n} симв.`,
  invalidJson: "Ошибка в JSON",
  format: "Форматировать",
  minify: "Сжать",
  pomoWork: "Работа",
  pomoHint: "25 минут на одно дело, потом перерыв.",
  start: "Старт",
  namesHint: "Имена, по одному в строке",
  spin: "Крутить",
  invoiceTitle: "Заполните строки, скачайте PDF",
  invoiceBody: "Итог считается сам.",
  invoiceCta: "Создать счёт",
  sectionNames: {
    image: "Изображения",
    file: "Файлы и PDF",
    ai: "ИИ",
    text: "Текст",
    media: "Аудио и видео",
    data: "Данные",
    math: "Калькуляторы",
    design: "Дизайн",
    dev: "Код",
    security: "Безопасность",
    productivity: "Продуктивность",
    play: "Обучение и игры",
    business: "Бизнес",
    gym: "Спортзал",
    career: "Карьера",
    coffee: "Кофе",
  },
};

/** Armenian section names, for server-rendered page titles. */
export const SECTION_NAMES_HY = hy.sectionNames;

/** Section names per language, for statically rendered page titles. */
export const SECTION_NAMES: Record<string, Record<string, string>> = {
  hy: hy.sectionNames,
  en: en.sectionNames,
  ru: ru.sectionNames,
};

const DICTS: Record<string, Dict> = { hy, "hy-x-armglish": armglish, en, ru };

export function useRd(): Dict {
  const locale = useLocale();
  return DICTS[locale] ?? en;
}

export function relativeTime(d: Dict, ts: number, now = Date.now()): string {
  const min = Math.floor((now - ts) / 60000);
  if (min < 1) return d.justNow;
  if (min < 60) return d.minutesAgo(min);
  const h = Math.floor(min / 60);
  if (h < 24) return d.hoursAgo(h);
  const days = Math.floor(h / 24);
  return days === 1 ? d.yesterday : d.daysAgo(days);
}
