import { useTranslation } from "react-i18next";
import { UpgradeMessage } from "../marketing/upgrade-message";
import { Button } from "../shared/button";

export const ImportButton = ({
  canImportAssets,
}: {
  canImportAssets: boolean;
}) => {
  const { t } = useTranslation();
  return (
    <Button
      to={`import`}
      variant="secondary"
      role="link"
      disabled={
        !canImportAssets
          ? {
              reason: (
                <>
                  {t("assets.import.notOnFree")} <UpgradeMessage />
                </>
              ),
            }
          : false
      }
      title={t("assets.import.title")}
    >
      {t("assets.import.label")}
    </Button>
  );
};
