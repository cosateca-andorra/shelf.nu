/**
 * Language switcher items for the sidebar user menu.
 *
 * Renders one menu item per language other than the current one. Picking one
 * posts to `/api/user/set-language`, which sets the `lng` cookie; the root
 * loader then revalidates and the app re-renders in the new language.
 *
 * @see {@link file://./../../routes/api+/user.set-language.ts}
 */
import { LanguagesIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFetcher } from "react-router";
import { DropdownMenuItem } from "~/components/shared/dropdown";
import { SUPPORTED_LANGUAGES } from "~/i18n";

/** Form intent the root `shouldRevalidate` listens for. */
export const SET_LANGUAGE_INTENT = "setLanguage";

/**
 * Menu items that switch the app language.
 *
 * @param props.className - Classes applied to each menu item
 */
export function LanguageSwitcherItems({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const fetcher = useFetcher();

  return SUPPORTED_LANGUAGES.filter((lng) => lng !== i18n.language).map(
    (lng) => (
      <DropdownMenuItem
        key={lng}
        className={className}
        // `lang` lets screen readers pronounce the language's own name.
        lang={lng}
        onSelect={() =>
          void fetcher.submit(
            { intent: SET_LANGUAGE_INTENT, language: lng },
            { action: "/api/user/set-language", method: "POST" }
          )
        }
      >
        <LanguagesIcon className="size-4" aria-hidden />
        {t(`common.languages.${lng}`)}
      </DropdownMenuItem>
    )
  );
}
