import { useTranslation } from "react-i18next";
import { translateModelName } from "~/i18n";
import { SearchIcon } from "../icons/library";

export const EmptyState = ({
  modelName,
  searchQuery,
}: {
  modelName: string;
  searchQuery: string;
}) => {
  const { t } = useTranslation();
  return (
    <div className="my-16 flex flex-col items-center px-3 text-center">
      <div className="mb-4 rounded-full bg-primary-50  p-2">
        <div className=" rounded-full bg-primary-100 p-2 text-primary">
          <SearchIcon className="h-auto" />
        </div>
      </div>

      <div>
        <div className="text-base font-semibold text-gray-900">
          {t("shared.dynamic.noMatch")}
        </div>
        <p className="text-sm text-gray-600">
          {t("shared.dynamic.noMatchBody", {
            search: searchQuery,
            model: translateModelName(t, modelName),
          })}
        </p>
      </div>
    </div>
  );
};
