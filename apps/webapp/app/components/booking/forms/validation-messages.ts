/**
 * Translates the booking form's validation messages for display.
 *
 * The booking schemas (`forms-schema.ts`) are shared with the mobile API, whose
 * clients show `error.message` as is, so the schema keeps plain English
 * sentences. The web form translates them here, by sentence, right where a
 * field shows its error. A message without an entry (one that carries a
 * number or a time) is shown unchanged.
 *
 * @see {@link file://./forms-schema.ts}
 */
import type { TFunction } from "i18next";

/** The schema's English message mapped to its translation key. */
const VALIDATION_MESSAGE_KEYS: Record<string, string> = {
  "Date is required": "bookings.validation.dateRequired",
  "Invalid date format": "bookings.validation.invalidDate",
  "Start date must be in the future": "bookings.validation.startInFuture",
  "End date cannot be earlier than start date":
    "bookings.validation.endBeforeStart",
  "Name is required": "bookings.validation.nameRequired",
  "Please select a custodian": "bookings.validation.custodianRequired",
  "At least one tag is required": "bookings.validation.tagRequired",
  "Cancellation reason must be 500 characters or less":
    "bookings.validation.cancellationReasonLength",
};

/**
 * Translates a booking schema message, or returns it unchanged when there is
 * no translation for it.
 *
 * @param t - The translation function from `useTranslation()`
 * @param message - A message as the booking schema or its helpers produce it
 * @returns The message in the current language
 */
export function translateBookingValidation(
  t: TFunction,
  message: string
): string {
  const key = VALIDATION_MESSAGE_KEYS[message];
  return key ? t(key) : message;
}
