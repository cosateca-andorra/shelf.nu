import type { HTMLAttributes } from "react";
import { useTranslation } from "react-i18next";

import { tw } from "~/utils/tw";

export function EmptyTableValue({
  label,
  symbol = "—",
  className,
  ...rest
}: {
  label?: string;
  symbol?: string;
} & HTMLAttributes<HTMLSpanElement>) {
  const { t } = useTranslation();
  const text = label ?? t("shared.emptyValue.noData");
  return (
    <span
      aria-label={text}
      className={tw(
        "inline-flex items-center text-sm text-gray-400",
        className
      )}
      {...rest}
    >
      <span aria-hidden="true">{symbol}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
