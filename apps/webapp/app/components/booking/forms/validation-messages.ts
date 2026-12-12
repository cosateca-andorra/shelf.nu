/**
 * Translates the booking form's validation messages for display.
 *
 * The booking schemas (`forms-schema.ts`) are shared with the mobile API, whose
 * clients show `error.message` as is, so the schema keeps plain English
 * sentences. The web form translates them here, by sentence, right where a
 * field shows its error. A message without an entry is shown unchanged.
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

/** A schema message with a value inside, and how to translate it. */
const VALUE_MESSAGES: Array<{
  pattern: RegExp;
  translate: (t: TFunction, match: RegExpExecArray) => string;
}> = [
  {
    pattern: /^Time must be between (\S+) and (\S+)$/,
    translate: (t, m) =>
      t("bookings.validation.timeBetween", { open: m[1], close: m[2] }),
  },
  {
    pattern: /^Start date must be at least (\d+) hours? from now$/,
    translate: (t, m) =>
      t("bookings.validation.startNotice", { count: Number(m[1]) }),
  },
  {
    pattern: /^Booking duration cannot exceed (\d+) hours$/,
    translate: (t, m) =>
      t("bookings.validation.maxDuration", { count: Number(m[1]) }),
  },
  {
    pattern: /^This date is closed(?: \((.*)\))?$/,
    translate: (t, m) =>
      m[1]
        ? t("bookings.validation.dateClosedReason", { reason: m[1] })
        : t("bookings.validation.dateClosed"),
  },
];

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
  if (key) return t(key);

  // Messages that carry a value: the schema writes them as English sentences,
  // so each shape is recognised and rebuilt from its translation key.
  for (const { pattern, translate } of VALUE_MESSAGES) {
    const match = pattern.exec(message);
    if (match) return translate(t, match);
  }
  return message;
}
