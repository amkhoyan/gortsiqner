/** Copy for the Feedback page and its admin view (hy, Armglish, en, ru). */

import { useLocale } from "next-intl";

type S = {
  title: string;
  intro: string;
  notice: string;
  noticeGithub: string;
  kindLabel: string;
  kinds: { bug: string; idea: string; other: string };
  toolLabel: string;
  toolNone: string;
  messageLabel: string;
  messageHint: string;
  contactLabel: string;
  contactHint: string;
  send: string;
  sendGithub: string;
  sending: string;
  thanksTitle: string;
  thanksBody: string;
  another: string;
  errTooShort: string;
  errRate: string;
  errCaptcha: string;
  errGeneric: string;
  optional: string;
};

const hy: S = {
  title: "Կարծիք",
  intro: "Գտե՞լ եք սխալ, թե՞ գաղափար ունեք նոր գործիքի համար։ Գրեք մեզ, ամեն նամակ կարդում ենք։",
  notice:
    "Սա կայքի միակ մասն է, որ տվյալներ է ուղարկում։ Բոլոր գործիքներն աշխատում են ձեր բրաուզերում, իսկ այստեղ գրածը պահվում է մեր սերվերում, որպեսզի կարողանանք կարդալ այն։ IP հասցեն չենք պահում։",
  noticeGithub:
    "Այս տարբերակում ձևը բացում է GitHub-ի նոր խնդիր՝ արդեն լրացված։ Ուղարկելուց առաջ կտեսնեք ամբողջ տեքստը։",
  kindLabel: "Ինչի՞ մասին է",
  kinds: { bug: "Սխալ", idea: "Գաղափար", other: "Այլ" },
  toolLabel: "Գործիք",
  toolNone: "Ամբողջ կայքը",
  messageLabel: "Հաղորդագրություն",
  messageHint: "Ինչ էիք անում, ինչ սպասում էիք և ինչ եղավ։",
  contactLabel: "Էլ․ փոստ կամ Telegram",
  contactHint: "Միայն եթե ուզում եք, որ պատասխանենք։",
  send: "Ուղարկել",
  sendGithub: "Բացել GitHub-ում",
  sending: "Ուղարկվում է…",
  thanksTitle: "Շնորհակալություն",
  thanksBody: "Ձեր հաղորդագրությունը ստացվեց։",
  another: "Գրել ևս մեկը",
  errTooShort: "Գրեք մի քանի բառ։",
  errRate: "Չափազանց շատ հաղորդագրություններ։ Փորձեք մեկ ժամից։",
  errCaptcha: "Ստուգումը չանցավ։ Թարմացրեք էջը և փորձեք նորից։",
  errGeneric: "Չհաջողվեց ուղարկել։ Փորձեք նորից։",
  optional: "ըստ ցանկության",
};

const armglish: S = {
  ...hy,
  title: "Feedback",
  intro: "Bug եք գտել, թե՞ idea ունեք նոր tool-ի համար։ Գրեք մեզ, ամեն message կարդում ենք։",
  notice:
    "Սա site-ի միակ մասն է, որ data է ուղարկում։ Բոլոր tool-երն աշխատում են ձեր browser-ում, իսկ այստեղ գրածը save է լինում մեր server-ում, որ կարդանք։ IP address-ը չենք պահում։",
  noticeGithub: "Այս version-ում form-ը բացում է GitHub-ի նոր issue՝ արդեն լրացված։",
  kinds: { bug: "Bug", idea: "Idea", other: "Այլ" },
  toolLabel: "Tool",
  toolNone: "Ամբողջ site-ը",
  messageLabel: "Message",
  contactLabel: "Email կամ Telegram",
  send: "Send",
  sendGithub: "Բացել GitHub-ում",
  thanksTitle: "Thanks",
  thanksBody: "Ձեր message-ը ստացվեց։",
  another: "Գրել ևս մեկը",
  optional: "optional",
};

const en: S = {
  title: "Feedback",
  intro: "Found a bug or have an idea for a new tool? Write to us, we read every message.",
  notice:
    "This is the only part of the site that sends data. Every tool runs in your browser; what you write here is stored on our server so we can read it. We don't store your IP address.",
  noticeGithub:
    "In this version the form opens a new, prefilled GitHub issue. You'll see the full text before anything is sent.",
  kindLabel: "What is it about",
  kinds: { bug: "Bug", idea: "Idea", other: "Other" },
  toolLabel: "Tool",
  toolNone: "The whole site",
  messageLabel: "Message",
  messageHint: "What you were doing, what you expected and what happened.",
  contactLabel: "Email or Telegram",
  contactHint: "Only if you'd like a reply.",
  send: "Send",
  sendGithub: "Open on GitHub",
  sending: "Sending…",
  thanksTitle: "Thank you",
  thanksBody: "Your message has been received.",
  another: "Write another",
  errTooShort: "Please write a few words.",
  errRate: "Too many messages. Please try again in an hour.",
  errCaptcha: "The check failed. Reload the page and try again.",
  errGeneric: "Couldn't send. Please try again.",
  optional: "optional",
};

const ru: S = {
  title: "Обратная связь",
  intro: "Нашли ошибку или есть идея нового инструмента? Напишите нам, мы читаем каждое сообщение.",
  notice:
    "Это единственная часть сайта, которая отправляет данные. Все инструменты работают в вашем браузере, а то, что вы пишете здесь, хранится на нашем сервере, чтобы мы могли это прочитать. IP-адрес мы не храним.",
  noticeGithub:
    "В этой версии форма открывает новый заполненный issue на GitHub. Перед отправкой вы увидите весь текст.",
  kindLabel: "О чём сообщение",
  kinds: { bug: "Ошибка", idea: "Идея", other: "Другое" },
  toolLabel: "Инструмент",
  toolNone: "Весь сайт",
  messageLabel: "Сообщение",
  messageHint: "Что вы делали, что ожидали и что произошло.",
  contactLabel: "Email или Telegram",
  contactHint: "Только если хотите получить ответ.",
  send: "Отправить",
  sendGithub: "Открыть на GitHub",
  sending: "Отправка…",
  thanksTitle: "Спасибо",
  thanksBody: "Ваше сообщение получено.",
  another: "Написать ещё",
  errTooShort: "Напишите хотя бы несколько слов.",
  errRate: "Слишком много сообщений. Попробуйте через час.",
  errCaptcha: "Проверка не пройдена. Обновите страницу и попробуйте снова.",
  errGeneric: "Не удалось отправить. Попробуйте ещё раз.",
  optional: "необязательно",
};

const DICTS: Record<string, S> = { hy, "hy-x-armglish": armglish, en, ru };

export function useFeedbackStrings(): S {
  return DICTS[useLocale()] ?? en;
}
