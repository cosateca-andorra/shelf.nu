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
import caAuth from "./ca/auth.json";
import caCommon from "./ca/common.json";
import caKits from "./ca/kits.json";
import caList from "./ca/list.json";
import caLocations from "./ca/locations.json";
import caNav from "./ca/nav.json";
import enAuth from "./en/auth.json";
import enCommon from "./en/common.json";
import enKits from "./en/kits.json";
import enList from "./en/list.json";
import enLocations from "./en/locations.json";
import enNav from "./en/nav.json";

/** All translations, keyed by language, in i18next's resource shape. */
export const resources = {
  en: {
    translation: {
      ...enCommon,
      ...enNav,
      ...enList,
      ...enAuth,
      ...enKits,
      ...enLocations,
    },
  },
  ca: {
    translation: {
      ...caCommon,
      ...caNav,
      ...caList,
      ...caAuth,
      ...caKits,
      ...caLocations,
    },
  },
};
