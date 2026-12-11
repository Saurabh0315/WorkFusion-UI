import { AppPanel } from "@techraq/ui-react";
import { FormDateField, EditableTable, FormTextField } from "@techraq-platform/platform";
import type { Control } from "react-hook-form";
import type { ProfileForm } from "../schema";

const cell = { hideLabel: true } as const;

/** Step 4: professional certifications as a table (all optional). */
export function CertificationsStep({ control }: { control: Control<ProfileForm> }) {
  return (
    <AppPanel flush title="Professional Certifications" subtitle="Trainings and certificates" headingLevel={2}>
    <EditableTable
      control={control}
      name="certifications"
      addLabel="Add new certification row"
      columns={[
        { header: "Name of Training/Certification", span: 4 },
        { header: "Name of Institute", span: 3 },
        { header: "Certificate Issued Date", span: 2 },
        { header: "Expiration Date", span: 2 },
      ]}
      createRow={() => ({ nameOfCertification: "", nameOfInstitute: "", examDate: null, issueDate: null, expirationDate: null })}
      renderCells={(index) => [
        <FormTextField key="name" control={control} name={`certifications.${index}.nameOfCertification`} inputType="text" label="Name of Training/Certification" placeholder="Enter Name of Training/Certification" {...cell} />,
        <FormTextField key="institute" control={control} name={`certifications.${index}.nameOfInstitute`} inputType="text" label="Name of Institute" placeholder="Enter Name of Institute" {...cell} />,
        <FormDateField key="issue" control={control} name={`certifications.${index}.issueDate`} label="Certificate Issued Date" {...cell} />,
        <FormDateField key="expiry" control={control} name={`certifications.${index}.expirationDate`} label="Expiration Date" {...cell} />,
      ]}
    />
    </AppPanel>
  );
}
