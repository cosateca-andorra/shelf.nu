import { BellIcon } from "@radix-ui/react-icons";
import { AnimatePresence } from "framer-motion";
import { Trans, useTranslation } from "react-i18next";
import { useBlocker } from "react-router";
import { useSearchParams } from "~/hooks/search-params";

import { Button } from "../shared/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../shared/modal";
import { WarningBox } from "../shared/warning-box";

export default function SuccessfulSubscriptionModal() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const success = searchParams.get("success") || false;
  const isTeam = searchParams.get("team") === "true";
  const hasExistingWorkspace =
    searchParams.get("hasExistingWorkspace") === "true";

  return (
    <>
      <AnimatePresence>
        {success ? (
          <div className="dialog-backdrop !bg-[#364054]/70">
            <dialog
              className="dialog m-auto h-auto w-[90%] sm:w-[400px]"
              open={true}
            >
              <div className="relative z-10  rounded bg-white p-6 shadow-lg">
                <video
                  height="200"
                  autoPlay
                  loop
                  muted
                  className="mb-6 rounded"
                >
                  <source
                    src="/static/videos/celebration.mp4"
                    type="video/mp4"
                  />
                </video>
                <div className="mb-8 text-center">
                  <h4 className="mb-1 text-[18px] font-semibold">
                    {t("settings.subscription.allSet")}
                  </h4>
                  <p className="text-gray-600">
                    {isTeam
                      ? t("settings.subscription.teamUnlocked")
                      : t("settings.subscription.plusUnlocked")}{" "}
                    {isTeam && !hasExistingWorkspace
                      ? t("settings.subscription.nextCreateTeam")
                      : t("settings.subscription.nextAddAssets")}
                  </p>
                </div>
                {isTeam && !hasExistingWorkspace ? (
                  <>
                    <div className="my-4 text-gray-700">
                      <Trans
                        i18nKey="settings.subscription.important"
                        components={{ b: <strong /> }}
                      />
                    </div>
                    <Button
                      type="button"
                      width="full"
                      onClick={() => {
                        setSearchParams((prev) => {
                          /** We remove the success param as that controls this modal being visible */
                          prev.delete("success");
                          return prev;
                        });
                      }}
                      variant="primary"
                    >
                      {t("settings.subscription.createTeam")}
                    </Button>
                  </>
                ) : (
                  <Button width="full" to="/assets" variant="primary">
                    {t("settings.subscription.getStarted")}
                  </Button>
                )}
              </div>
            </dialog>
          </div>
        ) : null}
      </AnimatePresence>
      <AreYouSureModal shouldBlock={isTeam && !hasExistingWorkspace} />
    </>
  );
}

function AreYouSureModal({ shouldBlock }: { shouldBlock: boolean }) {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const isTrial = searchParams.get("trial") === "true";

  // Block navigating elsewhere when data has been entered into the input
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      shouldBlock && currentLocation.pathname !== nextLocation.pathname
  );
  return blocker && blocker.state === "blocked" ? (
    <AlertDialog open={blocker.state === "blocked"}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mx-auto md:m-0">
            <span className="flex size-12 items-center justify-center rounded-full bg-error-50 p-2 text-error-600">
              <BellIcon />
            </span>
          </div>
          <AlertDialogTitle>
            {t("settings.subscription.leaving")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            <Trans
              i18nKey={
                isTrial
                  ? "settings.subscription.gotTrial"
                  : "settings.subscription.gotSub"
              }
              components={{ b: <span className="font-semibold" />, br: <br /> }}
            />
          </AlertDialogDescription>
          <WarningBox className="my-4 ">
            <>
              {" "}
              <Trans
                i18nKey="settings.subscription.important"
                components={{ b: <strong /> }}
              />
            </>
          </WarningBox>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <div className="flex w-full flex-col justify-center gap-2">
            <Button
              type="button"
              variant="secondary"
              width="full"
              onClick={() => blocker.reset()}
            >
              {t("settings.subscription.yesCreate")}
            </Button>

            <Button
              type="button"
              className="border-error-600 bg-error-600 hover:border-error-800 hover:bg-error-800"
              onClick={() => blocker.proceed()}
            >
              {t("settings.subscription.noLater")}
            </Button>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ) : null;
}
