"use client";

/**
 * Owner-only tool usage view, shown inside the feedback admin page after the
 * admin token is accepted. Reads GET /api/usage (functions/api/usage.ts):
 * per-tool open counts and per-day totals, split by environment (stage/prod). English only: one reader.
 */

import { useCallback, useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/build-target";
import s from "./feedback.module.css";

type Split = { opens: number; stage: number; prod: number; other: number };
type ToolRow = Split & { tool: string; last_day: string };
type DayRow = Split & { day: string };
type Data = { days: number; tools: ToolRow[]; daily: DayRow[] };

const RANGES = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

const ENVS = [
  { env: "", label: "All" },
  { env: "stage", label: "Stage" },
  { env: "prod", label: "Prod" },
];

export function UsageStats({ token, onUnauthorized }: { token: string; onUnauthorized: () => void }) {
  const [days, setDays] = useState(30);
  const [envFilter, setEnvFilter] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (d: number, e: string) => {
      setLoading(true);
      setError("");
      try {
        const r = await fetch(`${BASE_PATH}/api/usage?days=${d}${e ? `&env=${e}` : ""}`, {
          headers: { authorization: `Bearer ${token}` },
        });
        if (r.status === 401) onUnauthorized();
        else if (!r.ok) setError(`Error ${r.status}`);
        else setData((await r.json()) as Data);
      } catch {
        setError("Network error.");
      }
      setLoading(false);
    },
    [token, onUnauthorized]
  );

  useEffect(() => {
    void load(days, envFilter);
  }, [days, envFilter, load]);

  const total = data?.tools.reduce((n, t) => n + t.opens, 0) ?? 0;
  const stageTotal = data?.tools.reduce((n, t) => n + t.stage, 0) ?? 0;
  const prodTotal = data?.tools.reduce((n, t) => n + t.prod, 0) ?? 0;
  const top = data?.tools[0]?.opens ?? 0;
  const peak = Math.max(1, ...(data?.daily.map((d) => d.opens) ?? [0]));

  return (
    <div>
      <div className={s.toolbar}>
        <div className={s.seg} role="radiogroup" aria-label="Range">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              role="radio"
              aria-checked={days === r.days}
              className={`${s.segBtn} ${days === r.days ? s.segOn : ""}`}
              onClick={() => setDays(r.days)}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className={s.seg} role="radiogroup" aria-label="Environment">
          {ENVS.map((e) => (
            <button
              key={e.env}
              type="button"
              role="radio"
              aria-checked={envFilter === e.env}
              className={`${s.segBtn} ${envFilter === e.env ? s.segOn : ""}`}
              onClick={() => setEnvFilter(e.env)}
            >
              {e.label}
            </button>
          ))}
        </div>
        <button type="button" className={s.btn} disabled={loading} onClick={() => void load(days, envFilter)}>
          {loading ? "Loading…" : "Refresh"}
        </button>
      </div>

      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}

      {data && (
        <>
          <p className={s.intro}>
            <strong>{total.toLocaleString()}</strong> tool opens across <strong>{data.tools.length}</strong> tools
            (stage {stageTotal.toLocaleString()}, prod {prodTotal.toLocaleString()}). Each tool counts once per browser
            tab session. Prod has no counter yet, so it stays at 0.
          </p>

          {data.daily.length > 1 && (
            <div className={s.usageDays} aria-label="Opens per day">
              {data.daily.map((d) => (
                <span
                  key={d.day}
                  className={s.usageDay}
                  style={{ height: `${Math.max(4, (d.opens / peak) * 100)}%` }}
                  title={`${d.day}: ${d.opens} (stage ${d.stage}, prod ${d.prod})`}
                />
              ))}
            </div>
          )}

          <table className={s.usageTable}>
            <thead>
              <tr>
                <th>Tool</th>
                <th className={s.usageNum}>Opens</th>
                <th className={s.usageNum}>Stage</th>
                <th className={s.usageNum}>Prod</th>
                <th className={s.usageBarCol} aria-hidden />
                <th>Last used</th>
              </tr>
            </thead>
            <tbody>
              {data.tools.map((t) => (
                <tr key={t.tool}>
                  <td>
                    <a href={`${BASE_PATH}/tools/${t.tool}/`}>{t.tool}</a>
                  </td>
                  <td className={s.usageNum}>{t.opens.toLocaleString()}</td>
                  <td className={s.usageNum}>{t.stage.toLocaleString()}</td>
                  <td className={s.usageNum}>{t.prod.toLocaleString()}</td>
                  <td className={s.usageBarCol}>
                    <span className={s.usageBar} style={{ width: `${(t.opens / top) * 100}%` }} />
                  </td>
                  <td>{t.last_day}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.tools.length === 0 && <p className={s.intro}>No tool opens in this range yet.</p>}
        </>
      )}
    </div>
  );
}
