import { useTranslation } from "react-i18next";
import { Button } from "../shared/button";

export function UpgradeMessage() {
  const { t } = useTranslation();
  return (
    <>
      {t("shared.upgrade.prefix")}{" "}
      <Button
        to="/account-details/subscription"
        variant="link"
        className="!m-0 !p-0"
      >
        {t("shared.upgrade.link")}
      </Button>{" "}
      {t("shared.upgrade.suffix")}
    </>
  );
}
