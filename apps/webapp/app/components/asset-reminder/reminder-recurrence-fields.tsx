/**
 * Recurrence controls for the set/edit reminder dialog: the Repeat dropdown
 * (limited, with an upgrade nudge, when the workspace tier lacks recurrence)
 * and the optional "Ends on" date input.
 *
 * Extracted from SetOrEditReminderDialog to keep the dialog component lean;
 * all form state (zorm field names, error fallbacks) is threaded in as props.
 *
 * @see {@link file://./set-or-edit-reminder-dialog.tsx}
 */
import { useMemo } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Trans } from "react-i18next";
import { Button } from "~/components/shared/button";
import { DateTimePicker } from "~/components/shared/date-time-picker";
import { EnumPreferenceSelect } from "~/components/user/language-region/enum-preference-select";
import { translateMessage } from "~/i18n";
import {
  REMINDER_REPEAT_PRESETS,
  type ReminderRepeatValue,
} from "~/modules/asset-reminder/recurrence";

/** Props for {@link ReminderRecurrenceFields}. */
type ReminderRecurrenceFieldsProps = {
  /** Whether the workspace tier includes recurring reminders. */
  canUseRecurringReminders: boolean;
  /** Form-submission disabled state (useDisabled). */
  disabled: boolean;
  /** Controlled Repeat selection. */
  repeat: ReminderRepeatValue;
  onRepeatChange: (value: ReminderRepeatValue) => void;
  /** The stored cadence: the only repeating option offered when locked. */
  initialRepeat: ReminderRepeatValue;
  /** Stored end date (yyyy-MM-dd in the series' own timezone), if any. */
  endsAtDefault?: string;
  /** zorm field names. */
  repeatFieldName: string;
  endsAtFieldName: string;
  /** Combined client/server error message for the endsAt field, if any. */
  endsAtError?: string;
};

/** One Repeat option: the preset label plus a line on when it sends. */
type RepeatOption = {
  value: ReminderRepeatValue;
  label: string;
  description: string;
};

/** Says when each cadence sends, under its label in the Repeat list. */
const REPEAT_DESCRIPTION_KEYS: Record<ReminderRepeatValue, string> = {
  never: "pages.reminders.repeat.descriptions.never",
  daily: "pages.reminders.repeat.descriptions.daily",
  weekly: "pages.reminders.repeat.descriptions.weekly",
  biweekly: "pages.reminders.repeat.descriptions.biweekly",
  monthly: "pages.reminders.repeat.descriptions.monthly",
  quarterly: "pages.reminders.repeat.descriptions.quarterly",
  semiannually: "pages.reminders.repeat.descriptions.semiannually",
  yearly: "pages.reminders.repeat.descriptions.yearly",
};

/** Builds the Repeat option for one cadence. */
function repeatOption(t: TFunction, value: ReminderRepeatValue): RepeatOption {
  return {
    value,
    label: t(
      value === "never"
        ? "pages.reminders.repeat.never"
        : `pages.reminders.repeat.presets.${value}`
    ),
    description: t(REPEAT_DESCRIPTION_KEYS[value]),
  };
}

/** Never plus every preset, in the order they are offered. */
const ALL_REPEAT_VALUES: ReminderRepeatValue[] = [
  "never",
  ...(Object.keys(REMINDER_REPEAT_PRESETS) as ReminderRepeatValue[]),
];

/**
 * Renders the Repeat select and the optional "Ends on" date input for the
 * set/edit reminder dialog. When the workspace tier lacks recurring
 * reminders, the select offers only "Never" and the stored cadence, with an
 * upgrade nudge, so a downgraded workspace can keep or stop a series but not
 * start or change one.
 *
 * @param props - See {@link ReminderRecurrenceFieldsProps}.
 * @returns The recurrence form-fields fragment.
 */
export default function ReminderRecurrenceFields({
  canUseRecurringReminders,
  disabled,
  repeat,
  onRepeatChange,
  initialRepeat,
  endsAtDefault,
  repeatFieldName,
  endsAtFieldName,
  endsAtError,
}: ReminderRecurrenceFieldsProps) {
  const { t } = useTranslation();
  /**
   * Without the plan, only "Never" and the stored cadence are offered; a
   * one-time reminder has nothing to choose, so the control locks.
   */
  const repeatOptions = useMemo(() => {
    const values: ReminderRepeatValue[] = canUseRecurringReminders
      ? ALL_REPEAT_VALUES
      : initialRepeat === "never"
      ? ["never"]
      : ["never", initialRepeat];
    return values.map((value) => repeatOption(t, value));
  }, [canUseRecurringReminders, initialRepeat, t]);
  const isLocked = !canUseRecurringReminders && initialRepeat === "never";

  return (
    <>
      <div className="mb-4">
        <label
          htmlFor="reminder-repeat-trigger"
          className={`mb-[6px] block text-sm font-medium ${
            canUseRecurringReminders ? "text-gray-700" : "text-gray-500"
          }`}
        >
          {t("pages.reminders.repeat.label")}
        </label>
        <EnumPreferenceSelect
          id="reminder-repeat-trigger"
          name={repeatFieldName}
          value={repeat}
          onChange={onRepeatChange}
          options={repeatOptions}
          ariaLabel={t("pages.reminders.repeat.label")}
          disabled={disabled || isLocked}
        />
        {/* A locked plan can keep the stored cadence or turn it off, never
            pick a new one. The stored end date rides along in a hidden input
            while the cadence is kept, so a plain edit leaves the series
            unchanged. */}
        {!canUseRecurringReminders && repeat !== "never" && endsAtDefault ? (
          <input type="hidden" name={endsAtFieldName} value={endsAtDefault} />
        ) : null}
        {canUseRecurringReminders ? (
          <p className="mt-1 text-gray-500">
            {t("pages.reminders.repeat.hint")}
          </p>
        ) : (
          <>
            <p className="mt-1 text-gray-500">
              <Trans
                i18nKey="pages.reminders.repeat.premium"
                components={{
                  upgrade: (
                    <Button
                      variant="link"
                      className="inline text-sm"
                      to="/account-details/subscription"
                    />
                  ),
                }}
              />
            </p>
            {/* why: the Ends-on input doesn't render in the locked state,
                but its stored value still round-trips through hidden inputs
                and can fail validation (e.g. moving the reminder date past
                the series' end date), surface that error here or the
                submit blocks with no visible cause. role="alert" because
                there is no associated rendered input for screen readers. */}
            {endsAtError ? (
              <p role="alert" className="mt-1 text-sm text-error-500">
                {t("pages.reminders.repeat.endsFixed", {
                  error: translateMessage(t, endsAtError),
                })}
              </p>
            ) : null}
          </>
        )}
      </div>

      {canUseRecurringReminders && repeat !== "never" ? (
        <div>
          <DateTimePicker
            mode="date"
            defaultValue={endsAtDefault}
            name={endsAtFieldName}
            error={endsAtError ? translateMessage(t, endsAtError) : undefined}
            label={t("pages.reminders.repeat.endsOn")}
            disabled={disabled}
            clearable
            className="mb-2"
          />
          <p className="text-gray-500">
            {t("pages.reminders.repeat.endsHint")}
          </p>
        </div>
      ) : null}
    </>
  );
}
