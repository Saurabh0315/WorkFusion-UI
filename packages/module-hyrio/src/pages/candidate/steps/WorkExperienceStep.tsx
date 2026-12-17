import { AppGrid, AppGridItem, AppPanel, AppStack, useUiTime } from "@techraq/ui-react";
import { fieldColumns, FormDateField, FormNumberField, EditableTable, FormTextField } from "@techraq-platform/platform";
import { useEffect, useRef } from "react";
import { useFormContext, useWatch, type Control } from "react-hook-form";
import type { ProfileForm } from "../schema";
import { monthsBetween, yearsFromMonths } from "../utils";

const cell = { hideLabel: true } as const;

/** The experience of a past-job row: filled from its two dates when they change (an empty end date means still there), and editable. */
function YearsCell({ control, index }: { control: Control<ProfileForm>; index: number }) {
  const { today } = useUiTime();
  const { setValue, getValues } = useFormContext<ProfileForm>();
  const start = useWatch({ control, name: `experience.workExperiences.${index}.startDate` });
  const end = useWatch({ control, name: `experience.workExperiences.${index}.endDate` });

  // Only when a date changes while this step is open: coming back to the step must not overwrite what the user typed.
  const seen = useRef(`${start}|${end}`);
  useEffect(() => {
    const key = `${start}|${end}`;
    if (seen.current === key) return;
    seen.current = key;
    const next = start ? yearsFromMonths(monthsBetween(start, end || today())) : null;
    if (getValues(`experience.workExperiences.${index}.yearOfExperience`) !== next) setValue(`experience.workExperiences.${index}.yearOfExperience`, next);
  }, [start, end, index, today, setValue, getValues]);

  return (
    <FormNumberField control={control} name={`experience.workExperiences.${index}.yearOfExperience`} label="Exp yrs" min={0} step={0.01} hideLabel />
  );
}

/** Step 3: notice period and salary in a card, then the past jobs as a table. */
export function WorkExperienceStep({ control }: { control: Control<ProfileForm> }) {
  const { today } = useUiTime();
  const { setValue, getValues } = useFormContext<ProfileForm>();
  const rows = useWatch({ control, name: "experience.workExperiences" });

  // The total adds up the jobs below, and the current company and designation are those of the latest job.
  // Only when the jobs change while this step is open: coming back to the step keeps the values already entered.
  const seen = useRef<string | null>(null);
  useEffect(() => {
    const list = rows ?? [];
    const key = JSON.stringify(list.map((r) => [r.companyName, r.designation, r.startDate, r.yearOfExperience]));
    if (seen.current === null) {
      seen.current = key;
      return;
    }
    if (seen.current === key) return;
    seen.current = key;
    const total = list.length ? Math.round(list.reduce((sum, r) => sum + (r.yearOfExperience ?? 0), 0) * 100) / 100 : null;
    if (getValues("experience.totalExperience") !== total) setValue("experience.totalExperience", total);
    const latest = list.reduce<(typeof list)[number] | null>((best, r) => (r.startDate && (!best?.startDate || r.startDate > best.startDate) ? r : best), null);
    if (latest) {
      if (getValues("experience.currentCompany") !== latest.companyName) setValue("experience.currentCompany", latest.companyName);
      if (getValues("experience.currentDesignation") !== latest.designation) setValue("experience.currentDesignation", latest.designation);
    }
  }, [rows, setValue, getValues]);

  return (
    <AppStack gap="md">
      <AppPanel title="Notice period and salary details" subtitle="Current employment, notice and salary" headingLevel={2}>
        <AppGrid columns={12}>
          <AppGridItem span={fieldColumns.third}><FormTextField control={control} name="experience.currentCompany" inputType="text" label="Current / Last Company" placeholder="Enter Current Company" required /></AppGridItem>
          <AppGridItem span={fieldColumns.third}><FormTextField control={control} name="experience.currentDesignation" inputType="text" label="Current / Last Designation" placeholder="Enter Current Designation" required /></AppGridItem>
          <AppGridItem span={fieldColumns.third}><FormNumberField control={control} name="experience.noticePeriod" label="Notice Period (days)" min={0} step={1} required /></AppGridItem>
          <AppGridItem span={fieldColumns.third}><FormNumberField control={control} name="experience.totalExperience" label="Total Experience (Auto Calculated)" step={0.01} /></AppGridItem>
          <AppGridItem span={fieldColumns.third}><FormNumberField control={control} name="experience.currentSalary" label="Current Salary (per annum)" min={0} step={1000} required /></AppGridItem>
          <AppGridItem span={fieldColumns.third}><FormNumberField control={control} name="experience.expectedSalary" label="Expected Salary (per annum)" min={0} step={1000} required /></AppGridItem>
          <AppGridItem span={fieldColumns.third}><FormNumberField control={control} name="experience.availability" label="Availability (in days)" min={0} step={1} required /></AppGridItem>
          <AppGridItem span={fieldColumns.twoThirds}><FormTextField control={control} name="experience.summary" inputType="multiline" minRows={4} maxRows={10} maxLength={2000} label="Summary" placeholder="Enter Summary" required /></AppGridItem>
        </AppGrid>
      </AppPanel>
      <AppPanel flush title="Work Experience" subtitle="Previous employers · experience is calculated from the dates" headingLevel={2}>
      <EditableTable
        control={control}
        name="experience.workExperiences"
        addLabel="Add new work experience row"
        columns={[
          { header: "Company Name", span: 2 },
          { header: "Designation", span: 2 },
          { header: "Start date", span: 2 },
          { header: "End date", span: 2 },
          { header: "Exp yrs (Auto Calculated)", span: 1 },
          { header: "Experience Summary", span: 2 },
        ]}
        createRow={() => ({ companyName: "", designation: "", startDate: null, endDate: null, yearOfExperience: null, summary: "" })}
        renderCells={(index) => [
          <FormTextField key="company" control={control} name={`experience.workExperiences.${index}.companyName`} inputType="text" label="Company Name" placeholder="Enter Company Name" {...cell} />,
          <FormTextField key="designation" control={control} name={`experience.workExperiences.${index}.designation`} inputType="text" label="Designation" placeholder="Enter Designation" {...cell} />,
          <FormDateField key="start" control={control} name={`experience.workExperiences.${index}.startDate`} label="Start date" max={today()} {...cell} />,
          <FormDateField key="end" control={control} name={`experience.workExperiences.${index}.endDate`} label="End date" max={today()} {...cell} />,
          <YearsCell key="years" control={control} index={index} />,
          <FormTextField key="summary" control={control} name={`experience.workExperiences.${index}.summary`} inputType="multiline" minRows={3} label="Experience Summary" placeholder="Enter Experience summary" {...cell} />,
        ]}
      />
      </AppPanel>
    </AppStack>
  );
}
