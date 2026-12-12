import { useTranslation } from "react-i18next";
import { useFetcher } from "react-router";
import { useZorm } from "react-zorm";
import z from "zod";
import FormRow from "~/components/forms/form-row";
import { Switch } from "~/components/forms/switch";
import { Card, CardTitle } from "~/components/shared/card";
import { useDisabled } from "~/hooks/use-disabled";
import { BOOKING_SETTINGS_ANCHORS } from "~/utils/settings-card-anchors";

export const TagsRequiredSettingsSchema = z.object({
  tagsRequired: z
    .string()
    .transform((val) => val === "on")
    .default(false),
});

export function TagsRequiredSettings({
  header,
  defaultValue = false,
}: {
  header: { title: string; subHeading?: string };
  defaultValue: boolean;
}) {
  const { t } = useTranslation();
  const fetcher = useFetcher();
  const disabled = useDisabled();
  const zo = useZorm("TagsRequiredForm", TagsRequiredSettingsSchema);

  return (
    <Card id={BOOKING_SETTINGS_ANCHORS.tagsRequirement}>
      <div className="mb-4 border-b pb-4">
        <CardTitle>{header.title}</CardTitle>
        <p className="text-sm text-gray-600">{header.subHeading}</p>
      </div>
      <div>
        <fetcher.Form
          ref={zo.ref}
          method="post"
          onChange={(e) => void fetcher.submit(e.currentTarget)}
        >
          <FormRow
            rowLabel={t("bookings.settings.tags.label")}
            subHeading={<div>{t("bookings.settings.tags.help")}</div>}
            className="border-b-0 pb-[10px] pt-0"
          >
            <div className="flex flex-col items-center gap-2">
              <Switch
                name={zo.fields.tagsRequired()}
                disabled={disabled}
                defaultChecked={defaultValue}
                title={t("bookings.settings.tags.label")}
              />
              <label
                htmlFor={`tagsRequired-${zo.fields.tagsRequired()}`}
                className=" hidden text-gray-500"
              >
                {t("bookings.settings.tags.label")}
              </label>
            </div>
          </FormRow>
          <input type="hidden" value="updateTagsRequired" name="intent" />
        </fetcher.Form>
      </div>
    </Card>
  );
}
