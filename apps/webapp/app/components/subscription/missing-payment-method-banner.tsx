import { useTranslation } from "react-i18next";
import { CustomerPortalForm } from "./customer-portal-form";

export function MissingPaymentMethodBanner() {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="-mx-4 bg-warning-600 px-4 py-3 text-center text-sm text-white"
    >
      {t("settings.subscription.noPaymentMethod")}{" "}
      <CustomerPortalForm
        buttonText={t("settings.subscription.addPaymentMethod")}
        className="inline"
        buttonProps={{
          variant: "link",
          className: "font-semibold text-white underline hover:text-white/80",
        }}
      />{" "}
      {t("settings.subscription.beforeNextBilling")}
    </div>
  );
}
