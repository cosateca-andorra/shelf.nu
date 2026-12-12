import type { WorkingHoursOverride } from "@prisma/client";
import { useTranslation } from "react-i18next";
import { BOOKING_SETTINGS_ANCHORS } from "~/utils/settings-card-anchors";
import { tw } from "~/utils/tw";
import { NewOverrideDialog } from "./override-dialog";
import { OverridePreview } from "./override-preview";
import { Card, CardTitle } from "../../shared/card";

export function Overrides({
  overrides,
}: {
  overrides: WorkingHoursOverride[];
}) {
  const { t } = useTranslation();
  return (
    <Card id={BOOKING_SETTINGS_ANCHORS.dateOverrides} className={tw("my-0")}>
      <div className="flex w-full items-start justify-between border-b pb-4">
        <div className="">
          <CardTitle>{t("bookings.hours.overridesTitle")}</CardTitle>
          <p className="text-sm text-gray-600">
            {t("bookings.hours.overridesText")}
          </p>
        </div>
        <NewOverrideDialog />
      </div>

      {/* Override List */}
      <div className="">
        {overrides.length === 0 ? (
          <div className="py-8 text-center text-gray-500">
            <p>{t("bookings.hours.noOverrides")}</p>
            <p className="text-sm">{t("bookings.hours.noOverridesHint")}</p>
          </div>
        ) : (
          overrides.map((override) => (
            <OverridePreview key={override.id} override={override} />
          ))
        )}
      </div>
    </Card>
  );
}
