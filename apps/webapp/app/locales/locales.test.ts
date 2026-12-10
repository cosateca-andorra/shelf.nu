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
});
