import type { Tag } from "@prisma/client";
import { useTranslation } from "react-i18next";
import { Trans } from "react-i18next";
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "react-router";
import { data, Link, Outlet } from "react-router";
import { z } from "zod";
import { buildAssetsFilterHref } from "~/components/assets/assets-filter-link";
import { buildBookingsFilterHref } from "~/components/booking/bookings-filter-href";
import { ErrorContent } from "~/components/errors";
import Header from "~/components/layout/header";
import type { HeaderData } from "~/components/layout/header/types";
import LineBreakText from "~/components/layout/line-break-text";
import { List } from "~/components/list";
import { ListContentWrapper } from "~/components/list/content-wrapper";
import { CountLink } from "~/components/list/count-link";
import { Filters } from "~/components/list/filters";
import { Button } from "~/components/shared/button";
import { GrayBadge } from "~/components/shared/gray-badge";
import { Tag as TagBadge } from "~/components/shared/tag";
import { Th, Td } from "~/components/table";
import BulkActionsDropdown from "~/components/tag/bulk-actions-dropdown";
import TagQuickActions from "~/components/tag/tag-quick-actions";
import TagUseForFilter from "~/components/tag/tag-use-for-filter";
import { useOrganizationRoles } from "~/hooks/use-organization-roles";
import { getT } from "~/i18n.server";

import {
  assertTagDeleteConfirmed,
  deleteTag,
  getTags,
} from "~/modules/tag/service.server";
import { appendToMetaTitle } from "~/utils/append-to-meta-title";
import {
  setCookie,
  updateCookieWithPerPage,
  userPrefs,
} from "~/utils/cookies.server";
import { DeleteConfirmationSchema } from "~/utils/delete-confirmation";
import { sendNotification } from "~/utils/emitter/send-notification.server";
import { makeShelfError } from "~/utils/error";
import { computeHasActiveFilters } from "~/utils/filter-params";
import {
  assertIsDelete,
  payload,
  error,
  getCurrentSearchParams,
  parseData,
} from "~/utils/http.server";
import { getParamsValues } from "~/utils/list";
import {
  PermissionAction,
  PermissionEntity,
} from "~/utils/permissions/permission.data";
import { userHasPermission } from "~/utils/permissions/permission.validator.client";
import { requirePermission } from "~/utils/roles.server";

export async function loader({ context, request }: LoaderFunctionArgs) {
  const authSession = context.getSession();
  const { userId } = authSession;
  const t = getT(request);

  try {
    const { organizationId } = await requirePermission({
      userId: authSession.userId,
      request,
      entity: PermissionEntity.tag,
      action: PermissionAction.read,
    });

    const searchParams = getCurrentSearchParams(request);
    const { page, perPageParam, search } = getParamsValues(searchParams);
    const hasActiveFilters = computeHasActiveFilters(searchParams);
    const cookie = await updateCookieWithPerPage(request, perPageParam);
    const { perPage } = cookie;
    const { tags, totalTags } = await getTags({
      organizationId,
      page,
      perPage,
      search,
      request,
      userId,
    });
    const totalPages = Math.ceil(totalTags / perPage);

    const header: HeaderData = {
      title: t("nav.tags"),
    };
    const modelName = {
      singular: "tag",
      plural: "tags",
    };

    return data(
      payload({
        header,
        items: tags,
        search,
        page,
        totalItems: totalTags,
        totalPages,
        perPage,
        modelName,
        hasActiveFilters,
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

export async function action({ context, request }: ActionFunctionArgs) {
  const authSession = context.getSession();
  const { userId } = authSession;

  try {
    assertIsDelete(request);

    const { organizationId } = await requirePermission({
      userId,
      request,
      entity: PermissionEntity.tag,
      action: PermissionAction.delete,
    });

    const { id, confirmation } = parseData(
      await request.formData(),
      z
        .object({
          id: z.string(),
        })
        .merge(DeleteConfirmationSchema),
      {
        additionalData: { userId },
      }
    );

    // A tag on any asset or booking needs its name typed, as the dialog asks;
    // an unused one deletes with one click.
    await assertTagDeleteConfirmed({ id, organizationId, confirmation });

    await deleteTag({ id, organizationId });

    const t = getT(request);
    sendNotification({
      title: t("pages.tags.notifications.deletedTitle"),
      message: t("pages.tags.notifications.deletedMessage"),
      icon: { name: "trash", variant: "error" },
      senderId: userId,
    });

    return payload({ success: true });
  } catch (cause) {
    const reason = makeShelfError(cause, { userId });
    return data(error(reason), { status: reason.status });
  }
}

export const handle = {
  breadcrumb: () => (
    <Link to="/tags">
      <Trans i18nKey="nav.tags" />
    </Link>
  ),
};
export const ErrorBoundary = () => <ErrorContent />;

export default function CategoriesPage() {
  const { t } = useTranslation();
  const roles = useOrganizationRoles();
  // The bulk menu offers Delete only.
  const showBulkActions = userHasPermission({
    roles,
    entity: PermissionEntity.tag,
    action: PermissionAction.delete,
  });

  return (
    <>
      <Header>
        <Button
          to="new"
          role="link"
          aria-label={t("pages.tags.newAria")}
          data-test-id="createNewTag"
        >
          {t("pages.tags.newButton")}
        </Button>
      </Header>
      <ListContentWrapper>
        <Filters
          slots={{
            "right-of-search": <TagUseForFilter />,
          }}
        />
        <Outlet />
        <List
          bulkActions={showBulkActions ? <BulkActionsDropdown /> : undefined}
          customEmptyStateContent={{
            title: t("pages.tags.empty.title"),
            text: t("pages.tags.empty.text"),
            newButtonRoute: "/tags/new",
            newButtonContent: t("pages.tags.empty.cta"),
          }}
          ItemComponent={TagItem}
          headerChildren={
            <>
              <Th>{t("pages.shared.description")}</Th>
              <Th>{t("pages.tags.useForLabel")}</Th>
              <Th>{t("nav.assets")}</Th>
              <Th>{t("nav.bookings")}</Th>
              <Th>{t("pages.shared.actions")}</Th>
            </>
          }
        />
      </ListContentWrapper>
    </>
  );
}

const TagItem = ({
  item,
}: {
  item: Pick<Tag, "id" | "description" | "name" | "useFor" | "color"> & {
    _count: { assets: number; bookings: number };
  };
}) => {
  const { t } = useTranslation();
  return (
    <>
      <Td
        className="w-1/4 text-left"
        title={t("pages.tags.item.title", { name: item.name })}
      >
        <TagBadge color={item.color ?? undefined} withDot={false}>
          {item.name}
        </TagBadge>
      </Td>
      <Td className="max-w-62 md:w-3/4">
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
        <div className="flex min-w-32 items-center gap-2">
          {item.useFor && item.useFor.length > 0 ? (
            item.useFor.map((useFor) => (
              <GrayBadge key={useFor}>
                {t(`pages.tags.useFor.${useFor}`)}
              </GrayBadge>
            ))
          ) : (
            <GrayBadge>{t("pages.tags.useFor.ALL")}</GrayBadge>
          )}
        </div>
      </Td>
      <Td>
        <CountLink
          count={item._count.assets}
          to={buildAssetsFilterHref({ tag: item.id })}
          label={t("pages.tags.item.viewAssets", { name: item.name })}
        />
      </Td>
      <Td>
        <CountLink
          count={item._count.bookings}
          to={buildBookingsFilterHref({ tag: item.id })}
          label={t("pages.tags.item.viewBookings", { name: item.name })}
        />
      </Td>
      <Td className="text-left">
        <TagQuickActions tag={item} />
      </Td>
    </>
  );
};
