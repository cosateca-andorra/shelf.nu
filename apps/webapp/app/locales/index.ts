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
import enAdminTools from "./en/admin-tools.json";
import enAdmin from "./en/admin.json";
import enAssets from "./en/assets.json";
import enAudits from "./en/audits.json";
import enAuth from "./en/auth.json";
import enBookings from "./en/bookings.json";
import enCommon from "./en/common.json";
import enKits from "./en/kits.json";
import enList from "./en/list.json";
import enLocations from "./en/locations.json";
import enNav from "./en/nav.json";
import enPages from "./en/pages.json";
import enScanner from "./en/scanner.json";
import enSettings from "./en/settings.json";
import enShared from "./en/shared.json";

/** All translations, keyed by language, in i18next's resource shape. */
export const resources = {
  en: {
    translation: {
      ...enCommon,
      ...enNav,
      ...enList,
      ...enAuth,
      ...enShared,
      ...enAssets,
      ...enBookings,
      ...enSettings,
      ...enKits,
      ...enLocations,
      ...enPages,
      ...enAudits,
      ...enScanner,
      ...enAdmin,
      ...enAdminTools,
    },
  },
  ca,
};
