/**
 * Empty-state copy for the asset index, per Active/Archived/All view.
 *
 * The Archived view needs its own: falling through to the default would either
 * blame filters the user never applied, or urge someone with a full inventory
 * to "create your first asset". Neither is true, and the archived one is the
 * moment a worried user most needs to be told their asset is safe.
 *
 * @see {@link file://./../../../routes/_layout+/assets._index.tsx}
 */
import type { TFunction } from "i18next";

/**
 * Builds the asset index's empty-state content.
 *
 * @param args.t - The translation function
 * @param args.archivedView - The `archived` search param (`"archived"`, `"all"` or none)
 * @param args.canImportAssets - Whether this member may import, from the loader
 * @returns The `customContent` the asset index passes to `EmptyState`
 */
export function assetsEmptyStateContent({
  t,
  archivedView,
  canImportAssets,
}: {
  t: TFunction;
  archivedView: string | null;
  canImportAssets: boolean;
}) {
  if (archivedView === "archived") {
    return {
      title: t("assets.empty.archivedTitle"),
      text: t("assets.empty.archivedText"),
    };
  }

  return {
    title: t("assets.empty.title"),
    text: t("assets.empty.text"),
    newButtonRoute: "/assets/new",
    newButtonContent: t("assets.empty.create"),
    // The import page refuses members whose plan or role cannot import.
    secondaryButton: canImportAssets
      ? { route: "/assets/import", content: t("assets.empty.import") }
      : undefined,
  };
}
