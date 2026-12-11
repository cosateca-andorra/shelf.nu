import { useState, useRef } from "react";
import { CheckCircle2, X } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import { Form } from "react-router";
import { AuditImageUploadSection } from "~/components/audit/audit-image-upload-box";
import { ScanSubmitFailureAlert } from "~/components/scanner/drawer/scan-submit-failure-alert";
import { Button } from "~/components/shared/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/shared/modal";
import { useDisabled } from "~/hooks/use-disabled";
import type { AuditUnitTotals } from "~/modules/audit/quantity";
import { describeAuditUnits } from "~/modules/audit/quantity";

type CompleteAuditDialogProps = {
  /** Whether the button should be disabled */
  disabled?: boolean;
  /**
   * Why completion is disabled, shown inside the open dialog: the reason
   * elsewhere on the page sits behind its overlay.
   */
  disabledReason?: string | null;
  /** Audit session name for display */
  auditName: string;
  /** Container for portal rendering */
  portalContainer?: HTMLElement;
  /**
   * Also put the intent in the form's action URL. Only the audit scanner sets
   * this: its client action reads the intent from the URL, so it can tell a
   * completion from a background save without parsing the photos in the
   * multipart body. A search-only action resolves against the page the form is
   * on, which on the scanner is the scan route itself. Other pages that show
   * this dialog must leave it off and keep the default action, which posts to
   * the route that renders the form whatever tab is open.
   */
  intentInActionUrl?: boolean;
  /** Stats for display in confirmation */
  stats: {
    expectedCount: number;
    foundCount: number;
    missingCount: number;
    unexpectedCount: number;
  };
  /** Unit totals of the audit's quantity-tracked rows; null when it has none. */
  units?: AuditUnitTotals | null;
};

/**
 * Dialog component for completing an audit with optional completion note.
 *
 * This component:
 * - Shows a confirmation dialog with audit statistics
 * - Allows user to add an optional text note
 * - Submits with intent="complete-audit"
 * - Dialog closes automatically on redirect after successful submission
 */
export default function CompleteAuditDialog({
  disabled,
  disabledReason = null,
  auditName,
  portalContainer,
  intentInActionUrl = false,
  stats,
  units = null,
}: CompleteAuditDialogProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const formDisabled = useDisabled();

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button disabled={disabled} variant="primary" type="button">
          {t("audits.complete.button")}
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent
        portalProps={{ container: portalContainer }}
        className="max-w-2xl"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          requestAnimationFrame(() => {
            textareaRef.current?.focus();
          });
        }}
      >
        <Form
          method="post"
          encType="multipart/form-data"
          action={intentInActionUrl ? "?intent=complete-audit" : undefined}
        >
          <input type="hidden" name="intent" value="complete-audit" />

          <AlertDialogHeader>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-5 text-success-500" />
              <AlertDialogTitle>{t("audits.complete.button")}</AlertDialogTitle>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-6 top-6 rounded-sm opacity-70 ring-offset-white transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:pointer-events-none"
              disabled={formDisabled}
            >
              <X className="size-4" />
              <span className="sr-only">{t("audits.actions.close")}</span>
            </button>
          </AlertDialogHeader>

          <AlertDialogDescription asChild>
            <div className="space-y-4">
              <p>
                <Trans
                  i18nKey="audits.complete.confirm"
                  values={{ name: auditName }}
                  components={{
                    b: <span className="font-semibold text-gray-900" />,
                  }}
                />
              </p>

              {stats.foundCount + stats.unexpectedCount === 0 ? (
                <div className="rounded-lg border border-warning-300 bg-warning-25 p-3 text-sm text-warning-700">
                  <Trans
                    i18nKey="audits.complete.nothingScanned"
                    values={{ count: stats.expectedCount }}
                    components={{ b: <span className="font-semibold" /> }}
                  />
                </div>
              ) : null}

              <div className="rounded-lg bg-gray-50 p-4">
                <h4 className="mb-2 text-sm font-semibold text-gray-700">
                  {t("audits.complete.summary")}
                </h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">
                      {t("audits.complete.expected")}
                    </span>
                    <span className="font-medium">{stats.expectedCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">
                      {t("audits.complete.found")}
                    </span>
                    <span className="font-medium text-success-600">
                      {stats.foundCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">
                      {t("audits.complete.missing")}
                    </span>
                    <span className="font-medium text-error-600">
                      {stats.missingCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">
                      {t("audits.complete.unexpected")}
                    </span>
                    <span className="font-medium text-warning-600">
                      {stats.unexpectedCount}
                    </span>
                  </div>
                </div>
                {units ? (
                  <p className="mt-3 text-sm text-gray-600">
                    {describeAuditUnits(units)}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="completion-note"
                  className="text-sm font-medium text-gray-700"
                >
                  {t("audits.complete.noteLabel")}
                </label>
                <p className="text-sm text-gray-500">
                  {t("audits.complete.noteHelp")}
                </p>
                <textarea
                  ref={textareaRef}
                  id="completion-note"
                  name="note"
                  placeholder={t("audits.complete.notePlaceholder")}
                  className="min-h-[120px] w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder:text-gray-400 focus:border-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-300/20"
                  rows={5}
                />
              </div>

              <AuditImageUploadSection maxCount={5} disabled={formDisabled} />
            </div>
          </AlertDialogDescription>

          {/* The drawer's own notice sits behind this dialog's overlay, so a
              completion that got no answer has to say so here, before the
              operator confirms again. */}
          <ScanSubmitFailureAlert />

          {disabled && disabledReason ? (
            <p
              role="alert"
              className="mt-2 rounded border border-warning-300 bg-warning-25 px-3 py-2 text-[13px] text-warning-800"
            >
              {disabledReason}
            </p>
          ) : null}

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel asChild>
              <Button variant="secondary" type="button">
                {t("audits.common.cancel")}
              </Button>
            </AlertDialogCancel>
            {/* The gate applies inside an open dialog too: it can close while
                the dialog is open (a refused scan removal makes the list
                stale), and a completion cannot be undone. */}
            <Button
              type="submit"
              variant="primary"
              disabled={disabled || formDisabled}
            >
              {formDisabled
                ? t("audits.complete.completing")
                : t("audits.complete.button")}
            </Button>
          </AlertDialogFooter>
        </Form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
