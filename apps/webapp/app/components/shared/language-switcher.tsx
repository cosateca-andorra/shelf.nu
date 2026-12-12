/**
 * Language selector for the sidebar user menu.
 *
 * One "Language" row that names the current language and opens a submenu with
 * every supported language, the current one checked, so the menu keeps one row
 * however many languages there are. Picking one posts to
 * `/api/user/set-language`, which sets the `lng` cookie; the root loader then
 * revalidates and the app re-renders in the new language.
 *
 * @see {@link file://./../../routes/api+/user.set-language.ts}
 */
import { LanguagesIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFetcher } from "react-router";
import {
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "~/components/shared/dropdown";
import { DEFAULT_LANGUAGE, isLanguage, SUPPORTED_LANGUAGES } from "~/i18n";

/** Form intent the root `shouldRevalidate` listens for. */
export const SET_LANGUAGE_INTENT = "setLanguage";

/**
 * Whether a submission is a language change. A route whose loader translates
 * text (`getT`) and that opts out of revalidation must still rerun for it,
 * or its strings stay in the previous language until a full reload.
 *
 * @param formData - The `formData` given to `shouldRevalidate`
 * @returns `true` for a submission from the language menu
 */
export function isLanguageChange(formData: FormData | undefined): boolean {
  return formData?.get("intent") === SET_LANGUAGE_INTENT;
}

/**
 * The "Language" row of a dropdown menu and its submenu of languages.
 *
 * @param props.className - Classes applied to the row that opens the submenu
 */
export function LanguageMenu({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const fetcher = useFetcher();
  const current = isLanguage(i18n.language) ? i18n.language : DEFAULT_LANGUAGE;
  // The language being saved is checked at once, before the page re-renders.
  const pending = fetcher.formData?.get("language");
  const checked = typeof pending === "string" ? pending : current;

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className={className}>
        <LanguagesIcon className="size-4" aria-hidden />
        {t("common.language")}
        <span className="ml-auto font-normal text-gray-500" lang={current}>
          {t(`common.languages.${current}`)}
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent className="p-1">
          <DropdownMenuRadioGroup
            value={checked}
            onValueChange={(lng) => {
              if (lng === checked) return;
              void fetcher.submit(
                { intent: SET_LANGUAGE_INTENT, language: lng },
                { action: "/api/user/set-language", method: "POST" }
              );
            }}
          >
            {SUPPORTED_LANGUAGES.map((lng) => (
              <DropdownMenuRadioItem
                key={lng}
                value={lng}
                className="cursor-pointer"
                // `lang` lets screen readers pronounce the language's own name.
                lang={lng}
              >
                {t(`common.languages.${lng}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  );
}
