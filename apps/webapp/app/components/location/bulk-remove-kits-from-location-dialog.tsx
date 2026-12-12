import { useAtomValue } from "jotai";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import { useZorm } from "react-zorm";
import z from "zod";
import { selectedBulkItemsCountAtom } from "~/atoms/list";
import { MAX_LIST_ITEMS } from "~/utils/zod";
import { BulkUpdateDialogContent } from "../bulk-update-dialog/bulk-update-dialog";
import { Button } from "../shared/button";

export const BulkRemoveKitsFromLocationSchema = z.object({
  kitIds: z
    .array(z.string())
    .max(MAX_LIST_ITEMS)
    .min(1, "locations.dialog.selectKit"),
});

export default function BulkRemoveKitsFromLocationDialog() {
  const { t } = useTranslation();
  const zo = useZorm(
    "BulkRemoveKitsFromLocation",
    BulkRemoveKitsFromLocationSchema
  );
  const totalSelectedItems = useAtomValue(selectedBulkItemsCountAtom);
  const { locationId } = useParams<{ locationId: string }>();

  return (
    <BulkUpdateDialogContent
      ref={zo.ref}
      type="trash"
      title={t("locations.dialog.removeKitsTitle", {
        count: totalSelectedItems,
      })}
      arrayFieldId="kitIds"
      description={t("locations.dialog.removeKitsText", {
        count: totalSelectedItems,
      })}
      actionUrl={`/locations/${locationId}/kits`}
    >
      {({ fetcherError, disabled, handleCloseDialog }) => (
        <>
          <input type="hidden" name="intent" value="bulk-remove-kits" />

          {fetcherError ? (
            <p className="text-sm text-error-500">{fetcherError}</p>
          ) : null}

          <div className="flex gap-3">
            <Button
              type="button"
              variant="secondary"
              width="full"
              disabled={disabled}
              onClick={handleCloseDialog}
            >
              {t("locations.dialog.cancel")}
            </Button>
            <Button
              type="submit"
              variant="primary"
              width="full"
              disabled={disabled}
              className="border-error-600 bg-error-600 hover:border-error-800 hover:!bg-error-800"
            >
              {t("locations.dialog.confirm")}
            </Button>
          </div>
        </>
      )}
    </BulkUpdateDialogContent>
  );
}
