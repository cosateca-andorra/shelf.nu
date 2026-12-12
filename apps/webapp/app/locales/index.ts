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
import caAdminTools from "./ca/admin-tools.json";
import caAdmin from "./ca/admin.json";
import caAssets from "./ca/assets.json";
import caAudits from "./ca/audits.json";
import caAuth from "./ca/auth.json";
import caBookings from "./ca/bookings.json";
import caCommon from "./ca/common.json";
import caKits from "./ca/kits.json";
import caList from "./ca/list.json";
import caLocations from "./ca/locations.json";
import caMessagesAssets from "./ca/messages/assets.json";
import caMessagesBookings from "./ca/messages/bookings.json";
import caMessagesCommon from "./ca/messages/common.json";
import caMessagesKitsAudits from "./ca/messages/kits-audits.json";
import caMessagesRest from "./ca/messages/rest.json";
import caMessagesServer from "./ca/messages/server.json";
import caNav from "./ca/nav.json";
import caPages from "./ca/pages.json";
import caScanner from "./ca/scanner.json";
import caSettings from "./ca/settings.json";
import caShared from "./ca/shared.json";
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
  ca: {
    translation: {
      ...caCommon,
      ...caNav,
      ...caList,
      ...caAuth,
      ...caShared,
      ...caAssets,
      ...caBookings,
      ...caSettings,
      ...caKits,
      ...caLocations,
      ...caPages,
      ...caAudits,
      ...caScanner,
      ...caAdmin,
      ...caAdminTools,
    },
    messages: {
      ...caMessagesCommon,
      ...caMessagesBookings,
      ...caMessagesAssets,
      ...caMessagesRest,
      ...caMessagesKitsAudits,
      ...caMessagesServer,
    },
  },
};
