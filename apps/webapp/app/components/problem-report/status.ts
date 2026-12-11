/**
 * Problem Report Status (shared by server and browser)
 *
 * The form contract of the "Mark resolved" and "Reopen" buttons, and the
 * sentence each outcome is announced with. The route action parses with the
 * schema here and the button builds its form from the same names.
 *
 * @see {@link file://./status-button.tsx}
 * @see {@link file://../../routes/_layout+/issues._index.tsx}
 */
import type { TFunction } from "i18next";
import { z } from "zod";

/**
 * Where both buttons post, from the list and from the asset overview.
 * `?index` is required: without it the request goes to the layout route
 * above the list, which has no action, and is refused with a 405.
 */
export const PROBLEM_REPORT_STATUS_ACTION = "/issues?index";

/** The form a status button sends. */
export const ProblemReportStatusFormSchema = z.object({
  reportId: z.string().min(1, "pages.issues.validation.missing"),
  intent: z.enum(["resolve", "reopen"]),
});

/** `resolve` or `reopen`. */
export type ProblemReportStatusIntent = z.infer<
  typeof ProblemReportStatusFormSchema
>["intent"];

/**
 * What to tell the member once the server has answered.
 *
 * @param intent - What they asked for
 * @param changed - Whether their request made the change; false when the
 *   report was already in that state, for example resolved by a colleague
 *   a moment earlier
 * @returns The sentence for the status line
 */
export function problemReportStatusMessage(
  intent: ProblemReportStatusIntent,
  changed: boolean,
  t: TFunction
) {
  if (intent === "resolve") {
    return changed
      ? t("pages.issues.status.markedResolved")
      : t("pages.issues.status.alreadyResolved");
  }
  return changed
    ? t("pages.issues.status.reopened")
    : t("pages.issues.status.alreadyOpen");
}
