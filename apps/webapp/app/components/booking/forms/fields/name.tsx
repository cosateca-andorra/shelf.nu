import type { ChangeEventHandler } from "react";
import { useTranslation } from "react-i18next";
import FormRow from "~/components/forms/form-row";
import Input from "~/components/forms/input";
import { useAutoFocus } from "~/hooks/use-auto-focus";
import { translateBookingValidation } from "../validation-messages";

export function NameField({
  name,
  fieldName,
  disabled,
  error,
  onChange,
  focusOnMount = true,
}: {
  name: string | undefined;
  fieldName?: string;
  disabled?: boolean;
  error?: string;
  onChange: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
  /**
   * Focus the field on mount. On by default: NameField is the first field of
   * the new-booking form and the create-booking dialogs. The edit form on a
   * booking's overview turns it off, because a booking opened to be read must
   * not take keystrokes (the `[` / `]` record shortcuts, or a stray key that
   * would edit the name), and that holds after a Discard remount too.
   */
  focusOnMount?: boolean;
}) {
  const { t } = useTranslation();
  const inputRef = useAutoFocus<HTMLInputElement>({ when: focusOnMount });
  return (
    <FormRow
      rowLabel={t("bookings.form.name")}
      className="mobile-styling-only border-b-0 p-0"
      required
    >
      <Input
        ref={inputRef}
        label={t("bookings.form.name")}
        hideLabel
        name={fieldName}
        disabled={disabled}
        error={error ? translateBookingValidation(t, error) : error}
        onChange={onChange}
        className="mobile-styling-only w-full p-0"
        defaultValue={name}
        placeholder={t("bookings.form.namePlaceholder")}
        required
      />
    </FormRow>
  );
}
