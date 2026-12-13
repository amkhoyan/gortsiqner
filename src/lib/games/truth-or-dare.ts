/**
 * Truth or Dare cards in hy / en / ru, two levels: "light" (fine for any
 * family table) and "fun" (bolder, for friends; still nothing adult).
 * Each language has the same cards in the same order.
 */

import type { CardLang } from "./party-words";

export type Level = "light" | "fun";
export type CardKind = "truth" | "dare";

type Deck = Record<Level, Record<CardKind, readonly string[]>>;

export const STORAGE_KEY = "bt_games_truth_dare";

export const DECKS: Record<CardLang, Deck> = {
  en: {
    light: {
      truth: [
        "What is your favorite food?",
        "What was the last thing you searched for on your phone?",
        "Which superpower would you choose?",
        "What is the funniest thing that happened to you this year?",
        "Who in this room would last longest on a desert island?",
        "Which song do you secretly love?",
        "What is your most embarrassing nickname?",
        "If you could live in any city, which would you pick?",
        "Which habit would you like to quit?",
        "What is the strangest dream you remember?",
        "Which cartoon character are you most like?",
        "How did you earn your first money?",
        "What is the worst gift you have ever received?",
        "Who was your first celebrity crush?",
        "What do you do when nobody is watching?",
        "What was the last lie you told?",
        "Which app do you spend the most time in?",
        "What is one food you would never eat again?",
        "What is the bravest thing you have done?",
        "If you could swap lives with someone here for a day, who would it be?",
      ],
      dare: [
        "Do an impression of someone in the room until they guess who it is.",
        "Speak only in questions until your next turn.",
        "Sing the chorus of a song the group picks.",
        "Dance for 30 seconds without music.",
        "Tell a joke. If nobody laughs, tell another one.",
        "Report on this room for one minute like a news anchor.",
        "Do 10 squats.",
        "Draw the player on your left with your eyes closed.",
        "Say the alphabet backwards as far as you can.",
        "Let the group give you a new name until the end of the game.",
        "Imitate an animal chosen by the player on your right.",
        "Balance a spoon on your nose for 10 seconds.",
        "Speak with an accent the group picks for two rounds.",
        "Show the emoji you used most recently and explain why.",
        "Make up a short poem about the player on your left.",
        "Try to lick your elbow.",
        "Walk across the room like a model on a runway.",
        "Say a tongue twister three times fast.",
        "Hold a plank for 30 seconds.",
        "Pretend to be a waiter and take everyone's order.",
      ],
    },
    fun: {
      truth: [
        "What is the most childish thing you still do?",
        "What is something about you that most people here don't know?",
        "Have you ever pretended to be sick to skip something?",
        "What is the most embarrassing thing in your search history?",
        "Have you ever sent a message to the wrong person?",
        "Who here would you call first in an emergency?",
        "What is your most irrational fear?",
        "What is the worst date you have been on?",
        "Have you ever given away a present you received as a gift?",
        "What is your secret talent?",
        "Have you ever laughed at a completely wrong moment?",
        "Which friend do you text the most?",
        "What is the pettiest thing you have done?",
        "What would you do with a million dollars?",
        "What is the most trouble you got into as a kid?",
        "What is a rumor you once believed?",
        "If you could keep only three apps, which would they be?",
        "What is the worst haircut you have had?",
        "What is one thing you would change about yourself?",
        "Who in this room do you think is the best cook?",
      ],
      dare: [
        "Let the player on your right write a word on your hand.",
        "Call a friend and sing them happy birthday, even if it isn't their birthday.",
        "Eat a spoonful of something from the kitchen that the group picks.",
        "Hold an ice cube in your hand for one minute.",
        "Talk without closing your lips for one minute.",
        "Do a runway walk wearing something the group picks.",
        "Let someone style your hair however they want.",
        "Text the fifth contact in your phone: \"Did you see that?\"",
        "Speak in rhymes until your next turn.",
        "Act out your morning routine as an interpretive dance.",
        "Wear your socks on your hands until your next turn.",
        "Eat a slice of lemon without making a face.",
        "Act out a famous movie scene while the others guess it.",
        "Sing like an opera star for 20 seconds.",
        "Swap one piece of clothing with the player on your left.",
        "Make everyone laugh within 30 seconds.",
        "Say something nice about every player.",
        "Keep a straight face for one minute while everyone tries to make you laugh.",
        "Do 15 jumping jacks while counting in another language.",
        "Narrate everything you do in the third person until your next turn.",
      ],
    },
  },
  hy: {
    light: {
      truth: [
        "Ո՞րն է քո սիրած ուտելիքը։",
        "Վերջին անգամ ի՞նչ ես փնտրել հեռախոսով։",
        "Ո՞ր գերուժը կընտրեիր։",
        "Ո՞րն է այս տարվա քո ամենածիծաղելի պատմությունը։",
        "Այս սենյակից ո՞վ ամենաերկար կդիմանար անմարդաբնակ կղզում։",
        "Ո՞ր երգն ես գաղտնի սիրում։",
        "Ո՞րն է քո ամենաամոթալի մականունը։",
        "Եթե կարողանայիր ապրել ցանկացած քաղաքում, ո՞րը կընտրեիր։",
        "Ո՞ր սովորությունից կուզեիր ազատվել։",
        "Ո՞րն է քո հիշած ամենատարօրինակ երազը։",
        "Ո՞ր մուլտհերոսին ես ամենաշատը նման։",
        "Ինչպե՞ս ես վաստակել քո առաջին փողը։",
        "Ո՞րն է քո ստացած ամենավատ նվերը։",
        "Ո՞ր հայտնի մարդն էր քո առաջին սերը։",
        "Ի՞նչ ես անում, երբ ոչ ոք քեզ չի տեսնում։",
        "Ո՞րն էր քո վերջին սուտը։",
        "Ո՞ր հավելվածում ես ամենաշատ ժամանակ անցկացնում։",
        "Ո՞ր ուտելիքը այլևս երբեք չէիր ուտի։",
        "Ո՞րն է քո արած ամենահամարձակ բանը։",
        "Եթե մեկ օրով կարողանայիր կյանքով փոխվել այստեղ որևէ մեկի հետ, ո՞վ կլիներ նա։",
      ],
      dare: [
        "Ընդօրինակիր սենյակում որևէ մեկին, մինչև նա կգուշակի, թե ով է։",
        "Մինչև քո հաջորդ հերթը խոսիր միայն հարցերով։",
        "Երգիր այն երգի կրկներգը, որը կընտրի խումբը։",
        "Պարիր 30 վայրկյան առանց երաժշտության։",
        "Անեկդոտ պատմիր։ Եթե ոչ ոք չծիծաղի, պատմիր ևս մեկը։",
        "Մեկ րոպե հաղորդավարի պես լուրեր պատմիր այս սենյակի մասին։",
        "Կատարիր 10 կքանիստ։",
        "Փակ աչքերով նկարիր ձախ կողմում նստած խաղացողին։",
        "Ասա այբուբենը հակառակ կարգով, որքան կարող ես։",
        "Թող խումբը քեզ նոր անուն տա մինչև խաղի ավարտը։",
        "Ընդօրինակիր այն կենդանուն, որը կընտրի աջ կողմում նստած խաղացողը։",
        "10 վայրկյան գդալը պահիր քթիդ վրա։",
        "Երկու հերթ խոսիր այն առոգանությամբ, որը կընտրի խումբը։",
        "Ցույց տուր քո վերջին օգտագործած էմոջին և բացատրիր՝ ինչու։",
        "Կարճ բանաստեղծություն հորինիր ձախ կողմում նստած խաղացողի մասին։",
        "Փորձիր լիզել արմունկդ։",
        "Սենյակով անցիր պոդիումի մոդելի պես։",
        "Երեք անգամ արագ ասա մի լեզվակոտրուկ։",
        "30 վայրկյան պահիր պլանկը։",
        "Ձևացրու, թե մատուցող ես, և բոլորից պատվեր ընդունիր։",
      ],
    },
    fun: {
      truth: [
        "Ո՞րն է ամենամանկական բանը, որ դեռ անում ես։",
        "Ի՞նչ գիտես քո մասին, որ այստեղ գրեթե ոչ ոք չգիտի։",
        "Երբևէ ձևացրե՞լ ես, թե հիվանդ ես, որ ինչ-որ տեղ չգնաս։",
        "Ո՞րն է քո որոնումների պատմության ամենաամոթալի բանը։",
        "Երբևէ նամակ ուղարկե՞լ ես սխալ մարդու։",
        "Այստեղից ո՞ւմ կզանգեիր առաջինը դժվար պահին։",
        "Ո՞րն է քո ամենաանհիմն վախը։",
        "Ո՞րն է քո ամենաանհաջող ժամադրությունը։",
        "Երբևէ ստացած նվերը ուրիշի նվիրե՞լ ես։",
        "Ո՞րն է քո գաղտնի տաղանդը։",
        "Երբևէ ծիծաղե՞լ ես բոլորովին ոչ տեղին պահի։",
        "Ո՞ր ընկերոջդ ես ամենաշատը գրում։",
        "Ո՞րն է քո արած ամենամանր վրեժը։",
        "Ի՞նչ կանեիր մեկ միլիոն դոլարով։",
        "Մանկության ո՞ր չարաճճիության համար ես ամենաշատը պատժվել։",
        "Ո՞ր բամբասանքին ես մի ժամանակ հավատացել։",
        "Եթե կարողանայիր պահել միայն երեք հավելված, որո՞նք կլինեին։",
        "Ո՞րն է քո ամենավատ սանրվածքը։",
        "Ի՞նչ կփոխեիր քո մեջ։",
        "Քո կարծիքով այստեղ ո՞վ է ամենալավ խոհարարը։",
      ],
      dare: [
        "Թող աջ կողմում նստած խաղացողը ձեռքիդ վրա մի բառ գրի։",
        "Զանգիր ընկերոջդ և երգիր «Ծնունդդ շնորհավոր», թեկուզ այսօր նրա ծննդյան օրը չէ։",
        "Կերիր մեկ գդալ խոհանոցից այն բանից, որը կընտրի խումբը։",
        "Մեկ րոպե սառույցի կտոր պահիր ձեռքիդ մեջ։",
        "Մեկ րոպե խոսիր՝ առանց շրթունքները փակելու։",
        "Պոդիումով քայլիր այն հագուստով, որը կընտրի խումբը։",
        "Թող որևէ մեկը քեզ սանրի այնպես, ինչպես ուզում է։",
        "Գրիր հեռախոսիդ հինգերորդ կոնտակտին «Տեսա՞ր դա» բառերը։",
        "Մինչև քո հաջորդ հերթը խոսիր հանգերով։",
        "Պարով ներկայացրու քո առավոտը։",
        "Մինչև հաջորդ հերթդ գուլպաներդ հագիր ձեռքերիդ։",
        "Կերիր կիտրոնի մի կտոր՝ առանց դեմքդ ծամածռելու։",
        "Ներկայացրու հայտնի ֆիլմի մի տեսարան, իսկ մյուսները թող գուշակեն։",
        "20 վայրկյան երգիր օպերային երգչի պես։",
        "Հագուստի մի իրով փոխվիր ձախ կողմում նստած խաղացողի հետ։",
        "30 վայրկյանում ծիծաղեցրու բոլորին։",
        "Յուրաքանչյուր խաղացողի մասին մի լավ բան ասա։",
        "Մեկ րոպե լուրջ դեմք պահիր, մինչ բոլորը փորձում են քեզ ծիծաղեցնել։",
        "Կատարիր 15 ցատկ՝ հաշվելով մեկ այլ լեզվով։",
        "Մինչև հաջորդ հերթդ ամեն արածդ նկարագրիր երրորդ դեմքով։",
      ],
    },
  },
  ru: {
    light: {
      truth: [
        "Какая твоя любимая еда?",
        "Что ты последний раз искал в телефоне?",
        "Какую суперсилу ты бы выбрал?",
        "Какая самая смешная история случилась с тобой в этом году?",
        "Кто из присутствующих дольше всех продержался бы на необитаемом острове?",
        "Какую песню ты тайно любишь?",
        "Какое у тебя самое неловкое прозвище?",
        "Если бы ты мог жить в любом городе, какой бы ты выбрал?",
        "От какой привычки ты хотел бы избавиться?",
        "Какой самый странный сон ты помнишь?",
        "На какого мультяшного героя ты больше всего похож?",
        "Как ты заработал свои первые деньги?",
        "Какой самый неудачный подарок ты получал?",
        "Кто из знаменитостей был твоей первой любовью?",
        "Чем ты занимаешься, когда тебя никто не видит?",
        "Какой была твоя последняя ложь?",
        "В каком приложении ты проводишь больше всего времени?",
        "Какую еду ты больше никогда не стал бы есть?",
        "Какой самый смелый поступок ты совершал?",
        "Если бы ты мог на день поменяться жизнью с кем-то из присутствующих, кто бы это был?",
      ],
      dare: [
        "Изображай кого-то из присутствующих, пока он не догадается, кто это.",
        "До своего следующего хода говори только вопросами.",
        "Спой припев песни, которую выберет компания.",
        "Танцуй 30 секунд без музыки.",
        "Расскажи анекдот. Если никто не засмеётся, расскажи ещё один.",
        "Минуту веди новости об этой комнате, как ведущий.",
        "Сделай 10 приседаний.",
        "С закрытыми глазами нарисуй игрока слева от тебя.",
        "Назови алфавит задом наперёд, сколько сможешь.",
        "Пусть компания даст тебе новое имя до конца игры.",
        "Изобрази животное, которое выберет игрок справа.",
        "Удержи ложку на носу 10 секунд.",
        "Два круга говори с акцентом, который выберет компания.",
        "Покажи последний эмодзи, который ты отправлял, и объясни почему.",
        "Сочини короткое стихотворение об игроке слева.",
        "Попробуй лизнуть свой локоть.",
        "Пройдись по комнате, как модель по подиуму.",
        "Трижды быстро произнеси скороговорку.",
        "Простой в планке 30 секунд.",
        "Притворись официантом и прими заказ у всех.",
      ],
    },
    fun: {
      truth: [
        "Что самое детское ты до сих пор делаешь?",
        "Что о тебе почти никто из присутствующих не знает?",
        "Ты когда-нибудь притворялся больным, чтобы куда-то не идти?",
        "Что самое неловкое в твоей истории поиска?",
        "Ты когда-нибудь отправлял сообщение не тому человеку?",
        "Кому из присутствующих ты позвонил бы первым в трудную минуту?",
        "Какой твой самый нелепый страх?",
        "Какое у тебя было самое неудачное свидание?",
        "Ты когда-нибудь передаривал подарки?",
        "Какой у тебя тайный талант?",
        "Ты когда-нибудь смеялся в совершенно неподходящий момент?",
        "Кому из друзей ты пишешь чаще всего?",
        "Какую самую мелкую месть ты совершал?",
        "Что бы ты сделал с миллионом долларов?",
        "За какую детскую шалость тебе больше всего влетело?",
        "В какой слух ты когда-то верил?",
        "Если бы можно было оставить только три приложения, какие бы ты выбрал?",
        "Какая у тебя была самая неудачная стрижка?",
        "Что бы ты изменил в себе?",
        "Кто здесь, по-твоему, готовит лучше всех?",
      ],
      dare: [
        "Пусть игрок справа напишет слово у тебя на руке.",
        "Позвони другу и спой ему «С днём рождения», даже если сегодня не его день рождения.",
        "Съешь ложку того, что компания выберет на кухне.",
        "Подержи кубик льда в руке одну минуту.",
        "Говори минуту, не смыкая губ.",
        "Пройдись по подиуму в том, что выберет компания.",
        "Позволь кому-нибудь причесать тебя как угодно.",
        "Напиши пятому контакту в телефоне: «Ты это видел?»",
        "До своего следующего хода говори в рифму.",
        "Покажи своё утро в виде танца.",
        "До следующего хода носи носки на руках.",
        "Съешь дольку лимона и не поморщись.",
        "Изобрази сцену из известного фильма, а остальные пусть угадают.",
        "Пой 20 секунд, как оперная звезда.",
        "Поменяйся одной вещью одежды с игроком слева.",
        "Рассмеши всех за 30 секунд.",
        "Скажи что-нибудь приятное каждому игроку.",
        "Минуту сохраняй серьёзное лицо, пока все пытаются тебя рассмешить.",
        "Сделай 15 прыжков, считая на другом языке.",
        "До следующего хода описывай всё, что делаешь, в третьем лице.",
      ],
    },
  },
};

export interface CustomCard {
  id: string;
  kind: CardKind;
  text: string;
}

export interface TodData {
  players: string[];
  custom: CustomCard[];
  level: Level;
  lang: CardLang | null;
}

export function loadData(): TodData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const d = raw ? JSON.parse(raw) : null;
    if (d && typeof d === "object") {
      return {
        players: Array.isArray(d.players) ? d.players : [],
        custom: Array.isArray(d.custom) ? d.custom : [],
        level: d.level === "fun" ? "fun" : "light",
        lang: d.lang === "hy" || d.lang === "en" || d.lang === "ru" ? d.lang : null,
      };
    }
  } catch {
    /* ignore */
  }
  return { players: [], custom: [], level: "light", lang: null };
}

export function saveData(d: TodData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    /* ignore */
  }
}

/**
 * Draw a card without repeats until the pile runs out. `used` holds the
 * indexes already drawn for this pile; it is reset when everything is used.
 */
export function drawIndex(size: number, used: Set<number>, rnd: () => number = Math.random): number {
  if (size <= 0) return -1;
  if (used.size >= size) used.clear();
  const free: number[] = [];
  for (let i = 0; i < size; i++) if (!used.has(i)) free.push(i);
  const pick = free[Math.floor(rnd() * free.length)];
  used.add(pick);
  return pick;
}
