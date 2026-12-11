import { useTranslation } from "react-i18next";
import type { useLoaderData } from "react-router";
import DynamicSelect from "~/components/dynamic-select/dynamic-select";
import FormRow from "~/components/forms/form-row";
import type { ModelFilterItem } from "~/hooks/use-model-filters";
import type { NewBookingLoaderReturnType } from "~/routes/_layout+/bookings.new";
import { resolveTeamMemberName } from "~/utils/user";
import { translateBookingValidation } from "../validation-messages";

// Extract the team member type from the loader return type
export type TeamMemberType = ReturnType<
  typeof useLoaderData<NewBookingLoaderReturnType>
>["teamMembers"][number];

export function CustodianField({
  defaultTeamMember,
  disabled,
  userCanSeeCustodian,
  isNewBooking,
  error,
}: {
  defaultTeamMember: TeamMemberType | undefined;
  disabled: boolean;
  userCanSeeCustodian: boolean;
  isNewBooking?: boolean;
  error?: string;
}) {
  const { t } = useTranslation();
  return (
    <FormRow
      rowLabel={t("bookings.form.description")}
      className="mobile-styling-only border-b-0 p-0"
    >
      <label
        className="mb-2.5 block font-medium text-gray-700"
        htmlFor="custodian"
      >
        <span className="required-input-label">
          {t("bookings.form.custodian")}
        </span>
      </label>
      <DynamicSelect
        defaultValue={
          defaultTeamMember
            ? JSON.stringify({
                id: defaultTeamMember?.id,
                name: resolveTeamMemberName(defaultTeamMember),
                userId: defaultTeamMember?.userId,
              })
            : undefined
        }
        disabled={disabled}
        model={{
          name: "teamMember",
          queryKey: "name",
          deletedAt: null,
          // Who this BOOKING may be assigned to — not asset custody. BASE holds
          // `booking:create`, so it must be able to name itself here even
          // though it may never take custody of an asset. Without this the
          // endpoint would apply its stricter default and return nothing,
          // disagreeing with the `getTeamMemberForForm` seed.
          custodyPurpose: "booking-custodian",
        }}
        fieldName="custodian"
        contentLabel={t("bookings.form.teamMembers")}
        initialDataKey="teamMembersForForm"
        countKey="totalTeamMembers"
        placeholder={t("bookings.form.selectTeamMember")}
        allowClear
        closeOnSelect
        transformItem={(item: ModelFilterItem & { userId?: string }) => ({
          ...item,
          id: JSON.stringify({
            id: item.id,
            //If there is a user, we use its name, otherwise we use the name of the team member
            name: resolveTeamMemberName(item),
            userId: item?.userId,
          }),
        })}
        renderItem={(item) =>
          userCanSeeCustodian || isNewBooking
            ? resolveTeamMemberName(item, true)
            : t("bookings.form.private")
        }
      />

      {error ? (
        <div className="text-sm text-error-500">
          {translateBookingValidation(t, error)}
        </div>
      ) : null}
      <p className="mt-2 text-[14px] text-gray-600">
        {t("bookings.form.custodianHint")}
      </p>
    </FormRow>
  );
}
