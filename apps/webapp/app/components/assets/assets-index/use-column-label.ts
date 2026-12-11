/**
 * Translated column labels for the asset index.
 *
 * `parseColumnName` returns English labels (it also feeds CSV exports, which
 * stay untranslated). The index UI asks this hook instead: a fixed column is
 * looked up under `assets.columnLabels.<name>` and falls back to the English
 * label; a custom field column shows the field's own name.
 *
 * @see {@link file://./../../../modules/asset-index-settings/helpers.ts} `parseColumnName`
 */
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { parseColumnName } from "~/modules/asset-index-settings/helpers";

/**
 * @returns A function mapping a column key (`"status"`, `"cf_Serial"`) to its
 *   label in the current language.
 */
export function useColumnLabel() {
  const { t } = useTranslation();
  return useCallback(
    (name: string): string =>
      name.startsWith("cf_")
        ? parseColumnName(name)
        : t(`assets.columnLabels.${name}`, {
            defaultValue: parseColumnName(name),
          }),
    [t]
  );
}
