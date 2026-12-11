import { Trans, useTranslation } from "react-i18next";
import { data } from "react-router";
import type {
  MetaFunction,
  LoaderFunctionArgs,
  ActionFunctionArgs,
} from "react-router";
import RemindersTable from "~/components/asset-reminder/reminders-table";
import Header from "~/components/layout/header";
import type { HeaderData } from "~/components/layout/header/types";
import { getT } from "~/i18n.server";
import { getPaginatedAndFilterableReminders } from "~/modules/asset-reminder/service.server";
import {
  REMINDER_INTENT_PERMISSION,
  readReminderIntent,
  resolveRemindersActions,
} from "~/modules/asset-reminder/utils.server";
import { getOrganizationTierLimit } from "~/modules/tier/service.server";
import { appendToMetaTitle } from "~/utils/append-to-meta-title";
import { makeShelfError } from "~/utils/error";
import { payload, error } from "~/utils/http.server";
import {
  PermissionAction,
  PermissionEntity,
} from "~/utils/permissions/permission.data";
import { requirePermission } from "~/utils/roles.server";
import { canUseRecurringReminders } from "~/utils/subscription.server";

export async function loader({ context, request }: LoaderFunctionArgs) {
  const authSession = context.getSession();
  const { userId } = authSession;
  const t = getT(request);

  try {
    const { organizationId, organizations } = await requirePermission({
      userId,
      request,
      entity: PermissionEntity.assetReminders,
      action: PermissionAction.read,
    });

    const [
      { page, perPage, reminders, totalPages, totalReminders, search },
      tierLimit,
    ] = await Promise.all([
      getPaginatedAndFilterableReminders({
        organizationId,
        request,
      }),
      getOrganizationTierLimit({ organizationId, organizations }),
    ]);

    const header: HeaderData = { title: t("nav.reminders") };
    const modelName = {
      singular: "reminder",
      plural: "reminders",
    };

    return payload({
      header,
      modelName,
      items: reminders,
      totalItems: totalReminders,
      page,
      perPage,
      totalPages,
      searchFieldLabel: t("pages.reminders.search.label"),
      searchFieldTooltip: {
        title: t("pages.reminders.search.label"),
        text: t("pages.reminders.search.tooltip"),
      },
      search,
      canUseRecurringReminders: canUseRecurringReminders(tierLimit),
    });
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    throw data(error(reason), { status: reason.status });
  }
}

export async function action({ context, request }: ActionFunctionArgs) {
  const authSession = context.getSession();
  const userId = authSession.userId;

  try {
    // Editing and deleting a reminder have their own permissions.
    const intent = await readReminderIntent(request);
    const { organizationId, organizations } = await requirePermission({
      userId,
      request,
      entity: PermissionEntity.assetReminders,
      action: REMINDER_INTENT_PERMISSION[intent],
    });

    return await resolveRemindersActions({
      request,
      organizationId,
      organizations,
      userId,
    });
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    return data(error(reason), { status: reason.status });
  }
}

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: appendToMetaTitle(data?.header.title) },
];

export default function Reminders() {
  const { t } = useTranslation();
  return (
    <>
      <Header
        subHeading={
          <>
            <Trans
              i18nKey="pages.reminders.createHint"
              values={{ action: t("pages.reminders.createHintAction") }}
              components={{ b: <b /> }}
            />
          </>
        }
      />
      <RemindersTable />
    </>
  );
}
