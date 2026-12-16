import { AppButton, AppPanel, AppStack } from "@techraq/ui-react";
import { FormNumberField, FormSelect, EditableTable, FormTextField } from "@techraq-platform/platform";
import { useState } from "react";
import type { Control } from "react-hook-form";
import { NotifySkillDialog } from "./NotifySkillDialog";
import { COMMON } from "../options";
import { useCommonOptions } from "../useCommonOptions";
import type { ProfileForm } from "../schema";

const cell = { hideLabel: true } as const;

type SkillGroup = "primarySkills" | "secondarySkills" | "tertiarySkills";

function SkillTable({ control, name, primary }: { control: Control<ProfileForm>; name: SkillGroup; primary: boolean }) {
  const skills = useCommonOptions(COMMON.skill).options;
  const proficiencyLevels = useCommonOptions(COMMON.proficiency).options;
  return (
    <EditableTable
      control={control}
      name={name}
      addLabel="Add new skill row"
      columns={[
        { header: "Skill", required: primary, span: 3 },
        { header: "Proficiency Level", span: 3 },
        { header: "Relevant Experience", required: primary, span: 3 },
        { header: "Certificate", span: 2 },
      ]}
      createRow={() => ({ skillId: null, proficiencyLevelId: null, relevantExperience: null, certificateName: "" })}
      renderCells={(index) => [
        <FormSelect key="skill" control={control} name={`${name}.${index}.skillId`} label="Skills" options={skills} placeholder="Select Skills" searchable required={primary} {...cell} />,
        <FormSelect key="level" control={control} name={`${name}.${index}.proficiencyLevelId`} label="Choose Proficiency Level" options={proficiencyLevels} placeholder="Select Proficiency Level" {...cell} />,
        <FormNumberField key="exp" control={control} name={`${name}.${index}.relevantExperience`} label="Relevant Experience" min={0} step={0.5} required={primary} {...cell} />,
        <FormTextField key="cert" control={control} name={`${name}.${index}.certificateName`} inputType="text" label="Certificate" placeholder="Enter Certificate" {...cell} />,
      ]}
    />
  );
}

/** Step 5: one bordered card titled "Skills" with the skills table. */
export function SkillsStep({ control }: { control: Control<ProfileForm> }) {
  const [notifyOpen, setNotifyOpen] = useState(false);
  return (
    <AppPanel flush title="Skills" subtitle="Skills with proficiency and relevant experience" headingLevel={2}>
      <AppStack gap="md">
        <SkillTable control={control} name="primarySkills" primary />
        <AppStack direction="row" justify="start">
          <AppButton variant="ghost" onClick={() => setNotifyOpen(true)}>
            Notify new skill to admin.
          </AppButton>
        </AppStack>
      </AppStack>
      <NotifySkillDialog open={notifyOpen} onOpenChange={setNotifyOpen} />
    </AppPanel>
  );
}
