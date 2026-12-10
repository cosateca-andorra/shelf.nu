/**
 * Previous/next record arrows for detail page headers. Presentational: the
 * state, the neighbours load and the `[` / `]` shortcuts live in
 * `useRecordNavigation` (`~/hooks/use-list-context`).
 */
import type { ReactNode } from "react";
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "~/components/shared/button";
import type { RecordNavigationState } from "~/hooks/use-list-context";
import type { NeighbourRef } from "~/modules/list-navigation/list-context";

/**
 * Why both arrows are off on a page that was not opened from a list, in
 * English. The arrows render the translated `list.recordNav.noContextReason`.
 */
export const NO_LIST_CONTEXT_REASON = "Open from a list to step through it";

/**
 * Previous/next arrows for a detail page header, like Shopify's order arrows.
 * They step through the list the page was opened from; the state, the load
 * and the `[` / `]` shortcuts come from `useRecordNavigation`.
 */
export function RecordNavigation({
  navigation,
}: {
  navigation: RecordNavigationState;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 items-center gap-1">
      <ArrowButton
        label={t("list.recordNav.previous")}
        icon={<ChevronUpIcon className="size-4" aria-hidden />}
        neighbour={navigation.prev}
        navigation={navigation}
      />
      <ArrowButton
        label={t("list.recordNav.next")}
        icon={<ChevronDownIcon className="size-4" aria-hidden />}
        neighbour={navigation.next}
        navigation={navigation}
      />
    </div>
  );
}

function ArrowButton({
  label,
  icon,
  neighbour,
  navigation,
}: {
  label: string;
  icon: ReactNode;
  neighbour: NeighbourRef | null;
  navigation: RecordNavigationState;
}) {
  const { t } = useTranslation();
  const disabled =
    navigation.status === "no-context"
      ? {
          title: t("list.recordNav.noContextTitle"),
          reason: t("list.recordNav.noContextReason"),
        }
      : !neighbour;

  return (
    <Button
      type="button"
      variant="secondary"
      className="p-2"
      aria-label={label}
      tooltip={label}
      disabled={disabled}
      onClick={() => {
        if (neighbour) navigation.goTo(neighbour);
      }}
    >
      {icon}
    </Button>
  );
}
