/**
 * RuleTester coverage for `no-untranslated-jsx-text`.
 *
 * Run via the webapp test runner:
 * `pnpm webapp:test -- --run eslint-local-rules/no-untranslated-jsx-text.test.cjs`.
 *
 * @see {@link file://./no-untranslated-jsx-text.cjs}
 */

const { RuleTester } = require("eslint");
const rule = require("./no-untranslated-jsx-text.cjs");

const ruleTester = new RuleTester({
  parser: require.resolve("@typescript-eslint/parser"),
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: "module",
    ecmaFeatures: { jsx: true },
  },
});

ruleTester.run("no-untranslated-jsx-text", rule, {
  valid: [
    { code: `<p>{t("Save changes")}</p>` },
    { code: `<Input label={t("Name")} placeholder={t("Search")} />` },
    // No letters: separators, numbers and whitespace are not words to translate.
    { code: `<span> · {count} / 42 </span>` },
    // Computed props are someone else's job to translate.
    { code: `<img alt={asset.title} />` },
    // Non-text props hold identifiers, not copy.
    { code: `<Button type="button" variant="secondary" />` },
    // <Trans> children are replaced by the translated i18nKey.
    { code: `<Trans i18nKey="x">Hello <b>world</b></Trans>` },
  ],
  invalid: [
    { code: `<p>Save changes</p>`, errors: [{ messageId: "text" }] },
    { code: `<p>Guardar canvis</p>`, errors: [{ messageId: "text" }] },
    { code: `<Input label="Name" />`, errors: [{ messageId: "prop" }] },
    {
      code: `<input placeholder={"Search"} />`,
      errors: [{ messageId: "prop" }],
    },
    { code: "<img alt={`Logo`} />", errors: [{ messageId: "prop" }] },
    { code: `<a aria-label="Close" title="Close" />`, errors: 2 },
  ],
});
