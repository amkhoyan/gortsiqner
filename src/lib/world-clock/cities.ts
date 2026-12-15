/**
 * Cities offered by the World Clock, each mapped to its IANA time zone.
 * Names are kept here (en / hy / ru) rather than in messages so the list can
 * grow without touching 20 locale files; other locales show the English name.
 * Country names come from Intl.DisplayNames, so they follow the UI language.
 *
 * Row: [id, IANA zone, ISO country code, English, Armenian, Russian]
 */
export interface City {
  id: string;
  tz: string;
  cc: string;
  names: { en: string; hy: string; ru: string };
}

type Row = [string, string, string, string, string, string];

const ROWS: Row[] = [
  // Armenia and neighbours
  ["yerevan", "Asia/Yerevan", "AM", "Yerevan", "Երևան", "Ереван"],
  ["gyumri", "Asia/Yerevan", "AM", "Gyumri", "Գյումրի", "Гюмри"],
  ["vanadzor", "Asia/Yerevan", "AM", "Vanadzor", "Վանաձոր", "Ванадзор"],
  ["tbilisi", "Asia/Tbilisi", "GE", "Tbilisi", "Թբիլիսի", "Тбилиси"],
  ["baku", "Asia/Baku", "AZ", "Baku", "Բաքու", "Баку"],
  ["tehran", "Asia/Tehran", "IR", "Tehran", "Թեհրան", "Тегеран"],
  ["istanbul", "Europe/Istanbul", "TR", "Istanbul", "Ստամբուլ", "Стамбул"],
  ["ankara", "Europe/Istanbul", "TR", "Ankara", "Անկարա", "Анкара"],
  // Middle East
  ["beirut", "Asia/Beirut", "LB", "Beirut", "Բեյրութ", "Бейрут"],
  ["damascus", "Asia/Damascus", "SY", "Damascus", "Դամասկոս", "Дамаск"],
  ["aleppo", "Asia/Damascus", "SY", "Aleppo", "Հալեպ", "Алеппо"],
  ["jerusalem", "Asia/Jerusalem", "IL", "Jerusalem", "Երուսաղեմ", "Иерусалим"],
  ["tel-aviv", "Asia/Jerusalem", "IL", "Tel Aviv", "Թել Ավիվ", "Тель-Авив"],
  ["amman", "Asia/Amman", "JO", "Amman", "Ամման", "Амман"],
  ["baghdad", "Asia/Baghdad", "IQ", "Baghdad", "Բաղդադ", "Багдад"],
  ["kuwait", "Asia/Kuwait", "KW", "Kuwait City", "Էլ Քուվեյթ", "Эль-Кувейт"],
  ["riyadh", "Asia/Riyadh", "SA", "Riyadh", "Էր Ռիադ", "Эр-Рияд"],
  ["doha", "Asia/Qatar", "QA", "Doha", "Դոհա", "Доха"],
  ["dubai", "Asia/Dubai", "AE", "Dubai", "Դուբայ", "Дубай"],
  ["abu-dhabi", "Asia/Dubai", "AE", "Abu Dhabi", "Աբու Դաբի", "Абу-Даби"],
  ["cairo", "Africa/Cairo", "EG", "Cairo", "Կահիրե", "Каир"],
  // Russia and Central Asia
  ["moscow", "Europe/Moscow", "RU", "Moscow", "Մոսկվա", "Москва"],
  ["saint-petersburg", "Europe/Moscow", "RU", "Saint Petersburg", "Սանկտ Պետերբուրգ", "Санкт-Петербург"],
  ["krasnodar", "Europe/Moscow", "RU", "Krasnodar", "Կրասնոդար", "Краснодар"],
  ["sochi", "Europe/Moscow", "RU", "Sochi", "Սոչի", "Сочи"],
  ["rostov", "Europe/Moscow", "RU", "Rostov-on-Don", "Դոնի Ռոստով", "Ростов-на-Дону"],
  ["kaliningrad", "Europe/Kaliningrad", "RU", "Kaliningrad", "Կալինինգրադ", "Калининград"],
  ["samara", "Europe/Samara", "RU", "Samara", "Սամարա", "Самара"],
  ["yekaterinburg", "Asia/Yekaterinburg", "RU", "Yekaterinburg", "Եկատերինբուրգ", "Екатеринбург"],
  ["novosibirsk", "Asia/Novosibirsk", "RU", "Novosibirsk", "Նովոսիբիրսկ", "Новосибирск"],
  ["krasnoyarsk", "Asia/Krasnoyarsk", "RU", "Krasnoyarsk", "Կրասնոյարսկ", "Красноярск"],
  ["irkutsk", "Asia/Irkutsk", "RU", "Irkutsk", "Իրկուտսկ", "Иркутск"],
  ["vladivostok", "Asia/Vladivostok", "RU", "Vladivostok", "Վլադիվոստոկ", "Владивосток"],
  ["minsk", "Europe/Minsk", "BY", "Minsk", "Մինսկ", "Минск"],
  ["kyiv", "Europe/Kyiv", "UA", "Kyiv", "Կիև", "Киев"],
  ["kharkiv", "Europe/Kyiv", "UA", "Kharkiv", "Խարկով", "Харьков"],
  ["odesa", "Europe/Kyiv", "UA", "Odesa", "Օդեսա", "Одесса"],
  ["chisinau", "Europe/Chisinau", "MD", "Chișinău", "Քիշնև", "Кишинёв"],
  ["almaty", "Asia/Almaty", "KZ", "Almaty", "Ալմաթի", "Алматы"],
  ["astana", "Asia/Almaty", "KZ", "Astana", "Աստանա", "Астана"],
  ["tashkent", "Asia/Tashkent", "UZ", "Tashkent", "Տաշքենդ", "Ташкент"],
  ["bishkek", "Asia/Bishkek", "KG", "Bishkek", "Բիշքեկ", "Бишкек"],
  // Europe
  ["london", "Europe/London", "GB", "London", "Լոնդոն", "Лондон"],
  ["dublin", "Europe/Dublin", "IE", "Dublin", "Դուբլին", "Дублин"],
  ["lisbon", "Europe/Lisbon", "PT", "Lisbon", "Լիսաբոն", "Лиссабон"],
  ["madrid", "Europe/Madrid", "ES", "Madrid", "Մադրիդ", "Мадрид"],
  ["barcelona", "Europe/Madrid", "ES", "Barcelona", "Բարսելոնա", "Барселона"],
  ["paris", "Europe/Paris", "FR", "Paris", "Փարիզ", "Париж"],
  ["marseille", "Europe/Paris", "FR", "Marseille", "Մարսել", "Марсель"],
  ["lyon", "Europe/Paris", "FR", "Lyon", "Լիոն", "Лион"],
  ["brussels", "Europe/Brussels", "BE", "Brussels", "Բրյուսել", "Брюссель"],
  ["amsterdam", "Europe/Amsterdam", "NL", "Amsterdam", "Ամստերդամ", "Амстердам"],
  ["berlin", "Europe/Berlin", "DE", "Berlin", "Բեռլին", "Берлин"],
  ["munich", "Europe/Berlin", "DE", "Munich", "Մյունխեն", "Мюнхен"],
  ["frankfurt", "Europe/Berlin", "DE", "Frankfurt", "Ֆրանկֆուրտ", "Франкфурт"],
  ["zurich", "Europe/Zurich", "CH", "Zurich", "Ցյուրիխ", "Цюрих"],
  ["geneva", "Europe/Zurich", "CH", "Geneva", "Ժնև", "Женева"],
  ["vienna", "Europe/Vienna", "AT", "Vienna", "Վիեննա", "Вена"],
  ["prague", "Europe/Prague", "CZ", "Prague", "Պրահա", "Прага"],
  ["warsaw", "Europe/Warsaw", "PL", "Warsaw", "Վարշավա", "Варшава"],
  ["rome", "Europe/Rome", "IT", "Rome", "Հռոմ", "Рим"],
  ["milan", "Europe/Rome", "IT", "Milan", "Միլան", "Милан"],
  ["venice", "Europe/Rome", "IT", "Venice", "Վենետիկ", "Венеция"],
  ["athens", "Europe/Athens", "GR", "Athens", "Աթենք", "Афины"],
  ["nicosia", "Asia/Nicosia", "CY", "Nicosia", "Նիկոսիա", "Никосия"],
  ["sofia", "Europe/Sofia", "BG", "Sofia", "Սոֆիա", "София"],
  ["bucharest", "Europe/Bucharest", "RO", "Bucharest", "Բուխարեստ", "Бухарест"],
  ["budapest", "Europe/Budapest", "HU", "Budapest", "Բուդապեշտ", "Будапешт"],
  ["belgrade", "Europe/Belgrade", "RS", "Belgrade", "Բելգրադ", "Белград"],
  ["stockholm", "Europe/Stockholm", "SE", "Stockholm", "Ստոկհոլմ", "Стокгольм"],
  ["oslo", "Europe/Oslo", "NO", "Oslo", "Օսլո", "Осло"],
  ["copenhagen", "Europe/Copenhagen", "DK", "Copenhagen", "Կոպենհագեն", "Копенгаген"],
  ["helsinki", "Europe/Helsinki", "FI", "Helsinki", "Հելսինկի", "Хельсинки"],
  ["riga", "Europe/Riga", "LV", "Riga", "Ռիգա", "Рига"],
  ["vilnius", "Europe/Vilnius", "LT", "Vilnius", "Վիլնյուս", "Вильнюс"],
  ["tallinn", "Europe/Tallinn", "EE", "Tallinn", "Տալլին", "Таллин"],
  // Americas
  ["new-york", "America/New_York", "US", "New York", "Նյու Յորք", "Нью-Йорк"],
  ["boston", "America/New_York", "US", "Boston", "Բոստոն", "Бостон"],
  ["washington", "America/New_York", "US", "Washington, D.C.", "Վաշինգտոն", "Вашингтон"],
  ["miami", "America/New_York", "US", "Miami", "Մայամի", "Майами"],
  ["chicago", "America/Chicago", "US", "Chicago", "Չիկագո", "Чикаго"],
  ["dallas", "America/Chicago", "US", "Dallas", "Դալաս", "Даллас"],
  ["houston", "America/Chicago", "US", "Houston", "Հյուստոն", "Хьюстон"],
  ["denver", "America/Denver", "US", "Denver", "Դենվեր", "Денвер"],
  ["phoenix", "America/Phoenix", "US", "Phoenix", "Ֆինիքս", "Финикс"],
  ["los-angeles", "America/Los_Angeles", "US", "Los Angeles", "Լոս Անջելես", "Лос-Анджелес"],
  ["glendale", "America/Los_Angeles", "US", "Glendale", "Գլենդել", "Глендейл"],
  ["san-francisco", "America/Los_Angeles", "US", "San Francisco", "Սան Ֆրանցիսկո", "Сан-Франциско"],
  ["fresno", "America/Los_Angeles", "US", "Fresno", "Ֆրեզնո", "Фресно"],
  ["las-vegas", "America/Los_Angeles", "US", "Las Vegas", "Լաս Վեգաս", "Лас-Вегас"],
  ["seattle", "America/Los_Angeles", "US", "Seattle", "Սիեթլ", "Сиэтл"],
  ["anchorage", "America/Anchorage", "US", "Anchorage", "Անքորիջ", "Анкоридж"],
  ["honolulu", "Pacific/Honolulu", "US", "Honolulu", "Հոնոլուլու", "Гонолулу"],
  ["toronto", "America/Toronto", "CA", "Toronto", "Տորոնտո", "Торонто"],
  ["montreal", "America/Toronto", "CA", "Montreal", "Մոնրեալ", "Монреаль"],
  ["vancouver", "America/Vancouver", "CA", "Vancouver", "Վանկուվեր", "Ванкувер"],
  ["mexico-city", "America/Mexico_City", "MX", "Mexico City", "Մեխիկո", "Мехико"],
  ["havana", "America/Havana", "CU", "Havana", "Հավանա", "Гавана"],
  ["bogota", "America/Bogota", "CO", "Bogotá", "Բոգոտա", "Богота"],
  ["caracas", "America/Caracas", "VE", "Caracas", "Կարակաս", "Каракас"],
  ["lima", "America/Lima", "PE", "Lima", "Լիմա", "Лима"],
  ["santiago", "America/Santiago", "CL", "Santiago", "Սանտյագո", "Сантьяго"],
  ["buenos-aires", "America/Argentina/Buenos_Aires", "AR", "Buenos Aires", "Բուենոս Այրես", "Буэнос-Айрес"],
  ["montevideo", "America/Montevideo", "UY", "Montevideo", "Մոնտեվիդեո", "Монтевидео"],
  ["sao-paulo", "America/Sao_Paulo", "BR", "São Paulo", "Սան Պաուլու", "Сан-Паулу"],
  ["rio", "America/Sao_Paulo", "BR", "Rio de Janeiro", "Ռիո դե Ժանեյրո", "Рио-де-Жанейро"],
  // Asia and Pacific
  ["karachi", "Asia/Karachi", "PK", "Karachi", "Կարաչի", "Карачи"],
  ["mumbai", "Asia/Kolkata", "IN", "Mumbai", "Մումբայ", "Мумбаи"],
  ["delhi", "Asia/Kolkata", "IN", "New Delhi", "Նյու Դելի", "Нью-Дели"],
  ["bengaluru", "Asia/Kolkata", "IN", "Bengaluru", "Բենգալուրու", "Бангалор"],
  ["kathmandu", "Asia/Kathmandu", "NP", "Kathmandu", "Կատմանդու", "Катманду"],
  ["dhaka", "Asia/Dhaka", "BD", "Dhaka", "Դաքքա", "Дакка"],
  ["bangkok", "Asia/Bangkok", "TH", "Bangkok", "Բանգկոկ", "Бангкок"],
  ["ho-chi-minh", "Asia/Ho_Chi_Minh", "VN", "Ho Chi Minh City", "Հոշիմին", "Хошимин"],
  ["jakarta", "Asia/Jakarta", "ID", "Jakarta", "Ջակարտա", "Джакарта"],
  ["kuala-lumpur", "Asia/Kuala_Lumpur", "MY", "Kuala Lumpur", "Կուալա Լումպուր", "Куала-Лумпур"],
  ["singapore", "Asia/Singapore", "SG", "Singapore", "Սինգապուր", "Сингапур"],
  ["manila", "Asia/Manila", "PH", "Manila", "Մանիլա", "Манила"],
  ["hong-kong", "Asia/Hong_Kong", "HK", "Hong Kong", "Հոնկոնգ", "Гонконг"],
  ["shanghai", "Asia/Shanghai", "CN", "Shanghai", "Շանհայ", "Шанхай"],
  ["beijing", "Asia/Shanghai", "CN", "Beijing", "Պեկին", "Пекин"],
  ["taipei", "Asia/Taipei", "TW", "Taipei", "Թայփեյ", "Тайбэй"],
  ["seoul", "Asia/Seoul", "KR", "Seoul", "Սեուլ", "Сеул"],
  ["tokyo", "Asia/Tokyo", "JP", "Tokyo", "Տոկիո", "Токио"],
  ["perth", "Australia/Perth", "AU", "Perth", "Պերթ", "Перт"],
  ["adelaide", "Australia/Adelaide", "AU", "Adelaide", "Ադելաիդա", "Аделаида"],
  ["brisbane", "Australia/Brisbane", "AU", "Brisbane", "Բրիսբեն", "Брисбен"],
  ["sydney", "Australia/Sydney", "AU", "Sydney", "Սիդնեյ", "Сидней"],
  ["melbourne", "Australia/Melbourne", "AU", "Melbourne", "Մելբուռն", "Мельбурн"],
  ["auckland", "Pacific/Auckland", "NZ", "Auckland", "Օքլենդ", "Окленд"],
  // Africa
  ["casablanca", "Africa/Casablanca", "MA", "Casablanca", "Կասաբլանկա", "Касабланка"],
  ["lagos", "Africa/Lagos", "NG", "Lagos", "Լագոս", "Лагос"],
  ["addis-ababa", "Africa/Addis_Ababa", "ET", "Addis Ababa", "Ադիս Աբեբա", "Аддис-Абеба"],
  ["nairobi", "Africa/Nairobi", "KE", "Nairobi", "Նայրոբի", "Найроби"],
  ["johannesburg", "Africa/Johannesburg", "ZA", "Johannesburg", "Յոհանեսբուրգ", "Йоханнесбург"],
  ["cape-town", "Africa/Johannesburg", "ZA", "Cape Town", "Քեյփթաուն", "Кейптаун"],
  // Reference
  ["utc", "UTC", "", "UTC", "UTC", "UTC"],
];

export const CITIES: City[] = ROWS.map(([id, tz, cc, en, hy, ru]) => ({ id, tz, cc, names: { en, hy, ru } }));

export const CITY_BY_ID: Record<string, City> = Object.fromEntries(CITIES.map((c) => [c.id, c]));

/** Shown on first visit. Yerevan first: the site is Armenian-first. */
export const DEFAULT_CITY_IDS = ["yerevan", "moscow", "london", "new-york", "los-angeles", "tokyo"];

/** Ids of picked IANA zones that are not in the city list: "tz:Europe/Andorra". */
export const ZONE_PREFIX = "tz:";
