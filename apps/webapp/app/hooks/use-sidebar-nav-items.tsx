import type { ReactNode } from "react";
import { useMemo } from "react";
import {
  AlarmClockIcon,
  BellIcon,
  BoxesIcon,
  CalendarRangeIcon,
  ChartLineIcon,
  ClipboardCheckIcon,
  FileBarChartIcon,
  HomeIcon,
  MapPinIcon,
  MessageCircleIcon,
  MessageSquareWarningIcon,
  Package,
  PackageOpenIcon,
  QrCodeIcon,
  ScanBarcodeIcon,
  SettingsIcon,
  TagsIcon,
  UsersRoundIcon,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import { UpgradeMessage } from "~/components/marketing/upgrade-message";
import When from "~/components/when/when";
import type { loader } from "~/routes/_layout+/_layout";
import { isPersonalOrg } from "~/utils/organization";
import type { AdminArea } from "~/utils/permissions/admin-areas";
import { canSeeAdminArea } from "~/utils/permissions/admin-areas";
import {
  visibleSettingsTabs,
  visibleTeamTabs,
} from "~/utils/permissions/settings-tabs";
import { useCurrentOrganization } from "./use-current-organization";
import { useOrganizationRoles } from "./use-organization-roles";
import { useRememberedListHref } from "./use-remembered-list-href";

type BaseNavItem = {
  title: string;
  hidden?: boolean;
  Icon: LucideIcon;
  disabled?: boolean | { reason: ReactNode };
  badge?: {
    show: boolean;
    variant?: "unread";
    /** A number to show next to the title, e.g. requests waiting for a decision. */
    count?: number;
  };
};

export type ChildNavItem = BaseNavItem & {
  type: "child";
  to: string;
  target?: string;
};

export type ParentNavItem = BaseNavItem & {
  type: "parent";
  children: Omit<ChildNavItem, "type" | "Icon">[];
};

type LabelNavItem = Omit<BaseNavItem, "Icon"> & {
  type: "label";
};

type ButtonNavItem = BaseNavItem & {
  type: "button";
  /** Stable identity: `title` is translated, so the sidebar matches on this. */
  id: "updates" | "feedback";
  onClick: () => void;
};

export type NavItem =
  | ChildNavItem
  | ParentNavItem
  | LabelNavItem
  | ButtonNavItem;

/**
 * The sidebar's navigation items for the current member and workspace.
 * Admin areas, Team and Workspace settings show with the matrix grant of the
 * page they open (`admin-areas.ts`, `settings-tabs.ts`); hidden items are
 * removed before the lists are returned.
 *
 * @returns The top and bottom menu items, hidden entries already removed
 */
export function useSidebarNavItems() {
  const {
    isAdmin,
    canUseBookings,
    subscription,
    unreadUpdatesCount,
    pendingApprovalCount,
  } = useLoaderData<typeof loader>();
  const { t } = useTranslation();
  const roles = useOrganizationRoles();
  const currentOrganization = useCurrentOrganization();
  // Lists open on their remembered filters, so the loader need not redirect.
  const withListFilters = useRememberedListHref();
  const isPersonalOrganization = isPersonalOrg(currentOrganization);

  /** Each admin area shows with the matrix grant of the page it opens. */
  const can = (area: AdminArea) => canSeeAdminArea({ roles, area });
  const settingsTabs = visibleSettingsTabs({
    roles,
    isPersonalOrg: isPersonalOrganization,
  }).map((t) => t.to);
  // The Team entries are listed even in personal workspaces (disabled with an
  // upgrade reason), so their visibility ignores the personal-workspace rule.
  const teamTabsAnyWorkspace = visibleTeamTabs({
    roles,
    isPersonalOrg: false,
  }).map((t) => t.to);
  const showTeam = teamTabsAnyWorkspace.length > 0;
  const showWorkspaceSettings = settingsTabs.some((t) => t !== "team");

  const bookingDisabled = useMemo(() => {
    if (canUseBookings) {
      return false;
    }

    return {
      reason: (
        <div>
          <h5>{t("nav.bookingsDisabled.title")}</h5>
          <p>{t("nav.bookingsDisabled.premium")}</p>

          <When truthy={!!subscription} fallback={<UpgradeMessage />}>
            <p>{t("nav.bookingsDisabled.switchWorkspace")}</p>
          </When>
        </div>
      ),
    };
  }, [canUseBookings, subscription, t]);

  /**
   * Personal workspaces can't invite registered users. Rather than hide the
   * "Users" / "Pending invites" items, we show them disabled with an upgrade
   * reason, mirroring how bookings are surfaced on Personal workspaces.
   */
  const teamInviteDisabled = useMemo(() => {
    if (!isPersonalOrganization) {
      return false;
    }

    return { reason: t("nav.inviteDisabled") };
  }, [isPersonalOrganization, t]);

  const topMenuItems: NavItem[] = [
    {
      type: "child",
      title: t("nav.adminDashboard"),
      to: "/admin-dashboard/users",
      Icon: ChartLineIcon,
      hidden: !isAdmin,
    },
    {
      type: "label",
      title: t("nav.assetManagement"),
    },
    {
      type: "child",
      title: t("nav.home"),
      to: "/home",
      Icon: HomeIcon,
      hidden: !can("home"),
    },
    {
      type: "child",
      title: t("nav.assets"),
      to: withListFilters("/assets"),
      Icon: PackageOpenIcon,
    },
    {
      type: "child",
      title: t("nav.kits"),
      to: withListFilters("/kits"),
      Icon: Package,
    },
    {
      type: "child",
      title: t("nav.categories"),
      to: "/categories",
      Icon: BoxesIcon,
      hidden: !can("categories"),
    },
    {
      type: "child",
      title: t("nav.tags"),
      to: "/tags",
      Icon: TagsIcon,
      hidden: !can("tags"),
    },
    {
      type: "child",
      title: t("nav.locations"),
      to: "/locations",
      Icon: MapPinIcon,
      hidden: !can("locations"),
    },
    {
      type: "child",
      title: t("nav.audits"),
      to: "/audits",
      Icon: ClipboardCheckIcon,
      hidden: !can("audits"),
    },
    {
      type: "parent",
      title: t("nav.bookings"),
      Icon: CalendarRangeIcon,
      disabled: bookingDisabled,
      children: [
        {
          title: t("nav.viewBookings"),
          to: withListFilters("/bookings"),
          disabled: bookingDisabled,
          // Requests waiting for this viewer's decision; the layout loader
          // sends 0 for everyone who cannot approve.
          badge: {
            show: (pendingApprovalCount || 0) > 0,
            count: pendingApprovalCount || 0,
          },
        },
        {
          title: t("nav.calendar"),
          to: "/calendar",
          disabled: bookingDisabled,
        },
      ],
    },
    {
      type: "child",
      title: t("nav.reminders"),
      Icon: AlarmClockIcon,
      hidden: !can("reminders"),
      to: "/reminders",
    },
    {
      type: "child",
      title: t("nav.issues"),
      Icon: MessageSquareWarningIcon,
      // A Personal workspace has one person and Report an issue is refused
      // there, so its list could only ever be empty.
      hidden: !can("problemReports") || isPersonalOrganization,
      to: "/issues",
    },
    {
      type: "child",
      title: t("nav.reports"),
      Icon: FileBarChartIcon,
      hidden: !can("reports"),
      to: "/reports",
    },
    {
      type: "label",
      title: t("nav.organization"),
      hidden: !(showTeam || showWorkspaceSettings),
    },
    {
      type: "parent",
      title: t("nav.team"),
      Icon: UsersRoundIcon,
      hidden: !showTeam,
      children: [
        {
          title: t("nav.users"),
          to: "/settings/team/users",
          disabled: teamInviteDisabled,
          hidden: !teamTabsAnyWorkspace.includes("users"),
        },
        {
          title: t("nav.pendingInvites"),
          to: "/settings/team/invites",
          disabled: teamInviteDisabled,
          hidden: !teamTabsAnyWorkspace.includes("invites"),
        },
        {
          title: t("nav.nrm"),
          to: "/settings/team/nrm",
          hidden: !teamTabsAnyWorkspace.includes("nrm"),
        },
      ],
    },
    {
      type: "parent",
      title: t("nav.workspaceSettings"),
      Icon: SettingsIcon,
      hidden: !showWorkspaceSettings,
      children: [
        {
          title: t("nav.general"),
          to: "/settings/general",
          hidden: !settingsTabs.includes("general"),
        },
        {
          title: t("nav.bookings"),
          to: "/settings/bookings",
          // Team-workspace only: the tab list already drops it in a personal one.
          hidden: !settingsTabs.includes("bookings"),
        },
        {
          title: t("nav.customFields"),
          to: "/settings/custom-fields",
          hidden: !settingsTabs.includes("custom-fields"),
        },
        {
          title: t("nav.assetModels"),
          to: "/settings/asset-models",
          hidden: !settingsTabs.includes("asset-models"),
        },
      ],
    },
  ];

  const bottomMenuItems: NavItem[] = [
    {
      type: "child",
      title: t("nav.assetLabels"),
      to: `https://store.shelf.nu/?ref=shelf_webapp_sidebar`,
      Icon: QrCodeIcon,
      target: "_blank",
    },
    {
      type: "child",
      title: t("nav.qrScanner"),
      to: "/scanner",
      Icon: ScanBarcodeIcon,
    },
    {
      type: "button",
      id: "updates",
      title: t("nav.updates"),
      Icon: BellIcon,
      badge: {
        show: (unreadUpdatesCount || 0) > 0,
        variant: "unread" as const,
      },
      onClick: () => {
        // This will be handled by the sidebar component with popover
      },
    },
    {
      type: "button",
      id: "feedback",
      title: t("nav.feedback"),
      Icon: MessageCircleIcon,
      onClick: () => {
        // Handled by FeedbackNavItem in sidebar-nav.tsx
      },
    },
  ];

  return {
    topMenuItems: removeHiddenNavItems(topMenuItems),
    bottomMenuItems: removeHiddenNavItems(bottomMenuItems),
  };
}

function removeHiddenNavItems(navItems: NavItem[]) {
  return navItems
    .filter((item) => !item.hidden)
    .map((item) => {
      if (item.type === "parent") {
        return {
          ...item,
          children: item.children.filter((child) => !child.hidden),
        };
      }

      return item;
    });
}
