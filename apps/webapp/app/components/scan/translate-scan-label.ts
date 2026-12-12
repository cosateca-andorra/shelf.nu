/**
 * Translation of scan headline and source labels.
 *
 * @see {@link file://./../../modules/scan/labels.ts} the English labels
 */
import type { TFunction } from "i18next";
import { translateMessage } from "~/i18n";

/**
 * Translates a scan headline or source label from `~/modules/scan/labels`.
 * "Barcode: 123" and "SAM ID: 123" keep the scanned value and translate only
 * the kind; the other labels are looked up whole.
 *
 * @param t - Translation function
 * @param label - The English label
 * @returns The label in the active language
 */
export function translateScanLabel(t: TFunction, label: string): string {
  const separator = label.indexOf(": ");
  if (separator > 0 && /^(Barcode|SAM ID)$/.test(label.slice(0, separator))) {
    return `${translateMessage(t, label.slice(0, separator))}: ${label.slice(
      separator + 2
    )}`;
  }
  return translateMessage(t, label);
}
