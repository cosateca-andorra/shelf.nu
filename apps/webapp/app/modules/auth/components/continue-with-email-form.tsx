import { useTranslation } from "react-i18next";
import { useFetcher } from "react-router";
import { useZorm } from "react-zorm";
import { z } from "zod";
import Input from "~/components/forms/input";
import { Button } from "~/components/shared/button";
import { translateMessage } from "~/i18n";

import type { action } from "~/routes/_auth+/send-otp";
import { validEmail } from "~/utils/misc";
import { tw } from "~/utils/tw";
export const SendOtpSchema = z.object({
  /**
   * .email() has an issue with validating email
   * addresses where the there is a subdomain and a dash included:
   * https://github.com/colinhacks/zod/pull/2157
   * So we use the custom validation
   *  */
  email: z
    .string()
    .transform((email) => email.toLowerCase())
    .refine(validEmail, { message: "validation.email" }),
  mode: z.enum(["login", "signup", "confirm_signup"]).optional(),
});

export function ContinueWithEmailForm({ mode }: { mode: "login" | "signup" }) {
  const sendOTP = useFetcher<typeof action>();
  const { data, state } = sendOTP;
  const zo = useZorm("NewQuestionWizardScreen", SendOtpSchema);
  const { t } = useTranslation();

  const isLoading = state === "submitting" || state === "loading";
  const buttontext =
    mode === "login" ? t("auth.otp.continue") : t("auth.otp.signUp");
  const buttonLabel = isLoading ? t("auth.otp.sending") : buttontext;

  return (
    <sendOTP.Form method="post" action="/send-otp" ref={zo.ref}>
      <input type="hidden" name="mode" value={mode} />
      <Input
        label={t("auth.fields.emailShort")}
        hideLabel={true}
        type="email"
        name="email"
        id="email"
        inputClassName="w-full"
        placeholder={t("shared.examples.email")}
        disabled={isLoading}
        error={zo.errors.email()?.message || ""}
      />
      {data?.error.message ? (
        <div className={tw(` text-red-600`)}>
          {translateMessage(t, data.error.message)}
        </div>
      ) : null}
      <Button
        type="submit"
        disabled={isLoading}
        width="full"
        variant="secondary"
        className="mt-3"
        data-test-id="continueWithOtpButton"
        title={t("auth.otp.explanation")}
      >
        {buttonLabel}
      </Button>
    </sendOTP.Form>
  );
}
