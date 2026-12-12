/**
 * Route: Asset Models Index
 *
 * Displays the paginated list of asset models with search and bulk actions.
 *
 * @see {@link file://./settings.asset-models.tsx} Parent layout
 */
import type { AssetModel, Category } from "@prisma/client";
import { useTranslation } from "react-i18next";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { data, useLoaderData } from "react-router";
import AssetModelQuickActions from "~/components/asset-model/asset-model-quick-actions";
import AssetModelBulkActionsDropdown from "~/components/asset-model/bulk-actions-dropdown";
import ImageWithPreview from "~/components/image-with-preview/image-with-preview";
import type { HeaderData } from "~/components/layout/header/types";
import LineBreakText from "~/components/layout/line-break-text";
import { List } from "~/components/list";
import { Badge } from "~/components/shared/badge";
import { Button } from "~/components/shared/button";
import { Th, Td } from "~/components/table";
import { useOrganizationRoles } from "~/hooks/use-organization-roles";
import { getT } from "~/i18n.server";
import { buildAssetIndexFilterHref } from "~/modules/asset-index-settings/filter-href";
import { getAssetIndexModeForUser } from "~/modules/asset-index-settings/service.server";
import { getAssetModels } from "~/modules/asset-model/service.server";
import { appendToMetaTitle } from "~/utils/append-to-meta-title";
import {
  setCookie,
  updateCookieWithPerPage,
  userPrefs,
} from "~/utils/cookies.server";
import { makeShelfError } from "~/utils/error";
import { payload, error, getCurrentSearchParams } from "~/utils/http.server";
import { getParamsValues } from "~/utils/list";
import {
  PermissionAction,
  PermissionEntity,
} from "~/utils/permissions/permission.data";
import { userHasPermission } from "~/utils/permissions/permission.validator.client";
import { requirePermission } from "~/utils/roles.server";

export async function loader({ context, request }: LoaderFunctionArgs) {
  const t = getT(request);
  const authSession = context.getSession();
  const { userId } = authSession;

  try {
    const { organizationId, access } = await requirePermission({
      userId: authSession.userId,
      request,
      entity: PermissionEntity.assetModel,
      // `update`, matching the parent layout: this is the management list,
      // not the read access that lets a role pick a model elsewhere.
      action: PermissionAction.update,
    });

    const searchParams = getCurrentSearchParams(request);
    const { page, perPageParam, search } = getParamsValues(searchParams);
    const cookie = await updateCookieWithPerPage(request, perPageParam);
    const { perPage } = cookie;

    const [{ assetModels, totalAssetModels }, assetIndexMode] =
      await Promise.all([
        getAssetModels({
          organizationId,
          page,
          perPage,
          search,
        }),
        // Decides whether each row's asset count can link into the asset index
        getAssetIndexModeForUser({
          userId,
          organizationId,
          ui: access.policy.ui,
        }),
      ]);
    const totalPages = Math.ceil(totalAssetModels / perPage);

    const header: HeaderData = {
      title: t("settings.assetModels.header"),
      subHeading: t("settings.assetModels.subHeading"),
    };
    const modelName = {
      singular: "asset model",
      plural: "asset models",
    };

    return data(
      payload({
        header,
        items: assetModels,
        search,
        page,
        totalItems: totalAssetModels,
        totalPages,
        perPage,
        modelName,
        assetIndexMode,
      }),
      {
        headers: [setCookie(await userPrefs.serialize(cookie))],
      }
    );
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    throw data(error(reason), { status: reason.status });
  }
}

export const meta: MetaFunction<typeof loader> = ({ data }) => [
  { title: data ? appendToMetaTitle(data.header.title) : "" },
];

export default function AssetModelsIndexPage() {
  const { t } = useTranslation();
  const roles = useOrganizationRoles();
  // The bulk menu offers Delete only.
  const showBulkActions = userHasPermission({
    roles,
    entity: PermissionEntity.assetModel,
    action: PermissionAction.delete,
  });
  const canCreateAssetModel = userHasPermission({
    roles,
    entity: PermissionEntity.assetModel,
    action: PermissionAction.create,
  });

  return (
    <>
      <div className="mb-2.5 flex items-center justify-between bg-white md:rounded md:border md:border-gray-200 md:px-6 md:py-5">
        <div>
          <h2 className="text-lg text-gray-900">
            {t("settings.assetModels.header")}
          </h2>
          <p className="text-sm text-gray-600">
            {t("settings.assetModels.shortHelp")}
          </p>
        </div>
        {canCreateAssetModel ? (
          <Button
            to="new"
            role="link"
            aria-label={t("settings.assetModels.ariaNew")}
            data-test-id="createNewAssetModel"
          >
            {t("settings.assetModels.new")}
          </Button>
        ) : null}
      </div>
      <List
        bulkActions={
          showBulkActions ? <AssetModelBulkActionsDropdown /> : undefined
        }
        ItemComponent={AssetModelItem}
        headerChildren={
          <>
            <Th>{t("settings.assetModels.description")}</Th>
            <Th>{t("settings.assetModels.defaultCategory")}</Th>
            <Th>{t("settings.assetModels.assets")}</Th>
            <Th>{t("settings.assetModels.actions")}</Th>
          </>
        }
      />
    </>
  );
}

/**
 * Renders a single row in the asset models list table.
 *
 * The asset count links to the asset index filtered to this model. Only the
 * advanced index can filter by model, so a viewer in simple mode sees the
 * count as plain text instead of a link to the unfiltered list.
 */
const AssetModelItem = ({
  item,
}: {
  item: Pick<
    AssetModel,
    "id" | "description" | "name" | "image" | "thumbnailImage"
  > & {
    /** Every linked asset; the delete dialog warns about all of them. */
    _count: {
      assets: number;
    };
    /** Linked assets that are not archived; what the Assets column shows. */
    activeAssetCount: number;
    defaultCategory?: Pick<Category, "id" | "name" | "color"> | null;
  };
}) => {
  const { t } = useTranslation();
  const { assetIndexMode } = useLoaderData<typeof loader>();
  const assetCount = item.activeAssetCount;

  return (
    <>
      <Td
        title={t("settings.assetModels.rowTitle", { name: item.name })}
        className="w-1/4"
      >
        {/*
        Image + name in one cell, matching the kit and asset list rows: the
        picture is the fastest way to confirm you're looking at the right
        model, and it's the same picture its assets now show.
      */}
        <div className="flex items-center gap-3">
          {item.image ? (
            // `imageUrl` is required alongside `withPreview` — see the note at the
            // matching call site in components/asset-model/form.tsx.
            <ImageWithPreview
              imageUrl={item.image}
              thumbnailUrl={item.thumbnailImage ?? item.image}
              alt={t("settings.assetModels.imageAlt", { name: item.name })}
              className="size-10 shrink-0 rounded border object-cover"
              withPreview
            />
          ) : null}
          <span className="word-break">{item.name}</span>
        </div>
      </Td>
      <Td className="max-w-62 md:w-2/4">
        {item.description ? (
          <LineBreakText
            className="md:w-3/4"
            text={item.description}
            numberOfLines={3}
            charactersPerLine={60}
          />
        ) : null}
      </Td>
      <Td>
        {item.defaultCategory ? (
          <Badge color={item.defaultCategory.color} withDot={false}>
            {item.defaultCategory.name}
          </Badge>
        ) : (
          <span className="text-gray-400">—</span>
        )}
      </Td>
      <Td>
        {assetIndexMode === "ADVANCED" ? (
          <Button
            to={buildAssetIndexFilterHref({
              mode: assetIndexMode,
              key: "assetModel",
              value: item.id,
            })}
            variant="link-gray"
            aria-label={t("settings.assetModels.viewAssets", {
              count: assetCount,
              name: item.name,
            })}
          >
            {assetCount}
          </Button>
        ) : (
          assetCount
        )}
      </Td>
      <Td>
        <AssetModelQuickActions assetModel={item} />
      </Td>
    </>
  );
};
