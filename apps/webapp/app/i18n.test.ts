/**
 * Message translation: keys, keys with values, and English sentences looked up
 * in the `messages` catalog.
 */
import { describe, expect, it } from "vitest";
import { createI18n, translateMessage } from "./i18n";

describe("translateMessage", () => {
  const ca = createI18n("ca").t;
  const en = createI18n("en").t;

  it("translates an English sentence from the messages catalog", () => {
    expect(translateMessage(ca, "Sorry, something went wrong.")).toBe(
      "Ho sentim, alguna cosa ha anat malament."
    );
    expect(translateMessage(en, "Sorry, something went wrong.")).toBe(
      "Sorry, something went wrong."
    );
  });

  it("returns an unknown sentence unchanged, even with dots and colons", () => {
    expect(translateMessage(ca, "Unknown: not. a key.")).toBe(
      "Unknown: not. a key."
    );
  });

  it("still translates keys", () => {
    expect(translateMessage(en, "validation.email")).not.toBe(
      "validation.email"
    );
  });
});
