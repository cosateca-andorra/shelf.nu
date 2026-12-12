import { useCallback, useEffect, useRef, useState } from "react";
import {
  type Organization,
  type Currency,
  OrganizationType,
  type QrIdDisplayPreference,
} from "@prisma/client";
import { useAtom, useAtomValue } from "jotai";
import { Trans, useTranslation } from "react-i18next";
import { useFetcher, useLoaderData, useLocation } from "react-router";
import { useZorm } from "react-zorm";
import { z } from "zod";
import { updateDynamicTitleAtom } from "~/atoms/dynamic-title-atom";
import { fileErrorAtom } from "~/atoms/file";
import { useAutoFocus } from "~/hooks/use-auto-focus";
import { useDisabled } from "~/hooks/use-disabled";
import { useRoleAccess } from "~/hooks/use-role-access";
import type { loader } from "~/routes/_layout+/account-details.workspace.$workspaceId.edit";
import { getValidationErrors } from "~/utils/http";
import type { DataOrErrorResponse } from "~/utils/http.server";
import { GENERAL_SETTINGS_ANCHORS } from "~/utils/settings-card-anchors";
import { SSO_GROUP_ROLE, type SsoGroupField } from "~/utils/sso-group-roles";
import { tw } from "~/utils/tw";
import { zodFieldIsRequired } from "~/utils/zod";
import CurrencySelector from "./currency-selector";
import { ManagersCanEditAssetsForm } from "./managers-can-edit-assets-form";
import QrIdDisplayPreferenceSelector from "./qr-id-display-preference-selector";
import { WorkspaceLogoField } from "./workspace-logo-field";
import FormRow from "../forms/form-row";
import { InnerLabel } from "../forms/inner-label";
import Input from "../forms/input";
import { Switch } from "../forms/switch";
import { Button } from "../shared/button";
import { Card, CardTitle } from "../shared/card";
import { DateS } from "../shared/date";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../shared/modal";
import { Spinner } from "../shared/spinner";

export interface ScimTokenItem {
  id: string;
  label: string;
  lastUsedAt: string | null;
  createdAt: string;
}

/** Pass props of the values to be used as default for the form fields */
interface Props {
  name?: Organization["name"];
  currency?: Organization["currency"];
  qrIdDisplayPreference?: Organization["qrIdDisplayPreference"];
  className?: string;
  /**
   * Whether SCIM provisioning is enabled on this deployment (the `ENABLE_SCIM`
   * server flag, passed down through the route loader).
   *
   * Must arrive as a prop rather than being read from `~/config/shelf.config`:
   * `ENABLE_SCIM` is server-only and deliberately absent from `getBrowserEnv()`,
   * so a client-side config read would always be `false`.
   *
   * Only the workspace settings route supplies this, which is also what keeps
   * the SCIM section off the other route that renders this form.
   */
  scimEnabled?: boolean;
  scimTokens?: ScimTokenItem[];
  /**
   * Whether the Permissions card shows the owner-only Managers switch
   * (`managersCanEditAssets`). Only the workspace settings route supplies it:
   * its action saves the switch, and the switch judges ownership in the
   * selected workspace, which is the one that route edits.
   */
  showManagersSwitch?: boolean;
}

export const EditGeneralWorkspaceSettingsFormSchema = (
  personalOrg: boolean = false
) =>
  z.object({
    id: z.string(),
    name: personalOrg
      ? z.string().optional()
      : z.string().min(2, "settings.validation.nameRequired"),
    logo: z.any().optional(),
    currency: z.custom<Currency>(),
    qrIdDisplayPreference: z.custom<QrIdDisplayPreference>(),
    showShelfBranding: z
      .union([z.literal("on"), z.literal("off"), z.undefined()])
      .transform((value) => {
        if (value === undefined) return undefined;
        return value === "on";
      })
      .optional(),
    showQrCodesOnPdfs: z
      .union([z.literal("on"), z.literal("off"), z.undefined()])
      .transform((value) => {
        if (value === undefined) return undefined;
        return value === "on";
      })
      .optional(),
  });

export const WorkspaceEditForms = ({
  name,
  currency,
  qrIdDisplayPreference,
  className,
  scimEnabled,
  scimTokens,
  showManagersSwitch,
}: Props) => (
  <div className={tw("flex flex-col gap-3", className)}>
    <WorkspaceGeneralEditForms
      name={name}
      currency={currency}
      qrIdDisplayPreference={qrIdDisplayPreference}
    />
    <WorkspacePermissionsEditForm showManagersSwitch={showManagersSwitch} />
    <WorkspaceSSOEditForm />
    <WorkspaceScimTokensSection
      scimEnabled={scimEnabled}
      scimTokens={scimTokens}
    />
  </div>
);

const WorkspaceGeneralEditForms = ({
  name,
  currency,
  qrIdDisplayPreference,
  className,
}: Props) => {
  const { t } = useTranslation();
  const { organization, isPersonalWorkspace, canHideShelfBranding } =
    useLoaderData<typeof loader>();

  // Focus the Name input on mount, except when the field is disabled
  // (personal workspaces cannot be renamed) or the page opened at a linked
  // card (/settings/general#permissions): keyboard focus belongs on that card
  // (`useSectionHashSync` moves it there, and so does the browser on a
  // native fragment load), and focusing the name would send Tab back to the
  // top. React Router's `location.hash` is the hash the page opened with;
  // the scroll-synced hash is written past the router, so it never flips this.
  const { hash } = useLocation();
  const nameInputRef = useAutoFocus<HTMLInputElement>({
    when: !isPersonalWorkspace && !hash,
  });

  const schema = EditGeneralWorkspaceSettingsFormSchema(isPersonalWorkspace);
  const zo = useZorm("NewQuestionWizardScreen", schema);
  const fetcher = useFetcher({ key: "general" });
  const disabled = useDisabled(fetcher);
  const fileError = useAtomValue(fileErrorAtom);
  const [, updateTitle] = useAtom(updateDynamicTitleAtom);

  const fetcherError = (
    fetcher.data as
      | {
          error?: {
            message: string;
            additionalData?: { field?: string };
          };
        }
      | undefined
  )?.error;

  const imageError =
    (fetcherError?.additionalData?.field === "image"
      ? fetcherError.message
      : undefined) ?? fileError;

  return (
    <fetcher.Form
      ref={zo.ref}
      method="post"
      className="flex  flex-col gap-2"
      encType="multipart/form-data"
    >
      <Card
        id={GENERAL_SETTINGS_ANCHORS.general}
        className={tw("my-0", className)}
      >
        <div className="mb-6">
          <CardTitle>{t("settings.general.title")}</CardTitle>
          <p className="text-sm text-gray-600">
            {t("settings.general.subtitle")}
          </p>
        </div>
        <input type="hidden" value={organization.id} name="id" />

        <FormRow
          rowLabel={t("settings.common.name")}
          className="border-b-0 pb-[10px] pt-0"
          required={zodFieldIsRequired(schema.shape.name)}
        >
          <Input
            ref={nameInputRef}
            label={t("settings.common.name")}
            hideLabel
            name={zo.fields.name()}
            disabled={isPersonalWorkspace || disabled}
            error={zo.errors.name()?.message}
            onChange={updateTitle}
            className="w-full"
            defaultValue={name || undefined}
            placeholder=""
            required={!isPersonalWorkspace}
          />
        </FormRow>

        <FormRow
          rowLabel={t("settings.general.mainImage")}
          className="border-b-0"
        >
          <WorkspaceLogoField
            imageId={organization.imageId}
            updatedAt={organization.updatedAt}
            error={imageError}
          />
        </FormRow>

        <div>
          <FormRow
            rowLabel={t("settings.general.currency")}
            className={"border-b-0"}
            subHeading={t("settings.general.currencyHelp")}
          >
            <InnerLabel hideLg>{t("settings.general.currency")}</InnerLabel>
            <CurrencySelector
              defaultValue={currency || "USD"}
              name={zo.fields.currency()}
            />
          </FormRow>
        </div>

        <div>
          <FormRow
            rowLabel={t("settings.general.displayCode")}
            className={"border-b-0"}
            subHeading={
              <div className="space-y-2 text-gray-600">
                <p>{t("settings.general.displayCodeHelp1")}</p>
                <p>
                  <Trans
                    i18nKey="settings.general.displayCodeHelp2"
                    components={{ b: <strong /> }}
                  />
                </p>
                <p className="text-xs text-gray-500">
                  {organization.barcodesEnabled
                    ? t("settings.general.displayCodeHelp3Unlocked")
                    : t("settings.general.displayCodeHelp3Locked")}
                </p>
              </div>
            }
          >
            <InnerLabel hideLg>{t("settings.general.displayCode")}</InnerLabel>
            <QrIdDisplayPreferenceSelector
              name={zo.fields.qrIdDisplayPreference()}
              defaultValue={qrIdDisplayPreference || "QR_ID"}
              canUseBarcodes={organization.barcodesEnabled}
            />
          </FormRow>
        </div>

        <FormRow
          rowLabel={t("settings.general.labelBranding")}
          className={"border-b-0"}
          subHeading={
            canHideShelfBranding ? (
              <p>{t("settings.general.labelBrandingHelp")}</p>
            ) : (
              <p>
                <Trans
                  i18nKey="settings.general.labelBrandingPremium"
                  components={{
                    upgrade: (
                      <Button
                        variant="link"
                        className="inline text-xs"
                        to="/account-details/subscription"
                      />
                    ),
                  }}
                />
              </p>
            )
          }
        >
          <div className="flex items-center gap-3">
            <input
              type="hidden"
              name={zo.fields.showShelfBranding()}
              value="off"
            />
            <Switch
              id="showShelfBranding"
              name={zo.fields.showShelfBranding()}
              defaultChecked={organization.showShelfBranding ?? true}
              disabled={!canHideShelfBranding}
              aria-labelledby="showShelfBranding-label"
              aria-describedby="showShelfBranding-desc"
            />
            <div>
              <label
                id="showShelfBranding-label"
                htmlFor="showShelfBranding"
                className={tw(
                  "cursor-pointer text-[14px] font-medium",
                  canHideShelfBranding ? "text-gray-700" : "text-gray-400"
                )}
              >
                {t("settings.general.showBranding")}
              </label>
              <p
                id="showShelfBranding-desc"
                className="text-[14px] text-gray-600"
              >
                {t("settings.general.showBrandingHelp")}
              </p>
            </div>
          </div>
        </FormRow>

        <FormRow
          rowLabel={t("settings.general.codeImages")}
          className={"border-b-0"}
          subHeading={<p>{t("settings.general.codeImagesHelp")}</p>}
        >
          <div className="flex items-center gap-3">
            <input
              type="hidden"
              name={zo.fields.showQrCodesOnPdfs()}
              value="off"
            />
            <Switch
              id="showQrCodesOnPdfs"
              name={zo.fields.showQrCodesOnPdfs()}
              defaultChecked={organization.showQrCodesOnPdfs ?? true}
              aria-labelledby="showQrCodesOnPdfs-label"
              aria-describedby="showQrCodesOnPdfs-desc"
            />
            <div>
              <label
                id="showQrCodesOnPdfs-label"
                htmlFor="showQrCodesOnPdfs"
                className="cursor-pointer text-[14px] font-medium text-gray-700"
              >
                {t("settings.general.printCodeImages")}
              </label>
              <p
                id="showQrCodesOnPdfs-desc"
                className="text-[14px] text-gray-600"
              >
                {t("settings.general.printCodeImagesHelp")}
              </p>
            </div>
          </div>
        </FormRow>

        <div className="text-right">
          <Button
            type="submit"
            disabled={disabled}
            value="general"
            name="intent"
          >
            {disabled ? <Spinner /> : t("settings.common.save")}
          </Button>
        </div>
      </Card>
    </fetcher.Form>
  );
};

export const EditWorkspacePermissionsSettingsFormSchema = () =>
  z.object({
    id: z.string(),
    selfServiceCanSeeCustody: z
      .string()
      .transform((val) => val === "on")
      .default(false),
    selfServiceCanSeeBookings: z
      .string()
      .transform((value) => value === "on")
      .default(false),
    baseUserCanSeeCustody: z
      .string()
      .transform((value) => value === "on")
      .default(false),
    baseUserCanSeeBookings: z
      .string()
      .transform((value) => value === "on")
      .default(false),
  });

const WorkspacePermissionsEditForm = ({
  className,
  showManagersSwitch,
}: Props) => {
  const { t } = useTranslation();
  const { organization } = useLoaderData<typeof loader>();
  const fetcher = useFetcher({ key: "permissions" });
  const schema = EditWorkspacePermissionsSettingsFormSchema();
  const zo = useZorm("NewQuestionWizardScreen", schema);
  const disabled = useDisabled(fetcher);

  return organization.type === OrganizationType.TEAM ? (
    <Card
      id={GENERAL_SETTINGS_ANCHORS.permissions}
      className={tw("my-0 w-full", className)}
    >
      <div className="border-b pb-5">
        <CardTitle>{t("settings.permissions.title")}</CardTitle>
        <p className="text-sm text-gray-600">
          <Trans
            i18nKey={
              showManagersSwitch
                ? "settings.permissions.subtitleManagers"
                : "settings.permissions.subtitle"
            }
            components={{ b: <b /> }}
          />
        </p>
      </div>

      {/* Its own form and intent: saving the visibility switches below never
          submits it, so an Administrator cannot change it from there. */}
      {showManagersSwitch ? (
        <ManagersCanEditAssetsForm
          defaultChecked={organization.managersCanEditAssets}
        />
      ) : null}

      <fetcher.Form ref={zo.ref} method="post">
        <input type="hidden" value={organization.id} name="id" />

        <h4
          className={tw(
            "text-text-md",
            showManagersSwitch ? "border-t pt-5" : "mt-5"
          )}
        >
          {t("settings.permissions.selfServiceTitle")}
        </h4>
        <p className="text-sm text-gray-600">
          {t("settings.permissions.selfServiceHelp")}
        </p>
        <FormRow
          rowLabel={t("settings.permissions.viewCustody")}
          subHeading={
            <div>
              <Trans
                i18nKey="settings.permissions.selfServiceCustody"
                components={{ b: <b /> }}
              />
            </div>
          }
          className="border-b-0 pb-[10px]"
          required
        >
          <div className="flex flex-col items-center gap-2">
            <Switch
              name={zo.fields.selfServiceCanSeeCustody()}
              id="selfServiceCustody"
              disabled={disabled}
              defaultChecked={organization.selfServiceCanSeeCustody}
            />
            <label
              htmlFor={`selfServiceCustody`}
              className=" hidden text-gray-500"
            >
              {t("settings.common.allow")}
            </label>
          </div>
        </FormRow>

        <FormRow
          rowLabel={t("settings.permissions.viewBookings")}
          subHeading={
            <div>
              <Trans
                i18nKey="settings.permissions.selfServiceBookings"
                components={{ b: <b /> }}
              />
            </div>
          }
          className="border-b-0 pb-[10px]"
          required
        >
          <div className="flex flex-col items-center gap-2">
            <Switch
              name={zo.fields.selfServiceCanSeeBookings()}
              id="selfServiceBookings"
              disabled={disabled}
              defaultChecked={organization.selfServiceCanSeeBookings}
            />
            <label
              htmlFor={`selfServiceBookings`}
              className=" hidden text-gray-500"
            >
              {t("settings.common.allow")}
            </label>
          </div>
        </FormRow>

        <h4 className="border-t pt-5 text-text-md">
          {t("settings.permissions.baseTitle")}
        </h4>
        <p className="text-sm text-gray-600">
          {t("settings.permissions.baseHelp")}
        </p>
        <FormRow
          rowLabel={t("settings.permissions.viewCustody")}
          subHeading={
            <div>
              <Trans
                i18nKey="settings.permissions.baseCustody"
                components={{ b: <b /> }}
              />
            </div>
          }
          className="border-b-0 pb-[10px]"
          required
        >
          <div className="flex flex-col items-center gap-2">
            <Switch
              name={zo.fields.baseUserCanSeeCustody()}
              id="baseUserCustody"
              disabled={disabled}
              defaultChecked={organization.baseUserCanSeeCustody}
            />
            <label
              htmlFor={`baseUserCustody`}
              className=" hidden text-gray-500"
            >
              {t("settings.common.allow")}
            </label>
          </div>
        </FormRow>

        <FormRow
          rowLabel={t("settings.permissions.viewBookings")}
          subHeading={
            <div>
              <Trans
                i18nKey="settings.permissions.baseBookings"
                components={{ b: <b /> }}
              />
            </div>
          }
          className="border-b-0 pb-[10px]"
          required
        >
          <div className="flex flex-col items-center gap-2">
            <Switch
              name={zo.fields.baseUserCanSeeBookings()}
              id="baseUserBookings"
              disabled={disabled}
              defaultChecked={organization.baseUserCanSeeBookings}
            />
            <label
              htmlFor={`baseUserBookings`}
              className=" hidden text-gray-500"
            >
              {t("settings.common.allow")}
            </label>
          </div>
        </FormRow>

        <div className="text-right">
          <Button
            type="submit"
            disabled={disabled}
            name="intent"
            value="permissions"
          >
            {disabled ? <Spinner /> : t("settings.common.save")}
          </Button>
        </div>
      </fetcher.Form>
    </Card>
  ) : null;
};

/**
 * Schema for the workspace SSO settings form.
 *
 * Group mappings are intentionally individually optional: a workspace only
 * needs to map the roles it actually uses. The auth-side role resolver
 * (`getRoleFromGroupId`) and SSO user provisioning evaluate each mapped group
 * independently, so a single mapping is enough for SSO to work.
 *
 * When SSO is enabled we still require **at least one** group to be mapped —
 * otherwise the configuration is a no-op that silently grants no access. That
 * cross-field rule is enforced via `superRefine` and surfaced on the first
 * (Administrator) field.
 *
 * @param sso - Whether SSO is enabled for the workspace. When false, all group
 *   fields are optional and the "at least one" rule is skipped.
 */
export const EditWorkspaceSSOSettingsFormSchema = (sso: boolean = false) =>
  z
    .object({
      id: z.string(),
      adminGroupId: z.string().optional(),
      managerGroupId: z.string().optional(),
      selfServiceGroupId: z.string().optional(),
      baseUserGroupId: z.string().optional(),
    })
    .superRefine((data, ctx) => {
      if (!sso) return;

      /* Every group-id column counts, so a workspace that maps only one role
         (whichever it is) passes. */
      const hasAtLeastOneGroup = (
        Object.keys(SSO_GROUP_ROLE) as SsoGroupField[]
      ).some((field) => {
        const value = data[field];
        return value != null && value.trim().length > 0;
      });

      if (!hasAtLeastOneGroup) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "settings.validation.mapOneGroup",
          path: ["adminGroupId"],
        });
      }
    });

const WorkspaceSSOEditForm = ({ className }: Props) => {
  const { t } = useTranslation();
  const { organization } = useLoaderData<typeof loader>();
  const { ownsWorkspace: isOwner } = useRoleAccess();
  const fetcher = useFetcher({ key: "sso" });
  const schema = EditWorkspaceSSOSettingsFormSchema(organization.enabledSso);
  const zo = useZorm("NewQuestionWizardScreen", schema);
  const disabled = useDisabled(fetcher);

  /**
   * Server-side validation errors, surfaced as a fallback in case client-side
   * validation is bypassed. The SSO form submits via a fetcher, so we read the
   * error off `fetcher.data` rather than `useActionData`.
   */
  const validationErrors = getValidationErrors<typeof schema>(
    (fetcher.data as DataOrErrorResponse | undefined)?.error
  );

  return isOwner && organization.enabledSso && organization.ssoDetails ? (
    <fetcher.Form ref={zo.ref} method="post" className="flex flex-col gap-2">
      <Card id={GENERAL_SETTINGS_ANCHORS.sso} className={tw("my-0", className)}>
        <div className=" border-b pb-5">
          <CardTitle as="h2">{t("settings.sso.title")}</CardTitle>
          <p>{t("settings.sso.enabled")}</p>
        </div>
        <input type="hidden" value={organization.id} name="id" />

        {/* Group identifiers differ per identity provider, and the field
            stores whatever the IdP returns in the user's `groups` attribute.
            Spell out the convention so owners don't paste the wrong value. */}
        <div className="rounded border border-gray-200 bg-gray-50 p-3 text-[14px] text-gray-600">
          <p>
            <Trans i18nKey="settings.sso.intro" components={{ b: <b /> }} />
          </p>
          <p className="mt-2">
            <Trans i18nKey="settings.sso.providers" components={{ b: <b /> }} />
          </p>
          <p className="mt-2">
            <Trans i18nKey="settings.sso.multiple" components={{ b: <b /> }} />
          </p>
        </div>

        <FormRow
          rowLabel={t("settings.sso.domain")}
          className="border-b-0 pb-[10px]"
          subHeading={t("settings.sso.domainHelp")}
          required
        >
          <Input
            label={t("settings.sso.domain")}
            hideLabel
            disabled={true}
            className="disabled w-full"
            defaultValue={organization.ssoDetails.domain}
            required
          />
        </FormRow>

        <FormRow
          rowLabel={t("settings.sso.adminGroup")}
          subHeading={
            <div>
              <Trans
                i18nKey="settings.sso.adminGroupHelp"
                components={{ b: <b /> }}
              />
            </div>
          }
          className="border-b-0 pb-[10px]"
        >
          <Input
            label={t("settings.sso.adminGroup")}
            hideLabel
            className="w-full"
            name={zo.fields.adminGroupId()}
            error={
              validationErrors?.adminGroupId?.message ||
              zo.errors.adminGroupId()?.message
            }
            defaultValue={organization.ssoDetails.adminGroupId || undefined}
          />
        </FormRow>

        <FormRow
          rowLabel={t("settings.sso.managerGroup")}
          subHeading={
            <div>
              <Trans
                i18nKey="settings.sso.managerGroupHelp"
                components={{ b: <b /> }}
              />
            </div>
          }
          className="border-b-0 pb-[10px]"
        >
          <Input
            label={t("settings.sso.managerGroup")}
            hideLabel
            className="w-full"
            name={zo.fields.managerGroupId()}
            error={
              validationErrors?.managerGroupId?.message ||
              zo.errors.managerGroupId()?.message
            }
            defaultValue={organization.ssoDetails.managerGroupId || undefined}
          />
        </FormRow>

        <FormRow
          rowLabel={t("settings.sso.selfServiceGroup")}
          subHeading={
            <div>
              <Trans
                i18nKey="settings.sso.selfServiceGroupHelp"
                components={{ b: <b /> }}
              />
            </div>
          }
          className="border-b-0 pb-[10px]"
        >
          <Input
            label={t("settings.sso.selfServiceGroup")}
            hideLabel
            name={zo.fields.selfServiceGroupId()}
            error={
              validationErrors?.selfServiceGroupId?.message ||
              zo.errors.selfServiceGroupId()?.message
            }
            defaultValue={
              organization.ssoDetails.selfServiceGroupId || undefined
            }
            className="w-full"
          />
        </FormRow>
        <FormRow
          rowLabel={t("settings.sso.baseGroup")}
          subHeading={
            <div>
              <Trans
                i18nKey="settings.sso.baseGroupHelp"
                components={{ b: <b /> }}
              />
            </div>
          }
          className="border-b-0 pb-[10px]"
        >
          <Input
            label={t("settings.sso.baseGroup")}
            hideLabel
            name={zo.fields.baseUserGroupId()}
            error={
              validationErrors?.baseUserGroupId?.message ||
              zo.errors.baseUserGroupId()?.message
            }
            defaultValue={organization.ssoDetails.baseUserGroupId || undefined}
            className="w-full"
          />
        </FormRow>
        <div className="text-right">
          <Button type="submit" disabled={disabled} name="intent" value="sso">
            {disabled ? <Spinner /> : t("settings.common.save")}
          </Button>
        </div>
      </Card>
    </fetcher.Form>
  ) : null;
};

const WorkspaceScimTokensSection = ({
  scimEnabled,
  scimTokens,
  className,
}: {
  scimEnabled?: boolean;
  scimTokens?: ScimTokenItem[];
  className?: string;
}) => {
  const { t } = useTranslation();
  const { organization } = useLoaderData<typeof loader>();
  const { ownsWorkspace: isOwner } = useRoleAccess();
  const generateFetcher = useFetcher({ key: "generateScimToken" });
  const deleteFetcher = useFetcher({ key: "deleteScimToken" });
  const generateDisabled = useDisabled(generateFetcher);
  const [revealedToken, setRevealedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [dismissedToken, setDismissedToken] = useState<string | null>(null);
  const [tokenToDelete, setTokenToDelete] = useState<ScimTokenItem | null>(
    null
  );
  const labelInputRef = useRef<HTMLInputElement>(null);

  // Extract the raw token from the generate action response
  const generateData = generateFetcher.data as
    | { rawToken?: string }
    | undefined;
  const newToken = generateData?.rawToken;

  // Show dialog when a new token is generated (but not if already dismissed)
  useEffect(() => {
    if (newToken && newToken !== revealedToken && newToken !== dismissedToken) {
      setRevealedToken(newToken);
      setCopied(false);
      if (labelInputRef.current) {
        labelInputRef.current.value = "";
      }
    }
  }, [newToken, revealedToken, dismissedToken]);

  const handleCopy = useCallback(() => {
    if (revealedToken) {
      void navigator.clipboard.writeText(revealedToken);
      setCopied(true);
    }
  }, [revealedToken]);

  if (
    !scimEnabled ||
    !isOwner ||
    !organization.enabledSso ||
    !organization.ssoDetails
  ) {
    return null;
  }

  return (
    <>
      <Card
        id={GENERAL_SETTINGS_ANCHORS.scim}
        className={tw("my-0", className)}
      >
        <div className="border-b pb-5">
          <CardTitle as="h2">{t("settings.scim.title")}</CardTitle>
          <p className="text-sm text-gray-600">{t("settings.scim.subtitle")}</p>
        </div>

        {/* Token list */}
        {scimTokens && scimTokens.length > 0 ? (
          <div className="mt-4">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-gray-500">
                  <th className="pb-2 font-medium">
                    {t("settings.scim.label")}
                  </th>
                  <th className="pb-2 font-medium">
                    {t("settings.scim.created")}
                  </th>
                  <th className="pb-2 font-medium">
                    {t("settings.scim.lastUsed")}
                  </th>
                  <th className="pb-2 text-right font-medium">
                    {t("settings.scim.actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {scimTokens.map((token) => (
                  <tr key={token.id} className="border-b last:border-b-0">
                    <td className="py-3 font-medium">{token.label}</td>
                    <td className="py-3 text-gray-600">
                      <DateS date={token.createdAt} />
                    </td>
                    <td className="py-3 text-gray-600">
                      {token.lastUsedAt ? (
                        <DateS date={token.lastUsedAt} />
                      ) : (
                        <span className="text-gray-400">
                          {t("settings.scim.never")}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <Button
                        type="button"
                        variant="secondary"
                        className="text-error-500 hover:text-error-600"
                        onClick={() => setTokenToDelete(token)}
                      >
                        {t("settings.common.delete")}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-gray-500">
            {t("settings.scim.none")}
          </p>
        )}

        {/* Generate form */}
        <generateFetcher.Form method="post" className="mt-4 flex gap-2">
          <Input
            ref={labelInputRef}
            label={t("settings.scim.tokenLabel")}
            hideLabel
            name="label"
            placeholder={t("settings.scim.tokenLabelPlaceholder")}
            className="flex-1"
            required
          />
          <Button
            type="submit"
            name="intent"
            value="generateScimToken"
            disabled={generateDisabled}
          >
            {generateDisabled ? <Spinner /> : t("settings.scim.generate")}
          </Button>
        </generateFetcher.Form>
      </Card>

      {/* Delete confirmation dialog */}
      <AlertDialog
        open={!!tokenToDelete}
        onOpenChange={(open) => {
          if (!open) setTokenToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("settings.scim.deleteTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("settings.scim.deleteConfirm", {
                label: tokenToDelete?.label,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTokenToDelete(null)}
            >
              {t("settings.common.cancel")}
            </Button>
            <Button
              type="button"
              variant="primary"
              className="bg-error-500 hover:bg-error-600"
              onClick={async () => {
                if (tokenToDelete) {
                  await deleteFetcher.submit(
                    { intent: "deleteScimToken", tokenId: tokenToDelete.id },
                    { method: "post" }
                  );
                  setTokenToDelete(null);
                }
              }}
            >
              {t("settings.common.delete")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Token reveal dialog */}
      <AlertDialog
        open={!!revealedToken}
        onOpenChange={(open) => {
          if (!open) {
            setDismissedToken(revealedToken);
            setRevealedToken(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("settings.scim.generated")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("settings.scim.copyNow")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="my-2">
            <code className="block break-all rounded border bg-gray-50 p-3 text-sm">
              {revealedToken}
            </code>
          </div>
          <AlertDialogFooter>
            <Button type="button" variant="secondary" onClick={handleCopy}>
              {copied ? t("settings.scim.copied") : t("settings.scim.copy")}
            </Button>
            <Button
              type="button"
              onClick={() => {
                setDismissedToken(revealedToken);
                setRevealedToken(null);
              }}
            >
              {t("settings.scim.done")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
