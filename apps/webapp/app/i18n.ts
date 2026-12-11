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
import { createInstance, type TFunction } from "i18next";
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
    // Keys never name a namespace, and messages may contain ":".
    nsSeparator: false,
    // React already escapes rendered strings.
    interpolation: { escapeValue: false },
  });
  return i18n;
}

/**
 * Translates the model name a list loader sends (`"assets"`, `"booking"`).
 *
 * Loaders name their model in English; the `models` keys mirror those names
 * in lower case. A name without a key is shown as sent.
 *
 * @param t - The translation function from `useTranslation()`
 * @param name - The English model name, singular or plural
 * @returns The model name in the current language
 */
export function translateModelName(t: TFunction, name: string): string {
  return t(`models.${name.toLowerCase()}`, { defaultValue: name });
}

/**
 * Translates a message that may be a translation key.
 *
 * Validation and error messages are either keys (`"validation.email"`) or
 * English sentences, such as the `ShelfError` messages services throw. A key
 * is translated from the `translation` namespace. A sentence is looked up as
 * is in the `messages` namespace (`locales/<lng>/messages/*.json`), so a server
 * message is translated by adding one catalog entry, without changing the
 * service or what the mobile API returns. Anything else is returned unchanged.
 *
 * @param t - The translation function from `useTranslation()`
 * @param message - A translation key or a ready-to-show message
 * @returns The message in the current language
 */
export function translateMessage(t: TFunction, message: string): string {
  const { key, params } = parseMessageParams(message);
  const sentence = t(message, {
    ns: "messages",
    keySeparator: false,
    defaultValue: message,
  });
  return t(key, { ...params, defaultValue: sentence });
}

/** Separates a translation key from its JSON-encoded parameters. */
const PARAMS_SEPARATOR = "|";

/**
 * Builds a message that is a translation key carrying interpolation values,
 * for validation messages that mention a limit (`"Must be at least 4
 * characters"`). The result is a plain string, so it travels through zod
 * issues and `ShelfError` messages; {@link translateMessage} unpacks it.
 *
 * @param key - The translation key
 * @param params - Values to interpolate; numbers are sent as given
 * @returns A message string for {@link translateMessage}
 */
export function withParams(
  key: string,
  params: Record<string, string | number | bigint>
): string {
  const safe = Object.fromEntries(
    Object.entries(params).map(([name, value]) => [name, String(value)])
  );
  return `${key}${PARAMS_SEPARATOR}${JSON.stringify(safe)}`;
}

/**
 * Splits a message made by {@link withParams} back into key and values. Any
 * other string is returned as the key with no values.
 */
function parseMessageParams(message: string): {
  key: string;
  params: Record<string, string>;
} {
  const at = message.indexOf(`${PARAMS_SEPARATOR}{`);
  if (at === -1) return { key: message, params: {} };
  try {
    return {
      key: message.slice(0, at),
      params: JSON.parse(message.slice(at + 1)) as Record<string, string>,
    };
  } catch {
    return { key: message, params: {} };
  }
}
