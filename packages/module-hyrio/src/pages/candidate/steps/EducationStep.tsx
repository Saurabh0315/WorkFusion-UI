import { AppPanel, useUiTime } from "@techraq/ui-react";
import { FormNumberField, FormSelect, EditableTable, FormTextField } from "@techraq-platform/platform";
import { useEffect, useRef } from "react";
import { useFormContext, useWatch, type Control } from "react-hook-form";
import { COMMON } from "../options";
import { useCommonOptions } from "../useCommonOptions";
import type { ProfileForm } from "../schema";

const cell = { hideLabel: true } as const;

/** Step 2: education as a table, one line per qualification, with an add button below. */
export function EducationStep({ control }: { control: Control<ProfileForm> }) {
  const { today } = useUiTime();
  const educationLevels = useCommonOptions(COMMON.educationLevel, 0, true).options;
  return (
    <AppPanel flush title="Education" subtitle="Add each qualification as a row" headingLevel={2}>
    <EditableTable
      control={control}
      name="educations"
      addLabel="Add new education row"
      columns={[
        { header: "Education Level", required: true, span: 2 },
        { header: "Qualification", required: true, span: 2 },
        { header: "Specialization", span: 2 },
        { header: "Name of College/University", required: true, span: 2 },
        { header: "Year of Completion", required: true, span: 2 },
        { header: "Percentage", span: 1 },
      ]}
      createRow={() => ({ educationLevel: null, degreeId: null, specialization: "", nameOfInstitute: "", yearOfPassing: null, grade: "" })}
      renderCells={(index) => [
        <FormSelect key="level" control={control} name={`educations.${index}.educationLevel`} label="Education Level" options={educationLevels} placeholder="Select Education Level" required {...cell} />,
        <DegreeCell key="degree" control={control} index={index} levels={educationLevels} />,
        <FormTextField key="spec" control={control} name={`educations.${index}.specialization`} inputType="text" label="Specialization" placeholder="Enter Specialization" {...cell} />,
        <FormTextField key="inst" control={control} name={`educations.${index}.nameOfInstitute`} inputType="text" label="Name of College/University" placeholder="Enter College/University" required {...cell} />,
        <FormNumberField key="year" control={control} name={`educations.${index}.yearOfPassing`} label="Year of Completion" min={1950} max={Number(today().slice(0, 4))} step={1} required {...cell} />,
        <FormTextField key="grade" control={control} name={`educations.${index}.grade`} inputType="text" inputMode="decimal" label="Percentage" placeholder="Enter %" {...cell} />,
      ]}
    />
    </AppPanel>
  );
}

/** The qualifications of the education level chosen in the same row: that level's id is sent as the `parentId` of the list. */
function DegreeCell({ control, index, levels }: { control: Control<ProfileForm>; index: number; levels: { id: number; value: string }[] }) {
  const { setValue } = useFormContext<ProfileForm>();
  const level = useWatch({ control, name: `educations.${index}.educationLevel` });
  const parentId = levels.find((l) => l.value === level)?.id ?? 0;
  const { options } = useCommonOptions(COMMON.qualification, parentId);

  // Choosing another level clears the qualification, which belonged to the old one.
  const previous = useRef(level);
  useEffect(() => {
    if (previous.current !== level) {
      previous.current = level;
      setValue(`educations.${index}.degreeId`, null);
    }
  }, [level, index, setValue]);

  return <FormSelect control={control} name={`educations.${index}.degreeId`} label="Qualification" options={options} placeholder="Select Qualification" required {...cell} />;
}
