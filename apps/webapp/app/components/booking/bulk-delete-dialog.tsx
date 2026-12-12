import { useAtomValue } from "jotai";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import { useZorm } from "react-zorm";
import { z } from "zod";
import { selectedBulkItemsAtom } from "~/atoms/list";
import type { BookingsIndexLoaderData } from "~/routes/_layout+/bookings._index";
import { isSelectingAllItems } from "~/utils/list";
import { MAX_LIST_ITEMS } from "~/utils/zod";
import { BookingsListFields } from "./bookings-list-fields";
import {
  BulkDeleteConfirmation,
  bulkDeleteCount,
} from "../bulk-update-dialog/bulk-delete-confirmation";
import { BulkUpdateDialogContent } from "../bulk-update-dialog/bulk-update-dialog";

export const BulkDeleteBookingSchema = z.object({
  bookingIds: z.array(z.string()).max(MAX_LIST_ITEMS).min(1),
  /** The typed count; checked by the server, see `assertBulkDeleteConfirmed`. */
  confirmation: z.string().optional(),
});

export default function BulkDeleteDialog() {
  const { t } = useTranslation();
  const { totalItems } = useLoaderData<BookingsIndexLoaderData>();

  const zo = useZorm("BulkDeleteBookings", BulkDeleteBookingSchema);

  const selectedBookings = useAtomValue(selectedBulkItemsAtom);

  const totalSelected = isSelectingAllItems(selectedBookings)
    ? totalItems
    : selectedBookings.length;

  /** The dialog's words for `count` items, re-read after a refused count. */
  const describe = (count: number) => ({
    title: t("bookings.bulk.deleteTitle", { count }),
    description: t("bookings.bulk.deleteText", { count }),
  });

  return (
    <BulkUpdateDialogContent
      ref={zo.ref}
      type="trash"
      arrayFieldId="bookingIds"
      actionUrl="/api/bookings/bulk-actions"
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
          <BookingsListFields />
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
