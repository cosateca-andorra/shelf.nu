import { useTranslation } from "react-i18next";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, redirect, useActionData, useNavigation } from "react-router";
import { useZorm } from "react-zorm";
import { z } from "zod";
import { Form } from "~/components/custom-form";
import Input from "~/components/forms/input";
import { UserIcon } from "~/components/icons/library";
import { Button } from "~/components/shared/button";
import { db } from "~/database/db.server";
import { useAutoFocus } from "~/hooks/use-auto-focus";
import { getT } from "~/i18n.server";
import styles from "~/styles/layout/custom-modal.css?url";
import { appendToMetaTitle } from "~/utils/append-to-meta-title";

import { sendNotification } from "~/utils/emitter/send-notification.server";
import { makeShelfError } from "~/utils/error";
import { isFormProcessing } from "~/utils/form";
import { payload, error, parseData } from "~/utils/http.server";
import {
  PermissionAction,
  PermissionEntity,
} from "~/utils/permissions/permission.data";
import { requirePermission } from "~/utils/roles.server";
export const meta = () => [{ title: appendToMetaTitle("Add team member") }];

/**
 * Opens the add-member modal for callers who may create team members.
 *
 * @throws {ShelfError} 403 when the caller lacks `nonRegisteredMember: create`
 */
export async function loader({ context, request }: LoaderFunctionArgs) {
  const authSession = context.getSession();
  const { userId } = authSession;

  try {
    await requirePermission({
      userId,
      request,
      entity: PermissionEntity.nonRegisteredMember,
      action: PermissionAction.create,
    });

    return payload({
      showModal: true,
    });
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    throw data(error(reason), { status: reason.status });
  }
}

/** Form schema for a non-registered team member's name. */
export const NewOrEditMemberSchema = z.object({
  // Trim BEFORE the length check: `" "` is one character, so it satisfies
  // `min(1)` and is then stored as the empty string.
  name: z.string().trim().min(1, "settings.validation.nameRequired"),
});

/**
 * Creates a non-registered team member in the caller's organization.
 *
 * @returns A redirect to the non-registered members list, or the failure with its status
 */
export async function action({ context, request }: ActionFunctionArgs) {
  const t = getT(request);
  const authSession = context.getSession();
  const { userId } = authSession;

  try {
    const { organizationId } = await requirePermission({
      userId,
      request,
      entity: PermissionEntity.nonRegisteredMember,
      action: PermissionAction.create,
    });

    const payload = parseData(await request.formData(), NewOrEditMemberSchema);

    const { name } = payload;

    await db.teamMember.create({
      data: {
        name: name.trim(),
        organizationId,
      },
    });

    sendNotification({
      title: t("settings.nrm.addedTitle"),
      message: t("settings.nrm.addedMessage"),
      icon: { name: "success", variant: "success" },
      senderId: userId,
    });

    return redirect(`/settings/team/nrm`);
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    return data(error(reason), { status: reason.status });
  }
}

export function links() {
  return [{ rel: "stylesheet", href: styles }];
}

export default function AddMember() {
  const { t } = useTranslation();
  const zo = useZorm("NewMember", NewOrEditMemberSchema);

  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const disabled = isFormProcessing(navigation.state);

  /** Focus the name field when the modal route mounts (replaces autoFocus). */
  const nameInputRef = useAutoFocus<HTMLInputElement>();

  return (
    <>
      <div className="modal-content-wrapper">
        <div className="mb-4 inline-flex size-8 items-center justify-center  rounded-full bg-primary-100 p-2 text-primary-600">
          <UserIcon />
        </div>
        <div className="mb-5">
          <h4>{t("settings.nrm.addTitle")}</h4>
          <p>{t("settings.nrm.addText")}</p>
        </div>
        <Form method="post" ref={zo.ref}>
          <Input
            ref={nameInputRef}
            name={zo.fields.name()}
            type="text"
            label={t("settings.nrm.colName")}
            className="mb-8"
            placeholder={t("settings.nrm.namePlaceholder")}
            required
            error={zo.errors.name()?.message}
            disabled={disabled}
          />
          <Button
            variant="primary"
            width="full"
            type="submit"
            disabled={disabled}
          >
            {t("settings.nrm.addTitle")}
          </Button>
        </Form>
        {actionData?.error && (
          <div className="text-sm text-error-500">
            {actionData.error.message}
          </div>
        )}
      </div>
    </>
  );
}
