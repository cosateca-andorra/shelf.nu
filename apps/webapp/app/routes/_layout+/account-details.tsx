import { Trans, useTranslation } from "react-i18next";
import type {
  LoaderFunctionArgs,
  MetaFunction,
  ShouldRevalidateFunction,
} from "react-router";
import { data, Link, Outlet, useRouteLoaderData } from "react-router";
import { ErrorContent } from "~/components/errors";
import Header from "~/components/layout/header";
import HorizontalTabs from "~/components/layout/horizontal-tabs";
import { isLanguageChange } from "~/components/shared/language-switcher";
import { getT } from "~/i18n.server";
import type { loader as layoutLoader } from "~/routes/_layout+/_layout";
import { appendToMetaTitle } from "~/utils/append-to-meta-title";
import { makeShelfError } from "~/utils/error";
import { payload, error } from "~/utils/http.server";
import {
  PermissionAction,
  PermissionEntity,
} from "~/utils/permissions/permission.data";
import { requirePermission } from "~/utils/roles.server";

export const handle = {
  breadcrumb: () => (
    <Link to="/account-details">
      <Trans i18nKey="settings.account.title" />
    </Link>
  ),
};

export async function loader({ context, request }: LoaderFunctionArgs) {
  const t = getT(request);
  const authSession = context.getSession();
  const { userId } = authSession;
  try {
    await requirePermission({
      userId,
      request,
      entity: PermissionEntity.userData,
      action: PermissionAction.read,
    });

    const title = t("settings.account.title");
    const subHeading = t("settings.layout.subheading");
    const header = {
      title,
      subHeading,
    };

    return payload({ header });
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

export default function AccountDetailsPage() {
  const { t } = useTranslation();
  const items = [
    { to: "general", content: t("settings.accountTabs.General") },
    { to: "workspace", content: t("settings.accountTabs.Workspaces") },
    { to: "calendars", content: t("settings.accountTabs.Calendars") },
    { to: "notifications", content: t("settings.accountTabs.Notifications") },
  ];

  const enablePremium = useRouteLoaderData<typeof layoutLoader>(
    "routes/_layout+/_layout"
  )?.enablePremium;

  if (enablePremium) {
    items.push({
      to: "subscription",
      content: t("settings.accountTabs.Subscription"),
    });
  }

  return (
    <>
      <Header hidePageDescription />
      <HorizontalTabs items={items} />
      <div>
        <Outlet />
      </div>
    </>
  );
}

export const ErrorBoundary = () => <ErrorContent />;
