"use client";

/**
 * Feedback page: kind (bug / idea / other), optional tool, message, optional
 * contact. The one form on the site that sends data, and it says so up front.
 *
 * With the backend (FEEDBACK_ENABLED, stage on Cloudflare Pages) it POSTs to
 * /api/feedback (functions/api/feedback.ts → D1). Without it (GitHub Pages,
 * dev) the same form opens a prefilled GitHub issue instead.
 *
 * Tool pages link here as /feedback?kind=bug&tool=<slug>.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { CheckIcon, GithubIcon, SendIcon, ShieldAlertIcon } from "lucide-react";
import { BASE_PATH, FEEDBACK_ENABLED, TURNSTILE_SITE_KEY } from "@/lib/build-target";
import { SOURCE_URL } from "@/lib/brand";
import { BY_SLUG, TOOL_INDEX } from "./catalog";
import { useFeedbackStrings } from "./feedback-strings";
import s from "./feedback.module.css";

type Kind = "bug" | "idea" | "other";
const KINDS: Kind[] = ["bug", "idea", "other"];

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string; callback: (t: string) => void }) => string;
      reset: (id?: string) => void;
    };
  }
}

function useTurnstile(enabled: boolean) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [token, setToken] = useState("");
  useEffect(() => {
    if (!enabled || !box.current) return;
    const el = box.current;
    const render = () => {
      if (window.turnstile && widget.current === null) {
        widget.current = window.turnstile.render(el, { sitekey: TURNSTILE_SITE_KEY, callback: setToken });
      }
    };
    if (window.turnstile) {
      render();
      return;
    }
    const sc = document.createElement("script");
    sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    sc.async = true;
    sc.onload = render;
    document.head.appendChild(sc);
  }, [enabled]);
  const reset = () => {
    setToken("");
    if (widget.current !== null) window.turnstile?.reset(widget.current);
  };
  return { box, token, reset };
}

export function FeedbackPage() {
  const t = useFeedbackStrings();
  const tc = useTranslations("ToolsConfig");
  const locale = useLocale();
  const pathname = usePathname();

  const [kind, setKind] = useState<Kind>("bug");
  const [tool, setTool] = useState("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const useCaptcha = FEEDBACK_ENABLED && !!TURNSTILE_SITE_KEY;
  const captcha = useTurnstile(useCaptcha);

  // Prefill from ?kind=&tool= (read on the client so the page stays static).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const k = q.get("kind");
    if (k && (KINDS as string[]).includes(k)) setKind(k as Kind);
    const slug = q.get("tool");
    if (slug && BY_SLUG.has(slug)) setTool(slug);
  }, []);

  const toolOptions = useMemo(
    () =>
      TOOL_INDEX.map((x) => ({ slug: x.slug, name: tc(`tools.${x.slug}.name` as never) as string })).sort((a, b) =>
        a.name.localeCompare(b.name, locale)
      ),
    [tc, locale]
  );

  const toolName = tool ? toolOptions.find((o) => o.slug === tool)?.name ?? tool : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (message.trim().length < 3) {
      setError(t.errTooShort);
      return;
    }

    if (!FEEDBACK_ENABLED) {
      const host = window.location.hostname;
      const env = host === "gortsiqner.xyz" || host === "www.gortsiqner.xyz" ? "prod" : "dev";
      const title = `[${env}] [${kind}] ${toolName || "site"}: ${message.trim().split("\n")[0].slice(0, 70)}`;
      const body = [message.trim(), "", tool ? `Tool: ${toolName} (/tools/${tool})` : "", contact ? `Contact: ${contact}` : "", `Environment: ${env} (${host})`]
        .filter(Boolean)
        .join("\n");
      const url = `${SOURCE_URL}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    setState("sending");
    try {
      const r = await fetch(`${BASE_PATH}/api/feedback`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind,
          tool: tool || null,
          message,
          contact: contact || null,
          page: tool ? `/tools/${tool}` : pathname,
          locale,
          website,
          turnstile: captcha.token,
        }),
      });
      if (r.ok) {
        setState("sent");
        return;
      }
      const data = (await r.json().catch(() => ({}))) as { error?: string };
      setError(
        data.error === "rate_limited" ? t.errRate : data.error === "captcha" ? t.errCaptcha : data.error === "invalid" ? t.errTooShort : t.errGeneric
      );
      captcha.reset();
    } catch {
      setError(t.errGeneric);
    }
    setState("idle");
  }

  if (state === "sent") {
    return (
      <div className={s.page}>
        <div className={s.thanks} role="status" data-testid="feedback-thanks">
          <span className={s.thanksIcon}>
            <CheckIcon size={26} aria-hidden />
          </span>
          <h1 className={s.h1}>{t.thanksTitle}</h1>
          <p className={s.intro}>{t.thanksBody}</p>
          <button
            type="button"
            className={s.btn}
            onClick={() => {
              setMessage("");
              setState("idle");
              captcha.reset();
            }}
          >
            {t.another}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <header className={s.top}>
        <h1 className={s.h1}>{t.title}</h1>
        <p className={s.intro}>{t.intro}</p>
      </header>

      <div className={s.notice} data-testid="feedback-notice">
        <ShieldAlertIcon size={20} aria-hidden className={s.noticeIcon} />
        <p>{FEEDBACK_ENABLED ? t.notice : t.noticeGithub}</p>
      </div>

      <form className={s.card} onSubmit={submit} noValidate>
        <fieldset className={s.field}>
          <legend className={s.label}>{t.kindLabel}</legend>
          <div className={s.seg} role="radiogroup">
            {KINDS.map((k) => (
              <label key={k} className={`${s.segBtn} ${kind === k ? s.segOn : ""}`}>
                <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} />
                {t.kinds[k]}
              </label>
            ))}
          </div>
        </fieldset>

        <div className={s.field}>
          <label className={s.label} htmlFor="fb-tool">
            {t.toolLabel} <span className={s.opt}>({t.optional})</span>
          </label>
          <select id="fb-tool" className={s.input} value={tool} onChange={(e) => setTool(e.target.value)}>
            <option value="">{t.toolNone}</option>
            {toolOptions.map((o) => (
              <option key={o.slug} value={o.slug}>
                {o.name}
              </option>
            ))}
          </select>
        </div>

        <div className={s.field}>
          <label className={s.label} htmlFor="fb-message">
            {t.messageLabel}
          </label>
          <textarea
            id="fb-message"
            className={`${s.input} ${s.textarea}`}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={4000}
            rows={6}
            required
            placeholder={t.messageHint}
          />
        </div>

        <div className={s.field}>
          <label className={s.label} htmlFor="fb-contact">
            {t.contactLabel} <span className={s.opt}>({t.optional})</span>
          </label>
          <input
            id="fb-contact"
            className={s.input}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            maxLength={200}
            autoComplete="email"
            placeholder={t.contactHint}
          />
        </div>

        {/* Honeypot: hidden from people and screen readers; bots fill it. */}
        <div className={s.hp} aria-hidden="true">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
        </div>

        {useCaptcha && <div ref={captcha.box} className={s.captcha} />}

        {error && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}

        <div className={s.actions}>
          <button
            type="submit"
            className={`${s.btn} ${s.btnPrimary}`}
            disabled={state === "sending" || (useCaptcha && !captcha.token)}
            data-testid="feedback-submit"
          >
            {FEEDBACK_ENABLED ? <SendIcon size={16} aria-hidden /> : <GithubIcon size={16} aria-hidden />}
            {state === "sending" ? t.sending : FEEDBACK_ENABLED ? t.send : t.sendGithub}
          </button>
        </div>
      </form>
    </div>
  );
}
