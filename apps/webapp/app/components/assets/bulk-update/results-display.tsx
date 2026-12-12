/**
 * @file Results stage for the bulk asset update import flow.
 * Displays a summary of applied changes (updated, unchanged, failed)
 * with collapsible detail sections and a downloadable CSV report.
 *
 * @see {@link file://./form.tsx} Parent orchestration component
 */
import { useTranslation } from "react-i18next";
import { translateMessage } from "~/i18n";
import { CSV_CONTENT_TYPE, withUtf8Bom } from "~/utils/csv-utf8";
import type { BulkUpdateResult } from "~/utils/import-update.server";
import { escapeCsvValue } from "./helpers";
import { SummaryPill } from "./shared";
import { Button } from "../../shared/button";
import { Table, Td, Th, Tr } from "../../table";

// ---------------------------------------------------------------------------
// Results Display (shown after bulk update is applied)
// ---------------------------------------------------------------------------

/**
 * Displays results after bulk update changes have been applied.
 * Shows summary pills, collapsible details for each outcome category,
 * and action buttons (import another file, download report, view assets).
 */
export function ResultsDisplay({
  result,
  onReset,
}: {
  result: BulkUpdateResult;
  onReset: () => void;
}) {
  const { t } = useTranslation();
  const handleDownloadReport = () => {
    const lines: string[] = ["Status,Row,Asset ID,Asset Name,Details"];

    for (const asset of result.updated) {
      lines.push(
        `Updated,,${escapeCsvValue(asset.id)},${escapeCsvValue(asset.title)},${
          asset.changesApplied
        } fields changed`
      );
    }
    for (const asset of result.skipped) {
      lines.push(
        `Skipped,,${escapeCsvValue(asset.id)},${escapeCsvValue(
          asset.title
        )},${escapeCsvValue(asset.reason)}`
      );
    }
    for (const row of result.failed) {
      lines.push(
        `Failed,${row.rowNumber || ""},${escapeCsvValue(
          row.id || "(unknown)"
        )},${escapeCsvValue(
          row.title || row.id || "(unknown)"
        )},${escapeCsvValue(row.error)}`
      );
    }
    for (const warning of result.warnings) {
      lines.push(
        `Warning,${warning.rowNumber || ""},${escapeCsvValue(
          warning.id || "(unknown)"
        )},,${escapeCsvValue(warning.message)}`
      );
    }

    const csv = lines.join("\n");
    const blob = new Blob([withUtf8Bom(csv)], { type: CSV_CONTENT_TYPE });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bulk-update-report-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mt-4 w-full">
      <h4 className="mb-3">{t("assets.bulkUpdate.complete")}</h4>

      {/* Summary */}
      <div className="mb-4 flex gap-4 rounded-md border bg-gray-50 p-4 text-sm">
        <SummaryPill
          count={result.summary.updated}
          label={t("assets.bulkUpdate.updated")}
          color="green"
        />
        <SummaryPill
          count={result.summary.skipped}
          label={t("assets.bulkUpdate.unchanged")}
          color="gray"
        />
        <SummaryPill
          count={result.summary.failed}
          label={t("assets.bulkUpdate.failed")}
          color="red"
        />
        {result.warnings.length > 0 ? (
          <SummaryPill
            count={result.warnings.length}
            label={t("assets.bulkUpdate.warningsPill")}
            color="yellow"
          />
        ) : null}
      </div>

      {/* Updated assets */}
      {result.updated.length > 0 && (
        <details className="mb-3" open>
          <summary className="cursor-pointer font-medium text-green-600">
            {t("assets.bulkUpdate.updatedOk", { count: result.updated.length })}
          </summary>
          <div className="mt-2 max-h-[200px] overflow-y-auto rounded-md border">
            <Table className="[&_td]:px-2 [&_td]:py-1.5 [&_th]:px-2 [&_th]:py-1.5">
              <thead className="sticky top-0 bg-green-50">
                <Tr>
                  <Th>{t("assets.bulkUpdate.assetCol")}</Th>
                  <Th>{t("assets.bulkUpdate.fieldsChanged")}</Th>
                </Tr>
              </thead>
              <tbody>
                {result.updated.map((asset) => (
                  <Tr key={asset.id}>
                    <Td>{asset.title}</Td>
                    <Td>{asset.changesApplied}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </details>
      )}

      {/* Skipped assets */}
      {result.skipped.length > 0 && (
        <details className="mb-3">
          <summary className="cursor-pointer text-sm text-gray-500">
            {t("assets.bulkUpdate.unchangedAssets", {
              count: result.skipped.length,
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
                {result.skipped.map((asset) => (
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

      {/* Warnings — partial-apply rows (e.g. assetModel ignored on a
          QUANTITY_TRACKED row). The row's other cells still updated;
          this surfaces the dropped cell so the user knows it didn't take
          effect. Distinct from `failed` (whole-row reject) and `skipped`
          (nothing to apply). */}
      {result.warnings.length > 0 && (
        <details className="mb-3" open>
          <summary className="cursor-pointer font-medium text-yellow-700">
            {t("assets.bulkUpdate.warnings", { count: result.warnings.length })}
          </summary>
          <div className="mt-2 max-h-[200px] overflow-y-auto rounded-md border border-yellow-200">
            <Table className="[&_td]:px-2 [&_td]:py-1.5 [&_th]:px-2 [&_th]:py-1.5">
              <thead className="sticky top-0 bg-yellow-50">
                <Tr>
                  <Th>{t("assets.bulkUpdate.rowCol")}</Th>
                  <Th>{t("assets.bulkUpdate.assetCol")}</Th>
                  <Th>{t("assets.bulkUpdate.warningCol")}</Th>
                </Tr>
              </thead>
              <tbody>
                {result.warnings.map((warning) => (
                  <Tr key={`${warning.rowNumber}-${warning.id}`}>
                    <Td>{warning.rowNumber}</Td>
                    <Td>{warning.id || t("assets.bulkUpdate.unknown")}</Td>
                    <Td className="text-yellow-700">
                      {translateMessage(t, warning.message)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </details>
      )}

      {/* Failed assets */}
      {result.failed.length > 0 && (
        <div className="mb-3">
          <h5 className="mb-1 font-medium text-red-600">
            {t("assets.bulkUpdate.rowsFailed", { count: result.failed.length })}
          </h5>
          <div className="max-h-[200px] overflow-y-auto rounded-md border border-red-200">
            <Table className="[&_td]:px-2 [&_td]:py-1.5 [&_th]:px-2 [&_th]:py-1.5">
              <thead className="sticky top-0 bg-red-50">
                <Tr>
                  <Th>{t("assets.bulkUpdate.rowCol")}</Th>
                  <Th>{t("assets.bulkUpdate.assetCol")}</Th>
                  <Th>{t("assets.bulkUpdate.errorCol")}</Th>
                </Tr>
              </thead>
              <tbody>
                {result.failed.map((row) => (
                  <Tr key={`${row.rowNumber}-${row.id}`}>
                    <Td>{row.rowNumber}</Td>
                    <Td>
                      {row.title || row.id || t("assets.bulkUpdate.unknown")}
                    </Td>
                    <Td className="text-red-600">
                      {translateMessage(t, row.error)}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="mt-4 flex gap-2">
        <Button type="button" variant="secondary" onClick={onReset}>
          {t("assets.bulkUpdate.importAnother")}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={handleDownloadReport}
        >
          {t("assets.bulkUpdate.downloadReport")}
        </Button>
        <Button to="/assets">{t("assets.bulkUpdate.viewAssets")}</Button>
      </div>
    </div>
  );
}
