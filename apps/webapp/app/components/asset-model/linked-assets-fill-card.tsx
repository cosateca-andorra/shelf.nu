/**
 * "Fill linked assets" card on the asset model edit page.
 *
 * A model's defaults only fill assets as they join it, so assets already in
 * the model keep their empty fields. This card shows how many of them have
 * empty fields the defaults would fill, and offers to fill them once. It never
 * replaces a value an asset already has.
 *
 * @see {@link file://./../../routes/_layout+/settings.asset-models.$assetModelId_.edit.tsx}
 * @see {@link file://./../../modules/asset-model/defaults.server.ts}
 */
import { Trans, useTranslation } from "react-i18next";
import { useFetcher } from "react-router";
import { useDisabled } from "~/hooks/use-disabled";
import type { LinkedAssetsFillSummary } from "~/modules/asset-model/defaults.server";
import { Button } from "../shared/button";
import { Card } from "../shared/card";

/**
 * Renders the card, or nothing when no linked asset has a field to fill.
 *
 * @param props.summary - What the fill would change, from the loader
 */
export function LinkedAssetsFillCard({
  summary,
}: {
  summary: LinkedAssetsFillSummary;
}) {
  const { t } = useTranslation();
  // Its own fetcher, so saving the model form below never shows this button
  // as busy. The action redirects back here, which reloads the summary.
  const fetcher = useFetcher();
  const disabled = useDisabled(fetcher);

  if (summary.assetCount === 0) {
    return null;
  }

  const assetsLabel = t("assets.amodel.asset", { count: summary.assetCount });

  return (
    <Card className="m-0 w-full lg:max-w-[880px]">
      <fetcher.Form method="post" className="flex flex-col gap-3">
        <input type="hidden" name="intent" value="fillLinkedAssets" />
        <div>
          <h3 className="text-[16px] font-semibold">
            {t("assets.amodel.fillTitle", {
              count: summary.assetCount,
              assets: assetsLabel,
            })}
          </h3>
          <p className="text-[14px] text-gray-600">
            {t("assets.amodel.fillText")}
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-gray-700">
          {summary.fields.map((field) => (
            <li key={field.label}>
              <Trans
                i18nKey="assets.amodel.fieldCount"
                values={{
                  label: field.label,
                  assets: t("assets.amodel.asset", { count: field.count }),
                }}
                components={{ b: <b /> }}
              />
            </li>
          ))}
        </ul>
        <div>
          <Button type="submit" variant="secondary" disabled={disabled}>
            {disabled
              ? t("assets.amodel.filling")
              : t("assets.amodel.fillBtn", { assets: assetsLabel })}
          </Button>
        </div>
      </fetcher.Form>
    </Card>
  );
}
