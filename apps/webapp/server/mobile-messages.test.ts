/**
 * Mobile API error messages reach the companion app in English, never as
 * translation keys.
 *
 * @see {@link file://./mobile-messages.ts}
 */
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { withParams } from "~/i18n";
import { REQUIRED_MESSAGE } from "~/utils/zod-config";
import { mobileMessagesInEnglish } from "./mobile-messages";

// @vitest-environment node

/** An app whose routes answer `{ error: { message } }` like mobile routes. */
function appReturning(message: string, status = 400) {
  const app = new Hono();
  app.use("*", mobileMessagesInEnglish());
  app.all("*", (c) => c.json({ error: { message, extra: 1 } }, status as 400));
  return app;
}

async function messageOf(app: Hono, path: string) {
  const res = await app.request(path);
  return ((await res.json()) as { error: { message: string } }).error;
}

describe("mobileMessagesInEnglish", () => {
  it("turns a validation key into English on mobile routes", async () => {
    const error = await messageOf(
      appReturning(REQUIRED_MESSAGE),
      "/api/mobile/asset/update-location"
    );
    expect(error).toEqual({ message: "Required", extra: 1 });
  });

  it("fills in the values of a key with params", async () => {
    const error = await messageOf(
      appReturning(withParams("shared.validation.minChars", { n: 4 })),
      "/API/Mobile/me/"
    );
    expect(error.message).toBe("Must be at least 4 characters");
  });

  it("leaves English messages as sent", async () => {
    const error = await messageOf(
      appReturning("Request body must be valid JSON."),
      "/api/mobile/me"
    );
    expect(error.message).toBe("Request body must be valid JSON.");
  });

  it("leaves non-mobile routes alone", async () => {
    const error = await messageOf(appReturning(REQUIRED_MESSAGE), "/assets");
    expect(error.message).toBe(REQUIRED_MESSAGE);
  });
});
