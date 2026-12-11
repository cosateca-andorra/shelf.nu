/**
 * Translation resources for every supported language.
 *
 * Each language is split into one JSON file per app area (`common`, `assets`,
 * ...). They are merged here into a single `translation` namespace, so keys
 * read as `t("assets.list.title")`. Add a new area by importing its file for
 * every language below.
 *
 * @see {@link file://./../i18n.ts} where these resources are loaded
 */
import caAudits from "./ca/audits.json";
import caAuth from "./ca/auth.json";
import caCommon from "./ca/common.json";
import caList from "./ca/list.json";
import caNav from "./ca/nav.json";
import caScanner from "./ca/scanner.json";
import enAudits from "./en/audits.json";
import enAuth from "./en/auth.json";
import enCommon from "./en/common.json";
import enList from "./en/list.json";
import enNav from "./en/nav.json";
import enScanner from "./en/scanner.json";

/** All translations, keyed by language, in i18next's resource shape. */
export const resources = {
  en: {
    translation: {
      ...enCommon,
      ...enNav,
      ...enList,
      ...enAuth,
      ...enAudits,
      ...enScanner,
    },
  },
  ca: {
    translation: {
      ...caCommon,
      ...caNav,
      ...caList,
      ...caAuth,
      ...caAudits,
      ...caScanner,
    },
  },
};
