/**
 * Internationalization setup shared by the server and the browser.
 *
 * The language is decided per request on the server (see `i18n.server.ts`)
 * and handed to the browser through the root loader, so both render with the
 * same instance configuration and hydration never mismatches. Translations are
 * bundled statically, so initialization is synchronous.
 *
 * Any key missing in a language falls back to English, which lets the app be
 * translated one area at a time.
 *
 * @see {@link file://./i18n.server.ts} picks the language for a request
 * @see {@link file://./locales/index.ts} the translation resources
 */
import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { resources } from "./locales";

/** Languages the app is translated into. The first one is the default. */
export const SUPPORTED_LANGUAGES = ["en", "ca"] as const;

/** One of {@link SUPPORTED_LANGUAGES}. */
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

/** Language used when nothing else matches, and for missing keys. */
export const DEFAULT_LANGUAGE: Language = "en";

/** Name of the cookie that stores the language the user picked. */
export const LANGUAGE_COOKIE = "lng";

/**
 * Narrows an arbitrary string to a supported language.
 *
 * @param value - Any string, such as a cookie value or a language tag
 * @returns `true` when `value` is one of {@link SUPPORTED_LANGUAGES}
 */
export function isLanguage(value: unknown): value is Language {
  return SUPPORTED_LANGUAGES.includes(value as Language);
}

/**
 * Creates a ready-to-use i18next instance for one language.
 *
 * A new instance per call keeps concurrent server requests in different
 * languages from sharing state.
 *
 * @param language - The language to translate into
 * @returns An initialized i18next instance
 */
export function createI18n(language: Language) {
  const i18n = createInstance();
  void i18n.use(initReactI18next).init({
    lng: language,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: SUPPORTED_LANGUAGES,
    resources,
    initAsync: false,
    // React already escapes rendered strings.
    interpolation: { escapeValue: false },
  });
  return i18n;
}
