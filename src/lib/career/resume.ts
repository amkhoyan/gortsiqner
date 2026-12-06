/**
 * Resume Builder data model. Everything lives in localStorage under
 * STORAGE_KEY; nothing is sent anywhere. The PDF renderer (resume-pdf.ts)
 * and the editor (components/ResumeBuilder.tsx) both read this shape.
 */

export const STORAGE_KEY = "bt_career_resume";

export const TEMPLATES = ["classic", "modern", "minimal"] as const;
export type TemplateId = (typeof TEMPLATES)[number];

/** Language of the headings printed on the resume itself (not the UI). */
export const RESUME_LANGS = ["hy", "en", "ru"] as const;
export type ResumeLang = (typeof RESUME_LANGS)[number];

export const ACCENTS = ["#1f4e79", "#0f766e", "#9a3412", "#6d28d9", "#be123c", "#334155"] as const;

export interface Basics {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  summary: string;
  /** JPEG data URL, already downscaled. Empty when there is no photo. */
  photo: string;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  start: string;
  end: string;
  current: boolean;
  description: string;
}

export interface EducationItem {
  id: string;
  degree: string;
  school: string;
  location: string;
  start: string;
  end: string;
  description: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  link: string;
  description: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  level: string;
}

export interface Resume {
  version: 1;
  template: TemplateId;
  accent: string;
  lang: ResumeLang;
  basics: Basics;
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  /** One skill per entry. */
  skills: string[];
  languages: LanguageItem[];
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function emptyResume(lang: ResumeLang = "hy"): Resume {
  return {
    version: 1,
    template: "classic",
    accent: ACCENTS[0],
    lang,
    basics: { name: "", title: "", email: "", phone: "", location: "", website: "", summary: "", photo: "" },
    experience: [],
    education: [],
    projects: [],
    skills: [],
    languages: [],
  };
}

export function newExperience(): ExperienceItem {
  return { id: uid(), role: "", company: "", location: "", start: "", end: "", current: false, description: "" };
}
export function newEducation(): EducationItem {
  return { id: uid(), degree: "", school: "", location: "", start: "", end: "", description: "" };
}
export function newProject(): ProjectItem {
  return { id: uid(), name: "", link: "", description: "" };
}
export function newLanguage(): LanguageItem {
  return { id: uid(), name: "", level: "" };
}

/** Headings and fixed words printed on the resume, per resume language. */
export interface ResumeLabels {
  summary: string;
  experience: string;
  education: string;
  projects: string;
  skills: string;
  languages: string;
  contact: string;
  present: string;
}

export const RESUME_LABELS: Record<ResumeLang, ResumeLabels> = {
  hy: {
    summary: "Ամփոփում",
    experience: "Աշխատանքային փորձ",
    education: "Կրթություն",
    projects: "Նախագծեր",
    skills: "Հմտություններ",
    languages: "Լեզուներ",
    contact: "Կոնտակտներ",
    present: "մինչ օրս",
  },
  en: {
    summary: "Summary",
    experience: "Experience",
    education: "Education",
    projects: "Projects",
    skills: "Skills",
    languages: "Languages",
    contact: "Contact",
    present: "Present",
  },
  ru: {
    summary: "О себе",
    experience: "Опыт работы",
    education: "Образование",
    projects: "Проекты",
    skills: "Навыки",
    languages: "Языки",
    contact: "Контакты",
    present: "по настоящее время",
  },
};

export function dateRange(start: string, end: string, current: boolean, present: string): string {
  const s = start.trim();
  const e = current ? present : end.trim();
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

/**
 * Splits a description into paragraphs and bullet points. A line that starts
 * with "-", "*" or "•" is a bullet; other lines are plain text.
 */
export function descriptionBlocks(text: string): { bullet: boolean; text: string }[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = l.match(/^[-*•]\s*(.*)$/);
      return m ? { bullet: true, text: m[1] } : { bullet: false, text: l };
    })
    .filter((b) => b.text.length > 0);
}

export function contactItems(b: Basics): string[] {
  return [b.email, b.phone, b.location, b.website].map((s) => s.trim()).filter(Boolean);
}

function str(v: unknown, max = 4000): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}
function arr(v: unknown): Record<string, unknown>[] {
  return Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];
}

/** Accepts anything (a saved value or an imported backup) and returns a valid Resume, or null. */
export function parseResume(raw: unknown): Resume | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const src = (o.resume && typeof o.resume === "object" ? o.resume : o) as Record<string, unknown>;
  if (!src.basics || typeof src.basics !== "object") return null;
  const b = src.basics as Record<string, unknown>;
  const lang = RESUME_LANGS.includes(src.lang as ResumeLang) ? (src.lang as ResumeLang) : "hy";
  const photo = str(b.photo, 400_000);
  return {
    version: 1,
    template: TEMPLATES.includes(src.template as TemplateId) ? (src.template as TemplateId) : "classic",
    accent: typeof src.accent === "string" && /^#[0-9a-f]{6}$/i.test(src.accent) ? src.accent : ACCENTS[0],
    lang,
    basics: {
      name: str(b.name, 200),
      title: str(b.title, 200),
      email: str(b.email, 200),
      phone: str(b.phone, 100),
      location: str(b.location, 200),
      website: str(b.website, 300),
      summary: str(b.summary),
      photo: photo.startsWith("data:image/") ? photo : "",
    },
    experience: arr(src.experience).map((e) => ({
      id: str(e.id, 40) || uid(),
      role: str(e.role, 200),
      company: str(e.company, 200),
      location: str(e.location, 200),
      start: str(e.start, 40),
      end: str(e.end, 40),
      current: e.current === true,
      description: str(e.description),
    })),
    education: arr(src.education).map((e) => ({
      id: str(e.id, 40) || uid(),
      degree: str(e.degree, 200),
      school: str(e.school, 200),
      location: str(e.location, 200),
      start: str(e.start, 40),
      end: str(e.end, 40),
      description: str(e.description),
    })),
    projects: arr(src.projects).map((p) => ({
      id: str(p.id, 40) || uid(),
      name: str(p.name, 200),
      link: str(p.link, 300),
      description: str(p.description),
    })),
    skills: Array.isArray(src.skills) ? src.skills.map((s) => str(s, 100).trim()).filter(Boolean).slice(0, 100) : [],
    languages: arr(src.languages).map((l) => ({
      id: str(l.id, 40) || uid(),
      name: str(l.name, 100),
      level: str(l.level, 100),
    })),
  };
}

export function loadResume(): Resume | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseResume(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveResume(r: Resume): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(r));
    return true;
  } catch {
    return false;
  }
}

export function backupJson(r: Resume): string {
  return JSON.stringify({ app: "gortsiqner", tool: "resume-builder", version: 1, resume: r }, null, 2);
}

/** A file name like "Anna-Petrosyan-resume.pdf"; Armenian and Cyrillic letters are kept. */
export function fileBaseName(r: Resume): string {
  const n = r.basics.name.trim().replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "-");
  const word = r.lang === "hy" ? "ռեզյումե" : r.lang === "ru" ? "резюме" : "resume";
  return n ? `${n}-${word}` : word;
}

/** Example content so the preview isn't empty on first visit. */
export function sampleResume(lang: ResumeLang): Resume {
  const r = emptyResume(lang);
  if (lang === "hy") {
    r.basics = {
      name: "Աննա Պետրոսյան",
      title: "Ֆրոնթենդ ծրագրավորող",
      email: "anna@example.com",
      phone: "+374 91 000000",
      location: "Երևան, Հայաստան",
      website: "github.com/anna",
      summary:
        "Հինգ տարվա փորձ ունեցող ծրագրավորող, որը ստեղծում է արագ և մատչելի վեբ հավելվածներ։ Սիրում եմ պարզ ինտերֆեյսներ և մաքուր կոդ։",
      photo: "",
    };
    r.experience = [
      {
        id: uid(),
        role: "Ավագ ֆրոնթենդ ծրագրավորող",
        company: "Արև Տեք",
        location: "Երևան",
        start: "2022",
        end: "",
        current: true,
        description: "- Վերակառուցեցի վճարման էջը, բեռնման ժամանակը կրճատվեց 40%-ով\n- Ղեկավարում եմ երեք ծրագրավորողից բաղկացած թիմ",
      },
      {
        id: uid(),
        role: "Ֆրոնթենդ ծրագրավորող",
        company: "Լուսաբաց",
        location: "Գյումրի",
        start: "2019",
        end: "2022",
        current: false,
        description: "- Ստեղծեցի ներքին վահանակ React-ով և TypeScript-ով",
      },
    ];
    r.education = [
      {
        id: uid(),
        degree: "Ինֆորմատիկայի բակալավր",
        school: "Երևանի պետական համալսարան",
        location: "Երևան",
        start: "2015",
        end: "2019",
        description: "",
      },
    ];
    r.skills = ["TypeScript", "React", "Next.js", "CSS", "Figma", "Git"];
    r.languages = [
      { id: uid(), name: "Հայերեն", level: "Մայրենի" },
      { id: uid(), name: "Անգլերեն", level: "Ազատ" },
      { id: uid(), name: "Ռուսերեն", level: "Լավ" },
    ];
    return r;
  }
  if (lang === "ru") {
    r.basics = {
      name: "Анна Петросян",
      title: "Фронтенд-разработчик",
      email: "anna@example.com",
      phone: "+374 91 000000",
      location: "Ереван, Армения",
      website: "github.com/anna",
      summary:
        "Разработчик с пятилетним опытом, создаю быстрые и доступные веб-приложения. Люблю простые интерфейсы и чистый код.",
      photo: "",
    };
    r.experience = [
      {
        id: uid(),
        role: "Старший фронтенд-разработчик",
        company: "Arev Tech",
        location: "Ереван",
        start: "2022",
        end: "",
        current: true,
        description: "- Переписала страницу оплаты, время загрузки сократилось на 40%\n- Руковожу командой из трёх разработчиков",
      },
      {
        id: uid(),
        role: "Фронтенд-разработчик",
        company: "Lusabats",
        location: "Гюмри",
        start: "2019",
        end: "2022",
        current: false,
        description: "- Создала внутреннюю панель на React и TypeScript",
      },
    ];
    r.education = [
      {
        id: uid(),
        degree: "Бакалавр информатики",
        school: "Ереванский государственный университет",
        location: "Ереван",
        start: "2015",
        end: "2019",
        description: "",
      },
    ];
    r.skills = ["TypeScript", "React", "Next.js", "CSS", "Figma", "Git"];
    r.languages = [
      { id: uid(), name: "Армянский", level: "Родной" },
      { id: uid(), name: "Английский", level: "Свободно" },
      { id: uid(), name: "Русский", level: "Хорошо" },
    ];
    return r;
  }
  r.basics = {
    name: "Anna Petrosyan",
    title: "Frontend Developer",
    email: "anna@example.com",
    phone: "+374 91 000000",
    location: "Yerevan, Armenia",
    website: "github.com/anna",
    summary: "Developer with five years of experience building fast, accessible web apps. I like simple interfaces and clean code.",
    photo: "",
  };
  r.experience = [
    {
      id: uid(),
      role: "Senior Frontend Developer",
      company: "Arev Tech",
      location: "Yerevan",
      start: "2022",
      end: "",
      current: true,
      description: "- Rebuilt the checkout page and cut load time by 40%\n- Lead a team of three developers",
    },
    {
      id: uid(),
      role: "Frontend Developer",
      company: "Lusabats",
      location: "Gyumri",
      start: "2019",
      end: "2022",
      current: false,
      description: "- Built an internal dashboard with React and TypeScript",
    },
  ];
  r.education = [
    {
      id: uid(),
      degree: "BSc in Computer Science",
      school: "Yerevan State University",
      location: "Yerevan",
      start: "2015",
      end: "2019",
      description: "",
    },
  ];
  r.skills = ["TypeScript", "React", "Next.js", "CSS", "Figma", "Git"];
  r.languages = [
    { id: uid(), name: "Armenian", level: "Native" },
    { id: uid(), name: "English", level: "Fluent" },
    { id: uid(), name: "Russian", level: "Good" },
  ];
  return r;
}
