import { useTranslation } from "react-i18next";
import { useFetcher } from "react-router";
import { useZorm } from "react-zorm";
import { useDisabled } from "~/hooks/use-disabled";
import { WorkingHoursToggleSchema } from "~/modules/working-hours/zod-utils";
import { BOOKING_SETTINGS_ANCHORS } from "~/utils/settings-card-anchors";
import FormRow from "../forms/form-row";
import { Switch } from "../forms/switch";
import { Card, CardTitle } from "../shared/card";

export function EnableWorkingHoursForm({
  enabled,
  header,
}: {
  enabled: boolean;
  header: { title: string; subHeading?: string };
}) {
  const { t } = useTranslation();
  const disabled = useDisabled();
  const fetcher = useFetcher();
  const zo = useZorm("EnableWorkingHoursForm", WorkingHoursToggleSchema);
  return (
    <Card id={BOOKING_SETTINGS_ANCHORS.workingHours} className="mt-0">
      <div className="mb-4 border-b pb-4">
        <CardTitle>{header.title}</CardTitle>
        <p className="text-sm text-gray-600">{header.subHeading}</p>
      </div>
      <div>
        <fetcher.Form
          ref={zo.ref}
          method="post"
          onChange={(e) => fetcher.submit(e.currentTarget)}
        >
          <FormRow
            rowLabel={t("bookings.hours.enable")}
            subHeading={<div>{t("bookings.hours.enableWillBe")}</div>}
            className="border-b-0 pb-[10px] pt-0"
          >
            <div className="flex flex-col items-center gap-2">
              <Switch
                name={zo.fields.enableWorkingHours()}
                disabled={disabled} // Disable for self service users
                defaultChecked={enabled}
                required
                title={t("bookings.hours.toggle")}
              />
              <label
                htmlFor={`enableWorkingHours-${zo.fields.enableWorkingHours()}`}
                className=" hidden text-gray-500"
              >
                {t("bookings.hours.enable")}
              </label>
            </div>
            <input type="hidden" value="toggle" name="intent" />
          </FormRow>
        </fetcher.Form>
      </div>
    </Card>
  );
}
