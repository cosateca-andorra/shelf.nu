/**
 * Translated role names and descriptions for display.
 *
 * `ROLE_LABELS` and `ROLE_DESCRIPTIONS` from `@shelf/permissions` are the
 * English source of truth. These helpers look the same roles up in the
 * translation files (`settings.roles.<ROLE>`) and fall back to the English
 * text, so a role added to the package still renders before it is translated.
 * Only what is displayed is translated: role values stay as they are stored.
 *
 * @see {@link file://./../../utils/permissions/role-access.ts}
 */
import type { TFunction } from "i18next";
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLE_PLURAL_LABELS,
  type OrganizationRole,
} from "~/utils/permissions/role-access";

/**
 * The display name of a role in the current language.
 *
 * @param t - The translation function from `useTranslation()`
 * @param role - The role to name
 * @returns The translated label, or the English label when missing
 */
export function roleLabel(t: TFunction, role: OrganizationRole): string {
  return t(`settings.roles.${role}.label`, { defaultValue: ROLE_LABELS[role] });
}

/**
 * The plural name of a role ("Base users") in the current language.
 *
 * @param t - The translation function from `useTranslation()`
 * @param role - The role to name
 * @returns The translated plural label, or the English one when missing
 */
export function rolePluralLabel(t: TFunction, role: OrganizationRole): string {
  return t(`settings.roles.${role}.plural`, {
    defaultValue: ROLE_PLURAL_LABELS[role],
  });
}

/**
 * The one-sentence description of a role in the current language.
 *
 * @param t - The translation function from `useTranslation()`
 * @param role - The role to describe
 * @returns The translated description, or the English one when missing
 */
export function roleDescription(t: TFunction, role: OrganizationRole): string {
  return t(`settings.roles.${role}.description`, {
    defaultValue: ROLE_DESCRIPTIONS[role],
  });
}
