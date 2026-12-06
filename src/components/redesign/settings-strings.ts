/** Copy for the Settings page (hy, Armglish, en, ru). */

import { useLocale } from "next-intl";

type S = {
  title: string;
  intro: string;
  groupLook: string;
  groupTools: string;
  groupData: string;
  groupAbout: string;
  themeDesc: string;
  languageDesc: string;
  sidebarTitle: string;
  sidebarDesc: string;
  shown: string;
  hidden: string;
  soundTitle: string;
  soundDesc: string;
  on: string;
  off: string;
  favDesc: string;
  remove: string;
  clearAll: string;
  recentTitle: string;
  recentDesc: (n: number) => string;
  clearHistory: string;
  cleared: string;
  backupTitle: string;
  backupDesc: string;
  exportBtn: string;
  importBtn: string;
  importConfirm: (n: number) => string;
  importDone: (n: number) => string;
  importBad: string;
  dataTitle: string;
  dataDesc: (size: string) => string;
  dataExtra: (size: string) => string;
  details: string;
  hideDetails: string;
  prefsLabel: string;
  otherLabel: string;
  deleteItem: string;
  privacyLink: string;
  eraseTitle: string;
  eraseDesc: string;
  eraseBtn: string;
  sure: string;
  yesErase: string;
  yesRestore: string;
  cancel: string;
  supportTitle: string;
  supportDesc: string;
  star: string;
  report: string;
  units: [string, string, string];
};

const hy: S = {
  title: "Կարգավորումներ",
  intro: "Այստեղ ամեն ինչ պահվում է միայն այս բրաուզերում։ Ոչինչ չի համաժամեցվում և ոչ մի տեղ չի ուղարկվում։",
  groupLook: "Տեսք",
  groupTools: "Ձեր գործիքները",
  groupData: "Ձեր տվյալները",
  groupAbout: "Նախագիծը",
  themeDesc: "«Ըստ սարքի» տարբերակը հետևում է ձեր հեռախոսի կամ համակարգչի կարգավորմանը և ինքն է փոխվում։",
  languageDesc: "Կայքի և բոլոր գործիքների լեզուն։",
  sidebarTitle: "Կողային վահանակ",
  sidebarDesc: "Ընտրյալները, վերջին գործիքներն ու բաժինները՝ էջի կողքին։ Այն կարող եք թաքցնել նաև վերևի կոճակով։",
  shown: "Ցուցադրված",
  hidden: "Թաքցված",
  soundTitle: "Ձայներ",
  soundDesc: "Կարճ ձայներ կոճակները սեղմելիս։ Լռելյայն անջատված են։",
  on: "Միացված",
  off: "Անջատված",
  favDesc: "Աստղանշված գործիքները՝ գլխավոր էջի վերևում և կողային վահանակում։",
  remove: "Հեռացնել",
  clearAll: "Մաքրել բոլորը",
  recentTitle: "Վերջերս օգտագործված գործիքներ",
  recentDesc: (n) => `Պահված է ${n} գործիք։ Դրանք երևում են գլխավոր էջում և կողային վահանակում։`,
  clearHistory: "Մաքրել պատմությունը",
  cleared: "Մաքրվեց։",
  backupTitle: "Պահուստային պատճեն",
  backupDesc: "Պահեք ձեր բոլոր տվյալները (ընտրյալներ, մարզումներ, նշումներ, կարգավորումներ) մեկ ֆայլում և վերականգնեք դրանք այլ բրաուզերում։",
  exportBtn: "Ներբեռնել պատճենը",
  importBtn: "Վերականգնել ֆայլից",
  importConfirm: (n) => `Ֆայլում կա ${n} գրառում։ Դրանք կփոխարինեն նույն տվյալները այս բրաուզերում։`,
  importDone: (n) => `Վերականգնվեց ${n} գրառում։`,
  importBad: "Այս ֆայլը այս կայքի պահուստային պատճեն չէ։",
  dataTitle: "Տեղական տվյալներ",
  dataDesc: (size) => `Այս կայքն այս բրաուզերում պահում է ${size}։`,
  dataExtra: (size) => `Ներբեռնված մոդելներն ու քեշը՝ ևս ${size}։`,
  details: "Մանրամասն",
  hideDetails: "Թաքցնել",
  prefsLabel: "Կարգավորումներ",
  otherLabel: "Այլ",
  deleteItem: "Ջնջել",
  privacyLink: "Ինչպես ենք վարվում տվյալների հետ",
  eraseTitle: "Ջնջել ամեն ինչ",
  eraseDesc: "Ջնջում է այս կայքի բոլոր տվյալներն այս բրաուզերում, ներառյալ ներբեռնված մոդելները։ Հետ բերել հնարավոր չէ, եթե պահուստային պատճեն չունեք։",
  eraseBtn: "Ջնջել բոլոր տվյալները",
  sure: "Համոզվա՞ծ եք։",
  yesErase: "Այո, ջնջել",
  yesRestore: "Այո, վերականգնել",
  cancel: "Չեղարկել",
  supportTitle: "Աջակցել նախագծին",
  supportDesc: "Գործիքներն անվճար են, առանց հաշիվների և բաց կոդով։ Եթե օգտակար են, աստղ դրեք GitHub-ում կամ հայտնեք սխալի մասին։",
  star: "Աստղ GitHub-ում",
  report: "Հայտնել սխալի մասին",
  units: ["բայթ", "ԿԲ", "ՄԲ"],
};

const armglish: S = {
  ...hy,
  title: "Settings",
  groupTools: "Ձեր tool-երը",
  sidebarTitle: "Sidebar",
  backupTitle: "Backup",
  exportBtn: "Download backup",
  importBtn: "Restore ֆայլից",
  star: "Star GitHub-ում",
  report: "Report bug",
};

const en: S = {
  title: "Settings",
  intro: "Everything here is stored only in this browser. Nothing is synced or sent anywhere.",
  groupLook: "Appearance",
  groupTools: "Your tools",
  groupData: "Your data",
  groupAbout: "Project",
  themeDesc: "Device follows your phone or computer setting and switches by itself.",
  languageDesc: "The language of the site and every tool.",
  sidebarTitle: "Sidebar",
  sidebarDesc: "Favorites, recent tools and sections beside the page. You can also hide it with the button in the header.",
  shown: "Shown",
  hidden: "Hidden",
  soundTitle: "Sounds",
  soundDesc: "Short sounds when you press buttons. Off by default.",
  on: "On",
  off: "Off",
  favDesc: "Starred tools, shown at the top of the home page and in the sidebar.",
  remove: "Remove",
  clearAll: "Clear all",
  recentTitle: "Recently used tools",
  recentDesc: (n) => `${n} ${n === 1 ? "tool" : "tools"} saved. They show on the home page and in the sidebar.`,
  clearHistory: "Clear history",
  cleared: "Cleared.",
  backupTitle: "Backup",
  backupDesc: "Save all your data (favorites, workouts, notes, settings) to one file and restore it in another browser.",
  exportBtn: "Download backup",
  importBtn: "Restore from file",
  importConfirm: (n) => `The file has ${n} items. They will replace the same data in this browser.`,
  importDone: (n) => `Restored ${n} items.`,
  importBad: "This file isn't a backup from this site.",
  dataTitle: "Local data",
  dataDesc: (size) => `This site stores ${size} in this browser.`,
  dataExtra: (size) => `Downloaded models and cache: ${size} more.`,
  details: "Details",
  hideDetails: "Hide",
  prefsLabel: "Settings",
  otherLabel: "Other",
  deleteItem: "Delete",
  privacyLink: "How your data is handled",
  eraseTitle: "Erase everything",
  eraseDesc: "Deletes all of this site's data in this browser, including downloaded models. It can't be undone unless you have a backup.",
  eraseBtn: "Erase all data",
  sure: "Are you sure?",
  yesErase: "Yes, erase",
  yesRestore: "Yes, restore",
  cancel: "Cancel",
  supportTitle: "Support the project",
  supportDesc: "Gortsiqner is free, with no accounts, and open source. If it helps you, star it on GitHub or report a bug.",
  star: "Star on GitHub",
  report: "Report a bug",
  units: ["B", "KB", "MB"],
};

const ru: S = {
  title: "Настройки",
  intro: "Всё здесь хранится только в этом браузере. Ничего не синхронизируется и никуда не отправляется.",
  groupLook: "Внешний вид",
  groupTools: "Ваши инструменты",
  groupData: "Ваши данные",
  groupAbout: "Проект",
  themeDesc: "«Как на устройстве» следует настройке телефона или компьютера и переключается сама.",
  languageDesc: "Язык сайта и всех инструментов.",
  sidebarTitle: "Боковая панель",
  sidebarDesc: "Избранное, недавние инструменты и разделы рядом со страницей. Скрыть её можно и кнопкой в шапке.",
  shown: "Показана",
  hidden: "Скрыта",
  soundTitle: "Звуки",
  soundDesc: "Короткие звуки при нажатии кнопок. По умолчанию выключены.",
  on: "Вкл.",
  off: "Выкл.",
  favDesc: "Инструменты со звёздочкой: вверху главной страницы и в боковой панели.",
  remove: "Убрать",
  clearAll: "Очистить все",
  recentTitle: "Недавно использованные инструменты",
  recentDesc: (n) => `Сохранено инструментов: ${n}. Они показываются на главной странице и в боковой панели.`,
  clearHistory: "Очистить историю",
  cleared: "Очищено.",
  backupTitle: "Резервная копия",
  backupDesc: "Сохраните все данные (избранное, тренировки, заметки, настройки) в один файл и восстановите их в другом браузере.",
  exportBtn: "Скачать копию",
  importBtn: "Восстановить из файла",
  importConfirm: (n) => `В файле записей: ${n}. Они заменят такие же данные в этом браузере.`,
  importDone: (n) => `Восстановлено записей: ${n}.`,
  importBad: "Этот файл не является резервной копией этого сайта.",
  dataTitle: "Локальные данные",
  dataDesc: (size) => `Сайт хранит в этом браузере ${size}.`,
  dataExtra: (size) => `Скачанные модели и кэш: ещё ${size}.`,
  details: "Подробнее",
  hideDetails: "Скрыть",
  prefsLabel: "Настройки",
  otherLabel: "Другое",
  deleteItem: "Удалить",
  privacyLink: "Как мы обращаемся с данными",
  eraseTitle: "Стереть всё",
  eraseDesc: "Удаляет все данные сайта в этом браузере, включая скачанные модели. Отменить нельзя, если нет резервной копии.",
  eraseBtn: "Стереть все данные",
  sure: "Вы уверены?",
  yesErase: "Да, стереть",
  yesRestore: "Да, восстановить",
  cancel: "Отмена",
  supportTitle: "Поддержать проект",
  supportDesc: "Сайт бесплатный, без аккаунтов и с открытым кодом. Если он полезен, поставьте звезду на GitHub или сообщите об ошибке.",
  star: "Звезда на GitHub",
  report: "Сообщить об ошибке",
  units: ["Б", "КБ", "МБ"],
};

const DICTS: Record<string, S> = { hy, "hy-x-armglish": armglish, en, ru };

export function useSettingsStrings(): S {
  return DICTS[useLocale()] ?? en;
}

export function formatBytes(n: number, units: [string, string, string], locale = "en"): string {
  const num = (v: number) =>
    new Intl.NumberFormat(locale.startsWith("hy") ? "hy-AM" : locale, {
      maximumFractionDigits: 1,
    }).format(v);
  if (n < 1024) return `${num(n)} ${units[0]}`;
  if (n < 1024 * 1024) return `${num(n / 1024)} ${units[1]}`;
  return `${num(n / 1024 / 1024)} ${units[2]}`;
}
