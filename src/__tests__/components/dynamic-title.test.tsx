import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { DynamicTitle } from "@/components/dynamic-title";

vi.mock("next-intl", async () => await vi.importActual("next-intl"));
let pathname = "/tools/text-diff/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

const ARMENIAN_TITLE = "Տեքստերի համեմատում — անվճար առցանց գործիք | Գործիքներ";
const messages = {
  ru: {
    ToolsConfig: { tools: { "text-diff": { name: "Сравнение текста" } } },
    Home: { hero: "Незаменимые браузерные инструменты" },
  },
  hy: {
    ToolsConfig: { tools: { "text-diff": { name: "Տեքստերի համեմատում" } } },
    Home: { hero: "Ամենօրյա գործիքներ" },
  },
};

function ui(locale: "ru" | "hy") {
  return (
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      <DynamicTitle />
    </NextIntlClientProvider>
  );
}

beforeEach(() => {
  pathname = "/tools/text-diff/";
  document.head.innerHTML = `<title>${ARMENIAN_TITLE}</title>`;
});

describe("DynamicTitle", () => {
  it("titles a tool page in the active language", async () => {
    render(ui("ru"));
    await waitFor(() => expect(document.title).toBe("Сравнение текста | Gortsikner"));
  });

  it("restores the Armenian title when switching back", async () => {
    const { rerender } = render(ui("ru"));
    await waitFor(() => expect(document.title).toBe("Сравнение текста | Gortsikner"));
    rerender(ui("hy"));
    await waitFor(() => expect(document.title).toBe(ARMENIAN_TITLE));
  });

  it("titles the home page with the headline in the active language", async () => {
    pathname = "/";
    document.title = "Գործիքներ Gortsikner | Անվճար գործիքներ բրաուզերում";
    render(ui("ru"));
    await waitFor(() =>
      expect(document.title).toBe("Gortsikner | Незаменимые браузерные инструменты")
    );
  });

  it("only swaps the brand name on other pages", async () => {
    pathname = "/about/";
    document.title = "Մեր մասին | Գործիքներ";
    render(ui("ru"));
    await waitFor(() => expect(document.title).toBe("Մեր մասին | Gortsikner"));
  });

  it("survives the <title> element being replaced after hydration", async () => {
    render(ui("ru"));
    await waitFor(() => expect(document.title).toBe("Сравнение текста | Gortsikner"));
    // What React/Next do after hydration: swap in a new <title> element.
    document.querySelector("title")!.remove();
    const fresh = document.createElement("title");
    fresh.textContent = ARMENIAN_TITLE;
    document.head.appendChild(fresh);
    await waitFor(() => expect(document.title).toBe("Сравнение текста | Gortsikner"));
  });
});
