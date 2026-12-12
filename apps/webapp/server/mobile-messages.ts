/**
 * Mobile API error messages in English.
 *
 * Validation messages are translation keys (`shared.validation.required`,
 * see `~/utils/zod-config`) that the webapp translates when it renders them.
 * The companion app shows `error.message` exactly as it receives it, so every
 * mobile route would send it a raw key. This middleware turns the message of
 * each mobile error response into English at the one place every mobile
 * response passes through. That keeps the mobile API contract unchanged
 * without touching each route.
 *
 * @see {@link file://./index.ts} where it is mounted
 * @see {@link file://../app/i18n.ts} `translateMessage`
 */
import type { MiddlewareHandler } from "hono";
import { createI18n, translateMessage } from "~/i18n";
import { guardWhen, isMobileApiPath } from "./path-guards";

/** English `t`, built once: the companion app is not translated. */
const englishT = createI18n("en").t;

/** A mobile error body: `{ error: { message } }` plus anything else. */
type MobileErrorBody = { error?: { message?: unknown } };

/**
 * Rewrites `error.message` of mobile API error responses into English.
 *
 * Only JSON responses with a 4xx/5xx status are read; success responses
 * stream through untouched. A message that is already plain English is left
 * as sent.
 *
 * @returns A middleware for `server.use("*", ...)`
 */
export function mobileMessagesInEnglish(): MiddlewareHandler {
  return guardWhen(isMobileApiPath, async (c, next) => {
    await next();
    const res = c.res;
    if (
      res.status < 400 ||
      !res.headers.get("content-type")?.includes("application/json")
    ) {
      return;
    }

    const body = (await res
      .clone()
      .json()
      .catch(() => null)) as MobileErrorBody | null;
    const error = body?.error;
    const message = error?.message;
    if (typeof message !== "string") return;

    const english = translateMessage(englishT, message);
    if (english === message) return;

    const headers = new Headers(res.headers);
    headers.delete("content-length");
    c.res = new Response(
      JSON.stringify({
        ...body,
        error: { ...error, message: english },
      }),
      { status: res.status, statusText: res.statusText, headers }
    );
  });
}
