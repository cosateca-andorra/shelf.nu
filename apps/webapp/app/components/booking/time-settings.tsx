import { useRef } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useActionData } from "react-router";
import { useZorm } from "react-zorm";
import z from "zod";
import { Form } from "~/components/custom-form";
import FormRow from "~/components/forms/form-row";
import Input from "~/components/forms/input";
import { Button } from "~/components/shared/button";
import { Card, CardTitle } from "~/components/shared/card";
import { Spinner } from "~/components/shared/spinner";
import { useDisabled } from "~/hooks/use-disabled";
import type { BookingSettingsActionData } from "~/routes/_layout+/settings.bookings";
import { getValidationErrors } from "~/utils/http";
import { handleActivationKeyPress } from "~/utils/keyboard";
import { BOOKING_SETTINGS_ANCHORS } from "~/utils/settings-card-anchors";

export const TimeSettingsSchema = z.object({
  bufferStartTime: z.coerce
    .number()
    .min(0, "bookings.settings.time.bufferMin")
    .max(168, "bookings.settings.time.bufferMax"),
  maxBookingLength: z.coerce
    .number()
    .min(1, "bookings.settings.time.maxMin")
    .max(8760, "bookings.settings.time.maxMax")
    .optional()
    .or(z.literal("")),
  maxBookingLengthSkipClosedDays: z
    .string()
    .transform((val) => val === "on")
    .default(false),
});

export function TimeSettings({
  header,
  defaultBufferValue = 0,
  defaultMaxLengthValue = null,
  defaultMaxBookingLengthSkipClosedDays = false,
}: {
  header: { title: string; subHeading?: string };
  defaultBufferValue: number;
  defaultMaxLengthValue: number | null;
  defaultMaxBookingLengthSkipClosedDays: boolean;
}) {
  const { t } = useTranslation();
  const disabled = useDisabled();
  const zo = useZorm("EnableWorkingHoursForm", TimeSettingsSchema);
  const maxBookingLengthSkipClosedDaysRef = useRef<HTMLInputElement>(null);

  const actionData = useActionData<BookingSettingsActionData>();
  /** This handles server side errors in case client side validation fails */
  const validationErrors = getValidationErrors<typeof TimeSettingsSchema>(
    actionData?.error
  );

  return (
    <Card id={BOOKING_SETTINGS_ANCHORS.timeRestrictions}>
      <div className="mb-4 border-b pb-4">
        <CardTitle>{header.title}</CardTitle>
        <p className="text-sm text-gray-600">{header.subHeading}</p>
      </div>
      <div>
        <Form ref={zo.ref} method="post">
          <FormRow
            rowLabel={t("bookings.settings.time.advanceLabel")}
            subHeading={
              <div>
                <Trans
                  i18nKey="bookings.settings.time.advanceHelp"
                  components={{ b: <strong /> }}
                />
              </div>
            }
            className="border-b-0 pb-[10px] pt-0"
            required
          >
            <Input
              label={t("bookings.settings.time.advanceLabel")}
              hideLabel
              type="number"
              name={zo.fields.bufferStartTime()}
              disabled={disabled}
              defaultValue={defaultBufferValue}
              required
              title={t("bookings.settings.time.advanceLabel")}
              min={0}
              max={168}
              step={1}
              inputClassName="w-24"
              error={
                validationErrors?.bufferStartTime?.message ||
                zo.errors.bufferStartTime()?.message
              }
            />
          </FormRow>

          <FormRow
            rowLabel={t("bookings.settings.time.maxLabel")}
            subHeading={<div>{t("bookings.settings.time.maxHelp")}</div>}
            className="border-b-0 pb-[10px]"
          >
            <div className="flex flex-col">
              <Input
                label={t("bookings.settings.time.maxLabel")}
                hideLabel
                type="number"
                name={zo.fields.maxBookingLength()}
                disabled={disabled}
                defaultValue={defaultMaxLengthValue || ""}
                placeholder={t("bookings.settings.time.noLimit")}
                title={t("bookings.settings.time.maxLabel")}
                min={1}
                max={8760}
                step={1}
                inputClassName="w-24"
                error={
                  validationErrors?.maxBookingLength?.message ||
                  zo.errors.maxBookingLength()?.message
                }
              />
              <div className="mt-2 flex items-center gap-2">
                <Input
                  id="maxBookingLengthSkipClosedDays"
                  label={t("bookings.settings.time.skipClosed")}
                  hideLabel
                  type="checkbox"
                  name={zo.fields.maxBookingLengthSkipClosedDays()}
                  disabled={disabled}
                  defaultChecked={
                    defaultMaxBookingLengthSkipClosedDays || false
                  }
                  title={t("bookings.settings.time.skipClosed")}
                  error={
                    validationErrors?.maxBookingLengthSkipClosedDays?.message ||
                    zo.errors.maxBookingLengthSkipClosedDays()?.message
                  }
                  className="inline-block w-[18px]"
                  inputClassName="px-[9px]"
                  ref={maxBookingLengthSkipClosedDaysRef}
                />
                <span
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (maxBookingLengthSkipClosedDaysRef.current) {
                      maxBookingLengthSkipClosedDaysRef.current.click();
                    }
                  }}
                  onKeyDown={handleActivationKeyPress(() => {
                    if (maxBookingLengthSkipClosedDaysRef.current) {
                      maxBookingLengthSkipClosedDaysRef.current.click();
                    }
                  })}
                  className="cursor-default"
                >
                  {t("bookings.settings.time.skipClosed")}
                </span>
              </div>
              <p className="mt-1 text-sm text-gray-500">
                {t("bookings.settings.time.skipClosedHelp")}
              </p>
            </div>
          </FormRow>

          <div className="text-right">
            <Button
              type="submit"
              disabled={disabled}
              value="updateTimeSettings"
              name="intent"
            >
              {disabled ? <Spinner /> : t("bookings.settings.saveSettings")}
            </Button>
          </div>
        </Form>
      </div>
    </Card>
  );
}
