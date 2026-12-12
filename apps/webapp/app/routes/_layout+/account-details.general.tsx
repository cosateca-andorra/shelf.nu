import type { Prisma } from "@prisma/client";
import { useTranslation } from "react-i18next";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, redirect, useLoaderData } from "react-router";

import { z } from "zod";
import { Card } from "~/components/shared/card";
import { createChangeEmailSchema } from "~/components/user/change-email";
import {
  UserDetailsForm,
  UserDetailsFormSchema,
} from "~/components/user/details-form";
import {
  DisplayNameForm,
  DisplayNameFormSchema,
} from "~/components/user/display-name-form";
import {
  LanguageRegionForm,
  FormatPrefsFormSchema,
} from "~/components/user/language-region/language-region-form";
import PasswordResetForm from "~/components/user/password-reset-form";
import { RequestDeleteUser } from "~/components/user/request-delete-user";
import {
  UserContactDetailsForm,
  UserContactDetailsFormSchema,
} from "~/components/user/user-contact-form";
import {
  changeEmailAddressHtmlEmail,
  changeEmailAddressTextEmail,
} from "~/emails/change-user-email-address";

import { sendEmail } from "~/emails/mail.server";
import { getT } from "~/i18n.server";
import { getSupabaseAdmin } from "~/integrations/supabase/client";
import { refreshAccessToken } from "~/modules/auth/service.server";
import { assertEmailChangeAllowed } from "~/modules/auth/sso-enforcement.server";
import {
  getUserByID,
  getUserWithContact,
  updateProfilePicture,
  updateUser,
  updateUserEmail,
} from "~/modules/user/service.server";
import type { UpdateUserPayload } from "~/modules/user/types";
import type { UpdateUserContactPayload } from "~/modules/user-contact/service.server";
import { updateUserContact } from "~/modules/user-contact/service.server";
import { appendToMetaTitle } from "~/utils/append-to-meta-title";
import { checkExhaustiveSwitch } from "~/utils/check-exhaustive-switch";
import { getClientIpFromHeaders } from "~/utils/client-ip.server";
import { delay } from "~/utils/delay";
import { sendNotification } from "~/utils/emitter/send-notification.server";
import { ADMIN_EMAIL, SERVER_URL } from "~/utils/env";
import { makeShelfError, ShelfError } from "~/utils/error";
import { payload, error, parseData } from "~/utils/http.server";
import {
  PermissionAction,
  PermissionEntity,
} from "~/utils/permissions/permission.data";
import { requirePermission } from "~/utils/roles.server";
import { getConfiguredSSODomains } from "~/utils/sso.server";

// First we define our intent schema
const IntentSchema = z.object({
  intent: z.enum([
    "resetPassword",
    "updateUser",
    "updateDisplayName",
    "deleteUser",
    "initiateEmailChange",
    "verifyEmailChange",
    "updateUserContact",
    "updateFormatPrefs",
  ]),
});

// Then we define schemas for each intent type
const ActionSchemas = {
  resetPassword: z.object({
    type: z.literal("resetPassword"),
  }),

  updateUser: UserDetailsFormSchema.extend({
    type: z.literal("updateUser"),
  }),

  updateDisplayName: DisplayNameFormSchema.extend({
    type: z.literal("updateDisplayName"),
  }),

  updateFormatPrefs: FormatPrefsFormSchema.extend({
    type: z.literal("updateFormatPrefs"),
  }),

  updateUserContact: UserContactDetailsFormSchema.extend({
    type: z.literal("updateUserContact"),
  }),

  deleteUser: z.object({
    type: z.literal("deleteUser"),
    email: z.string(),
    reason: z.string(),
  }),

  initiateEmailChange: z.object({
    type: z.literal("initiateEmailChange"),
    email: z.string().email(),
  }),

  verifyEmailChange: z.object({
    email: z.string().email(),
    type: z.literal("verifyEmailChange"),
    otp: z.string().min(6).max(6),
  }),
} as const;

// Helper function to get schema
function getActionSchema(intent: z.infer<typeof IntentSchema>["intent"]) {
  return ActionSchemas[intent].extend({ intent: z.literal(intent) });
}

export type UserPageActionData = typeof action;

export async function action({ context, request }: ActionFunctionArgs) {
  const t = getT(request);
  const authSession = context.getSession();
  const { userId, email } = authSession;

  try {
    await requirePermission({
      userId,
      request,
      entity: PermissionEntity.userData,
      action: PermissionAction.update,
    });

    // First parse just the intent
    const { intent } = parseData(
      await request.clone().formData(),
      IntentSchema
    );

    // Then parse the full payload with the correct schema
    const parsedData = parseData(
      await request.clone().formData(),
      getActionSchema(intent),
      {
        additionalData: { userId },
      }
    );

    switch (intent) {
      case "resetPassword": {
        if (parsedData.type !== "resetPassword")
          throw new Error("Invalid payload type");

        /** Logout user after 3 seconds */
        await delay(2000);

        context.destroySession();

        return redirect("/forgot-password");
      }
      case "updateUser": {
        if (parsedData.type !== "updateUser")
          throw new Error("Invalid payload type");
        /** Create the payload if the client side validation works */

        const updateUserPayload: UpdateUserPayload = {
          email: parsedData.email,
          username: parsedData.username,
          firstName: parsedData.firstName,
          lastName: parsedData.lastName,
          id: userId,
        };

        await updateProfilePicture({
          request,
          userId,
        });

        /** Update the user */
        await updateUser(updateUserPayload);

        sendNotification({
          title: t("settings.account.userUpdated"),
          message: t("settings.account.settingsUpdated"),
          icon: { name: "success", variant: "success" },
          senderId: authSession.userId,
        });

        return payload({ success: true });
      }
      case "updateDisplayName": {
        if (parsedData.type !== "updateDisplayName")
          throw new Error("Invalid payload type");

        const currentUser = await getUserByID(userId, {
          select: {
            sso: true,
            firstName: true,
            lastName: true,
          } satisfies Prisma.UserSelect,
        });

        if (!currentUser.sso) {
          throw new ShelfError({
            cause: null,
            message: t("settings.account.displayNameSsoOnly"),
            label: "User",
          });
        }

        const trimmedDisplayName = parsedData.displayName?.trim() || null;

        await updateUser({
          id: userId,
          displayName: trimmedDisplayName,
          firstName: currentUser.firstName,
          lastName: currentUser.lastName,
        });

        sendNotification({
          title: t("settings.account.displayNameUpdated"),
          message: t("settings.account.displayNameUpdatedMsg"),
          icon: { name: "success", variant: "success" },
          senderId: authSession.userId,
        });

        return payload({ success: true });
      }
      case "updateFormatPrefs": {
        if (parsedData.type !== "updateFormatPrefs")
          throw new Error("Invalid payload type");

        await updateUser({
          id: userId,
          dateFormat: parsedData.dateFormat,
          timeFormat: parsedData.timeFormat,
          weekStart: parsedData.weekStart,
          timeZone: parsedData.timeZone,
        });

        sendNotification({
          title: t("settings.account.prefsUpdated"),
          message: t("settings.account.prefsUpdatedMsg"),
          icon: { name: "success", variant: "success" },
          senderId: authSession.userId,
        });

        return payload({ success: true });
      }
      case "updateUserContact": {
        if (parsedData.type !== "updateUserContact")
          throw new ShelfError({
            cause: null,
            message: "Invalid payload type",
            label: "User",
          });

        const updateUserContactPayload: UpdateUserContactPayload = {
          userId,
          phone: parsedData.phone,
          street: parsedData.street,
          city: parsedData.city,
          stateProvince: parsedData.stateProvince,
          zipPostalCode: parsedData.zipPostalCode,
          countryRegion: parsedData.countryRegion,
        };

        await updateUserContact(updateUserContactPayload);

        sendNotification({
          title: t("settings.account.contactUpdated"),
          message: t("settings.account.contactUpdatedMsg"),
          icon: { name: "success", variant: "success" },
          senderId: authSession.userId,
        });

        return payload({ success: true });
      }
      case "deleteUser": {
        if (parsedData.type !== "deleteUser")
          throw new Error("Invalid payload type");

        let reason = "No reason provided";
        if ("reason" in parsedData && parsedData.reason) {
          reason = parsedData?.reason;
        }

        /**
         * Both addresses come from the SESSION, never from the form.
         *
         * `parsedData.email` is submitted by the client and was used verbatim
         * as the `to:` of the confirmation email, with only `z.string()`
         * validation. Any authenticated user could therefore make Shelf send
         * a Shelf-branded email, from Shelf's sending domain, to an address of
         * their choosing — a spam relay that borrows our deliverability
         * reputation. The form field was never a security control; the session
         * already knows who is asking.
         *
         * The admin notification takes the session address too: it previously
         * reported whatever email the client claimed, so the one place a human
         * reviews these requests could be shown an address the account does
         * not own.
         */
        sendEmail({
          to: ADMIN_EMAIL || `"Shelf" <updates@emails.shelf.nu>`,
          subject: "Delete account request",
          text: `User with id ${userId} and email ${email} has requested to delete their account. \n User: ${SERVER_URL}/admin-dashboard/${userId} \n\n Reason: ${reason}\n\n`,
        });

        sendEmail({
          to: email,
          subject: "Delete account request received",
          text: `We have received your request to delete your account. It will be processed within 72 hours.\n\n Kind regards,\nthe Shelf team \n\n`,
        });

        sendNotification({
          title: t("settings.account.deletionTitle"),
          message: t("settings.account.deletionMsg"),
          icon: { name: "success", variant: "success" },
          senderId: authSession.userId,
        });

        return payload({ success: true });
      }
      case "initiateEmailChange": {
        if (parsedData.type !== "initiateEmailChange")
          throw new Error("Invalid payload type");

        // A standard account that must sign in with SSO could otherwise move
        // itself to an address off the SSO domain and regain password login.
        await assertEmailChangeAllowed({ userId, email });

        const ssoDomains = await getConfiguredSSODomains();
        const user = await getUserByID(userId, {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            displayName: true,
            email: true,
          } satisfies Prisma.UserSelect,
        });
        // Validate the payload using our schema
        const { email: newEmail } = parseData(
          await request.clone().formData(),
          createChangeEmailSchema(
            email,
            ssoDomains.map((d) => d.domain)
          ),
          {
            additionalData: { userId },
          }
        );

        // Generate email change link/OTP
        const { data: linkData, error: generateError } =
          await getSupabaseAdmin().auth.admin.generateLink({
            type: "email_change_new",
            email: email,
            newEmail: newEmail,
          });

        if (generateError) {
          const emailExists = generateError.code === "email_exists";
          throw new ShelfError({
            cause: generateError,
            ...(emailExists && { title: t("settings.account.emailTaken") }),
            message: emailExists
              ? t("settings.account.emailTakenMsg")
              : "Failed to initiate email change",
            additionalData: { userId, newEmail },
            label: "Auth",
            shouldBeCaptured: !emailExists,
          });
        }

        // Send email with OTP using our email service
        sendEmail({
          to: newEmail,
          subject: `🔐 Shelf verification code: ${linkData.properties.email_otp}`,
          text: changeEmailAddressTextEmail({
            otp: linkData.properties.email_otp,
            user,
          }),
          html: await changeEmailAddressHtmlEmail(
            linkData.properties.email_otp,
            user
          ),
        });

        sendNotification({
          title: t("settings.account.emailInitiated"),
          message: t("settings.account.emailInitiatedMsg"),
          icon: { name: "success", variant: "success" },
          senderId: userId,
        });

        return payload({
          awaitingOtp: true,
          newEmail, // We'll need this to show which email we're waiting for verification
          success: true,
        });
      }
      case "verifyEmailChange": {
        if (parsedData.type !== "verifyEmailChange")
          throw new Error("Invalid payload type");

        const { otp, email: newEmail } = parsedData;

        // Checked again here: a code issued before the account was refused
        // must not complete the change.
        await assertEmailChangeAllowed({ userId, email });

        /** Just to make sure the user exists */
        await getUserByID(userId, {
          select: { id: true } satisfies Prisma.UserSelect,
        });

        // Attempt to verify the OTP
        const { error: verifyError } = await getSupabaseAdmin({
          clientIp: getClientIpFromHeaders(request.headers),
        }).auth.verifyOtp({
          email: newEmail,
          token: otp,
          type: "email_change",
        });

        if (verifyError) {
          throw new ShelfError({
            cause: verifyError,
            message: "Invalid or expired verification code",
            additionalData: { userId },
            label: "Auth",
          });
        }

        /** Update the user's email */
        await updateUserEmail({ userId, currentEmail: email, newEmail });

        /** Refresh the session so it has the up-to-date email */
        const { refreshToken } = authSession;
        const newSession = await refreshAccessToken(refreshToken, {
          clientIp: getClientIpFromHeaders(request.headers),
        });
        context.setSession(newSession);
        /** Destroy all other sessions */
        await getSupabaseAdmin().auth.admin.signOut(
          newSession.accessToken,
          "others"
        );

        sendNotification({
          title: t("settings.account.emailUpdated"),
          message: t("settings.account.emailUpdatedMsg"),
          icon: { name: "success", variant: "success" },
          senderId: userId,
        });

        return payload({
          success: true,
          awaitingOtp: false,
          emailChanged: true,
        });
      }
      default: {
        checkExhaustiveSwitch(intent);
        return payload(null);
      }
    }
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    return data(error(reason), { status: reason.status });
  }
}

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
    const user = await getUserWithContact(userId);

    return payload({ title, user });
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    throw data(error(reason), { status: reason.status });
  }
}

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: data ? appendToMetaTitle(data.title) : "" },
];

export const handle = {
  breadcrumb: () => "General",
};

export default function UserPage() {
  const { t } = useTranslation();
  const { user } = useLoaderData<typeof loader>();

  return (
    <div className="mb-2.5 flex flex-col justify-between gap-3">
      <UserDetailsForm user={user} />
      {user.sso ? <DisplayNameForm user={user} /> : null}
      <UserContactDetailsForm user={user} />
      <LanguageRegionForm user={user} />
      {!user.sso && (
        <>
          <Card className="my-0">
            <div className="mb-6">
              <h3 className="text-text-lg font-semibold">
                {t("settings.account.password")}
              </h3>
              <p className="text-sm text-gray-600">
                {t("settings.account.passwordHelp")}
              </p>
            </div>
            <div>
              <p>{t("settings.account.needReset")}</p>
              <p>{t("settings.account.resetHelp")}</p>
            </div>
            <PasswordResetForm />
          </Card>
          <Card className="my-0">
            <h3 className="text-text-lg font-semibold">
              {t("settings.account.deleteAccount")}
            </h3>
            <p className="text-sm text-gray-600">
              {t("settings.account.deleteHelp")}
            </p>
            <RequestDeleteUser />
          </Card>
        </>
      )}
    </div>
  );
}
