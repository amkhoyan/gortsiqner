// next-intl's client API is a thin layer over use-intl, which has no Next.js
// dependency. Re-export it under the names the components import.
export * from "use-intl";
export { IntlProvider as NextIntlClientProvider } from "use-intl";
export type { AbstractIntlMessages as Messages } from "use-intl";
