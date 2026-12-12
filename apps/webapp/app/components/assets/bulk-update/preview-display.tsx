/**
 * @file Preview stage for the bulk asset update import flow.
 * Displays the server-generated diff analysis before changes are applied,
 * including summary stats, validation warnings, new entity creation notices,
 * a spreadsheet-style change grid, and the "I AGREE" confirmation dialog.
 *
 * @see {@link file://./form.tsx} Parent orchestration component
 * @see {@link file://./../../../utils/import-update.server.ts} Server-side preview logic
 */
import type React from "react";
import { Trans, useTranslation } from "react-i18next";
import type useFetcherWithReset from "~/hooks/use-fetcher-with-reset";
import { translateMessage } from "~/i18n";
import type { action } from "~/routes/_layout+/assets.import-update";
import type { UpdatePreview } from "~/utils/import-update.server";
import {
  formatUnrecognizedColumnLabel,
  PREVIEW_DISPLAY_LIMIT,
} from "./helpers";
import { SummaryPill } from "./shared";
import { SpreadsheetPreview } from "./spreadsheet-preview";
import { Button } from "../../shared/button";
import { Table, Td, Th, Tr } from "../../table";
import { ConfirmImportDialog } from "../import-preview/confirm-import-dialog";
import { NewEntitiesNotice } from "../import-preview/new-entities-notice";

// ---------------------------------------------------------------------------
// Preview Display (shown after CSV analysis, before apply)
// ---------------------------------------------------------------------------

/**
 * Displays the server-generated bulk-update preview and handles the apply confirmation.
 * Shows summary statistics, validation warnings, unrecognized columns, new entity warnings,
 * failed rows, a spreadsheet-style change grid, and the "I AGREE" confirmation dialog.
 */
// react-doctor:no-giant-component — deferred for follow-up refactor
export function PreviewDisplay({
  preview,
  formRef,
  applyFetcher,
  isApplyLoading,
  selectedFile,
  onReanalyze,
  isReanalyzing,
  onReset,
}: {
  preview: UpdatePreview;
  formRef: React.RefObject<HTMLFormElement | null>;
  applyFetcher: ReturnType<typeof useFetcherWithReset<typeof action>>;
  isApplyLoading: boolean;
  selectedFile: File | null;
  onReanalyze: () => void;
  isReanalyzing: boolean;
  onReset: () => void;
}) {
  const { t } = useTranslation();
  const totalChanges = preview.totalFieldChanges;
  /**
   * Assets that have at least one change the apply layer will actually write.
   * An asset whose every change is warning-marked (e.g. a multi-location
   * asset whose only diff is `location`) is skipped entirely at apply time,
   * so counting it as "to update" — or offering an Apply button for it —
   * promises a write that never happens.
   */
  const assetsWithApplicableChanges = preview.assetsToUpdate.filter((asset) =>
    asset.changes.some((c) => !c.warning)
  );
  const totalAssets = assetsWithApplicableChanges.length;
  const hasNewEntities =
    preview.newEntities.categories.length > 0 ||
    preview.newEntities.locations.length > 0 ||
    preview.newEntities.tags.length > 0;

  /** Human summary of what will be created, used in the confirm dialog. */
  const newEntitiesSummary = [
    preview.newEntities.categories.length > 0 &&
      t("assets.bulkUpdate.newCategory", {
        count: preview.newEntities.categories.length,
      }),
    preview.newEntities.locations.length > 0 &&
      t("assets.bulkUpdate.newLocation", {
        count: preview.newEntities.locations.length,
      }),
    preview.newEntities.tags.length > 0 &&
      t("assets.bulkUpdate.newTag", { count: preview.newEntities.tags.length }),
  ]
    .filter(Boolean)
    .join(", ");

  // Collect all field-level validation warnings
  const allWarnings = preview.assetsToUpdate.flatMap((asset) =>
    asset.changes
      .filter((c) => c.warning)
      .map((c) => ({
        assetTitle: asset.title,
        assetId: asset.id,
        field: c.field,
        value: c.newValue,
        warning: c.warning!,
      }))
  );
  const hasWarnings = allWarnings.length > 0;

  /** Submits the apply intent with the phrase the user typed in the dialog. */
  function submitApply(confirmation: string) {
    if (!formRef.current || !selectedFile) return;
    const fd = new FormData(formRef.current);
    fd.set("intent", "apply-update");
    fd.set("confirmation", confirmation);
    void applyFetcher.submit(fd, {
      method: "post",
      encType: "multipart/form-data",
    });
  }

  return (
    <div className="mt-4 w-full">
      {/* Summary section — always first */}
      <div className="mb-4 rounded-md border bg-gray-50 p-4">
        <h4 className="mb-3 text-base font-semibold">
          {t("assets.bulkUpdate.summaryTitle")}
        </h4>
        <div className="flex flex-wrap gap-3">
          <SummaryPill
            count={totalAssets}
            label={t("assets.bulkUpdate.toUpdate")}
            color="blue"
          />
          <SummaryPill
            count={preview.skippedAssets.length}
            label={t("assets.bulkUpdate.unchanged")}
            color="gray"
          />
          <SummaryPill
            count={preview.failedRows.length}
            label={t("assets.bulkUpdate.failed")}
            color="red"
          />
        </div>

        {/* Reassurance message */}
        {preview.totalUnchangedFields > 0 && (
          <p className="mt-3 text-sm text-gray-500">
            {t("assets.bulkUpdate.remainUnchanged", {
              fields: t("assets.bulkUpdate.field", {
                count: preview.totalUnchangedFields,
              }),
              assets: t("assets.bulkUpdate.asset", {
                count:
                  preview.assetsToUpdate.length + preview.skippedAssets.length,
              }),
            })}
          </p>
        )}
      </div>

      {/* Validation warnings — format issues that will cause failures */}
      {hasWarnings && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-4">
          <p className="mb-2 font-medium text-red-800">
            {t("assets.bulkUpdate.needFixing", { count: allWarnings.length })}
          </p>
          <div className="max-h-[200px] overflow-y-auto">
            <Table className="[&_td]:px-2 [&_td]:py-1.5 [&_th]:px-2 [&_th]:py-1.5">
              <thead className="sticky top-0 bg-red-50">
                <Tr>
                  <Th>{t("assets.bulkUpdate.assetCol")}</Th>
                  <Th>{t("assets.bulkUpdate.fieldCol")}</Th>
                  <Th>{t("assets.bulkUpdate.problemCol")}</Th>
                </Tr>
              </thead>
              <tbody>
                {allWarnings.map((w) => (
                  // Composite key: one asset can have multiple warnings across
                  // different fields, so `assetId + field` uniquely identifies
                  // the row.
                  <Tr key={`${w.assetId}:${w.field}`}>
                    <Td className="font-medium">{w.assetTitle}</Td>
                    <Td>{w.field}</Td>
                    <Td className="text-red-600">
                      {translateMessage(t, w.warning)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
          <p className="mt-2 text-sm text-red-700">
            {t("assets.bulkUpdate.fixValues")}
          </p>
        </div>
      )}

      {/* Unrecognized columns — headers that don't match any Shelf field or
          custom field in this workspace. Genuinely-unknown-only by
          construction (see analyzeUpdateHeaders): a recognized-but-not-
          updatable field like Status or Kit lands in `ignoredColumns`
          below instead, so the custom-field suggestion here never fires
          for a core field like Title or Category. */}
      {preview.unrecognizedColumns.length > 0 && (
        <div className="mb-4 rounded-md border border-blue-200 bg-blue-50 p-4">
          <p className="mb-1 font-medium text-blue-800">
            {t("assets.bulkUpdate.skippedColumns", {
              count: preview.unrecognizedColumns.length,
            })}
          </p>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {preview.unrecognizedColumns.map((col) => (
              // `col` (the raw header) is the key — stable/unique even
              // though the DISPLAYED label is parsed down to just the
              // field name for a `cf:<Name>,type:<TYPE>` header (see
              // formatUnrecognizedColumnLabel).
              <span
                key={col}
                className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700"
              >
                {formatUnrecognizedColumnLabel(col)}
              </span>
            ))}
          </div>
          <p className="text-sm text-blue-700">
            <Trans
              i18nKey="assets.bulkUpdate.checkTypos"
              components={{
                cf: (
                  <Button
                    variant="link"
                    to="/settings/custom-fields"
                    target="_blank"
                  />
                ),
              }}
            />
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-2"
            onClick={onReanalyze}
            disabled={isReanalyzing}
          >
            {isReanalyzing
              ? t("assets.bulkUpdate.reanalyzing")
              : t("assets.bulkUpdate.reanalyze")}
          </Button>
        </div>
      )}

      {/* Known but unsupported columns — a mixed bucket by construction (see
          analyzeUpdateHeaders): recognized-but-read-only core fields
          (Status, Kit, Custody, …), fields not supported for bulk update at
          all (Tracking method, QR ID, barcodes, long-text custom fields),
          and a duplicate identifier column (e.g. "ID" when "Asset ID" is
          also present). Framed as "recognized but not written" rather than
          an error — the file is fine, these columns just aren't touched by
          this tool for varying reasons. */}
      {preview.ignoredColumns.length > 0 && (
        <details className="mb-4">
          <summary className="cursor-pointer text-sm text-gray-500">
            {t("assets.bulkUpdate.ignored", {
              count: preview.ignoredColumns.length,
            })}
          </summary>
          <p className="mt-1 text-xs text-gray-500">
            {t("assets.bulkUpdate.ignoredDetail", {
              columns: preview.ignoredColumns.join(", "),
            })}
          </p>
        </details>
      )}

      {/* New entity creation warning */}
      <NewEntitiesNotice
        entities={[
          {
            label: t("assets.bulkUpdate.newCategories"),
            names: preview.newEntities.categories,
          },
          {
            label: t("assets.bulkUpdate.newLocations"),
            names: preview.newEntities.locations,
          },
          {
            label: t("assets.bulkUpdate.newTags"),
            names: preview.newEntities.tags,
          },
        ]}
      />

      {/* Failed rows */}
      {preview.failedRows.length > 0 && (
        <div className="mb-4">
          <h4 className="mb-2 text-red-600">
            {t("assets.bulkUpdate.failedRows", {
              count: preview.failedRows.length,
            })}
          </h4>
          <div className="max-h-[200px] overflow-y-auto rounded-md border border-red-200">
            <Table className="[&_td]:px-2 [&_td]:py-1.5 [&_th]:px-2 [&_th]:py-1.5">
              <thead className="sticky top-0 bg-red-50">
                <Tr>
                  <Th>{t("assets.bulkUpdate.rowCol")}</Th>
                  <Th>{t("assets.bulkUpdate.idCol")}</Th>
                  <Th>{t("assets.bulkUpdate.reasonCol")}</Th>
                </Tr>
              </thead>
              <tbody>
                {preview.failedRows.map((row) => (
                  // `rowNumber` is the 1-based CSV line number and is unique
                  // per row in the uploaded file.
                  <Tr key={row.rowNumber}>
                    <Td>{row.rowNumber}</Td>
                    <Td className="font-mono text-xs">
                      {row.id || t("assets.bulkUpdate.emptyId")}
                    </Td>
                    <Td className="text-red-600">
                      {translateMessage(t, row.reason)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </div>
      )}

      {/* Spreadsheet-style change grid */}
      {preview.assetsToUpdate.length > 0 && (
        <div>
          <SpreadsheetPreview
            assets={preview.assetsToUpdate}
            columns={preview.updatableColumns}
            displayLimit={PREVIEW_DISPLAY_LIMIT}
            totalChanges={totalChanges}
          />
        </div>
      )}

      {/* Skipped assets (collapsible) */}
      {preview.skippedAssets.length > 0 && (
        <details className="mb-4">
          <summary className="cursor-pointer text-sm text-gray-500">
            {t("assets.bulkUpdate.noChangesAssets", {
              count: preview.skippedAssets.length,
            })}
          </summary>
          <div className="mt-2 max-h-[200px] overflow-y-auto rounded-md border">
            <Table className="[&_td]:px-2 [&_td]:py-1.5 [&_th]:px-2 [&_th]:py-1.5">
              <thead className="sticky top-0 bg-gray-50">
                <Tr>
                  <Th>{t("assets.bulkUpdate.assetCol")}</Th>
                  <Th>{t("assets.bulkUpdate.reasonCol")}</Th>
                </Tr>
              </thead>
              <tbody>
                {preview.skippedAssets.map((asset) => (
                  // Asset `id` here is the CSV sequential identifier
                  // (e.g. "SAM-0022"), unique within the uploaded file.
                  <Tr key={asset.id}>
                    <Td>{asset.title}</Td>
                    <Td className="text-gray-500">
                      {translateMessage(t, asset.reason)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </details>
      )}

      {/* Apply confirmation. The Apply button is hidden when every proposed
          change is warning-marked (the apply layer would write nothing), but
          "Start over" stays reachable in that case. */}
      <div className="mt-2 flex items-center gap-3">
        {totalAssets > 0 && (
          <ConfirmImportDialog
            triggerLabel={t("assets.bulkUpdate.applyBtn", {
              changes: t("assets.bulkUpdate.change", { count: totalChanges }),
              assets: t("assets.bulkUpdate.asset", { count: totalAssets }),
            })}
            title={t("assets.bulkUpdate.confirmTitle")}
            description={
              <>
                <Trans
                  i18nKey="assets.bulkUpdate.confirmText"
                  values={{
                    changes: t("assets.bulkUpdate.change", {
                      count: totalChanges,
                    }),
                    assets: t("assets.bulkUpdate.asset", {
                      count: totalAssets,
                    }),
                  }}
                  components={{ b: <strong /> }}
                />
                {hasNewEntities && (
                  <span className="mt-2 block text-amber-600">
                    {t("assets.bulkUpdate.alsoCreate", {
                      summary: newEntitiesSummary,
                    })}
                  </span>
                )}
              </>
            }
            confirmLabel={
              isApplyLoading
                ? t("assets.bulkUpdate.applying")
                : t("assets.bulkUpdate.apply", {
                    changes: t("assets.bulkUpdate.change", {
                      count: totalChanges,
                    }),
                  })
            }
            isSubmitting={isApplyLoading}
            onConfirm={submitApply}
            error={
              applyFetcher.data?.error
                ? {
                    message:
                      applyFetcher.data.error.message ||
                      t("assets.bulkUpdate.applyError"),
                  }
                : null
            }
          />
        )}
        <Button type="button" variant="secondary" onClick={onReset}>
          {t("assets.bulkUpdate.startOver")}
        </Button>
      </div>

      {totalAssets === 0 && (
        <p className="mt-4 text-gray-500">
          {preview.assetsToUpdate.length > 0
            ? t("assets.bulkUpdate.nothingToApply")
            : t("assets.bulkUpdate.noChanges")}
        </p>
      )}
    </div>
  );
}
