"use client";

/**
 * Owner-only view of feedback submissions. Asks for the admin token (kept in
 * sessionStorage for this tab only), then reads GET /api/feedback. The page is
 * public but empty without the token; the endpoint does the checking.
 * English only: one reader.
 */

import { useCallback, useEffect, useState } from "react";
import { BASE_PATH, FEEDBACK_ENABLED } from "@/lib/build-target";
import { UsageStats } from "./usage-stats";
import s from "./feedback.module.css";

type Item = {
  id: number;
  created_at: string;
  env?: string;
  kind: string;
  tool: string | null;
  message: string;
  contact: string | null;
  page: string | null;
  locale: string | null;
  user_agent: string | null;
  status: string;
};

const KEY = "bt_feedback_admin";

export function FeedbackAdmin() {
  const [token, setToken] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("");
  const [view, setView] = useState<"feedback" | "usage">("feedback");

  const signOut = useCallback(() => {
    sessionStorage.removeItem(KEY);
    setItems(null);
    setToken("");
  }, []);

  async function load(tok: string) {
    setLoading(true);
    setError("");
    try {
      const r = await fetch(`${BASE_PATH}/api/feedback`, { headers: { authorization: `Bearer ${tok}` } });
      if (r.status === 401) {
        sessionStorage.removeItem(KEY);
        setItems(null);
        setError("Wrong token.");
      } else if (!r.ok) {
        setError(`Error ${r.status}`);
      } else {
        const data = (await r.json()) as { items: Item[] };
        sessionStorage.setItem(KEY, tok);
        setItems(data.items);
      }
    } catch {
      setError("Network error.");
    }
    setLoading(false);
  }

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY);
    if (saved) {
      setToken(saved);
      void load(saved);
    }
  }, []);

  if (!FEEDBACK_ENABLED) {
    return (
      <div className={s.page}>
        <h1 className={s.h1}>Feedback inbox</h1>
        <p className={s.intro}>This build has no feedback backend. It runs on stage only.</p>
      </div>
    );
  }

  const q = filter.trim().toLowerCase();
  const shown = (items ?? []).filter(
    (i) => !q || [i.env, i.kind, i.tool, i.message, i.contact, i.locale].some((v) => v?.toLowerCase().includes(q))
  );

  return (
    <div className={`${s.page} ${s.wide}`}>
      <header className={s.top}>
        <h1 className={s.h1}>{view === "usage" ? "Tool usage" : "Feedback inbox"}</h1>
        {items && (
          <div className={s.seg} role="tablist" style={{ margin: "8px 0" }}>
            {(["feedback", "usage"] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                className={`${s.segBtn} ${view === v ? s.segOn : ""}`}
                onClick={() => setView(v)}
              >
                {v === "feedback" ? "Feedback" : "Usage"}
              </button>
            ))}
          </div>
        )}
        <p className={s.intro}>{view === "usage" && items ? "How many times each tool was opened. Counts only, no visitor data." : items ? `${items.length} messages, newest first.` : "Enter the admin token to read submissions."}</p>
      </header>

      <form
        className={s.toolbar}
        onSubmit={(e) => {
          e.preventDefault();
          void load(token);
        }}
      >
        {items ? (
          <>
            {view === "feedback" && (
              <>
                <input
                  className={s.input}
                  placeholder="Filter"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  aria-label="Filter"
                />
                <button type="submit" className={s.btn} disabled={loading}>
                  {loading ? "Loading…" : "Refresh"}
                </button>
              </>
            )}
            <button
              type="button"
              className={s.btn}
              onClick={signOut}
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <input
              className={s.input}
              type="password"
              placeholder="Admin token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              aria-label="Admin token"
              autoComplete="current-password"
            />
            <button type="submit" className={`${s.btn} ${s.btnPrimary}`} disabled={loading || !token}>
              {loading ? "Loading…" : "Open"}
            </button>
          </>
        )}
      </form>

      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}

      {items && view === "usage" && <UsageStats token={token} onUnauthorized={signOut} />}

      {items && view === "feedback" && (
        <div className={s.list}>
          {shown.map((i) => (
            <article key={i.id} className={s.item}>
              <div className={s.meta}>
                <span className={`${s.env} ${i.env === "prod" ? s.envProd : ""}`}>{i.env ?? "stage"}</span>
                <span className={s.tag}>{i.kind}</span>
                <span>#{i.id}</span>
                <time dateTime={i.created_at}>{new Date(i.created_at).toLocaleString()}</time>
                {i.tool && <a href={`${BASE_PATH}/tools/${i.tool}/`}>{i.tool}</a>}
                {i.locale && <span>{i.locale}</span>}
                {i.contact && <strong>{i.contact}</strong>}
              </div>
              <p className={s.msg}>{i.message}</p>
            </article>
          ))}
          {shown.length === 0 && <p className={s.intro}>Nothing here yet.</p>}
        </div>
      )}
    </div>
  );
}
