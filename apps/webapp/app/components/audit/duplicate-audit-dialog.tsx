/**
 * Duplicate Audit Dialog
 *
 * Confirmation UI for duplicating an audit session. Renders inline
 * as child route content (not a modal overlay). Shows warnings when
 * some original assets no longer exist, and blocks duplication when
 * all assets are gone.
 *
 * @see {@link file://./../../routes/_layout+/audits.$auditId.duplicate.tsx}
 */
import { Trans, useTranslation } from "react-i18next";
import { Form, useActionData, useLoaderData } from "react-router";
import { useDisabled } from "~/hooks/use-disabled";
import type { loader } from "~/routes/_layout+/audits.$auditId.duplicate";
import { Button } from "../shared/button";

/**
 * Renders the duplicate audit confirmation view with asset availability
 * warnings. Used as the default export of the duplicate route.
 */
export function DuplicateAuditDialog() {
  const { t } = useTranslation();
  const { audit, originalAssetCount, availableAssetCount, droppedAssetCount } =
    useLoaderData<typeof loader>();
  const actionData = useActionData<{ error?: { message: string } }>();
  const disabled = useDisabled();

  const allAssetsGone = availableAssetCount === 0;

  return (
    <div className="mt-4">
      <h3 className="mb-2 text-lg font-semibold">
        {t("audits.duplicate.title", { name: audit.name })}
      </h3>

      <div className="mb-4 text-sm text-gray-500">
        <p className="mb-2">
          <Trans
            i18nKey="audits.duplicate.about"
            values={{ name: audit.name }}
            components={{ b: <strong className="text-gray-900" /> }}
          />
        </p>
        <p>
          <Trans
            i18nKey="audits.duplicate.willCreate"
            values={{ name: audit.name }}
            components={{ b: <strong className="text-gray-900" /> }}
          />
        </p>
      </div>

      {/* Warning when some assets are missing */}
      {droppedAssetCount > 0 && !allAssetsGone && (
        <div className="mb-4 rounded-md border border-yellow-300 bg-yellow-50 p-4">
          <p className="text-sm text-yellow-800">
            {t("audits.duplicate.dropped", {
              dropped: droppedAssetCount,
              total: originalAssetCount,
            })}
          </p>
        </div>
      )}

      {/* Error when ALL assets are gone */}
      {allAssetsGone && (
        <div className="mb-4 rounded-md border border-red-300 bg-red-50 p-4">
          <p className="text-sm text-red-700">
            {t("audits.duplicate.allGone")}
          </p>
        </div>
      )}

      {/* Server-side action errors. role="alert" so screen readers announce
          the message — this branch only renders after submit, so unlike the
          warning/error banners above it isn't present on initial paint. */}
      {actionData?.error && (
        <div role="alert" className="mb-4 rounded-md bg-red-50 p-4">
          <p className="text-sm text-red-500">{actionData.error.message}</p>
        </div>
      )}

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          className="flex-1"
          disabled={disabled}
          to=".."
        >
          {t("audits.common.cancel")}
        </Button>

        <Form method="POST" className="flex-1">
          <Button
            type="submit"
            className="w-full"
            disabled={disabled || allAssetsGone}
          >
            {disabled
              ? t("audits.duplicate.duplicating")
              : t("audits.duplicate.confirm")}
          </Button>
        </Form>
      </div>
    </div>
  );
}
