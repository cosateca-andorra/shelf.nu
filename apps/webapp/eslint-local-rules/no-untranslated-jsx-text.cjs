/**
 * ESLint rule: no-untranslated-jsx-text
 *
 * Flags user-facing text written as a literal in JSX instead of going through
 * `t()` from react-i18next. Upstream features arrive with hardcoded English and
 * merge cleanly, so this rule is what lists the strings each sync leaves to
 * translate.
 *
 * Reports:
 * - JSX text containing a letter (`<p>Save changes</p>`)
 * - String literals in user-facing props (`label`, `placeholder`, `title`,
 *   `alt`, `aria-label`)
 *
 * Skips text with no letters (`·`, `/`, `42`) and the children of `<Trans>`,
 * which react-i18next replaces with the translated `i18nKey`.
 *
 * ❌ Bad:
 * <p>Save changes</p>
 * <Input label="Name" />
 *
 * ✅ Good:
 * <p>{t("Save changes")}</p>
 * <Input label={t("Name")} />
 */

/** Props whose string value is shown to, or read out to, the user. */
const TEXT_PROPS = new Set([
  "label",
  "placeholder",
  "title",
  "alt",
  "aria-label",
]);

/** True when the text holds at least one letter in any script. */
const hasLetter = (text) => /\p{L}/u.test(text);

/** True when the node sits inside a `<Trans>` element. */
function insideTrans(node) {
  for (let p = node.parent; p; p = p.parent) {
    if (
      p.type === "JSXElement" &&
      p.openingElement.name.type === "JSXIdentifier" &&
      p.openingElement.name.name === "Trans"
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Returns the literal string a prop value holds, or null when it is computed.
 * Covers `label="x"`, `label={"x"}` and `label={`x`}` with no expressions.
 */
function literalValue(value) {
  if (!value) return null;
  if (value.type === "Literal" && typeof value.value === "string") {
    return value.value;
  }
  if (value.type !== "JSXExpressionContainer") return null;
  const e = value.expression;
  if (e.type === "Literal" && typeof e.value === "string") return e.value;
  if (e.type === "TemplateLiteral" && e.expressions.length === 0) {
    return e.quasis[0].value.cooked;
  }
  return null;
}

module.exports = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Require user-facing JSX text to go through t()",
      recommended: false,
    },
    schema: [],
    messages: {
      text: 'Untranslated text "{{text}}". Wrap it in t().',
      prop: 'Untranslated {{prop}} "{{text}}". Pass t("...") instead.',
    },
  },

  create(context) {
    return {
      JSXText(node) {
        // Collapse JSX line wrapping so the message reads as one line.
        const text = node.value.replace(/\s+/g, " ").trim();
        if (!hasLetter(text) || insideTrans(node)) return;
        context.report({ node, messageId: "text", data: { text } });
      },

      JSXAttribute(node) {
        if (node.name.type !== "JSXIdentifier") return;
        if (!TEXT_PROPS.has(node.name.name)) return;
        const text = literalValue(node.value);
        if (text === null || !hasLetter(text)) return;
        context.report({
          node,
          messageId: "prop",
          data: { prop: node.name.name, text: text.trim() },
        });
      },
    };
  },
};
