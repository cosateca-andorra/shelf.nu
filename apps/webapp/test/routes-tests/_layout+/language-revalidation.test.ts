/**
 * Routes that translate text in their loader and opt out of revalidation still
 * rerun when the language changes, so their tabs and headings never stay in
 * the previous language.
 *
 * @see {@link file://../../../app/components/shared/language-switcher.tsx}
 */
import type { ShouldRevalidateFunctionArgs } from "react-router";
import { describe, expect, it } from "vitest";
import { SET_LANGUAGE_INTENT } from "~/components/shared/language-switcher";
import { shouldRevalidate as root } from "~/root";
import { shouldRevalidate as accountDetails } from "~/routes/_layout+/account-details";
import { shouldRevalidate as settings } from "~/routes/_layout+/settings";

/** `shouldRevalidate` args for a submission carrying `intent`. */
function submitting(intent?: string): ShouldRevalidateFunctionArgs {
  const formData = new FormData();
  if (intent) formData.set("intent", intent);
  return { formData } as ShouldRevalidateFunctionArgs;
}

describe.each([
  ["root", root],
  ["settings", settings],
  ["account-details", accountDetails],
])("%s shouldRevalidate", (_, shouldRevalidate) => {
  it("reruns for a language change", () => {
    expect(shouldRevalidate(submitting(SET_LANGUAGE_INTENT))).toBe(true);
  });

  it("stays put for other submissions", () => {
    expect(shouldRevalidate(submitting("somethingElse"))).toBe(false);
  });
});
