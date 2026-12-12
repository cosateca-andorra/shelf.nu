import type { ChangeEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DateTime } from "luxon";
import { useTranslation } from "react-i18next";
import { useNavigate, useNavigation } from "react-router";
import { useZorm } from "react-zorm";
import { z } from "zod";

import Input from "~/components/forms/input";
import Icon from "~/components/icons/icon";
import { Dialog, DialogPortal } from "~/components/layout/dialog";
import { Button } from "~/components/shared/button";
import { DateTimePicker } from "~/components/shared/date-time-picker";
import { Separator } from "~/components/shared/separator";
import { useDisabled } from "~/hooks/use-disabled";
import useFetcherWithReset from "~/hooks/use-fetcher-with-reset";
import { translateMessage } from "~/i18n";
import { DATE_TIME_FORMAT } from "~/utils/constants";
import { isFormProcessing } from "~/utils/form";
import { AUDIT_ANY_PERFORMER_SENTENCE } from "~/utils/permissions/role-audience";
import { MAX_LIST_ITEMS } from "~/utils/zod";
import AuditTeamMemberSelector from "./audit-team-member-selector";

/**
 * Context types supported for starting audits.
 * - location: Audit all assets at a location (optionally including child locations)
 * - kit: Audit all assets in a kit
 * - user: Audit all assets in a user's custody
 */
export type AuditContextType = "location" | "kit" | "user";

/**
 * Zod schema for client-side validation of the start audit from context form.
 */
const StartAuditFromContextFormSchema = z.object({
  name: z.string().trim().min(1, "audits.context.nameRequired"),
  description: z
    .string()
    .max(1000, "audits.context.descriptionTooLong")
    .optional(),
  dueDate: z
    .string()
    .optional()
    .refine(
      (value) => {
        if (!value) return true;
        const parsed = DateTime.fromFormat(value, DATE_TIME_FORMAT);
        return parsed.isValid && parsed > DateTime.now();
      },
      { message: "audits.context.dueDateFuture" }
    ),
  /** `assignees[i]` JSON blobs from AuditTeamMemberSelector. */
  assignees: z.array(z.string()).max(MAX_LIST_ITEMS).optional(),
  /** Singular field, still accepted from older clients and parsed server-side. */
  assignee: z.string().optional(),
});

const AUDIT_DESCRIPTION_MAX_LENGTH = 1000;

type StartAuditResponse = {
  success?: boolean;
  redirectTo?: string;
  error?: {
    message: string;
  };
};

type StartAuditFromContextDialogProps = {
  /** The type of context (location, kit, user) */
  contextType: AuditContextType;
  /** The ID of the context entity */
  contextId: string;
  /** Display name of the context (e.g., location name, kit name) */
  contextName: string;
  /** Number of assets in this context */
  assetCount: number;
  /** Whether this location has child locations (only for location context) */
  hasChildLocations?: boolean;
  /** Controlled dialog state */
  open?: boolean;
  onClose?: () => void;
  /** Render the default trigger button */
  showTrigger?: boolean;
};

/**
 * Self-contained dialog component for starting an audit from a context page.
 * Includes its own trigger button and manages dialog state internally.
 */
export function StartAuditFromContextDialog({
  contextType,
  contextId,
  contextName,
  assetCount,
  hasChildLocations = false,
  open,
  onClose,
  showTrigger = true,
}: StartAuditFromContextDialogProps) {
  const { t } = useTranslation();
  const [isUncontrolledOpen, setIsUncontrolledOpen] = useState(false);
  const navigate = useNavigate();
  const navigation = useNavigation();
  const fetcher = useFetcherWithReset<StartAuditResponse>();
  const zo = useZorm("StartAuditFromContext", StartAuditFromContextFormSchema);
  const hasNavigatedRef = useRef(false);
  const [descriptionLength, setDescriptionLength] = useState(0);

  const isOpen = open ?? isUncontrolledOpen;
  const closeDialog = useCallback(() => {
    onClose?.();
    if (open === undefined) {
      setIsUncontrolledOpen(false);
    }
  }, [onClose, open]);
  const openDialog = useCallback(() => {
    if (open === undefined) {
      setIsUncontrolledOpen(true);
    }
  }, [open]);

  // Need both states: fetcher submission + route navigation (redirect).
  const shouldRedirect = Boolean(
    fetcher.data?.success && fetcher.data.redirectTo
  );
  const isSubmitting =
    // Need both states: fetcher submission + route navigation (redirect).
    useDisabled(fetcher) ||
    isFormProcessing(navigation.state) ||
    shouldRedirect;

  const handleDescriptionChange = useCallback(
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setDescriptionLength(event.currentTarget.value.length);
    },
    []
  );

  useEffect(() => {
    if (!isOpen) {
      setDescriptionLength(0);
    }
  }, [isOpen]);

  // Navigate to audit on successful creation
  useEffect(() => {
    if (!shouldRedirect || hasNavigatedRef.current) {
      return;
    }

    hasNavigatedRef.current = true;
    void navigate(fetcher.data?.redirectTo ?? "");
  }, [navigate, shouldRedirect, fetcher.data?.redirectTo]);

  // Reset fetcher data when dialog closes
  useEffect(() => {
    if (!isOpen) {
      fetcher.reset();
    }
  }, [isOpen, fetcher]);

  // Generate description text based on context type
  const getDescriptionText = () => {
    const assets = t("audits.context.assets", { count: assetCount });
    const name = contextName;
    switch (contextType) {
      case "location":
        return t("audits.context.startLocation", { assets, name });
      case "kit":
        return t("audits.context.startKit", { assets, name });
      case "user":
        return t("audits.context.startUser", { assets, name });
      default:
        return t("audits.context.start", { assets });
    }
  };

  return (
    <>
      {/* Trigger button */}
      {showTrigger ? (
        <Button
          type="button"
          variant="link"
          className="w-full justify-start px-4 py-3 text-gray-700 hover:bg-slate-100 hover:text-gray-700"
          width="full"
          onClick={openDialog}
        >
          <span className="flex items-center gap-2">
            <Icon icon="start-audit" /> {t("audits.context.createAudit")}
          </span>
        </Button>
      ) : null}

      {/* Dialog */}
      <DialogPortal>
        <Dialog
          open={isOpen}
          onClose={closeDialog}
          title={
            <div className="-mb-3 w-full pb-6">
              <h3>{t("audits.context.createAudit")}</h3>
              <p className="text-gray-600">{getDescriptionText()}</p>
            </div>
          }
          headerClassName="border-b"
          className="md:w-[800px] [&_.dialog-header>button]:mt-1"
        >
          <fetcher.Form ref={zo.ref} method="post" action="/api/audits/start">
            {/* Hidden fields for context information */}
            <input type="hidden" name="contextType" value={contextType} />
            <input type="hidden" name="contextId" value={contextId} />
            <input type="hidden" name="contextName" value={contextName} />

            <div className="grid grid-cols-1 border-t px-6 pb-4 md:grid-cols-2 md:divide-x">
              {/* Left column: Form fields */}
              <div className="py-4 pr-6">
                <Input
                  name={zo.fields.name()}
                  label={t("audits.start.name")}
                  placeholder={t("audits.start.namePlaceholder")}
                  error={zo.errors.name()?.message}
                  required
                  disabled={isSubmitting}
                  className="mb-4"
                  data-dialog-initial-focus
                />

                <Input
                  name={zo.fields.description()}
                  label={t("audits.start.description")}
                  placeholder={t("audits.start.descriptionPlaceholder")}
                  inputType="textarea"
                  rows={5}
                  maxLength={AUDIT_DESCRIPTION_MAX_LENGTH}
                  error={
                    fetcher.data?.error?.message ||
                    zo.errors.description()?.message
                  }
                  disabled={isSubmitting}
                  className="mb-1"
                  onChange={handleDescriptionChange}
                />
                <div className="text-right text-xs text-gray-500">
                  {descriptionLength}/{AUDIT_DESCRIPTION_MAX_LENGTH}
                </div>

                <DateTimePicker
                  mode="datetime"
                  name={zo.fields.dueDate()}
                  label={t("audits.start.dueDate")}
                  error={
                    zo.errors.dueDate()?.message
                      ? translateMessage(t, zo.errors.dueDate()?.message ?? "")
                      : undefined
                  }
                  disabled={isSubmitting}
                  className="mt-4"
                />

                {/* Location-specific: Include child locations checkbox */}
                {contextType === "location" && hasChildLocations && (
                  <div className="mt-4">
                    <label
                      htmlFor="includeChildLocations"
                      className="flex cursor-pointer select-none items-center gap-2 text-sm"
                    >
                      <input
                        id="includeChildLocations"
                        name="includeChildLocations"
                        type="checkbox"
                        disabled={isSubmitting}
                        className="rounded-sm checked:bg-primary focus-within:ring-primary checked:hover:bg-primary checked:focus:bg-primary"
                      />
                      <span>{t("audits.context.includeChildren")}</span>
                    </label>
                  </div>
                )}
              </div>

              {/* Right column: Team member selector */}
              <div className="!border-r">
                <Separator className="md:hidden" />
                <p className="p-3 pb-0 font-medium">
                  {t("audits.start.selectAssignees")}
                </p>
                <p className="border-b p-3 ">
                  {AUDIT_ANY_PERFORMER_SENTENCE}{" "}
                  {t("audits.start.assigneesNote")}
                </p>
                <AuditTeamMemberSelector disabled={isSubmitting} />
              </div>
            </div>

            {/* Footer buttons */}
            <div className="flex items-center justify-end gap-2 border-t p-4  md:col-span-2">
              <Button
                type="button"
                variant="secondary"
                disabled={isSubmitting}
                onClick={closeDialog}
              >
                {t("audits.common.cancel")}
              </Button>
              <Button type="submit" variant="primary" disabled={isSubmitting}>
                {isSubmitting
                  ? t("audits.context.creating")
                  : t("audits.context.createAudit")}
              </Button>
            </div>
          </fetcher.Form>
        </Dialog>
      </DialogPortal>
    </>
  );
}
