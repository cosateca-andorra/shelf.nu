import { useTranslation } from "react-i18next";
import { Button } from "../shared/button";

export const CategorySelectNoCategories = () => {
  const { t } = useTranslation();
  return (
    <div>
      {t("pages.categories.noCategories")}{" "}
      <Button to={"/categories/new"} variant="link" className="">
        {t("pages.categories.empty.cta")}
      </Button>
    </div>
  );
};
