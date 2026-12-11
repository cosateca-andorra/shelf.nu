import type { TFunction } from "i18next";

/**
 * The heading of the new booking page, in the current language.
 *
 * @param t - The translation function
 * @returns The title and sub heading
 */
export function getNewBookingHeader(t: TFunction) {
  return {
    title: t("bookings.new.title"),
    subHeading: t("bookings.new.subHeading"),
  };
}

/** The English heading, for routes that have not been translated. */
export const newBookingHeader = {
  title: "Create new booking",
  subHeading:
    "Choose a name for your booking, select a start and end time and choose the custodian. Based on the selected information, asset availability will be determined.",
};
