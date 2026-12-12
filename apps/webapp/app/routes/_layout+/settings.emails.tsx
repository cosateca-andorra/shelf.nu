import { useState } from "react";
import { OrganizationType } from "@prisma/client";
import { Trans, useTranslation } from "react-i18next";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, Form, useActionData, useLoaderData } from "react-router";
import { useZorm } from "react-zorm";
import { z } from "zod";
import { ViewButtonGroup } from "~/components/calendar/view-button-group";
import { ErrorContent } from "~/components/errors";
import type { HeaderData } from "~/components/layout/header/types";
import { Button } from "~/components/shared/button";
import { CardTitle } from "~/components/shared/card";
import { useDisabled } from "~/hooks/use-disabled";
import { createI18n, DEFAULT_LANGUAGE, translateMessage } from "~/i18n";
import { getT } from "~/i18n.server";
import { EMAIL_FOOTER_MAX_LENGTH } from "~/modules/email-footer/constants";
import { processEmailFooter } from "~/modules/email-footer/email-footer-validator.server";
import { updateOrganization } from "~/modules/organization/service.server";
import { appendToMetaTitle } from "~/utils/append-to-meta-title";
import { sendNotification } from "~/utils/emitter/send-notification.server";
import { ShelfError, makeShelfError } from "~/utils/error";
import { getValidationErrors } from "~/utils/http";
import { payload, error, parseData } from "~/utils/http.server";
import type { DataOrErrorResponse } from "~/utils/http.server";
import {
  PermissionAction,
  PermissionEntity,
} from "~/utils/permissions/permission.data";
import { requirePermission } from "~/utils/roles.server";
import { SECTION_ANCHOR_ATTRIBUTE } from "~/utils/section-anchor";
import { EMAIL_SETTINGS_ANCHORS } from "~/utils/settings-card-anchors";

export const emailFooterSchema = z.object({
  customEmailFooter: z.string().max(500).optional().default(""),
});

export async function loader({ context, request }: LoaderFunctionArgs) {
  const t = getT(request);
  const authSession = context.getSession();
  const { userId } = authSession;

  try {
    const { currentOrganization } = await requirePermission({
      userId: authSession.userId,
      request,
      entity: PermissionEntity.emailSettings,
      action: PermissionAction.read,
    });

    if (currentOrganization.type === OrganizationType.PERSONAL) {
      throw new ShelfError({
        cause: null,
        title: t("settings.emails.notAllowed"),
        message: t("settings.emails.personal"),
        label: "Settings",
        shouldBeCaptured: false,
        status: 403,
      });
    }

    const header: HeaderData = {
      title: t("settings.emails.header"),
    };

    return payload({
      header,
      organization: currentOrganization,
    });
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    throw data(error(reason), { status: reason.status });
  }
}

export const handle = {
  breadcrumb: () => "Emails",
};

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: data ? appendToMetaTitle(data.header.title) : "" },
];

export const ErrorBoundary = () => <ErrorContent />;

export async function action({ context, request }: ActionFunctionArgs) {
  const t = getT(request);
  const authSession = context.getSession();
  const { userId } = authSession;

  try {
    const { organizationId } = await requirePermission({
      userId: authSession.userId,
      request,
      entity: PermissionEntity.emailSettings,
      action: PermissionAction.update,
    });

    const formData = await request.formData();

    const { customEmailFooter } = parseData(formData, emailFooterSchema, {
      additionalData: { organizationId },
    });

    const result = processEmailFooter(customEmailFooter);

    if (!result.success) {
      return data(
        error(
          new ShelfError({
            cause: null,
            message: result.error || "Invalid email footer",
            label: "Settings",
            shouldBeCaptured: false,
            additionalData: {
              validationErrors: {
                customEmailFooter: { message: result.error },
              },
            },
          })
        ),
        { status: 400 }
      );
    }

    await updateOrganization({
      id: organizationId,
      userId,
      customEmailFooter: result.message,
    });

    sendNotification({
      title: t("settings.emails.updatedTitle"),
      message: t("settings.emails.updatedMessage"),
      icon: { name: "success", variant: "success" },
      senderId: authSession.userId,
    });

    return data(payload({ success: true }), { status: 200 });
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    return data(error(reason), { status: reason.status });
  }
}

export default function EmailSettingsPage() {
  const { t } = useTranslation();
  const { organization } = useLoaderData<typeof loader>();
  const zo = useZorm("emailFooter", emailFooterSchema);
  const disabled = useDisabled();

  const actionData = useActionData<DataOrErrorResponse>();
  const validationErrors = getValidationErrors<typeof emailFooterSchema>(
    actionData?.error
  );

  const currentFooter = organization.customEmailFooter || "";
  const [charCount, setCharCount] = useState(currentFooter.length);
  const [footerPreview, setFooterPreview] = useState(currentFooter);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">(
    "desktop"
  );

  return (
    <div className="flex flex-col gap-8 xl:flex-row">
      {/* Left column: Form */}
      <div
        id={EMAIL_SETTINGS_ANCHORS.customEmailFooter}
        {...{ [SECTION_ANCHOR_ATTRIBUTE]: "" }}
        className="flex flex-1 scroll-mt-4 flex-col gap-4"
      >
        <div>
          <CardTitle anchorId={EMAIL_SETTINGS_ANCHORS.customEmailFooter}>
            {t("settings.emails.title")}
          </CardTitle>
          <p className="text-sm text-gray-600">
            {t("settings.emails.subtitle")}
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
          <p className="mb-2 text-sm font-medium text-gray-700">
            {t("settings.emails.appearsOn")}
          </p>
          <ul className="space-y-1 text-sm text-gray-600">
            <li>
              <Trans
                i18nKey="settings.emails.bookings"
                components={{ b: <span className="font-medium" /> }}
              />
            </li>
            <li>
              <Trans
                i18nKey="settings.emails.reminders"
                components={{ b: <span className="font-medium" /> }}
              />
            </li>
            <li>
              <Trans
                i18nKey="settings.emails.invitations"
                components={{ b: <span className="font-medium" /> }}
              />
            </li>
            <li>
              <Trans
                i18nKey="settings.emails.access"
                components={{ b: <span className="font-medium" /> }}
              />
            </li>
            <li>
              <Trans
                i18nKey="settings.emails.audits"
                components={{ b: <span className="font-medium" /> }}
              />
            </li>
            <li>
              <Trans
                i18nKey="settings.emails.roles"
                components={{ b: <span className="font-medium" /> }}
              />
            </li>
          </ul>
        </div>

        <Form method="POST" ref={zo.ref} className="flex flex-col gap-4">
          <div>
            <label
              htmlFor={zo.fields.customEmailFooter()}
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              {t("settings.emails.footerMessage")}
            </label>
            <textarea
              id={zo.fields.customEmailFooter()}
              name={zo.fields.customEmailFooter()}
              defaultValue={currentFooter}
              disabled={disabled}
              maxLength={EMAIL_FOOTER_MAX_LENGTH}
              rows={10}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-500 focus:border-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-25 disabled:opacity-50"
              placeholder={t("settings.emails.placeholder")}
              onChange={(e) => {
                setCharCount(e.target.value.length);
                setFooterPreview(e.target.value);
              }}
            />
            {(validationErrors?.customEmailFooter?.message ||
              zo.errors.customEmailFooter()?.message) && (
              <p className="mt-1 text-sm text-error-500">
                {translateMessage(
                  t,
                  validationErrors?.customEmailFooter?.message ||
                    zo.errors.customEmailFooter()?.message ||
                    ""
                )}
              </p>
            )}
            <div className="mt-1 flex items-center justify-between">
              <p className="text-xs text-gray-500">
                {t("settings.emails.noLinks")}
              </p>
              <span className="text-xs text-gray-500">
                {t("settings.emails.characters", {
                  count: charCount,
                  max: EMAIL_FOOTER_MAX_LENGTH,
                })}
              </span>
            </div>
          </div>

          <p className="text-xs text-gray-500">{t("settings.emails.note")}</p>

          <div>
            <Button type="submit" disabled={disabled}>
              {disabled
                ? t("settings.emails.saving")
                : t("settings.common.save")}
            </Button>
          </div>
        </Form>
      </div>

      {/* Right column: Email preview */}
      <div className="flex-1">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-medium text-gray-700">
            {t("settings.emails.preview")}
          </p>
          <ViewButtonGroup
            views={[
              { label: t("settings.emails.desktop"), value: "desktop" },
              { label: t("settings.emails.mobile"), value: "mobile" },
            ]}
            currentView={previewMode}
            onViewChange={(v) => setPreviewMode(v as "desktop" | "mobile")}
            size="xs"
          />
        </div>
        <EmailPreview
          footerText={footerPreview}
          organizationName={organization.name}
          previewMode={previewMode}
        />
      </div>
    </div>
  );
}

/**
 * Hoisted preview-button styles. Extracted from the JSX to avoid an
 * inline `style={{ ... }}` object that allocates on every render and
 * trips react-doctor's `no-inline-exhaustive-style` check.
 *
 * Kept as CSS-in-JS (not Tailwind) because the preview intentionally
 * mirrors the transactional email template, which uses raw hex colours.
 */
const EMAIL_PREVIEW_VIEW_BUTTON_STYLE = {
  display: "inline-block",
  backgroundColor: "#EF6820",
  color: "white",
  fontSize: "14px",
  fontWeight: "700",
  padding: "10px 18px",
  borderRadius: "4px",
  marginBottom: "32px",
} as const;

/** Sender and recipient addresses the preview shows. Addresses, not words. */
const PREVIEW_SENDER = "Shelf <notifications@shelf.nu>";
const PREVIEW_RECIPIENT = "jane@example.com";

/** Emails are sent in the default language, so the preview body uses it. */
const emailI18n = createI18n(DEFAULT_LANGUAGE);

/**
 * Static email preview mimicking the booking email template.
 *
 * The window chrome (From, To, Subject) follows the viewer's language. The
 * email body renders in the language emails are sent in, which is the
 * default one, so the preview matches what recipients receive.
 */
function EmailPreview({
  footerText,
  organizationName,
  previewMode,
}: {
  footerText: string;
  organizationName: string;
  previewMode: "desktop" | "mobile";
}) {
  const { t } = useTranslation();
  const emailT = emailI18n.t;
  const isMobile = previewMode === "mobile";

  return (
    <div
      className="overflow-hidden rounded-xl border border-gray-300 shadow-lg"
      style={isMobile ? { maxWidth: "375px", margin: "0 auto" } : undefined}
    >
      {/* Title bar — macOS-style window chrome */}
      <div className="flex items-center gap-2 bg-[#3B3B3B] px-4 py-3">
        <span className="size-3 rounded-full bg-[#FF5F57]" />
        <span className="size-3 rounded-full bg-[#FEBC2E]" />
        <span className="size-3 rounded-full bg-[#28C840]" />
      </div>

      {/* Email header — From / To / Subject */}
      <div className="border-b border-gray-200 bg-gray-100 px-5 py-3 text-[13px] leading-relaxed text-gray-600">
        <p>
          <span className="text-gray-400">
            {t("settings.emails.sample.from")}
          </span>{" "}
          <span className="text-gray-700">{PREVIEW_SENDER}</span>
        </p>
        <p>
          <span className="text-gray-400">
            {t("settings.emails.sample.to")}
          </span>{" "}
          <span className="text-gray-700">{PREVIEW_RECIPIENT}</span>
        </p>
        <p>
          <span className="text-gray-400">
            {t("settings.emails.sample.subjectLabel")}
          </span>{" "}
          <span className="text-gray-700">
            {emailT("settings.emails.sample.subject")}
          </span>
        </p>
      </div>

      {/* Email body viewport — scrollable gray area with white card */}
      <div
        className="overflow-y-auto bg-gray-200 p-6"
        style={{ maxHeight: "600px" }}
      >
        <div
          className="mx-auto rounded-lg bg-white shadow-sm"
          style={{
            maxWidth: "600px",
            fontFamily: "Arial, Helvetica, sans-serif",
          }}
        >
          {/* Matches Container from bookings-updates-template.tsx */}
          <div
            style={{
              padding: "32px 16px",
              textAlign: "center",
            }}
          >
            {/* Logo */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                marginBottom: "32px",
              }}
            >
              <img
                src="/static/images/logo-full-color(x2).png"
                alt={emailT("settings.emails.sample.logoAlt")}
                style={{ height: "32px", width: "auto" }}
              />
            </div>

            {/* Email heading */}
            <div style={{ margin: "32px" }}>
              <h1
                style={{
                  fontSize: "20px",
                  color: "#101828",
                  fontWeight: "600",
                  marginBottom: "16px",
                }}
              >
                {emailT("settings.emails.sample.heading")}
              </h1>
              <p style={{ fontSize: "16px", color: "#344054" }}>
                <span style={{ color: "#101828", fontWeight: "600" }}>
                  {emailT("settings.emails.sample.reservedBy")}
                </span>{" "}
                {emailT("settings.emails.sample.reservedByValue")}
              </p>
              <h2
                style={{
                  fontSize: "16px",
                  color: "#101828",
                  fontWeight: "600",
                  marginBottom: "16px",
                }}
              >
                {emailT("settings.emails.sample.bookingLine")}
              </h2>
              <p style={{ fontSize: "16px", color: "#344054" }}>
                <span style={{ color: "#101828", fontWeight: "600" }}>
                  {emailT("settings.emails.sample.custodian")}
                </span>{" "}
                {emailT("settings.emails.sample.custodianValue")}
              </p>
              <p style={{ fontSize: "16px", color: "#344054" }}>
                <span style={{ color: "#101828", fontWeight: "600" }}>
                  {emailT("settings.emails.sample.from")}
                </span>{" "}
                {emailT("settings.emails.sample.fromValue")}
              </p>
              <p style={{ fontSize: "16px", color: "#344054" }}>
                <span style={{ color: "#101828", fontWeight: "600" }}>
                  {emailT("settings.emails.sample.to")}
                </span>{" "}
                {emailT("settings.emails.sample.toValue")}
              </p>
            </div>

            {/* View button */}
            <div style={EMAIL_PREVIEW_VIEW_BUTTON_STYLE}>
              {emailT("settings.emails.sample.view")}
            </div>

            {/* Custom footer - live preview */}
            {footerText ? (
              <p
                style={{
                  fontSize: "13px",
                  color: "#667085",
                  borderTop: "1px solid #EAECF0",
                  paddingTop: "16px",
                  marginTop: "16px",
                  whiteSpace: "pre-wrap",
                }}
              >
                {footerText}
              </p>
            ) : null}

            {/* Standard email footer */}
            <p
              style={{
                marginTop: "32px",
                fontSize: "14px",
                color: "#344054",
              }}
            >
              <Trans
                i18n={emailI18n}
                i18nKey="settings.emails.sample.footer"
                values={{
                  email: PREVIEW_RECIPIENT,
                  workspace: organizationName,
                }}
                components={{
                  b: <span style={{ color: "#101828", fontWeight: "600" }} />,
                }}
              />
              <br /> {emailT("assets.reminderEmail.notMeant")}
            </p>
            <p
              style={{
                fontSize: "14px",
                color: "#344054",
                marginBottom: "32px",
              }}
            >
              {emailT("settings.emails.sample.copyright")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
