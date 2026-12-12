/**
 * Translation resources for every supported language.
 *
 * Each language is split into one JSON file per app area (`common`, `assets`,
 * ...). They are merged here into a single `translation` namespace, so keys
 * read as `t("assets.list.title")`. Add a new area by importing its file for
 * every language below.
 *
 * The `messages` namespace translates English sentences that arrive as
 * messages (server errors, notifications). Its keys are the English text
 * itself, so English needs no file; `messages.test.ts` fails when a key no
 * longer appears in the source.
 *
 * @see {@link file://./../i18n.ts} where these resources are loaded
 */
import ca from "./ca";
import en from "./en";

/** All translations, keyed by language, in i18next's resource shape. */
export const resources = {
  ca,
  en,
};
