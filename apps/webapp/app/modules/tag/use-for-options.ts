/**
 * Tag "use for" picker options.
 *
 * `TagUseFor` reaches the user in two places on one form: the dropdown of
 * everything available, and the chips for what the tag already carries. Both are
 * built from here so a label cannot be formatted in one and left raw in the
 * other.
 *
 * @see {@link file://./../../routes/_layout+/tags.$tagId_.edit.tsx}
 * @see {@link file://./../../routes/_layout+/tags.new.tsx}
 */
import { TagUseFor } from "@prisma/client";
import type { TFunction } from "i18next";

import { formatEnum } from "~/utils/misc";

/** One entry in the use-for picker. */
export type TagUseForOption = {
  label: string;
  value: TagUseFor;
};

/**
 * Every use-for the schema defines, labelled for display.
 *
 * @param t - Translates the labels; without it they read as formatted enum names
 * @returns The full option list, in schema order
 */
export function tagUseForOptions(t?: TFunction): TagUseForOption[] {
  return Object.values(TagUseFor).map((value) => ({
    label: t ? t(`pages.tags.useFor.${value}`) : formatEnum(value),
    value,
  }));
}

/**
 * The options a tag already carries, labelled identically to the dropdown.
 *
 * Filtering the option list rather than mapping the stored values does two
 * things: the chips read in the picker's order whatever order the column holds,
 * and a stored value the schema no longer defines is dropped instead of becoming
 * a chip nothing can match.
 *
 * @param useFor - The values stored on the tag
 * @param t - Translates the labels, as in {@link tagUseForOptions}
 * @param t - Translates the labels, as in {@link tagUseForOptions}
 * @param t - Translates the labels, as in {@link tagUseForOptions}
 * @returns The matching options, in the picker's order
 */
export function selectedTagUseForOptions(
  useFor: TagUseFor[],
  t?: TFunction
): TagUseForOption[] {
  const stored = new Set<string>(useFor);

  return tagUseForOptions(t).filter((option) => stored.has(option.value));
}
