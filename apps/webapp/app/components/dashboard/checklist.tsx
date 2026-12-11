import { useTranslation } from "react-i18next";
import { Link, useFetcher, useLoaderData } from "react-router";
import type { loader } from "~/routes/_layout+/home";
import { tw } from "~/utils/tw";
import {
  AddUserIcon,
  AssetsIcon,
  CategoriesIcon,
  CheckmarkIcon,
  CustomFiedIcon,
  TagsIcon,
  UserIcon,
} from "../icons/library";
import { Button } from "../shared/button";
import Heading from "../shared/heading";
import SubHeading from "../shared/sub-heading";

export default function OnboardingChecklist() {
  const fetcher = useFetcher();
  const { t } = useTranslation();
  const { checklistOptions, canImportAssets } = useLoaderData<typeof loader>();

  return (
    <div className="mt-6 rounded border bg-white px-4 py-5 lg:px-20 lg:py-16">
      <div className="mb-8">
        <Heading
          as="h2"
          className="break-all text-display-xs font-semibold md:text-display-sm"
        >
          {t("pages.home.checklist.welcome")}
        </Heading>
        <SubHeading>{t("pages.home.checklist.subheading")}</SubHeading>
      </div>
      <div className="mb-8">
        <div className="mb-4">
          <h4 className=" text-lg font-semibold">
            {t("pages.home.checklist.organized.title")}
          </h4>
          <p className="text-[14px] text-gray-600">
            {t("pages.home.checklist.organized.text")}
          </p>
        </div>
        <ul className="onboarding-checklist -mx-1 xl:flex xl:flex-wrap">
          <li
            className={tw(
              " mx-1 mb-2 xl:w-[49%]",
              checklistOptions.hasAssets && "completed"
            )}
          >
            <div className="flex h-full items-start justify-between gap-1 rounded border p-4">
              <div className="flex items-start">
                <div className="mr-3 inline-flex items-center justify-center rounded-full border-[5px] border-solid border-primary-50 bg-primary-100 p-1.5 text-primary">
                  <AssetsIcon />
                </div>
                <div className="text-[14px]">
                  <div className="mb-3">
                    <h6 className="font-medium text-gray-700">
                      {t("pages.home.checklist.asset.title")}
                    </h6>
                    <p className=" text-gray-600">
                      {t("pages.home.checklist.asset.text")}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Link
                      to="https://www.shelf.nu/knowledge-base/adding-new-assets"
                      target="_blank"
                      className=" font-semibold text-gray-600"
                    >
                      {t("pages.home.checklist.learnMore")}
                    </Link>
                    <Button variant="link" to="/assets/new">
                      {t("pages.home.checklist.asset.cta")}
                    </Button>
                  </div>
                </div>
              </div>
              <i className="hidden text-primary">
                <CheckmarkIcon />
              </i>
            </div>
          </li>
          {/* Offered only while the workspace has no assets (see
              `resolveOnboardingChecklist`), so it is never shown as done. */}
          {canImportAssets ? (
            <li className="mx-1 mb-2 xl:w-[49%]">
              <div className="flex h-full items-start justify-between gap-1 rounded border p-4">
                <div className="flex items-start">
                  <div className="mr-3 inline-flex items-center justify-center rounded-full border-[5px] border-solid border-primary-50 bg-primary-100 p-1.5 text-primary">
                    <AssetsIcon />
                  </div>
                  <div className="text-[14px]">
                    <div className="mb-3">
                      <h6 className="font-medium text-gray-700">
                        {t("pages.home.checklist.import.title")}
                      </h6>
                      <p className=" text-gray-600">
                        {t("pages.home.checklist.import.text")}
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <Button variant="link" to="/assets/import">
                        {t("pages.home.checklist.import.cta")}
                      </Button>
                    </div>
                  </div>
                </div>
                <i className="hidden text-primary">
                  <CheckmarkIcon />
                </i>
              </div>
            </li>
          ) : null}
          <li
            className={tw(
              " mx-1 mb-2 xl:w-[49%]",
              checklistOptions.hasCategories && "completed"
            )}
          >
            <div className="flex h-full items-start justify-between gap-1 rounded border p-4">
              <div className="flex items-start">
                <div className="mr-3 inline-flex items-center justify-center rounded-full border-[5px] border-solid border-primary-50 bg-primary-100 p-1.5 text-primary">
                  <CategoriesIcon />
                </div>
                <div className="text-[14px]">
                  <div className="mb-3">
                    <h6 className="font-medium text-gray-700">
                      {t("pages.home.checklist.category.title")}
                    </h6>
                    <p className=" text-gray-600">
                      {t("pages.home.checklist.category.text")}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Link
                      to="https://www.shelf.nu/knowledge-base/using-categories-to-organize-your-asset-inventory"
                      target="_blank"
                      className=" font-semibold text-gray-600"
                    >
                      {t("pages.home.checklist.learnMore")}
                    </Link>
                    <Button variant="link" to="/categories/new">
                      {t("pages.home.checklist.category.cta")}
                    </Button>
                  </div>
                </div>
              </div>
              <i className="hidden text-primary">
                <CheckmarkIcon />
              </i>
            </div>
          </li>
          <li
            className={tw(
              " mx-1 mb-2 xl:w-[49%]",
              checklistOptions.hasTags && "completed"
            )}
          >
            <div className="flex h-full items-start justify-between gap-1 rounded border p-4">
              <div className="flex items-start">
                <div className="mr-3 inline-flex items-center justify-center rounded-full border-[5px] border-solid border-primary-50 bg-primary-100 p-1.5 text-primary">
                  <TagsIcon />
                </div>
                <div className="text-[14px]">
                  <div className="mb-3">
                    <h6 className="font-medium text-gray-700">
                      {t("pages.home.checklist.tag.title")}
                    </h6>
                    <p className=" text-gray-600">
                      {t("pages.home.checklist.tag.text")}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="link" to="/tags/new">
                      {t("pages.home.checklist.tag.cta")}
                    </Button>
                  </div>
                </div>
              </div>
              <i className="hidden text-primary">
                <CheckmarkIcon />
              </i>
            </div>
          </li>
        </ul>
      </div>
      <div className="mb-8">
        <div className="mb-4">
          <h4 className=" text-lg font-semibold">
            {t("pages.home.checklist.team.title")}
          </h4>
          <p className="text-[14px] text-gray-600">
            {t("pages.home.checklist.team.text")}
          </p>
        </div>
        <ul className="onboarding-checklist -mx-1 xl:flex xl:flex-wrap">
          <li
            className={tw(
              " mx-1 mb-2 xl:w-[49%]",
              checklistOptions.hasTeamMembers && "completed"
            )}
          >
            <div className="flex h-full items-start justify-between gap-1 rounded border p-4">
              <div className="flex items-start">
                <div className="mr-3 inline-flex items-center justify-center rounded-full border-[5px] border-solid border-primary-50 bg-primary-100 p-1.5 text-primary">
                  <UserIcon />
                </div>
                <div className="text-[14px]">
                  <div className="mb-3">
                    <h6 className="font-medium text-gray-700">
                      {t("pages.home.checklist.member.title")}
                    </h6>
                    <p className=" text-gray-600">
                      {t("pages.home.checklist.member.text")}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Link
                      to="https://www.shelf.nu/knowledge-base/onboarding-your-team-members"
                      target="_blank"
                      className=" font-semibold text-gray-600"
                    >
                      {t("pages.home.checklist.learnMore")}
                    </Link>
                    <Button variant="link" to="/settings/team">
                      {t("pages.home.checklist.member.cta")}
                    </Button>
                  </div>
                </div>
              </div>
              <i className="hidden text-primary">
                <CheckmarkIcon />
              </i>
            </div>
          </li>
          <li
            className={tw(
              " mx-1 mb-2 xl:w-[49%]",
              checklistOptions.hasCustodies && "completed"
            )}
          >
            <div className="flex h-full items-start justify-between gap-1 rounded border p-4">
              <div className="flex items-start">
                <div className="mr-3 inline-flex items-center justify-center rounded-full border-[5px] border-solid border-primary-50 bg-primary-100 p-1.5 text-primary">
                  <AddUserIcon />
                </div>
                <div className="text-[14px]">
                  <div className="mb-3">
                    <h6 className="font-medium text-gray-700">
                      {t("pages.home.checklist.custody.title")}
                    </h6>
                    <p className=" text-gray-600">
                      {t("pages.home.checklist.custody.text")}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Link
                      to="https://www.shelf.nu/knowledge-base/custody-feature-for-long-term-equipment-lend-outs"
                      target="_blank"
                      className=" font-semibold text-gray-600"
                    >
                      {t("pages.home.checklist.learnMore")}
                    </Link>
                  </div>
                </div>
              </div>
              <i className="hidden text-primary">
                <CheckmarkIcon />
              </i>
            </div>
          </li>
        </ul>
      </div>
      <div className="mb-8">
        <div className="mb-4">
          <h4 className=" text-lg font-semibold">
            {t("pages.home.checklist.customize.title")}
          </h4>
          <p className="text-[14px] text-gray-600">
            {t("pages.home.checklist.customize.text")}
          </p>
        </div>
        <ul className="onboarding-checklist -mx-1 xl:flex xl:flex-wrap">
          <li
            className={tw(
              " mx-1 mb-2 xl:w-[49%]",
              checklistOptions.hasCustomFields && "completed"
            )}
          >
            <div className="flex h-full items-start justify-between gap-1 rounded border p-4">
              <div className="flex items-start">
                <div className="mr-3 inline-flex items-center justify-center rounded-full border-[5px] border-solid border-primary-50 bg-primary-100 p-1.5 text-primary">
                  <CustomFiedIcon />
                </div>
                <div className="text-[14px]">
                  <div className="mb-3">
                    <h6 className="font-medium text-gray-700">
                      {t("pages.home.checklist.field.title")}
                    </h6>
                    <p className=" text-gray-600">
                      {t("pages.home.checklist.field.text")}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Link
                      to="https://www.shelf.nu/knowledge-base/adding-additional-fields-to-assets"
                      target="_blank"
                      className=" font-semibold text-gray-600"
                    >
                      {t("pages.home.checklist.learnMore")}
                    </Link>
                    <Button variant="link" to="/settings/custom-fields/new">
                      {t("pages.home.checklist.field.cta")}
                    </Button>
                  </div>
                </div>
              </div>
              <i className="hidden text-primary">
                <CheckmarkIcon />
              </i>
            </div>
          </li>
        </ul>
      </div>
      <fetcher.Form
        method="post"
        action="/api/user/prefs/skip-onboarding-checklist"
      >
        <input type="hidden" name="skipOnboardingChecklist" value="skipped" />
        <Button variant="link" type="submit">
          {t("pages.home.checklist.skip")}
        </Button>
      </fetcher.Form>
    </div>
  );
}
