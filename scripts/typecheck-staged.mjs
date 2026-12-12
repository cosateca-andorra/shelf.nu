#!/usr/bin/env node
/**
 * Pre-commit typecheck of the staged webapp files only.
 *
 * Builds a TypeScript program from apps/webapp/tsconfig.json whose roots are
 * the staged files plus every project file that declares global types
 * (`.d.ts`, `declare module`, `declare global`), then reports
 * diagnostics for the staged files alone. Imports are still resolved and
 * their types read, so a staged file that misuses an API is caught, but the
 * bodies of unstaged files are never checked. The full-project check stays in
 * `pnpm webapp:validate` and CI.
 *
 * A change to a staged file can break an unstaged caller; only the full check
 * sees that.
 *
 * Usage (lefthook passes repo-root-relative paths):
 *   node scripts/typecheck-staged.mjs apps/webapp/app/foo.tsx ...
 *
 * @see lefthook.yml
 */

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "..");
const webapp = path.join(repoRoot, "apps/webapp");

const staged = process.argv
  .slice(2)
  .map((f) => path.resolve(repoRoot, f))
  // A rename can leave a path that no longer exists on disk.
  .filter((f) => existsSync(f) && !f.endsWith(".d.ts"));

if (staged.length === 0) process.exit(0);

// Use the webapp's own TypeScript so the result matches `tsc -b`.
const ts = createRequire(path.join(webapp, "package.json"))("typescript");

const config = ts.getParsedCommandLineOfConfigFile(
  path.join(webapp, "tsconfig.json"),
  {},
  { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} }
);

// Files that add global types: declaration files, and regular modules that
// augment a module or the global scope (e.g. server/index.ts types the
// react-router load context). Without them the staged files see `unknown`.
const AUGMENTS = /^\s*declare\s+(module|global)\b/m;
const declarations = config.fileNames.filter(
  (f) => f.endsWith(".d.ts") || AUGMENTS.test(readFileSync(f, "utf8"))
);
const program = ts.createProgram({
  rootNames: [...declarations, ...staged],
  options: config.options,
});

const diagnostics = [
  ...program.getGlobalDiagnostics(),
  ...staged.flatMap((f) => {
    const sf = program.getSourceFile(f);
    return sf
      ? [
          ...program.getSyntacticDiagnostics(sf),
          ...program.getSemanticDiagnostics(sf),
        ]
      : [];
  }),
];

if (diagnostics.length > 0) {
  console.error(
    ts.formatDiagnosticsWithColorAndContext(diagnostics, {
      getCanonicalFileName: (f) => f,
      getCurrentDirectory: () => webapp,
      getNewLine: () => "\n",
    })
  );
  process.exit(1);
}
