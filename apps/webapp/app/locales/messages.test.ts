// @vitest-environment node
/**
 * Every `messages` catalog key is an English sentence the app sends. A key
 * that no longer appears in the source means the English text was reworded,
 * and that language would silently show English again: update the key.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resources } from ".";

const APP_DIR = join(__dirname, "..");

/** Every non-test source file under `app/`, outside the locale files. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return path.endsWith("locales") ? [] : sourceFiles(path);
    }
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("messages catalog", () => {
  // The shared `@shelf/labels` wording is translated here too, so its source
  // counts as a place a sentence may come from.
  const source = [
    ...sourceFiles(APP_DIR),
    join(APP_DIR, "../../../packages/labels/index.js"),
  ]
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");

  const catalogs = Object.entries(resources).flatMap(([lng, namespaces]) =>
    "messages" in namespaces ? [[lng, namespaces.messages] as const] : []
  );

  // Every quoted string literal in the source, for a fast exact match; the
  // slow substring search runs only for sentences that are not a whole literal.
  const literals = new Set(
    Array.from(
      source.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'/g),
      (match) => match[1] ?? match[2]
    )
  );

  it.each(catalogs)(
    "%s keys are sentences the app still sends",
    (_, catalog) => {
      const stale = Object.keys(catalog).filter(
        (sentence) => !literals.has(sentence) && !source.includes(sentence)
      );
      expect(stale).toEqual([]);
    }
  );
});
