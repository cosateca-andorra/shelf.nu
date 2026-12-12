import { useAtomValue } from "jotai";
import { useTranslation } from "react-i18next";
import { useActionData } from "react-router";
import { useZorm } from "react-zorm";
import z from "zod";
import { fileErrorAtom } from "~/atoms/file";
import { useDisabled } from "~/hooks/use-disabled";
import type { getUserWithContact } from "~/modules/user/service.server";
import type { UserPageActionData } from "~/routes/_layout+/account-details.general";
import { getValidationErrors } from "~/utils/http";
import { zodFieldIsRequired } from "~/utils/zod";
import { Form } from "../custom-form";
import { ChangeEmailForm } from "./change-email";
import ProfilePicture from "./profile-picture";
import FormRow from "../forms/form-row";
import { ImageFileField } from "../forms/image-file-field";
import Input from "../forms/input";
import { Button } from "../shared/button";
import { Card } from "../shared/card";

export const UserDetailsFormSchema = z.object({
  email: z
    .string()
    .email("settings.validation.validEmailDot")
    .transform((email) => email.toLowerCase()),
  username: z.string().min(4, { message: "settings.validation.min4" }),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

/**
 * "My details" card on account settings: email, username, names and the
 * profile picture upload.
 *
 * @param props.user - The signed-in user with contact details, from the loader
 */
export function UserDetailsForm({
  user,
}: {
  user: ReturnType<typeof getUserWithContact>;
}) {
  const { t } = useTranslation();
  const zo = useZorm("NewQuestionWizardScreen", UserDetailsFormSchema);
  const data = useActionData<UserPageActionData>();
  const usernameError =
    getValidationErrors<typeof UserDetailsFormSchema>(data?.error)?.username
      ?.message || zo.errors.username()?.message;
  const fileError = useAtomValue(fileErrorAtom);

  const disabled = useDisabled();
  const isDisabled =
    disabled ||
    (user.sso && {
      reason: t("settings.details.ssoLocked"),
    });

  const profilePictureError =
    (data?.error?.additionalData?.field === "profile-picture"
      ? data?.error?.message
      : undefined) ?? fileError;

  return (
    <Card className="my-0">
      <div className="mb-6">
        <h3 className="text-text-lg font-semibold">
          {t("settings.details.title")}
        </h3>
        <p className="text-sm text-gray-600">
          {t("settings.details.subtitle")}
        </p>
      </div>
      <Form
        method="post"
        ref={zo.ref}
        className=""
        replace
        encType="multipart/form-data"
      >
        <FormRow
          rowLabel={t("settings.details.fullName")}
          className="border-t"
          required={zodFieldIsRequired(UserDetailsFormSchema.shape.firstName)}
        >
          <div className="flex gap-6">
            <Input
              label={t("settings.details.firstName")}
              autoComplete="given-name"
              type="text"
              name={zo.fields.firstName()}
              defaultValue={user?.firstName || undefined}
              error={zo.errors.firstName()?.message}
              required={zodFieldIsRequired(
                UserDetailsFormSchema.shape.firstName
              )}
              disabled={isDisabled}
            />
            <Input
              label={t("settings.details.lastName")}
              autoComplete="family-name"
              type="text"
              name={zo.fields.lastName()}
              defaultValue={user?.lastName || undefined}
              error={zo.errors.lastName()?.message}
              required={zodFieldIsRequired(
                UserDetailsFormSchema.shape.lastName
              )}
              disabled={isDisabled}
            />
          </div>
        </FormRow>
        <FormRow
          rowLabel={t("settings.details.email")}
          className="relative"
          required={zodFieldIsRequired(UserDetailsFormSchema.shape.email.in)}
        >
          {/* Actial field used for resetting pwd and updating user */}
          <input
            type="hidden"
            name={zo.fields.email()}
            value={user?.email}
            className="hidden w-full"
          />
          {/* Just previews the email address */}
          <Input
            label={zo.fields.email()}
            autoComplete="email"
            icon="mail"
            hideLabel={true}
            placeholder={t("shared.examples.email")}
            type="text"
            value={user?.email}
            className="w-full"
            disabled={true}
            title={t("settings.details.emailTitle")}
            required={zodFieldIsRequired(UserDetailsFormSchema.shape.email.in)}
          />
          <ChangeEmailForm currentEmail={user?.email} />
        </FormRow>
        <FormRow
          rowLabel={t("settings.details.username")}
          required={zodFieldIsRequired(UserDetailsFormSchema.shape.username)}
        >
          <Input
            label={t("settings.details.username")}
            hideLabel={true}
            addOn="shelf.nu/"
            type="text"
            name={zo.fields.username()}
            defaultValue={user?.username || undefined}
            error={usernameError}
            className="w-full"
            inputClassName="flex-1"
            required={zodFieldIsRequired(UserDetailsFormSchema.shape.username)}
            disabled={isDisabled}
          />
        </FormRow>
        <FormRow
          rowLabel={t("settings.details.profilePicture")}
          className="border-b-0"
        >
          <ImageFileField
            name="profile-picture"
            label={t("settings.details.profilePicture")}
            currentImage={<ProfilePicture />}
            previewAlt={t("settings.details.newProfilePicture")}
            previewClassName="size-16 rounded-[4px] object-cover"
            error={profilePictureError}
            disabled={disabled}
          />
        </FormRow>
        <div className="text-right">
          <input type="hidden" name="type" value="updateUser" />
          <Button
            disabled={isDisabled}
            type="submit"
            name="intent"
            value="updateUser"
          >
            {t("settings.common.save")}
          </Button>
        </div>
      </Form>
    </Card>
  );
}
