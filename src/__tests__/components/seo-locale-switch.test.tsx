import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { SeoLocaleSwitch } from "@/components/tool-seo/seo-locale-switch";
import type { SeoData } from "@/lib/tool-seo-data";

vi.mock("next-intl", async () => await vi.importActual("next-intl"));

const ruData: SeoData = {
  labels: {
    section: "Об этом инструменте",
    about: "Об инструменте «Сравнение текста»",
    howTo: "Как пользоваться",
    faq: "Частые вопросы",
    whyClientSide: "Почему на устройстве",
    limitations: "Ограничения",
    related: "Похожие инструменты",
  },
  intro: ["Сравнивайте два текста."],
  faq: [],
  related: [{ href: "/tools/word-counter", toolHref: "/tools/word-counter", name: "Счётчик слов" }],
};

function renderAt(locale: string) {
  return render(
    <NextIntlClientProvider locale={locale} messages={{}}>
      <SeoLocaleSwitch slug="text-diff" renderedLocale="hy">
        <p>Հայերեն բլոկ</p>
      </SeoLocaleSwitch>
    </NextIntlClientProvider>
  );
}

function mockFetch(response: { ok: boolean; body?: unknown }) {
  const fn = vi.fn().mockResolvedValue({
    ok: response.ok,
    status: response.ok ? 200 : 404,
    json: async () => response.body,
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("SeoLocaleSwitch", () => {
  it("shows the server-rendered block when the language matches, without fetching", () => {
    const fetchFn = mockFetch({ ok: true, body: { data: ruData } });
    renderAt("hy");
    expect(screen.getByText("Հայերեն բլոկ")).toBeInTheDocument();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("swaps in the visitor's language and never shows the Armenian block meanwhile", async () => {
    const fetchFn = mockFetch({ ok: true, body: { data: ruData } });
    renderAt("ru");
    expect(screen.queryByText("Հայերեն բլոկ")).not.toBeInTheDocument();
    expect(await screen.findByText("Об инструменте «Сравнение текста»")).toBeInTheDocument();
    expect(screen.getByText("Счётчик слов").closest("a")).toHaveAttribute("href", "/tools/word-counter");
    expect(fetchFn).toHaveBeenCalledWith("/seo-data/ru/text-diff.json");
  });

  it("renders nothing when the language has no block", async () => {
    mockFetch({ ok: true, body: { data: null } });
    const { container } = renderAt("ru");
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(screen.queryByText("Հայերեն բլոկ")).not.toBeInTheDocument();
  });

  it("falls back to the server-rendered block when no file exists (server builds)", async () => {
    mockFetch({ ok: false });
    renderAt("ru");
    expect(await screen.findByText("Հայերեն բլոկ")).toBeInTheDocument();
  });
});
