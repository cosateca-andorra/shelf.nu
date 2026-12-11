/**
 * Tests for {@link assetsEmptyStateContent}: the asset index offers the
 * spreadsheet import in its zero-data state only to members who may import,
 * and never in the Archived view.
 *
 * @see {@link file://./assets-empty-state.ts}
 */
import { describe, expect, it } from "vitest";

import { createI18n } from "~/i18n";
import { assetsEmptyStateContent } from "./assets-empty-state";

const { t } = createI18n("en");

describe("assetsEmptyStateContent", () => {
  it("offers the import beside 'Create your first asset' when the member may import", () => {
    const content = assetsEmptyStateContent({
      t,
      archivedView: null,
      canImportAssets: true,
    });

    expect(content.newButtonRoute).toBe("/assets/new");
    expect(content.secondaryButton).toEqual({
      route: "/assets/import",
      content: "Import a spreadsheet",
    });
  });

  it("leaves the import out when the member may not import", () => {
    const content = assetsEmptyStateContent({
      t,
      archivedView: null,
      canImportAssets: false,
    });

    expect(content.newButtonRoute).toBe("/assets/new");
    expect(content.secondaryButton).toBeUndefined();
  });

  it("offers no buttons in the Archived view, even to a member who may import", () => {
    const content = assetsEmptyStateContent({
      t,
      archivedView: "archived",
      canImportAssets: true,
    });

    expect(content.title).toBe("Nothing archived");
    expect(content.newButtonRoute).toBeUndefined();
    expect(content.secondaryButton).toBeUndefined();
  });
});
