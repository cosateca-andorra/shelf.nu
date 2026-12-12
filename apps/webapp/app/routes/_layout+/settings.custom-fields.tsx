import { deleteConfirmationMatches } from "@shelf/labels";
import { Trans } from "react-i18next";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, Link, Outlet } from "react-router";
import { z } from "zod";
import { ErrorContent } from "~/components/errors";
import { getT } from "~/i18n.server";
import {
  softDeleteCustomField,
  getCustomField,
} from "~/modules/custom-field/service.server";
import { appendToMetaTitle } from "~/utils/append-to-meta-title";
import { sendNotification } from "~/utils/emitter/send-notification.server";
import { ShelfError, makeShelfError } from "~/utils/error";
import { payload, error, parseData } from "~/utils/http.server";

import {
  PermissionAction,
  PermissionEntity,
} from "~/utils/permissions/permission.data";
import { requirePermission } from "~/utils/roles.server";

export const meta = () => [
  { title: appendToMetaTitle("Custom fields settings") },
];

export async function loader({ context, request }: LoaderFunctionArgs) {
  const authSession = context.getSession();
  const { userId } = authSession;

  try {
    await requirePermission({
      userId: authSession.userId,
      request,
      entity: PermissionEntity.customField,
      action: PermissionAction.read,
    });

    return payload(null);
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    throw data(error(reason), { status: reason.status });
  }
}

export async function action({ context, request }: ActionFunctionArgs) {
  const t = getT(request);
  const authSession = context.getSession();
  const { userId } = authSession;

  try {
    const { organizationId } = await requirePermission({
      userId: authSession.userId,
      request,
      entity: PermissionEntity.customField,
      action: PermissionAction.delete,
    });

    const { id, confirmation } = parseData(
      await request.formData(),
      z.object({
        id: z.string(),
        confirmation: z
          .string()
          .min(1, t("settings.customFields.confirmRequired"))
          .transform((value) => value.trim()),
      }),
      { additionalData: { userId } }
    );

    const customField = await getCustomField({ id, organizationId });

    // The shared typed-confirmation rule, the same one the dialog applies.
    if (!deleteConfirmationMatches(confirmation, customField.name)) {
      throw new ShelfError({
        cause: null,
        message: t("settings.customFields.confirmMismatch"),
        additionalData: {
          userId,
          customFieldId: id,
          confirmation,
          expected: customField.name,
        },
        label: "Custom fields",
        status: 400,
        shouldBeCaptured: false,
      });
    }

    await softDeleteCustomField({ id, organizationId });

    sendNotification({
      title: t("settings.customFields.deletedTitle"),
      message: t("settings.customFields.deletedMessage", {
        name: customField.name,
      }),
      icon: { name: "success", variant: "success" },
      senderId: userId,
    });

    return payload({ success: true });
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    return data(error(reason), { status: reason.status });
  }
}

export const handle = {
  breadcrumb: () => (
    <Link to="/settings/custom-fields">
      <Trans i18nKey="settings.customFields.header" />
    </Link>
  ),
};

// export const shouldRevalidate = () => false;

export default function CustomFieldsPage() {
  return <Outlet />;
}

export const ErrorBoundary = () => <ErrorContent />;
