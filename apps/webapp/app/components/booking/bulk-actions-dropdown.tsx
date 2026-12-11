import { BookingStatus } from "@prisma/client";
import { useAtomValue } from "jotai";
import { useTranslation } from "react-i18next";
import { useLoaderData, useNavigation } from "react-router";
import { useHydrated } from "remix-utils/use-hydrated";
import { selectedBulkItemsAtom } from "~/atoms/list";
import { useBookingSettings } from "~/hooks/use-booking-settings";
import { useControlledDropdownMenu } from "~/hooks/use-controlled-dropdown-menu";
import { useOrganizationRoles } from "~/hooks/use-organization-roles";
import { useRoleAccess } from "~/hooks/use-role-access";
import { MAX_BULK_CHECK_IN_OUT_BOOKINGS } from "~/modules/booking/constants";
import {
  isBookingArchivable,
  isReservationExpired,
} from "~/modules/booking/helpers";
import type { BookingsIndexLoaderData } from "~/routes/_layout+/bookings._index";
import { isFormProcessing } from "~/utils/form";
import { ALL_SELECTED_KEY, isSelectingAllItems } from "~/utils/list";
import {
  PermissionAction,
  PermissionEntity,
} from "~/utils/permissions/permission.data";
import { userHasPermission } from "~/utils/permissions/permission.validator.client";
import { isExplicitScanRequired } from "~/utils/permissions/role-access";
import { tw } from "~/utils/tw";
import BulkArchiveDialog from "./bulk-archive-dialog";
import BulkCancelDialog from "./bulk-cancel-dialog";
import BulkCheckinDialog from "./bulk-checkin-dialog";
import BulkCheckoutDialog from "./bulk-checkout-dialog";
import BulkDeleteDialog from "./bulk-delete-dialog";
import { BulkUpdateDialogTrigger } from "../bulk-update-dialog/bulk-update-dialog";
import { ChevronRight } from "../icons/library";
import { Button } from "../shared/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../shared/dropdown";
import { MobileDropdownStyles } from "../shared/mobile-dropdown-styles";

export default function BulkActionsDropdown() {
  const { t } = useTranslation();
  const isHydrated = useHydrated();

  if (!isHydrated) {
    return (
      <Button variant="secondary" to="#">
        <span className="flex items-center gap-2">
          {t("bookings.bulk.actions")}{" "}
          <ChevronRight className="chev rotate-90" />
        </span>
      </Button>
    );
  }

  return (
    <div className="actions-dropdown flex flex-1 justify-end">
      <ConditionalDropdown />
    </div>
  );
}

function ConditionalDropdown() {
  const { t } = useTranslation();
  const selectedBookings = useAtomValue(selectedBulkItemsAtom);

  /**
   * Archive is enabled only when every selected booking is archivable —
   * COMPLETE, or a RESERVED booking whose end date has passed. The server
   * re-checks via {@link isBookingArchivable}; this is the matching UI gate.
   */
  const allBookingsArchivable =
    selectedBookings.length > 0 &&
    selectedBookings.every((b) =>
      isBookingArchivable({ status: b.status, to: b.to })
    );

  const cancelIsDisabled = selectedBookings.some((b) =>
    [
      BookingStatus.ARCHIVED,
      BookingStatus.CANCELLED,
      BookingStatus.COMPLETE,
      BookingStatus.DRAFT,
    ].includes(b.status as any)
  );

  const roles = useOrganizationRoles();
  const roleAccess = useRoleAccess();
  const bookingSettings = useBookingSettings();

  /**
   * Bulk check-out takes a selection of RESERVED bookings only; bulk check-in
   * a selection of ONGOING or OVERDUE ones. Both are the list twins of the
   * booking page's one-click buttons, so they ask for the same grant and are
   * refused under the same explicit-mode switch. The server re-checks all of
   * it; this is the matching UI gate, with the reason the operator sees.
   */
  // "Select all N entries" adds a sentinel row with no status. The rows it
  // stands for are not in the browser, so the status rule is left to the
  // server, which refuses the whole batch by name.
  const selectedRows = selectedBookings.filter(
    (b) => b.id !== ALL_SELECTED_KEY
  );
  // A select-all stands for every matching booking, not just this page's rows.
  const { totalItems } = useLoaderData<BookingsIndexLoaderData>();
  const selectedCount = isSelectingAllItems(selectedBookings)
    ? totalItems
    : selectedBookings.length;
  const overBulkCheckInOutCap = selectedCount > MAX_BULK_CHECK_IN_OUT_BOOKINGS;
  const overCapReason = t("bookings.bulk.overCap", {
    max: MAX_BULK_CHECK_IN_OUT_BOOKINGS,
  });
  const everyBookingReserved =
    selectedBookings.length > 0 &&
    selectedRows.every((b) => b.status === BookingStatus.RESERVED);
  // An expired reservation's passed dates need a choice only the booking page
  // asks (as overdue, or a new end date), so the batch does not take it. The
  // server refuses it too, by name, including the rows a select-all hides.
  const someReservationExpired = selectedRows.some((b) =>
    isReservationExpired(b.status, b.to)
  );
  const everyBookingInProgress =
    selectedBookings.length > 0 &&
    selectedRows.every(
      (b) =>
        b.status === BookingStatus.ONGOING || b.status === BookingStatus.OVERDUE
    );
  const canCheckOutBooking = userHasPermission({
    roles,
    entity: PermissionEntity.booking,
    action: PermissionAction.checkout,
  });
  const canCheckInBooking = userHasPermission({
    roles,
    entity: PermissionEntity.booking,
    action: PermissionAction.checkin,
  });
  const explicitCheckoutRequired = isExplicitScanRequired({
    access: roleAccess,
    settings: bookingSettings,
    direction: "checkout",
  });
  const explicitCheckinRequired = isExplicitScanRequired({
    access: roleAccess,
    settings: bookingSettings,
    direction: "checkin",
  });

  const checkoutDisabledReason = !canCheckOutBooking
    ? t("bookings.bulk.noCheckoutPermission")
    : explicitCheckoutRequired
    ? t("bookings.bulk.explicitCheckout")
    : !everyBookingReserved
    ? t("bookings.bulk.notReserved")
    : someReservationExpired
    ? t("bookings.bulk.expiredReservations")
    : overBulkCheckInOutCap
    ? overCapReason
    : null;
  const checkinDisabledReason = !canCheckInBooking
    ? t("bookings.bulk.noCheckinPermission")
    : explicitCheckinRequired
    ? t("bookings.bulk.explicitCheckin")
    : !everyBookingInProgress
    ? t("bookings.bulk.notInProgress")
    : overBulkCheckInOutCap
    ? overCapReason
    : null;

  const navigation = useNavigation();
  const isLoading = isFormProcessing(navigation.state);

  const disabled = selectedBookings.length === 0;

  const canArchiveBooking = userHasPermission({
    roles,
    entity: PermissionEntity.booking,
    action: PermissionAction.archive,
  });

  const archiveDisabled = !allBookingsArchivable || !canArchiveBooking;

  const {
    ref: dropdownRef,
    onOpenChange,
    open,
    defaultOpen,
    setOpen,
  } = useControlledDropdownMenu();

  function closeMenu() {
    setOpen(false);
  }

  return (
    <>
      {open && (
        <div
          className={tw(
            "fixed right-0 top-0 z-10 h-screen w-screen cursor-pointer bg-gray-700/50  transition duration-300 ease-in-out md:hidden"
          )}
        />
      )}

      <BulkDeleteDialog />
      <BulkArchiveDialog />
      <BulkCancelDialog />
      <BulkCheckoutDialog />
      <BulkCheckinDialog />

      <DropdownMenu
        modal={false}
        onOpenChange={onOpenChange}
        open={open}
        defaultOpen={defaultOpen}
      >
        <DropdownMenuTrigger
          className="actions-dropdown hidden md:flex"
          asChild
          disabled={disabled}
        >
          <Button type="button" variant="secondary">
            <span className="flex items-center gap-2">
              {t("bookings.bulk.actions")}
            </span>
          </Button>
        </DropdownMenuTrigger>

        {/* using custom dropdown menu trigger on mobile which only opens dropdown not toggles menu to avoid conflicts with overlay*/}
        <Button
          variant="secondary"
          className="asset-actions flex-1 md:hidden"
          onClick={() => setOpen(true)}
          disabled={disabled}
          type="button"
        >
          <span className="flex items-center gap-2">
            {t("bookings.bulk.actions")}
          </span>
        </Button>

        <MobileDropdownStyles open={open} />

        <DropdownMenuContent
          data-mobile-sheet
          asChild
          align="end"
          className="order actions-dropdown static w-screen rounded-b-none rounded-t-[4px] bg-white p-0 text-right md:static md:w-[230px] md:rounded-t-[4px]"
          ref={dropdownRef}
        >
          <div className="order fixed bottom-0 left-0 w-screen rounded-b-none rounded-t-[4px] bg-white p-0 text-right md:static md:w-[180px] md:rounded-t-[4px]">
            <DropdownMenuItem
              className="px-4 py-1 md:p-0"
              onSelect={(e) => {
                e.preventDefault();
              }}
            >
              <BulkUpdateDialogTrigger
                type="checkout"
                label={t("bookings.bulk.checkOut")}
                onClick={closeMenu}
                disabled={
                  checkoutDisabledReason
                    ? { reason: checkoutDisabledReason }
                    : isLoading
                }
              />
            </DropdownMenuItem>

            <DropdownMenuItem
              className="px-4 py-1 md:p-0"
              onSelect={(e) => {
                e.preventDefault();
              }}
            >
              <BulkUpdateDialogTrigger
                type="checkin"
                label={t("bookings.bulk.checkIn")}
                onClick={closeMenu}
                disabled={
                  checkinDisabledReason
                    ? { reason: checkinDisabledReason }
                    : isLoading
                }
              />
            </DropdownMenuItem>

            <DropdownMenuItem
              className="px-4 py-1 md:p-0"
              onSelect={(e) => {
                e.preventDefault();
              }}
            >
              <BulkUpdateDialogTrigger
                type="cancel"
                label={t("bookings.bulk.cancel")}
                onClick={closeMenu}
                disabled={
                  cancelIsDisabled
                    ? {
                        reason: t("bookings.bulk.cannotCancel"),
                      }
                    : isLoading
                }
              />
            </DropdownMenuItem>

            <DropdownMenuItem
              className="px-4 py-1 md:p-0"
              onSelect={(e) => {
                e.preventDefault();
              }}
            >
              <BulkUpdateDialogTrigger
                type="archive"
                label={t("bookings.bulk.archive")}
                disabled={
                  archiveDisabled
                    ? {
                        reason: t("bookings.bulk.cannotArchive"),
                      }
                    : isLoading
                }
                onClick={closeMenu}
              />
            </DropdownMenuItem>

            <DropdownMenuItem
              className="px-4 py-1 md:p-0"
              onSelect={(e) => {
                e.preventDefault();
              }}
            >
              <BulkUpdateDialogTrigger
                type="trash"
                label={t("bookings.bulk.delete")}
                onClick={closeMenu}
                disabled={isLoading}
              />
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
