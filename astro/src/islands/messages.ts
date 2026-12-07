// The active locale's messages, available synchronously to every island.
//
// In the browser each locale's JSON is its own chunk, loaded once by top-level
// await before any island hydrates and then shared (and cached) by every page
// in that language. On the server all three are imported directly.
import type { AbstractIntlMessages } from "use-intl";

const loaders: Record<string, () => Promise<{ default: AbstractIntlMessages }>> = {
  hy: () => import("../../../messages/hy.json"),
  en: () => import("../../../messages/en.json"),
  ru: () => import("../../../messages/ru.json"),
};

const clientLocale =
  typeof document !== "undefined" ? document.documentElement.lang || "hy" : null;

const clientMessages: AbstractIntlMessages | null = clientLocale
  ? (await (loaders[clientLocale] ?? loaders.hy)()).default
  : null;

const serverMessages: Record<string, AbstractIntlMessages> | null = import.meta.env.SSR
  ? Object.fromEntries(
      await Promise.all(Object.entries(loaders).map(async ([k, f]) => [k, (await f()).default])),
    )
  : null;

export function getMessages(locale: string): AbstractIntlMessages {
  if (clientMessages) return clientMessages;
  return serverMessages![locale] ?? serverMessages!.hy;
}
