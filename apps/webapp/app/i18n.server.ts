/**
 * Server-side language detection.
 *
 * @see {@link file://./i18n.ts} the shared i18n setup
 */
import { parse as parseCookies } from "cookie";
import { parseAcceptLanguage } from "intl-parse-accept-language";
import {
  createI18n,
  DEFAULT_LANGUAGE,
  isLanguage,
  LANGUAGE_COOKIE,
  type Language,
} from "./i18n";

/**
 * Picks the language to render a request in.
 *
 * Order: the language cookie set by the switcher, then the first supported
 * language in the browser's `Accept-Language` header, then English.
 *
 * @param request - The incoming request
 * @returns A supported language
 */
export function getLocale(request: Request): Language {
  // Parsed here rather than through `~/utils/cookies.server`: every loader
  // calls this, and route tests mock that module wholesale.
  const fromCookie = parseCookies(request.headers.get("cookie") ?? "")[
    LANGUAGE_COOKIE
  ];
  if (isLanguage(fromCookie)) return fromCookie;

  const fromHeader = parseAcceptLanguage(request.headers.get("accept-language"))
    // "ca-ES" → "ca"
    .map((tag) => tag.split("-")[0].toLowerCase())
    .find(isLanguage);

  return fromHeader ?? DEFAULT_LANGUAGE;
}

/**
 * Returns a translation function for the request's language, for text a
 * loader or action produces (page headings, messages returned to the page).
 *
 * @param request - The incoming request
 * @returns i18next's `t`, bound to the request's language
 */
export function getT(request: Request) {
  return createI18n(getLocale(request)).t;
}
