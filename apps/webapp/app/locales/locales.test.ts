/**
 * Keeps every language's translation keys identical to English, so a string
 * extracted in English always ships with its Catalan counterpart.
 */
import { describe, expect, it } from "vitest";
import { resources } from ".";

/** Flattens a nested translation tree into sorted dot-separated keys. */
function keysOf(tree: object, prefix = ""): string[] {
  return Object.entries(tree)
    .flatMap(([key, value]) =>
      typeof value === "object" && value !== null
        ? keysOf(value, `${prefix}${key}.`)
        : [`${prefix}${key}`]
    )
    .sort();
}

describe("translation resources", () => {
  const english = keysOf(resources.en.translation);

  it.each(Object.keys(resources))("%s has the same keys as English", (lng) => {
    const language = lng as keyof typeof resources;
    expect(keysOf(resources[language].translation)).toEqual(english);
  });

  /**
   * `<Trans>` parses translations as HTML, so a tag named after a void element
   * (`<link>`, `<img>`, `<br>`, ...) closes at once and drops its text: the
   * component renders empty. Name such components `anchor`, `b`, `strong`.
   */
  it.each(Object.keys(resources))(
    "%s never uses an HTML void element as a Trans tag",
    (lng) => {
      const language = lng as keyof typeof resources;
      const VOID_TAG =
        /<\/?(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)>/;
      const offending = Object.entries(
        flatten(resources[language].translation)
      ).filter(([, text]) => VOID_TAG.test(text));
      expect(offending).toEqual([]);
    }
  );
});

/** Flattens a nested translation tree into `{ "a.b.c": text }`. */
function flatten(tree: object, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tree).flatMap(([key, value]) =>
      typeof value === "object" && value !== null
        ? Object.entries(flatten(value, `${prefix}${key}.`))
        : [[`${prefix}${key}`, String(value)]]
    )
  );
}
