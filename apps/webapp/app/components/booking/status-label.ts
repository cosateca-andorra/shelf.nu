/**
 * The words a booking status is shown with.
 *
 * Statuses are stored and compared as enum values (`RESERVED`) plus two
 * derived views the list resolves itself (`EXPIRED`, `PENDING_APPROVAL`); only
 * what the user reads goes through translation. The English texts are the enum
 * names, which the badge and the filter display in sentence case with CSS.
 *
 * @see {@link file://./booking-status-badge.tsx}
 * @see {@link file://./status-filter.tsx}
 */
import type { TFunction } from "i18next";

/**
 * Translates a booking status (or derived status view) for display.
 *
 * @param t - The translation function from `useTranslation()`
 * @param status - A `BookingStatus` value, `EXPIRED`, `PENDING_APPROVAL` or `ALL`
 * @returns The status in the current language; unknown values are shown as is
 */
export function bookingStatusLabel(t: TFunction, status: string): string {
  return t(`bookings.status.${status}`, { defaultValue: status });
}
