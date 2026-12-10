/**
 * Success notice for an SSO callback whose sign-in moved an existing account
 * onto single sign-on. The session from that sign-in belonged to a merged
 * duplicate and is not issued; the next SSO sign-in lands on the account. It
 * reads as a success with one clear next step, never as an error.
 *
 * @see {@link file://./../../../routes/_auth+/oauth.callback.tsx}
 * @see {@link file://./../../../routes/_auth+/oauth.callback_.mobile.tsx}
 */
import { useTranslation } from "react-i18next";
import { Button } from "~/components/shared/button";

/** Where the notice is shown, which decides how the user signs in again. */
type SsoAccountLinkedNoticeVariant = "web" | "mobile";

/**
 * Renders the "account is now on single sign-on, sign in again" notice.
 *
 * @param props.variant - `web` links straight to SSO login; `mobile` runs in
 *   the system browser the app opened, so it tells the user to return to the
 *   app and sign in with SSO there
 */
export function SsoAccountLinkedNotice({
  variant,
}: {
  variant: SsoAccountLinkedNoticeVariant;
}) {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      className="w-full max-w-md rounded-lg border border-success-200 bg-success-25 p-5 text-left"
    >
      <p className="text-base font-semibold text-success-700">
        {t("auth.ssoLinked.title")}
      </p>
      <p className="mt-1 text-sm text-gray-700">
        {variant === "web"
          ? t("auth.ssoLinked.web")
          : t("auth.ssoLinked.mobile")}
      </p>
      {variant === "web" ? (
        <Button to="/sso-login" className="mt-4" width="full">
          {t("auth.ssoLinked.signIn")}
        </Button>
      ) : null}
    </div>
  );
}
