// Cities offered by the World Time tool. Names are given in English, Russian
// and Armenian (the site's main languages); other locales fall back to the
// translated `Tools.WorldClock.cities.*` messages where they exist, else
// English. Country names come from Intl.DisplayNames, so they need no data.
//
// The first 26 ids match the original World Clock list so saved selections and
// existing translations keep working.

export interface City {
  id: string;
  tz: string;
  /** ISO 3166-1 alpha-2 country code, used for the flag and country name. */
  cc: string;
  en: string;
  ru: string;
  hy: string;
}

export const CITIES: City[] = [
  { id: "new-york", tz: "America/New_York", cc: "US", en: "New York", ru: "Нью-Йорк", hy: "Նյու Յորք" },
  { id: "london", tz: "Europe/London", cc: "GB", en: "London", ru: "Лондон", hy: "Լոնդոն" },
  { id: "paris", tz: "Europe/Paris", cc: "FR", en: "Paris", ru: "Париж", hy: "Փարիզ" },
  { id: "dubai", tz: "Asia/Dubai", cc: "AE", en: "Dubai", ru: "Дубай", hy: "Դուբայ" },
  { id: "tokyo", tz: "Asia/Tokyo", cc: "JP", en: "Tokyo", ru: "Токио", hy: "Տոկիո" },
  { id: "sydney", tz: "Australia/Sydney", cc: "AU", en: "Sydney", ru: "Сидней", hy: "Սիդնեյ" },
  { id: "los-angeles", tz: "America/Los_Angeles", cc: "US", en: "Los Angeles", ru: "Лос-Анджелес", hy: "Լոս Անջելես" },
  { id: "chicago", tz: "America/Chicago", cc: "US", en: "Chicago", ru: "Чикаго", hy: "Չիկագո" },
  { id: "toronto", tz: "America/Toronto", cc: "CA", en: "Toronto", ru: "Торонто", hy: "Տորոնտո" },
  { id: "singapore", tz: "Asia/Singapore", cc: "SG", en: "Singapore", ru: "Сингапур", hy: "Սինգապուր" },
  { id: "hong-kong", tz: "Asia/Hong_Kong", cc: "HK", en: "Hong Kong", ru: "Гонконг", hy: "Հոնկոնգ" },
  { id: "berlin", tz: "Europe/Berlin", cc: "DE", en: "Berlin", ru: "Берлин", hy: "Բեռլին" },
  { id: "madrid", tz: "Europe/Madrid", cc: "ES", en: "Madrid", ru: "Мадрид", hy: "Մադրիդ" },
  { id: "moscow", tz: "Europe/Moscow", cc: "RU", en: "Moscow", ru: "Москва", hy: "Մոսկվա" },
  { id: "istanbul", tz: "Europe/Istanbul", cc: "TR", en: "Istanbul", ru: "Стамбул", hy: "Ստամբուլ" },
  { id: "cairo", tz: "Africa/Cairo", cc: "EG", en: "Cairo", ru: "Каир", hy: "Կահիրե" },
  { id: "johannesburg", tz: "Africa/Johannesburg", cc: "ZA", en: "Johannesburg", ru: "Йоханнесбург", hy: "Յոհանեսբուրգ" },
  { id: "mumbai", tz: "Asia/Kolkata", cc: "IN", en: "Mumbai", ru: "Мумбаи", hy: "Մումբայ" },
  { id: "bangkok", tz: "Asia/Bangkok", cc: "TH", en: "Bangkok", ru: "Бангкок", hy: "Բանգկոկ" },
  { id: "seoul", tz: "Asia/Seoul", cc: "KR", en: "Seoul", ru: "Сеул", hy: "Սեուլ" },
  { id: "shanghai", tz: "Asia/Shanghai", cc: "CN", en: "Shanghai", ru: "Шанхай", hy: "Շանհայ" },
  { id: "auckland", tz: "Pacific/Auckland", cc: "NZ", en: "Auckland", ru: "Окленд", hy: "Օքլենդ" },
  { id: "sao-paulo", tz: "America/Sao_Paulo", cc: "BR", en: "São Paulo", ru: "Сан-Паулу", hy: "Սան Պաուլու" },
  { id: "mexico-city", tz: "America/Mexico_City", cc: "MX", en: "Mexico City", ru: "Мехико", hy: "Մեխիկո" },
  { id: "riyadh", tz: "Asia/Riyadh", cc: "SA", en: "Riyadh", ru: "Эр-Рияд", hy: "Էր Ռիադ" },
  { id: "karachi", tz: "Asia/Karachi", cc: "PK", en: "Karachi", ru: "Карачи", hy: "Կարաչի" },
  // Added with World Time: Armenia, the diaspora and other common picks.
  { id: "yerevan", tz: "Asia/Yerevan", cc: "AM", en: "Yerevan", ru: "Ереван", hy: "Երևան" },
  { id: "tbilisi", tz: "Asia/Tbilisi", cc: "GE", en: "Tbilisi", ru: "Тбилиси", hy: "Թբիլիսի" },
  { id: "tehran", tz: "Asia/Tehran", cc: "IR", en: "Tehran", ru: "Тегеран", hy: "Թեհրան" },
  { id: "beirut", tz: "Asia/Beirut", cc: "LB", en: "Beirut", ru: "Бейрут", hy: "Բեյրութ" },
  { id: "damascus", tz: "Asia/Damascus", cc: "SY", en: "Damascus", ru: "Дамаск", hy: "Դամասկոս" },
  { id: "jerusalem", tz: "Asia/Jerusalem", cc: "IL", en: "Jerusalem", ru: "Иерусалим", hy: "Երուսաղեմ" },
  { id: "athens", tz: "Europe/Athens", cc: "GR", en: "Athens", ru: "Афины", hy: "Աթենք" },
  { id: "kyiv", tz: "Europe/Kyiv", cc: "UA", en: "Kyiv", ru: "Киев", hy: "Կիև" },
  { id: "minsk", tz: "Europe/Minsk", cc: "BY", en: "Minsk", ru: "Минск", hy: "Մինսկ" },
  { id: "saint-petersburg", tz: "Europe/Moscow", cc: "RU", en: "Saint Petersburg", ru: "Санкт-Петербург", hy: "Սանկտ Պետերբուրգ" },
  { id: "krasnodar", tz: "Europe/Moscow", cc: "RU", en: "Krasnodar", ru: "Краснодар", hy: "Կրասնոդար" },
  { id: "sochi", tz: "Europe/Moscow", cc: "RU", en: "Sochi", ru: "Сочи", hy: "Սոչի" },
  { id: "samara", tz: "Europe/Samara", cc: "RU", en: "Samara", ru: "Самара", hy: "Սամարա" },
  { id: "yekaterinburg", tz: "Asia/Yekaterinburg", cc: "RU", en: "Yekaterinburg", ru: "Екатеринбург", hy: "Եկատերինբուրգ" },
  { id: "novosibirsk", tz: "Asia/Novosibirsk", cc: "RU", en: "Novosibirsk", ru: "Новосибирск", hy: "Նովոսիբիրսկ" },
  { id: "vladivostok", tz: "Asia/Vladivostok", cc: "RU", en: "Vladivostok", ru: "Владивосток", hy: "Վլադիվոստոկ" },
  { id: "almaty", tz: "Asia/Almaty", cc: "KZ", en: "Almaty", ru: "Алматы", hy: "Ալմաթի" },
  { id: "tashkent", tz: "Asia/Tashkent", cc: "UZ", en: "Tashkent", ru: "Ташкент", hy: "Տաշքենդ" },
  { id: "rome", tz: "Europe/Rome", cc: "IT", en: "Rome", ru: "Рим", hy: "Հռոմ" },
  { id: "milan", tz: "Europe/Rome", cc: "IT", en: "Milan", ru: "Милан", hy: "Միլան" },
  { id: "marseille", tz: "Europe/Paris", cc: "FR", en: "Marseille", ru: "Марсель", hy: "Մարսել" },
  { id: "lyon", tz: "Europe/Paris", cc: "FR", en: "Lyon", ru: "Лион", hy: "Լիոն" },
  { id: "brussels", tz: "Europe/Brussels", cc: "BE", en: "Brussels", ru: "Брюссель", hy: "Բրյուսել" },
  { id: "amsterdam", tz: "Europe/Amsterdam", cc: "NL", en: "Amsterdam", ru: "Амстердам", hy: "Ամստերդամ" },
  { id: "vienna", tz: "Europe/Vienna", cc: "AT", en: "Vienna", ru: "Вена", hy: "Վիեննա" },
  { id: "zurich", tz: "Europe/Zurich", cc: "CH", en: "Zurich", ru: "Цюрих", hy: "Ցյուրիխ" },
  { id: "geneva", tz: "Europe/Zurich", cc: "CH", en: "Geneva", ru: "Женева", hy: "Ժնև" },
  { id: "prague", tz: "Europe/Prague", cc: "CZ", en: "Prague", ru: "Прага", hy: "Պրահա" },
  { id: "warsaw", tz: "Europe/Warsaw", cc: "PL", en: "Warsaw", ru: "Варшава", hy: "Վարշավա" },
  { id: "budapest", tz: "Europe/Budapest", cc: "HU", en: "Budapest", ru: "Будапешт", hy: "Բուդապեշտ" },
  { id: "bucharest", tz: "Europe/Bucharest", cc: "RO", en: "Bucharest", ru: "Бухарест", hy: "Բուխարեստ" },
  { id: "sofia", tz: "Europe/Sofia", cc: "BG", en: "Sofia", ru: "София", hy: "Սոֆիա" },
  { id: "stockholm", tz: "Europe/Stockholm", cc: "SE", en: "Stockholm", ru: "Стокгольм", hy: "Ստոկհոլմ" },
  { id: "oslo", tz: "Europe/Oslo", cc: "NO", en: "Oslo", ru: "Осло", hy: "Օսլո" },
  { id: "copenhagen", tz: "Europe/Copenhagen", cc: "DK", en: "Copenhagen", ru: "Копенгаген", hy: "Կոպենհագեն" },
  { id: "helsinki", tz: "Europe/Helsinki", cc: "FI", en: "Helsinki", ru: "Хельсинки", hy: "Հելսինկի" },
  { id: "dublin", tz: "Europe/Dublin", cc: "IE", en: "Dublin", ru: "Дублин", hy: "Դուբլին" },
  { id: "lisbon", tz: "Europe/Lisbon", cc: "PT", en: "Lisbon", ru: "Лиссабон", hy: "Լիսաբոն" },
  { id: "barcelona", tz: "Europe/Madrid", cc: "ES", en: "Barcelona", ru: "Барселона", hy: "Բարսելոնա" },
  { id: "glendale", tz: "America/Los_Angeles", cc: "US", en: "Glendale", ru: "Глендейл", hy: "Գլենդել" },
  { id: "san-francisco", tz: "America/Los_Angeles", cc: "US", en: "San Francisco", ru: "Сан-Франциско", hy: "Սան Ֆրանցիսկո" },
  { id: "seattle", tz: "America/Los_Angeles", cc: "US", en: "Seattle", ru: "Сиэтл", hy: "Սիեթլ" },
  { id: "las-vegas", tz: "America/Los_Angeles", cc: "US", en: "Las Vegas", ru: "Лас-Вегас", hy: "Լաս Վեգաս" },
  { id: "denver", tz: "America/Denver", cc: "US", en: "Denver", ru: "Денвер", hy: "Դենվեր" },
  { id: "phoenix", tz: "America/Phoenix", cc: "US", en: "Phoenix", ru: "Финикс", hy: "Ֆինիքս" },
  { id: "dallas", tz: "America/Chicago", cc: "US", en: "Dallas", ru: "Даллас", hy: "Դալաս" },
  { id: "boston", tz: "America/New_York", cc: "US", en: "Boston", ru: "Бостон", hy: "Բոստոն" },
  { id: "washington", tz: "America/New_York", cc: "US", en: "Washington", ru: "Вашингтон", hy: "Վաշինգտոն" },
  { id: "miami", tz: "America/New_York", cc: "US", en: "Miami", ru: "Майами", hy: "Մայամի" },
  { id: "montreal", tz: "America/Toronto", cc: "CA", en: "Montreal", ru: "Монреаль", hy: "Մոնրեալ" },
  { id: "vancouver", tz: "America/Vancouver", cc: "CA", en: "Vancouver", ru: "Ванкувер", hy: "Վանկուվեր" },
  { id: "honolulu", tz: "Pacific/Honolulu", cc: "US", en: "Honolulu", ru: "Гонолулу", hy: "Հոնոլուլու" },
  { id: "anchorage", tz: "America/Anchorage", cc: "US", en: "Anchorage", ru: "Анкоридж", hy: "Անքորիջ" },
  { id: "buenos-aires", tz: "America/Argentina/Buenos_Aires", cc: "AR", en: "Buenos Aires", ru: "Буэнос-Айрес", hy: "Բուենոս Այրես" },
  { id: "montevideo", tz: "America/Montevideo", cc: "UY", en: "Montevideo", ru: "Монтевидео", hy: "Մոնտեվիդեո" },
  { id: "santiago", tz: "America/Santiago", cc: "CL", en: "Santiago", ru: "Сантьяго", hy: "Սանտյագո" },
  { id: "bogota", tz: "America/Bogota", cc: "CO", en: "Bogotá", ru: "Богота", hy: "Բոգոտա" },
  { id: "lima", tz: "America/Lima", cc: "PE", en: "Lima", ru: "Лима", hy: "Լիմա" },
  { id: "doha", tz: "Asia/Qatar", cc: "QA", en: "Doha", ru: "Доха", hy: "Դոհա" },
  { id: "baghdad", tz: "Asia/Baghdad", cc: "IQ", en: "Baghdad", ru: "Багдад", hy: "Բաղդադ" },
  { id: "delhi", tz: "Asia/Kolkata", cc: "IN", en: "New Delhi", ru: "Нью-Дели", hy: "Նյու Դելի" },
  { id: "kathmandu", tz: "Asia/Kathmandu", cc: "NP", en: "Kathmandu", ru: "Катманду", hy: "Կատմանդու" },
  { id: "jakarta", tz: "Asia/Jakarta", cc: "ID", en: "Jakarta", ru: "Джакарта", hy: "Ջակարտա" },
  { id: "manila", tz: "Asia/Manila", cc: "PH", en: "Manila", ru: "Манила", hy: "Մանիլա" },
  { id: "beijing", tz: "Asia/Shanghai", cc: "CN", en: "Beijing", ru: "Пекин", hy: "Պեկին" },
  { id: "taipei", tz: "Asia/Taipei", cc: "TW", en: "Taipei", ru: "Тайбэй", hy: "Թայբեյ" },
  { id: "melbourne", tz: "Australia/Melbourne", cc: "AU", en: "Melbourne", ru: "Мельбурн", hy: "Մելբուռն" },
  { id: "perth", tz: "Australia/Perth", cc: "AU", en: "Perth", ru: "Перт", hy: "Պերթ" },
  { id: "lagos", tz: "Africa/Lagos", cc: "NG", en: "Lagos", ru: "Лагос", hy: "Լագոս" },
  { id: "nairobi", tz: "Africa/Nairobi", cc: "KE", en: "Nairobi", ru: "Найроби", hy: "Նայրոբի" },
  { id: "casablanca", tz: "Africa/Casablanca", cc: "MA", en: "Casablanca", ru: "Касабланка", hy: "Կասաբլանկա" },
];

export const CITY_BY_ID: Record<string, City> = Object.fromEntries(CITIES.map((c) => [c.id, c]));

/** Shown on first visit, after the visitor's own zone. */
export const DEFAULT_CITY_IDS = ["yerevan", "moscow", "paris", "new-york", "los-angeles"];
