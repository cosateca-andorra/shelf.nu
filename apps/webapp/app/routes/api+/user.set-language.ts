/**
 * Stores the language the user picked in the `lng` cookie.
 *
 * Submitted by the language switcher through a fetcher with
 * `intent=setLanguage`; the root `shouldRevalidate` re-runs the root loader
 * for that intent so the page re-renders in the new language.
 *
 * Works without a session: the language is a browser preference, not account
 * data, and the cookie only ever holds a validated language code.
 *
 * @see {@link file://./../../components/shared/language-switcher.tsx}
 */
import { type ActionFunctionArgs, data } from "react-router";
import { z } from "zod";
import { LANGUAGE_COOKIE, SUPPORTED_LANGUAGES } from "~/i18n";
import { makeShelfError } from "~/utils/error";
import { error, parseData, payload } from "~/utils/http.server";

/** One year, in seconds. */
const ONE_YEAR = 60 * 60 * 24 * 365;

export async function action({ request }: ActionFunctionArgs) {
  try {
    const { language } = parseData(
      await request.formData(),
      z.object({ language: z.enum(SUPPORTED_LANGUAGES) })
    );

    return data(payload({ language }), {
      headers: {
        "Set-Cookie": `${LANGUAGE_COOKIE}=${language}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`,
      },
    });
  } catch (cause) {
    const reason = makeShelfError(cause);
    return data(error(reason), { status: reason.status });
  }
}
