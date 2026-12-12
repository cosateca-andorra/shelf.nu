import { Trans } from "react-i18next";
import type {
  LoaderFunctionArgs,
  MetaFunction,
  ShouldRevalidateFunction,
} from "react-router";
import { data, Link, Outlet, useLoaderData, useMatches } from "react-router";
import { ErrorContent } from "~/components/errors";
import Header from "~/components/layout/header";
import HorizontalTabs from "~/components/layout/horizontal-tabs";
import { SectionLinksProvider } from "~/components/shared/card";
import { isLanguageChange } from "~/components/shared/language-switcher";
import When from "~/components/when/when";
import { useSectionHashSync } from "~/hooks/use-section-hash-sync";
import { getT } from "~/i18n.server";
import type { RouteHandleWithName } from "~/modules/types";
import { appendToMetaTitle } from "~/utils/append-to-meta-title";
import { makeShelfError, ShelfError } from "~/utils/error";
import { payload, error } from "~/utils/http.server";
import { isPersonalOrg } from "~/utils/organization";
import {
  SETTINGS_LAYOUT_GATES,
  visibleSettingsTabs,
} from "~/utils/permissions/settings-tabs";
import { requireAnyPermission } from "~/utils/roles.server";

export const handle = {
  breadcrumb: () => (
    <Link to="/settings">
      <Trans i18nKey="settings.layout.title" />
    </Link>
  ),
};

/**
 * Settings layout. Admits a member who can see at least one settings tab and
 * hands the component the tabs they may see.
 *
 * Each settings page keeps its own gate, so this layout grants nothing by
 * itself: hiding a tab never stands in for the page's own check.
 *
 * @see {@link file://../../utils/permissions/settings-tabs.ts}
 */
export async function loader({ context, request }: LoaderFunctionArgs) {
  const t = getT(request);
  const authSession = context.getSession();
  const { userId } = authSession;

  try {
    const { currentOrganization, roles } = await requireAnyPermission({
      userId,
      request,
      anyOf: SETTINGS_LAYOUT_GATES,
    });

    const _isPersonalOrg = isPersonalOrg(currentOrganization);
    const tabs = visibleSettingsTabs({
      roles,
      isPersonalOrg: _isPersonalOrg,
    }).map(({ to, content }) => ({
      to,
      // English tab names doubles as its translation key.
      content: t(`settings.tabs.${content}`, { defaultValue: content }),
    }));

    if (tabs.length === 0) {
      // A permission that opens a tab only in team workspaces (Bookings,
      // Emails) admits no one to a personal workspace's settings.
      throw new ShelfError({
        cause: null,
        title: t("settings.layout.unauthorizedTitle"),
        message: t("settings.layout.noPermission"),
        additionalData: { userId },
        status: 403,
        label: "Permission",
        shouldBeCaptured: false,
      });
    }

    return payload({
      header: {
        title: t("settings.layout.title"),
        subHeading: t("settings.layout.subheading"),
      },
      _isPersonalOrg,
      tabs,
    });
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    throw data(error(reason), { status: reason.status });
  }
}

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: data ? appendToMetaTitle(data.header.title) : "" },
];

/**
 * The loader builds no data that changes on navigation, so it reruns only on
 * a language change, which retranslates the strings it builds.
 */
export const shouldRevalidate: ShouldRevalidateFunction = ({ formData }) =>
  isLanguageChange(formData);

export default function SettingsPage() {
  const { tabs } = useLoaderData<typeof loader>();
  // Settings cards are linkable: a link opens the page at its card, and the
  // URL hash follows the card being read. `SectionLinksProvider` below gives
  // each card title its copy-link button.
  useSectionHashSync();

  const matches = useMatches();
  const currentRoute: RouteHandleWithName = matches[matches.length - 1];
  return (
    <>
      <Header hidePageDescription />
      <When
        truthy={
          !["$userId.assets", "$userId.bookings", "$userId.notes"].includes(
            currentRoute?.handle?.name
          )
        }
      >
        <HorizontalTabs items={tabs} />
      </When>
      <SectionLinksProvider>
        <Outlet />
      </SectionLinksProvider>
    </>
  );
}

export const ErrorBoundary = () => <ErrorContent />;
