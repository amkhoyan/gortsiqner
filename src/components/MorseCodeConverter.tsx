"use client";

import { useState, useMemo, useCallback, useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RotateCcw, ArrowLeftRight, ChevronDown, ChevronUp, Play, Square, Info, AlertTriangle } from "lucide-react";
import { playMorse } from "@/lib/morse-audio";
import { useLiteral } from "@/lib/use-literal";
import { useLocale, useTranslations } from "next-intl";
import {
  COMMON_SYMBOLS,
  MORSE_ALPHABETS,
  UNKNOWN_MARK,
  ARMENIAN_SYMBOL_CLASHES,
  alphabetForLocale,
  decodeMorse,
  dominantAlphabet,
  encodeText,
  lettersOf,
  type MorseAlphabet,
} from "@/lib/morse";
import { ToolShell } from "@/components/template/tool-shell";
import { TwoPane } from "@/components/shared/TwoPane";
import { OutputPanel } from "@/components/shared/OutputPanel";
import { ModePicker } from "@/components/shared/ModePicker";

const ALPHABET_LABEL_KEY: Record<MorseAlphabet, "alphabetArmenian" | "alphabetRussian" | "alphabetLatin"> = {
  armenian: "alphabetArmenian",
  russian: "alphabetRussian",
  latin: "alphabetLatin",
};

const SOURCE_KEY: Record<MorseAlphabet, "sourceArmenian" | "sourceRussian" | "sourceLatin"> = {
  armenian: "sourceArmenian",
  russian: "sourceRussian",
  latin: "sourceLatin",
};

const SHARED_SYMBOLS = Object.entries(COMMON_SYMBOLS);

function Note({ tone = "info", children, testId }: { tone?: "info" | "warn"; children: ReactNode; testId?: string }) {
  return (
    <p
      data-testid={testId}
      className={`mt-2 flex gap-2 rounded-md border px-3 py-2 text-xs leading-relaxed ${
        tone === "warn"
          ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
          : "bg-muted/40 text-muted-foreground"
      }`}
    >
      {tone === "warn" ? <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
      <span>{children}</span>
    </p>
  );
}

export default function MorseCodeConverter() {
  const t = useTranslations("Tools.MorseCodeConverter");
  const tCommon = useTranslations("Common");
  const tc = useTranslations("ToolsConfig");
  const L = useLiteral();
  const locale = useLocale();

  const [activeTab, setActiveTab] = useState<"text-to-morse" | "morse-to-text">(
    "text-to-morse"
  );
  const [textInput, setTextInput] = useState("");
  const [morseInput, setMorseInput] = useState("");
  const [showReference, setShowReference] = useState(false);
  const [decodeAlphabet, setDecodeAlphabet] = useState<MorseAlphabet>(() => alphabetForLocale(locale));
  const [referenceAlphabet, setReferenceAlphabet] = useState<MorseAlphabet>(() => alphabetForLocale(locale));

  const encoded = useMemo(() => encodeText(textInput), [textInput]);
  const decoded = useMemo(() => decodeMorse(morseInput, decodeAlphabet), [morseInput, decodeAlphabet]);
  const morseOutput = encoded.morse;
  const textOutput = decoded.text;
  const alphabetName = (a: MorseAlphabet) => t(ALPHABET_LABEL_KEY[a]);
  const alphabetOptions = MORSE_ALPHABETS.map((a) => ({ value: a, label: alphabetName(a) }));

  const isTextToMorse = activeTab === "text-to-morse";
  const copyValue = isTextToMorse ? morseOutput : textOutput;
  const morseToPlay = isTextToMorse ? morseOutput : morseInput;
  const canPlay = /[.-]/.test(morseToPlay);

  const [playing, setPlaying] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const stopPlayback = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
  }, []);
  const handlePlay = useCallback(() => {
    if (stopRef.current) {
      stopPlayback();
      return;
    }
    setPlaying(true);
    stopRef.current = playMorse(morseToPlay, () => {
      stopRef.current = null;
      setPlaying(false);
    });
  }, [morseToPlay, stopPlayback]);
  useEffect(() => stopPlayback, [stopPlayback]);

  const handleSwap = useCallback(() => {
    if (activeTab === "text-to-morse") {
      setMorseInput(morseOutput);
      // Decode in the alphabet the text was written in, so the swap round-trips.
      const dominant = dominantAlphabet(textInput);
      if (dominant) setDecodeAlphabet(dominant);
      setActiveTab("morse-to-text");
    } else {
      setTextInput(textOutput);
      setActiveTab("text-to-morse");
    }
  }, [activeTab, morseOutput, textOutput, textInput]);

  const handleClear = useCallback(() => {
    if (activeTab === "text-to-morse") {
      setTextInput("");
    } else {
      setMorseInput("");
    }
  }, [activeTab]);

  return (
    <ToolShell
      slug="morse-code"
      title={tc("tools.morse-code.name")}
      sub={tc("tools.morse-code.description")}
      controls={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={handlePlay}
            disabled={!canPlay && !playing}
            className="flex items-center gap-2"
            data-testid="morse-play"
          >
            {playing ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {playing ? L("Stop") : L("Play sound")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSwap}
            className="flex items-center gap-2"
          >
            <ArrowLeftRight className="w-4 h-4" />
            {t("swap")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleClear}
            className="flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            {tCommon("clear")}
          </Button>
        </>
      }
    >
      <div className="mb-4">
        <ModePicker
          aria-label={t("textToMorse")}
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: "text-to-morse", label: t("textToMorse") },
            { value: "morse-to-text", label: t("morseToText") },
          ]}
        />
      </div>

      <details className="mb-4 rounded-md border bg-muted/30 px-4 py-3 text-sm" open data-testid="morse-how">
        <summary className="cursor-pointer select-none font-medium">{t("howTitle")}</summary>
        <ul className="mt-2 list-disc space-y-1.5 ps-5 text-muted-foreground">
          <li>{t("how1")}</li>
          <li>{t("how2")}</li>
          <li>{t("how3")}</li>
          <li>{t("how4")}</li>
        </ul>
      </details>

      {!isTextToMorse && (
        <div className="mb-4" data-testid="morse-decode-alphabet">
          <div className="mb-2 text-sm font-medium">{t("decodeAs")}</div>
          <ModePicker
            aria-label={t("decodeAs")}
            value={decodeAlphabet}
            onChange={setDecodeAlphabet}
            options={alphabetOptions}
          />
          <p className="mt-2 text-xs text-muted-foreground">{t("decodeHint")}</p>
        </div>
      )}

      <TwoPane
        start={
          <Card>
            <CardHeader>
              <CardTitle>{isTextToMorse ? t("textInputTitle") : t("morseInputTitle")}</CardTitle>
              <CardDescription>{isTextToMorse ? t("textInputDesc") : t("morseInputDesc")}</CardDescription>
            </CardHeader>
            <CardContent>
              {isTextToMorse ? (
                <Textarea
                  placeholder={t("textInputPlaceholder")}
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  className="min-h-[240px] resize-none"
                  rows={10}
                />
              ) : (
                <Textarea
                  placeholder={t("morseInputPlaceholder")}
                  value={morseInput}
                  onChange={(e) => setMorseInput(e.target.value)}
                  className="min-h-[240px] resize-none font-mono text-sm"
                  rows={10}
                />
              )}
              <div className="mt-2 flex gap-2">
                {isTextToMorse ? (
                  <>
                    <Badge variant="secondary">{textInput.length} {t("chars")}</Badge>
                    <Badge variant="secondary">
                      {textInput.trim() ? textInput.trim().split(/\s+/).length : 0} {t("words")}
                    </Badge>
                  </>
                ) : (
                  <Badge variant="secondary">{morseInput.length} {t("chars")}</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        }
        end={
          <OutputPanel
            text={copyValue}
            title={
              <>
                {isTextToMorse ? t("morseOutputTitle") : t("textOutputTitle")}
                {copyValue ? ` · ${copyValue.length} ${t("chars")}` : ""}
              </>
            }
            copyLabel={t("copyOutput")}
            copySuccessMessage={t("copiedToClipboard")}
          >
            <p className="text-xs text-muted-foreground px-3 pt-2">
              {isTextToMorse ? t("morseOutputDesc") : t("textOutputDesc")}
            </p>
            <Textarea
              value={copyValue}
              readOnly
              placeholder={isTextToMorse ? t("morseOutputPlaceholder") : t("textOutputPlaceholder")}
              className={`min-h-[240px] rounded-none border-0 bg-transparent resize-none focus-visible:ring-0${isTextToMorse ? " font-mono text-sm" : ""}`}
              rows={10}
            />
            <div className="px-3 pb-3">
              {isTextToMorse ? (
                <>
                  {encoded.alphabets.length > 0 && (
                    <Note testId="morse-detected">
                      {t("detected", { list: encoded.alphabets.map(alphabetName).join(", ") })}
                    </Note>
                  )}
                  {encoded.alphabets.length > 1 && (
                    <Note tone="warn" testId="morse-mixed">{t("mixedWarning")}</Note>
                  )}
                  {encoded.clashes.length > 0 && (
                    <Note tone="warn" testId="morse-clash">
                      {t("clashWarning", {
                        list: encoded.clashes.map((c) => `${c} → ${ARMENIAN_SYMBOL_CLASHES[c]}`).join(", "),
                      })}
                    </Note>
                  )}
                  {encoded.unsupported.length > 0 && (
                    <Note tone="warn" testId="morse-unsupported">
                      {t("unsupportedWarning", { chars: encoded.unsupported.map((c) => `«${c}»`).join(" ") })}
                    </Note>
                  )}
                </>
              ) : (
                decoded.unknown.length > 0 && (
                  <Note tone="warn" testId="morse-unknown">
                    {t("unknownWarning", { mark: UNKNOWN_MARK, codes: decoded.unknown.join("  ") })}
                  </Note>
                )
              )}
            </div>
          </OutputPanel>
        }
      />

      {/* Reference Table */}
      <Card className="mt-6">
        <CardHeader
          className="cursor-pointer select-none"
          onClick={() => setShowReference((v) => !v)}
        >
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{t("referenceTitle")}</CardTitle>
              <CardDescription>{t("referenceDesc")}</CardDescription>
            </div>
            {showReference ? (
              <ChevronUp className="w-5 h-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="w-5 h-5 text-muted-foreground" />
            )}
          </div>
        </CardHeader>
        {showReference && (
          <CardContent>
            <ModePicker
              aria-label={t("referenceTitle")}
              value={referenceAlphabet}
              onChange={setReferenceAlphabet}
              options={alphabetOptions}
            />
            <div className="mt-4 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 gap-2" data-testid="morse-reference">
              {lettersOf(referenceAlphabet).map(([char, code]) => (
                <div
                  key={char}
                  className="flex flex-col items-center p-2 rounded-md border bg-muted/40 text-center"
                >
                  <span className="font-bold text-base leading-none">{char}</span>
                  <span className="font-mono text-xs text-muted-foreground mt-1 leading-tight">{code}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{t(SOURCE_KEY[referenceAlphabet])}</p>
            <h3 className="mt-6 mb-2 text-sm font-medium">{t("referenceShared")}</h3>
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-9 gap-2">
              {SHARED_SYMBOLS.map(([char, code]) => (
                <div
                  key={char}
                  className="flex flex-col items-center p-2 rounded-md border bg-muted/40 text-center"
                >
                  <span className="font-bold text-base leading-none">{char}</span>
                  <span className="font-mono text-xs text-muted-foreground mt-1 leading-tight">{code}</span>
                </div>
              ))}
              <div className="flex flex-col items-center p-2 rounded-md border bg-muted/40 text-center">
                <span className="font-bold text-base leading-none">։</span>
                <span className="font-mono text-xs text-muted-foreground mt-1 leading-tight">---...</span>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </ToolShell>
  );
}
