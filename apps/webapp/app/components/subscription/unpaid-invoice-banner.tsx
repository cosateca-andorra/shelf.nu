import { useTranslation } from "react-i18next";
import { CustomerPortalForm } from "./customer-portal-form";

export function UnpaidInvoiceBanner() {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="-mx-4 bg-error-600 px-4 py-3 text-center text-sm text-white"
    >
      {t("settings.subscription.unpaid")}{" "}
      <CustomerPortalForm
        buttonText={t("settings.subscription.updatePayment")}
        className="inline"
        buttonProps={{
          variant: "link",
          className: "font-semibold text-white underline hover:text-white/80",
        }}
      />{" "}
      {t("settings.subscription.avoidInterruption")}
    </div>
  );
}
