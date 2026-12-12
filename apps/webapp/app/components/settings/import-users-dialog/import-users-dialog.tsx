import type { ChangeEvent, ReactElement } from "react";
import { cloneElement, useState } from "react";
import { UploadIcon } from "lucide-react";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import type { z } from "zod";
import useFetcherWithReset from "~/hooks/use-fetcher-with-reset";
import { INVITABLE_ROLES } from "~/modules/invite/roles";
import { isFormProcessing } from "~/utils/form";
import { readImportRowErrors } from "~/utils/import-row-errors";
import { tw } from "~/utils/tw";
import ImportUsersSuccessContent from "./import-users-success-content";
import Input from "../../forms/input";
import { Dialog, DialogPortal } from "../../layout/dialog";
import { Button } from "../../shared/button";
import { ImportRowErrorsTable } from "../../shared/import-row-errors-table";
import { WarningBox } from "../../shared/warning-box";
import When from "../../when/when";
import type { InviteUserFormSchema } from "../invite-user-dialog";

type ImportUsersDialogProps = {
  className?: string;
  trigger?: ReactElement<{ onClick: () => void }>;
};

type ImportUser = z.infer<typeof InviteUserFormSchema>;

export type FetcherData = {
  /** `additionalData` carries the row errors of a refused file. */
  error?: { message?: string; title?: string; additionalData?: unknown };
  success?: boolean;
  inviteSentUsers?: ImportUser[];
  skippedUsers?: ImportUser[];
  extraMessage?: string;
};

export default function ImportUsersDialog({
  className,
  trigger,
}: ImportUsersDialogProps) {
  const { t } = useTranslation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File>();
  const [error, setError] = useState<string>("");

  const navigate = useNavigate();

  const fetcher = useFetcherWithReset<FetcherData>();
  const disabled = isFormProcessing(fetcher.state);

  /** The rows a refused file was refused for, when the server listed them. */
  const { rowErrors, totalRowErrors } = readImportRowErrors(
    fetcher.data?.error?.additionalData
  );

  function openDialog() {
    setIsDialogOpen(true);
  }

  function closeDialog() {
    fetcher.reset();
    setIsDialogOpen(false);
  }

  function handleSelectFile(event: ChangeEvent<HTMLInputElement>) {
    setError("");

    const file = event.target.files?.[0];
    if (file?.type !== "text/csv") {
      setError(t("settings.importUsers.invalidType"));
      return;
    }

    setSelectedFile(file);
  }

  function goToInvites() {
    void navigate("/settings/team/invites");
    closeDialog();
  }

  return (
    <>
      {trigger ? (
        cloneElement(trigger, { onClick: openDialog })
      ) : (
        // No width/margin classes here on purpose: the actions row that
        // renders this owns the layout (see settings.team.users).
        <Button type="button" variant="secondary" onClick={openDialog}>
          <span className="whitespace-nowrap">
            {t("settings.importUsers.button")}
          </span>
        </Button>
      )}

      <DialogPortal>
        <Dialog
          className={tw(
            "h-[calc(100vh_-_50px)] overflow-auto",
            !fetcher.data?.success && "md:w-[calc(100vw_-_200px)]",
            className
          )}
          open={isDialogOpen}
          onClose={closeDialog}
          title={
            <div className="mt-4 inline-flex items-center justify-center rounded-full border-4 border-solid border-primary-50 bg-primary-100 p-1.5 text-primary">
              <UploadIcon />
            </div>
          }
        >
          {fetcher.data?.success ? (
            <ImportUsersSuccessContent
              data={fetcher.data}
              onClose={closeDialog}
              onViewInvites={goToInvites}
            />
          ) : (
            <div className="px-6 pb-4 pt-2">
              <h3>{t("settings.importUsers.title")}</h3>
              <p>
                <Trans
                  i18nKey="settings.importUsers.intro"
                  components={{
                    template: (
                      <Button
                        variant="link"
                        to="/static/shelf.nu-example-import-users-from-content.csv"
                        target="_blank"
                        download
                      />
                    ),
                  }}
                />
              </p>
              <WarningBox className="my-4">
                <Trans
                  i18nKey="settings.importUsers.important"
                  components={{ b: <strong /> }}
                />
              </WarningBox>
              <h4>{t("settings.importUsers.rules")}</h4>
              <ul className="list-inside list-disc">
                <li>
                  <Trans
                    i18nKey="settings.importUsers.ruleDelimiter"
                    components={{ b: <b /> }}
                  />
                </li>
                <li>
                  {/* Derived from the invitable roles: exactly the values the
                      CSV role column accepts, most privileged first. */}
                  <Trans
                    i18nKey="settings.importUsers.ruleRoles"
                    values={{ roles: INVITABLE_ROLES.join(", ") }}
                    components={{ b: <b /> }}
                  />
                </li>
                <li>{t("settings.importUsers.ruleRows")}</li>
                <li>{t("settings.importUsers.ruleEmail")}</li>
                <li>
                  <Trans
                    i18nKey="settings.importUsers.ruleOptional"
                    components={{ b: <b /> }}
                  />
                </li>
              </ul>

              <h4 className="mt-2">{t("settings.importUsers.extra")}</h4>
              <ul className="mb-4 list-inside list-disc">
                <li>{t("settings.importUsers.extraHeader")}</li>
                <li>{t("settings.importUsers.extraAll")}</li>
              </ul>

              <p className="mb-4">{t("settings.importUsers.summary")}</p>

              <fetcher.Form
                action="/api/settings/import-users"
                method="POST"
                encType="multipart/form-data"
              >
                <Input
                  inputType="textarea"
                  label={t("settings.importUsers.message")}
                  name="message"
                  className="mb-2"
                  disabled={disabled}
                  rows={5}
                />

                <Input
                  type="file"
                  name="file"
                  label={t("settings.importUsers.selectCsv")}
                  required
                  accept=".csv"
                  className="mb-2"
                  error={error}
                  onChange={handleSelectFile}
                  disabled={disabled}
                />

                <When truthy={!!fetcher?.data?.error}>
                  <p className="mb-2 text-sm  text-error-500">
                    {fetcher.data?.error?.message}
                  </p>
                  {rowErrors ? (
                    <div className="mb-4">
                      <ImportRowErrorsTable
                        rowErrors={rowErrors}
                        totalRowErrors={totalRowErrors}
                      />
                    </div>
                  ) : null}
                </When>

                <Button type="submit" disabled={!selectedFile || disabled}>
                  {t("settings.importUsers.now")}
                </Button>
              </fetcher.Form>
            </div>
          )}
        </Dialog>
      </DialogPortal>
    </>
  );
}
