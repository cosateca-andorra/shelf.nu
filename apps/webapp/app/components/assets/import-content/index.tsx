/**
 * @file Content import page body.
 *
 * Renders the import instructions (CSV rules, custom fields, QR codes,
 * barcodes, quantity-tracked columns) followed by the upload, preview and
 * confirm flow. Confirming queues a background import and leaves this page for
 * its progress view.
 *
 * One import runs per workspace at a time. While one is queued or running the
 * page shows its live progress at the top and holds the upload form; both
 * clear as soon as the polled status reaches COMPLETED or FAILED.
 *
 * @see {@link file://./flow.tsx} Upload, preview and confirm stages
 * @see {@link file://./../../../routes/_layout+/assets.import.tsx} Route handler
 */
import { Trans, useTranslation } from "react-i18next";
import { formatCount } from "~/modules/asset-import/format";
import type { AssetImportStatusPayload } from "~/modules/asset-import/types";
import { useBarcodePermissions } from "~/utils/permissions/use-barcode-permissions";
import { ContentImportFlow } from "./flow";
import { isActiveStatus, useAssetImportStatus } from "./import-progress";
import Icon from "../../icons/icon";
import { Button } from "../../shared/button";
import When from "../../when/when";

/** Props for {@link ImportContent}. */
type ImportContentProps = {
  /** The workspace's QUEUED or RUNNING import from the loader, if any. */
  runningImport: AssetImportStatusPayload | null;
};

/**
 * Main content component for the CSV asset import page. Displays
 * instructions, rules and the upload flow, held while another import runs.
 *
 * @param props - See {@link ImportContentProps}
 */
export const ImportContent = ({ runningImport }: ImportContentProps) =>
  runningImport ? (
    <ImportContentWithRunningImport runningImport={runningImport} />
  ) : (
    <ImportContentBody runningStatus={null} />
  );

/**
 * Follows the running import and passes its live status down while it is
 * still active. Split out so polling only runs when there is an import.
 *
 * @param props.runningImport - The import from the loader
 */
function ImportContentWithRunningImport({
  runningImport,
}: {
  runningImport: AssetImportStatusPayload;
}) {
  const status = useAssetImportStatus(runningImport.id, runningImport);
  return (
    <ImportContentBody
      runningStatus={isActiveStatus(status.status) ? status : null}
    />
  );
}

/**
 * Notice that another import is running, with a link to its progress page.
 * Not a live region: the count changes on every poll.
 *
 * @param props.status - Live status of the running import
 */
function RunningImportBox({ status }: { status: AssetImportStatusPayload }) {
  const { t } = useTranslation();
  return (
    <div className="my-4 flex flex-col gap-3 rounded border border-primary-200 bg-primary-25 p-3 text-sm text-primary-700 sm:flex-row sm:items-center sm:justify-between">
      <p>
        {t("assets.importPage.running", {
          processed: formatCount(status.processedRows),
          total: formatCount(status.totalRows),
        })}
      </p>
      <Button
        to={`/assets/import/${status.id}`}
        variant="secondary"
        size="xs"
        className="shrink-0"
      >
        {t("assets.importPage.viewProgress")}
      </Button>
    </div>
  );
}

/**
 * The page body.
 *
 * @param props.runningStatus - Live status of an active import that holds the
 * upload form, or null when the form is open
 */
function ImportContentBody({
  runningStatus,
}: {
  runningStatus: AssetImportStatusPayload | null;
}) {
  const { t } = useTranslation();
  const { canUseBarcodes } = useBarcodePermissions();

  return (
    <div className="w-full text-left">
      <h3>{t("assets.importPage.title")}</h3>

      {runningStatus ? <RunningImportBox status={runningStatus} /> : null}

      {/* Intent fork */}
      <div className="my-4 flex gap-3 rounded-md border border-gray-200 bg-gray-50 p-4">
        <Icon
          icon="switch"
          size="xs"
          className="mt-0.5 shrink-0 text-gray-500"
        />
        <p className="text-[14px] text-gray-600">
          <Trans
            i18nKey="assets.importPage.fork"
            components={{
              b: <b />,
              anchor: <Button variant="link" to="/assets/import-update" />,
            }}
          />
        </p>
      </div>

      <h4>{t("assets.importPage.createTitle")}</h4>
      <p>
        <Trans
          i18nKey="assets.importPage.createIntro"
          components={{
            template: (
              <Button
                variant="link"
                to={
                  canUseBarcodes
                    ? "/static/shelf.nu-example-asset-import-from-content-with-barcodes.csv"
                    : "/static/shelf.nu-example-asset-import-from-content.csv"
                }
                target="_blank"
                download
              />
            ),
          }}
        />
      </p>

      <p className="my-4 text-[14px] text-gray-600">
        <Trans i18nKey="assets.importPage.otherTool" components={{}} />
      </p>

      <div className="my-5 flex flex-col gap-4">
        {/* Base rules */}
        <div className="flex gap-3">
          <Icon
            icon="write"
            size="xs"
            className="mt-0.5 shrink-0 text-gray-500"
          />
          <div>
            <h5 className="font-semibold">
              {t("assets.importPage.baseRules")}
            </h5>
            <ul className="list-inside list-disc text-[14px] text-gray-600">
              <li>
                <Trans
                  i18nKey="assets.importPage.rule1"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.rule2"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.rule3"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.rule4"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.rule5"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
            </ul>
          </div>
        </div>

        {/* Custom fields */}
        <div className="flex gap-3">
          <Icon
            icon="settings"
            size="xs"
            className="mt-0.5 shrink-0 text-gray-500"
          />
          <div>
            <h5 className="font-semibold">{t("assets.importPage.cfTitle")}</h5>
            <p className="text-[14px] text-gray-600">
              <Trans
                i18nKey="assets.importPage.cfIntro"
                components={{ b: <b />, code: <code /> }}
              />
            </p>
            <ul className="list-inside list-disc pl-2 text-[14px] text-gray-600">
              <li>
                <Trans
                  i18nKey="assets.importPage.cfType1"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.cfType2"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.cfType3"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.cfType4"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
            </ul>
            <p className="mt-1 text-[14px] text-gray-600">
              <Trans
                i18nKey="assets.importPage.cfExample"
                components={{ b: <b />, code: <code /> }}
              />
            </p>
          </div>
        </div>

        {/* QR codes */}
        <div className="flex gap-3">
          <Icon
            icon="scanQR"
            size="xs"
            className="mt-0.5 shrink-0 text-gray-500"
          />
          <div>
            <h5 className="font-semibold">{t("assets.importPage.qrTitle")}</h5>
            <p className="text-[14px] text-gray-600">
              <Trans
                i18nKey="assets.importPage.qrIntro"
                components={{ b: <b />, code: <code /> }}
              />
            </p>
            <ul className="list-inside list-disc pl-2 text-[14px] text-gray-600">
              <li>
                <Trans
                  i18nKey="assets.importPage.qr1"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.qr2"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.qr3"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.qr4"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
            </ul>
            <p className="mt-1 text-[14px] text-gray-600">
              <Trans
                i18nKey="assets.importPage.qrOutro"
                components={{ b: <b />, code: <code /> }}
              />
            </p>
          </div>
        </div>

        {/* Barcodes */}
        <When truthy={canUseBarcodes}>
          <div className="flex gap-3">
            <Icon
              icon="barcode"
              size="xs"
              className="mt-0.5 shrink-0 text-gray-500"
            />
            <div>
              <h5 className="font-semibold">
                {t("assets.importPage.bcTitle")}
              </h5>
              <p className="text-[14px] text-gray-600">
                <Trans
                  i18nKey="assets.importPage.bcIntro"
                  components={{ b: <b />, code: <code /> }}
                />
              </p>
              <ul className="list-inside list-disc pl-2 text-[14px] text-gray-600">
                <li>
                  <Trans
                    i18nKey="assets.importPage.bc1"
                    components={{ b: <b />, code: <code /> }}
                  />
                </li>
                <li>
                  <Trans
                    i18nKey="assets.importPage.bc2"
                    components={{ b: <b />, code: <code /> }}
                  />
                </li>
                <li>
                  <Trans
                    i18nKey="assets.importPage.bc3"
                    components={{ b: <b />, code: <code /> }}
                  />
                </li>
                <li>
                  <Trans
                    i18nKey="assets.importPage.bc4"
                    components={{ b: <b />, code: <code /> }}
                  />
                </li>
                <li>
                  <Trans
                    i18nKey="assets.importPage.bc5"
                    components={{ b: <b />, code: <code /> }}
                  />
                </li>
              </ul>
              <p className="mt-1 text-[14px] text-gray-600">
                <Trans
                  i18nKey="assets.importPage.bcRules"
                  components={{ b: <b />, code: <code /> }}
                />
              </p>
            </div>
          </div>
        </When>

        {/* Quantity-tracked assets + asset model columns */}
        <div className="flex gap-3">
          <Icon
            icon="asset"
            size="xs"
            className="mt-0.5 shrink-0 text-gray-500"
          />
          <div>
            <h5 className="font-semibold">{t("assets.importPage.qtTitle")}</h5>
            <p className="text-[14px] text-gray-600">
              <Trans
                i18nKey="assets.importPage.qtIntro"
                components={{ b: <b />, code: <code /> }}
              />
            </p>
            <ul className="list-inside list-disc pl-2 text-[14px] text-gray-600">
              <li>
                <Trans
                  i18nKey="assets.importPage.qt1"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.qt2"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.qt3"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.qt4"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.qt5"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.qt6"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
            </ul>
            <p className="mt-1 text-[14px] text-gray-600">
              <Trans
                i18nKey="assets.importPage.qtTip"
                components={{ b: <b />, code: <code /> }}
              />
            </p>
          </div>
        </div>

        {/* Extra considerations */}
        <div className="flex gap-3">
          <Icon
            icon="question"
            size="xs"
            className="mt-0.5 shrink-0 text-gray-500"
          />
          <div>
            <h5 className="font-semibold">
              {t("assets.importPage.goodTitle")}
            </h5>
            <ul className="list-inside list-disc text-[14px] text-gray-600">
              <li>
                <Trans
                  i18nKey="assets.importPage.good1"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
              <li>
                <Trans
                  i18nKey="assets.importPage.good2"
                  components={{ b: <b />, code: <code /> }}
                />
              </li>
            </ul>
          </div>
        </div>
      </div>

      <p className="text-[14px] text-gray-500">
        <Trans
          i18nKey="assets.importPage.help"
          components={{
            helper: (
              <Button
                variant="link"
                to="https://www.shelf.nu/csv-helper"
                target="_blank"
              />
            ),
          }}
        />
      </p>

      <ContentImportFlow uploadBlocked={!!runningStatus} />
    </div>
  );
}
