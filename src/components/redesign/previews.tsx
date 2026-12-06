"use client";

/**
 * Live previews inside each section's featured card (board Main). Small,
 * self-contained versions of the tool: the text, number, colour, JSON,
 * password, timer and wheel previews work right on the home page; the file
 * previews (images, PDF, video) and the bigger tools open the full tool.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRightIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  PlayIcon,
  PauseIcon,
  RefreshCwIcon,
  UploadIcon,
  ArrowRightIcon,
} from "lucide-react";
import { useRd } from "./strings";
import s from "./previews.module.css";

type P = { href: string };

function DropZone({ href, title, sub, children }: P & { title: string; sub: React.ReactNode; children?: React.ReactNode }) {
  const router = useRouter();
  const [over, setOver] = useState(false);
  return (
    <button
      type="button"
      className={`${s.drop} ${over ? s.dropOver : ""}`}
      onClick={() => router.push(href)}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        router.push(href);
      }}
    >
      {children ?? (
        <span className={s.dropIcon}>
          <UploadIcon size={20} aria-hidden />
        </span>
      )}
      <span className={s.dropTitle}>{title}</span>
      <span className={s.dropSub}>{sub}</span>
    </button>
  );
}

function ImageCompression({ href }: P) {
  const d = useRd();
  const [q, setQ] = useState(72);
  const before = 4.2;
  const after = Math.max(0.3, before * (0.12 + (q / 100) ** 2 * 0.75));
  const pct = Math.round((1 - after / before) * 100);
  const fmt = (n: number) => n.toFixed(1).replace(".", ",");
  return (
    <div className={s.col}>
      <DropZone
        href={href}
        title={d.dropImages}
        sub={
          <>
            {d.orChoose} <u className={s.u}>{d.chooseFiles}</u>: {d.imageFormats}
          </>
        }
      />
      <div className={s.row}>
        <span className={s.label}>{d.quality}</span>
        <input
          type="range"
          min={10}
          max={100}
          value={q}
          onChange={(e) => setQ(+e.target.value)}
          className={s.range}
          aria-label={d.quality}
        />
        <b className={s.num}>{q}%</b>
        <span className={s.muted}>
          {fmt(before)} ՄԲ → <b className={s.ink}>{fmt(after)} ՄԲ</b>
        </span>
        <span className={s.save}>-{pct}%</span>
      </div>
    </div>
  );
}

function MergePdf({ href }: P) {
  const d = useRd();
  return (
    <div className={s.pdfWrap}>
      <div className={s.pdfStack} aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className={s.pdfPage} style={{ ["--i" as string]: i } as React.CSSProperties}>
            <span className={`${s.pdfTag} ${i === 2 ? s.pdfTagRed : ""}`}>PDF</span>
            <span className={s.pdfLine} />
            <span className={s.pdfLine} />
            <span className={s.pdfLineShort} />
            {i === 2 && <span className={s.pdfBadge}>3</span>}
          </div>
        ))}
      </div>
      <div className={s.pdfText}>
        <div className={s.strongTitle}>{d.dropPdfs}</div>
        <div className={s.mutedBody}>{d.pdfBody}</div>
        <Link href={href} className={s.cta}>
          <UploadIcon size={16} aria-hidden /> {d.choosePdfs}
        </Link>
      </div>
    </div>
  );
}

function Translator({ href }: P) {
  const d = useRd();
  const [text, setText] = useState(d.translateIn);
  return (
    <div className={s.col}>
      <div className={s.langRow}>
        <span className={s.field}>{d.translateFrom}</span>
        <span className={s.swap}>
          <ArrowLeftRightIcon size={16} aria-hidden />
        </span>
        <span className={s.field}>{d.translateTo}</span>
      </div>
      <div className={s.two}>
        <textarea className={s.area} value={text} onChange={(e) => setText(e.target.value)} aria-label={d.translateFrom} />
        <div className={s.out}>{d.translateOut}</div>
      </div>
      <div className={s.footRow}>
        <span className={s.note}>{d.onDevice}</span>
        <Link href={href} className={s.cta}>
          {d.translate}
        </Link>
      </div>
    </div>
  );
}

function TextCounter() {
  const d = useRd();
  const [text, setText] = useState(d.counterSample);
  useEffect(() => setText(d.counterSample), [d.counterSample]);
  const chars = [...text].length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const sentences = text.split(/[.!?։։…]+/).filter((x) => x.trim()).length;
  const read = Math.ceil(words / 200);
  return (
    <div className={s.col}>
      <textarea className={`${s.area} ${s.areaTall}`} value={text} onChange={(e) => setText(e.target.value)} aria-label={d.chars} />
      <div className={s.stats}>
        {[
          [chars, d.chars],
          [words, d.words],
          [sentences, d.sentences],
          [words < 200 ? "<1" : read, d.readMin],
        ].map(([v, l]) => (
          <div key={String(l)} className={s.stat}>
            <b className={s.statNum}>{v}</b>
            <span className={s.statLabel}>{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function VideoToAudio({ href }: P) {
  const d = useRd();
  const [fmt, setFmt] = useState("MP3");
  const bars = useMemo(() => Array.from({ length: 44 }, (_, i) => 6 + Math.round(Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6)) * 30)), []);
  return (
    <div className={s.col}>
      <DropZone href={href} title={d.dropVideo} sub="MP4, MOV, WebM, MKV">
        <span className={s.wave} aria-hidden>
          {bars.map((h, i) => (
            <span key={i} style={{ height: h }} />
          ))}
        </span>
      </DropZone>
      <div className={s.footRow}>
        <div className={s.pills}>
          <span className={s.label}>{d.get}</span>
          {["MP3", "WAV", "M4A"].map((f) => (
            <button key={f} type="button" className={`${s.pill} ${fmt === f ? s.pillOn : ""}`} onClick={() => setFmt(f)}>
              {f}
            </button>
          ))}
        </div>
        <Link href={href} className={s.cta}>
          {d.chooseVideo}
        </Link>
      </div>
    </div>
  );
}

function QrGenerator({ href }: P) {
  const d = useRd();
  const [mode, setMode] = useState(0);
  const [text, setText] = useState("https://example.com/menu");
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    import("qrcode").then((QR) =>
      QR.toString(text || " ", { type: "svg", margin: 0, color: { dark: "#16182B", light: "#00000000" } }).then(
        (out: string) => live && setSvg(out),
        () => {},
      ),
    );
    return () => {
      live = false;
    };
  }, [text]);
  return (
    <div className={s.qrWrap}>
      <div className={s.col}>
        <div className={s.pills}>
          {["URL", "Wi-Fi", "Text"].map((m, i) => (
            <button key={m} type="button" className={`${s.pill} ${mode === i ? s.pillOn : ""}`} onClick={() => setMode(i)}>
              {m}
            </button>
          ))}
        </div>
        <label className={s.smallLabel}>
          {d.qrLabel}
          <input className={s.input} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <Link href={href} className={`${s.cta} ${s.ctaStart}`}>
          <DownloadIcon size={16} aria-hidden /> {d.downloadPng}
        </Link>
      </div>
      <div className={s.qrBox} dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
}

function Percentage() {
  const d = useRd();
  const [x, setX] = useState("240");
  const [y, setY] = useState("15");
  const res = (parseFloat(x.replace(",", ".")) * parseFloat(y.replace(",", "."))) / 100;
  return (
    <div className={s.col}>
      <div className={s.pills}>
        <span className={`${s.pill} ${s.pillOn}`}>{d.pctMode}</span>
      </div>
      <div className={s.calc}>
        <div className={s.calcRow}>
          <input className={s.calcIn} value={x} onChange={(e) => setX(e.target.value)} inputMode="decimal" aria-label="X" />
          <span>{d.pctOf}</span>
          <input className={s.calcIn} value={y} onChange={(e) => setY(e.target.value)} inputMode="decimal" aria-label="Y" />
          <span>%</span>
        </div>
        <div className={s.calcRes}>= {Number.isFinite(res) ? +res.toFixed(4) : "…"}</div>
      </div>
    </div>
  );
}

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHsl([r, g, b]: [number, number, number]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, sat = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const dd = max - min;
    sat = l > 0.5 ? dd / (2 - max - min) : dd / (max + min);
    h = max === r ? (g - b) / dd + (g < b ? 6 : 0) : max === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
    h *= 60;
  }
  return [Math.round(h), Math.round(sat * 100), Math.round(l * 100)];
}

function ColorConverter() {
  const d = useRd();
  const [hex, setHex] = useState("#FF8A1F");
  const rgb = hexToRgb(hex);
  const hsl = rgb ? rgbToHsl(rgb) : null;
  const shades = hsl ? [92, 82, 70, 56, 44, 34, 24].map((l) => `hsl(${hsl[0]} ${hsl[1]}% ${l}%)`) : [];
  return (
    <div className={s.colorWrap}>
      <label className={s.swatch} style={{ background: rgb ? hex : "#ccc" }}>
        <input type="color" value={rgb ? `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}` : "#cccccc"} onChange={(e) => setHex(e.target.value.toUpperCase())} className={s.colorInput} />
        <span className={s.swatchHint}>{d.pick}</span>
      </label>
      <div className={s.col}>
        <label className={s.kv}>
          <span>HEX</span>
          <input value={hex} onChange={(e) => setHex(e.target.value)} />
        </label>
        <div className={s.kv}>
          <span>RGB</span>
          <b>{rgb ? `rgb(${rgb.join(", ")})` : "…"}</b>
        </div>
        <div className={s.kv}>
          <span>HSL</span>
          <b>{hsl ? `hsl(${hsl[0]}, ${hsl[1]}%, ${hsl[2]}%)` : "…"}</b>
        </div>
        <div className={s.shades}>
          {shades.map((c) => (
            <span key={c} style={{ background: c }} />
          ))}
        </div>
      </div>
    </div>
  );
}

const SAMPLE_JSON = '{"name":"Գործիքներ","tools":165,"private":true,"languages":["hy","en","ru"],"offline":{"pdf":true,"ai":true}}';

function JsonFormatter() {
  const d = useRd();
  const [src, setSrc] = useState(SAMPLE_JSON);
  const [mode, setMode] = useState<"pretty" | "min">("pretty");
  let out = "";
  let ok = true;
  try {
    const v = JSON.parse(src);
    out = mode === "pretty" ? JSON.stringify(v, null, 2) : JSON.stringify(v);
  } catch {
    ok = false;
  }
  return (
    <div className={s.col}>
      <div className={s.two}>
        <textarea className={`${s.area} ${s.mono}`} value={src} onChange={(e) => setSrc(e.target.value)} aria-label="JSON" spellCheck={false} />
        <pre className={s.codeOut}>{ok ? out : "—"}</pre>
      </div>
      <div className={s.footRow}>
        <span className={ok ? s.ok : s.bad}>{ok ? d.validJson([...src].length) : d.invalidJson}</span>
        <div className={s.pills}>
          <button type="button" className={`${s.pill} ${mode === "pretty" ? s.pillOn : ""}`} onClick={() => setMode("pretty")}>
            {d.format}
          </button>
          <button type="button" className={`${s.pill} ${mode === "min" ? s.pillOn : ""}`} onClick={() => setMode("min")}>
            {d.minify}
          </button>
        </div>
      </div>
    </div>
  );
}

const SETS = {
  upper: "ABCDEFGHJKLMNPQRSTUVWXYZ",
  lower: "abcdefghijkmnopqrstuvwxyz",
  digits: "23456789",
  symbols: "!@#$%^&*-_=+?",
};

function PasswordGenerator() {
  const d = useRd();
  const [len, setLen] = useState(18);
  const [opt, setOpt] = useState({ symbols: true, digits: true, upper: true });
  const [pw, setPw] = useState("");
  const [copied, setCopied] = useState(false);
  const gen = () => {
    const pool = SETS.lower + (opt.upper ? SETS.upper : "") + (opt.digits ? SETS.digits : "") + (opt.symbols ? SETS.symbols : "");
    const a = new Uint32Array(len);
    crypto.getRandomValues(a);
    setPw(Array.from(a, (n) => pool[n % pool.length]).join(""));
  };
  useEffect(gen, [len, opt]);
  const score = Math.min(4, Math.floor(len / 5) + (opt.symbols ? 1 : 0) + (opt.digits ? 0.5 : 0) + (opt.upper ? 0.5 : 0) - 1);
  const label = score >= 3 ? d.strong : score >= 2 ? d.medium : d.weak;
  const labels: Record<keyof typeof opt, string> = { symbols: "!@#", digits: "123", upper: "ABC" };
  return (
    <div className={s.col}>
      <div className={s.pwBox}>
        <code className={s.pw}>{pw}</code>
        <button type="button" className={s.iconBtn} onClick={gen} aria-label="↻">
          <RefreshCwIcon size={16} aria-hidden />
        </button>
        <button
          type="button"
          className={s.cta}
          onClick={() => {
            void navigator.clipboard?.writeText(pw);
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
          }}
        >
          {copied ? <CheckIcon size={16} aria-hidden /> : <CopyIcon size={16} aria-hidden />}
          {copied ? d.copiedShort : d.copy}
        </button>
      </div>
      <div className={s.meter}>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={i <= score ? s.meterOn : undefined} />
        ))}
      </div>
      <div className={s.meterLabel}>{label}</div>
      <div className={s.row}>
        <span className={s.label}>{d.length}</span>
        <input type="range" min={8} max={40} value={len} onChange={(e) => setLen(+e.target.value)} className={s.range} aria-label={d.length} />
        <b className={s.num}>{len}</b>
      </div>
      <div className={s.pills}>
        {(Object.keys(opt) as (keyof typeof opt)[]).map((k) => (
          <button key={k} type="button" className={`${s.pill} ${opt[k] ? s.pillOn : ""}`} onClick={() => setOpt((o) => ({ ...o, [k]: !o[k] }))}>
            {opt[k] && <CheckIcon size={13} aria-hidden />} {labels[k]}
          </button>
        ))}
      </div>
    </div>
  );
}

function Pomodoro() {
  const d = useRd();
  const [left, setLeft] = useState(25 * 60);
  const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setLeft((l) => (l > 0 ? l - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [run]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const frac = left / (25 * 60);
  const R = 62;
  const C = 2 * Math.PI * R;
  return (
    <div className={s.pomoWrap}>
      <div className={s.pomo}>
        <svg viewBox="0 0 150 150" aria-hidden>
          <circle cx="75" cy="75" r={R} className={s.pomoTrack} />
          <circle cx="75" cy="75" r={R} className={s.pomoArc} strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 75 75)" />
        </svg>
        <div className={s.pomoTime}>
          {mm}:{ss}
        </div>
      </div>
      <div className={s.col}>
        <div className={s.pills}>
          <span className={`${s.pill} ${s.pillOn}`}>{d.pomoWork}</span>
        </div>
        <div className={s.mutedBody}>{d.pomoHint}</div>
        <button type="button" className={`${s.cta} ${s.ctaStart}`} onClick={() => setRun((r) => !r)}>
          {run ? <PauseIcon size={15} aria-hidden /> : <PlayIcon size={15} aria-hidden />} {!run && d.start}
        </button>
      </div>
    </div>
  );
}

const WHEEL_COLORS = ["#16182B", "#FF8A1F", "#FFD2A8", "#3D4258", "#FFB46B", "#2E3150"];

function Wheel() {
  const d = useRd();
  const [names, setNames] = useState("Աննա\nԴավիթ\nՄարիամ\nԱրամ\nԼիլիթ\nՏիգրան");
  const [rot, setRot] = useState(0);
  const list = names.split("\n").map((n) => n.trim()).filter(Boolean).slice(0, 12);
  const n = Math.max(list.length, 1);
  const seg = 360 / n;
  const ref = useRef(0);
  const spin = () => {
    ref.current += 1440 + Math.random() * 360;
    setRot(ref.current);
  };
  return (
    <div className={s.wheelWrap}>
      <div className={s.wheel}>
        <span className={s.pointer} aria-hidden />
        <svg viewBox="-100 -100 200 200" style={{ transform: `rotate(${rot}deg)` }} aria-hidden>
          {list.map((name, i) => {
            const a0 = ((i * seg - 90) * Math.PI) / 180;
            const a1 = (((i + 1) * seg - 90) * Math.PI) / 180;
            const large = seg > 180 ? 1 : 0;
            const mid = ((i + 0.5) * seg - 90);
            const fill = WHEEL_COLORS[i % WHEEL_COLORS.length];
            const dark = ["#16182B", "#3D4258", "#2E3150"].includes(fill);
            return (
              <g key={i}>
                <path d={n === 1 ? "M0 -96 A96 96 0 1 1 -0.01 -96Z" : `M0 0 L${96 * Math.cos(a0)} ${96 * Math.sin(a0)} A96 96 0 ${large} 1 ${96 * Math.cos(a1)} ${96 * Math.sin(a1)}Z`} fill={fill} />
                <text transform={`rotate(${mid}) translate(58 0)`} textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="700" fill={dark ? "#fff" : "#16182B"}>
                  {name.slice(0, 9)}
                </text>
              </g>
            );
          })}
          <circle r="12" fill="#fff" />
        </svg>
      </div>
      <div className={s.col}>
        <label className={s.smallLabel}>
          {d.namesHint}
          <textarea className={`${s.area} ${s.areaNames}`} value={names} onChange={(e) => setNames(e.target.value)} />
        </label>
        <button type="button" className={`${s.cta} ${s.ctaStart}`} onClick={spin}>
          {d.spin}
        </button>
      </div>
    </div>
  );
}

function Invoice({ href }: P) {
  const d = useRd();
  return (
    <div className={s.invWrap}>
      <div className={s.receipt} aria-hidden>
        <div className={s.recHead}>
          <b>Հաշիվ</b>
          <span>№ 0042</span>
        </div>
        {[
          ["Կայքի դիզայն", "180 000 ֏"],
          ["Լուսանկարներ", "45 000 ֏"],
          ["Հոսթինգ, 1 տարի", "24 000 ֏"],
        ].map(([a, b]) => (
          <div key={a} className={s.recLine}>
            <span>{a}</span>
            <span>{b}</span>
          </div>
        ))}
        <div className={s.recTotal}>
          <b>Ընդամենը</b>
          <b>249 000 ֏</b>
        </div>
      </div>
      <div className={s.col}>
        <div className={s.strongTitle}>{d.invoiceTitle}</div>
        <div className={s.mutedBody}>{d.invoiceBody}</div>
        <Link href={href} className={`${s.cta} ${s.ctaStart}`}>
          {d.invoiceCta}
        </Link>
      </div>
    </div>
  );
}

function Generic({ href }: P) {
  const d = useRd();
  return (
    <div className={s.generic}>
      <Link href={href} className={s.cta}>
        {d.open} <ArrowRightIcon size={16} aria-hidden />
      </Link>
    </div>
  );
}

export function FeaturedPreview({ slug, href }: { slug: string; href: string }) {
  switch (slug) {
    case "image-compression":
      return <ImageCompression href={href} />;
    case "merge-pdf":
      return <MergePdf href={href} />;
    case "translator":
      return <Translator href={href} />;
    case "text-counter":
      return <TextCounter />;
    case "video-to-audio":
      return <VideoToAudio href={href} />;
    case "qr-generator":
      return <QrGenerator href={href} />;
    case "percentage-calculator":
      return <Percentage />;
    case "color-converter":
      return <ColorConverter />;
    case "json-formatter":
      return <JsonFormatter />;
    case "password-generator":
      return <PasswordGenerator />;
    case "pomodoro":
      return <Pomodoro />;
    case "wheel-of-names":
      return <Wheel />;
    case "invoice":
      return <Invoice href={href} />;
    default:
      return <Generic href={href} />;
  }
}
