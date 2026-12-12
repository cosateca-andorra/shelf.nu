/**
 * Text and behaviour of the one-time password page for each way of reaching
 * it. `title`, `buttonTitle` and `resentMessage` are translation keys; the
 * page translates them.
 *
 * @see {@link file://./../routes/_auth+/otp.tsx}
 */
import type { FC } from "react";
import { Trans, useTranslation } from "react-i18next";
import SubHeading from "~/components/shared/sub-heading";

export type OtpVerifyMode = "login" | "signup" | "confirm_signup";

export type OtpPageData = Record<
  OtpVerifyMode,
  {
    /** Translation key of the page heading. */
    title: string;
    SubHeading: FC<{ email: string }>;
    /** Translation key of the submit button. */
    buttonTitle: string;
    /** Translation key of the notice shown after "Send again" succeeds. */
    resentMessage: string;
  }
>;

/** The resend notice for modes where a code always goes out. */
const CODE_RESENT = "auth.otpPage.resent";

/**
 * The resend notice for modes whose send answers the same for every address,
 * so it cannot claim a code went out.
 */
const CODE_MAYBE_RESENT = "auth.otpPage.maybeResent";

/** The email address, emphasised inside a translated sentence. */
const EMAIL = <span className="font-bold text-gray-900" />;

export const OTP_PAGE_MAP: OtpPageData = {
  login: {
    title: "auth.otpPage.login.title",
    // The send answers the same for every address, so this cannot claim a
    // code went out: an address with no account here, or one that must use
    // SSO, is sent nothing.
    SubHeading: ({ email }) => (
      <SubHeading className="-mt-4 text-center">
        <Trans
          i18nKey="auth.otpPage.login.subHeading"
          values={{ email }}
          components={{ email: EMAIL }}
        />
      </SubHeading>
    ),
    buttonTitle: "auth.otpPage.login.button",
    resentMessage: CODE_MAYBE_RESENT,
  },
  signup: {
    title: "auth.join.title",
    SubHeading: () => {
      const { t } = useTranslation();
      return (
        <SubHeading className="-mt-4 text-center">
          {t("auth.join.subHeading")}
        </SubHeading>
      );
    },
    buttonTitle: "auth.otpPage.signup.button",
    resentMessage: CODE_RESENT,
  },
  confirm_signup: {
    title: "auth.otpPage.confirm.title",
    SubHeading: ({ email }) => (
      <SubHeading className="-mt-4 text-center">
        <Trans
          i18nKey="auth.otpPage.confirm.subHeading"
          values={{ email }}
          components={{ email: EMAIL }}
        />
      </SubHeading>
    ),
    buttonTitle: "auth.otpPage.confirm.button",
    resentMessage: CODE_RESENT,
  },
};

export const DEFAULT_PAGE_DATA: OtpPageData["login"] = {
  title: "auth.otpPage.default.title",
  buttonTitle: "auth.otpPage.default.button",
  resentMessage: CODE_MAYBE_RESENT,
  SubHeading: () => {
    const { t } = useTranslation();
    return (
      <SubHeading className="-mt-4 text-center">
        {t("auth.otpPage.default.subHeading")}
      </SubHeading>
    );
  },
};

export function getOtpPageData(mode: OtpVerifyMode) {
  return OTP_PAGE_MAP[mode] ?? DEFAULT_PAGE_DATA;
}
