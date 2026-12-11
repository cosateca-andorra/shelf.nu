/**
 * Translated display words for audit and audit-asset statuses.
 *
 * `@shelf/labels` owns the English words shared with the companion app. The
 * webapp shows them through these helpers so the current language applies.
 * Enum values stay untouched: only what is rendered is translated.
 *
 * @see {@link file://./../../../../../packages/labels/index.js}
 */
import type { AuditStatus } from "@prisma/client";
import { AUDIT_STATUS_LABELS } from "@shelf/labels";
import type { TFunction } from "i18next";
import type { AuditStatusLabel } from "~/modules/audit/audit-filter-utils";

/** Maps the canonical English asset-status words to their translation key. */
const ASSET_STATUS_KEY_BY_LABEL: Record<AuditStatusLabel, string> = {
  "Not scanned": "PENDING",
  Found: "FOUND",
  Missing: "MISSING",
  Unexpected: "UNEXPECTED",
};

/**
 * Translates the status of an audit session.
 *
 * @param t - The translation function
 * @param status - The audit status enum value
 * @returns The status in the current language
 */
export function auditStatusText(t: TFunction, status: AuditStatus) {
  return t(`audits.status.${status}`);
}

/**
 * Builds the URL value -> display text map the status filter renders, with the
 * keys kept as the enum names the loader parses.
 *
 * @param t - The translation function
 * @returns Display text per audit status
 */
export function auditStatusOptions(t: TFunction): Record<string, string> {
  return Object.fromEntries(
    Object.keys(AUDIT_STATUS_LABELS).map((status) => [
      status,
      t(`audits.status.${status}`),
    ])
  );
}

/**
 * Translates the per-asset outcome words (`Found`, `Not scanned`, ...) that
 * `getAuditStatusLabel` and `auditAssetStatusLabel` return in English.
 *
 * @param t - The translation function
 * @param label - One of the canonical English asset-status words
 * @returns The word in the current language
 */
export function auditAssetStatusText(t: TFunction, label: AuditStatusLabel) {
  return t(`audits.assetStatus.${ASSET_STATUS_KEY_BY_LABEL[label]}`);
}

/** Heading and empty state of the audit asset list for one status filter. */
export type AuditFilterContent = {
  label: string;
  emptyState: { title: string; text: string };
};

/**
 * Translated heading and empty state for the overview's status filter.
 *
 * Mirrors `getAuditFilterMetadata`: before the audit is completed the MISSING
 * filter reads as "Not scanned", because nothing is missing until it closes.
 *
 * @param t - The translation function
 * @param filterType - The `auditStatus` search param, or null for every asset
 * @param isAuditCompleted - Whether the audit has been completed
 */
export function auditFilterContent(
  t: TFunction,
  filterType: string | null,
  isAuditCompleted: boolean
): AuditFilterContent {
  const known = ["EXPECTED", "FOUND", "MISSING", "UNEXPECTED"];
  const upper = (filterType || "ALL").toUpperCase();
  let key = known.includes(upper) ? upper : "ALL";
  if (key === "MISSING" && !isAuditCompleted) key = "PENDING";
  const base = `audits.filterContent.${key}`;
  return {
    label: t(`${base}.label`),
    emptyState: { title: t(`${base}.title`), text: t(`${base}.text`) },
  };
}
