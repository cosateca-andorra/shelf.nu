import { useAtomValue } from "jotai";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import { useZorm } from "react-zorm";
import { z } from "zod";
import { selectedBulkItemsAtom } from "~/atoms/list";
import { type loader } from "~/routes/_layout+/tags";
import { isSelectingAllItems } from "~/utils/list";
import { MAX_LIST_ITEMS } from "~/utils/zod";
import {
  BulkDeleteConfirmation,
  bulkDeleteCount,
} from "../bulk-update-dialog/bulk-delete-confirmation";
import { BulkUpdateDialogContent } from "../bulk-update-dialog/bulk-update-dialog";

export const BulkDeleteTagsSchema = z.object({
  tagIds: z.array(z.string()).max(MAX_LIST_ITEMS).min(1),
  /** The typed count; checked by the server, see `assertBulkDeleteConfirmed`. */
  confirmation: z.string().optional(),
});

export default function BulkDeleteDialog() {
  const { totalItems } = useLoaderData<typeof loader>();
  const { t } = useTranslation();

  const zo = useZorm("BulkDeleteTags", BulkDeleteTagsSchema);

  const selectedTags = useAtomValue(selectedBulkItemsAtom);

  const totalSelected = isSelectingAllItems(selectedTags)
    ? totalItems
    : selectedTags.length;

  /** The dialog's words for `count` items, re-read after a refused count. */
  const describe = (count: number) => ({
    title: t("pages.tags.bulkDelete.title", { count }),
    description: t("pages.tags.bulkDelete.description", { count }),
  });

  return (
    <BulkUpdateDialogContent
      ref={zo.ref}
      type="trash"
      arrayFieldId="tagIds"
      actionUrl="/api/tags/bulk-actions"
      title={({ fetcherErrorAdditionalData }) =>
        describe(bulkDeleteCount(totalSelected, fetcherErrorAdditionalData))
          .title
      }
      description={({ fetcherErrorAdditionalData }) =>
        describe(bulkDeleteCount(totalSelected, fetcherErrorAdditionalData))
          .description
      }
    >
      {({
        fetcherError,
        fetcherErrorAdditionalData,
        disabled,
        handleCloseDialog,
      }) => (
        <>
          <input type="hidden" value="bulk-delete" name="intent" />
          <BulkDeleteConfirmation
            count={totalSelected}
            disabled={disabled}
            fetcherError={fetcherError}
            fetcherErrorAdditionalData={fetcherErrorAdditionalData}
            onCancel={handleCloseDialog}
          />
        </>
      )}
    </BulkUpdateDialogContent>
  );
}
