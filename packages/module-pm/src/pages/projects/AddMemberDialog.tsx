import { AppButton, AppCheckboxGroup, AppDialog } from "@techraq/ui-react";
import { useState } from "react";
import { PEOPLE, PEOPLE_NAMES } from "./model";

/** Pick people to add to the project team; the ones already on the project (`taken`) are not offered. */
export function AddMemberDialog({ open, onOpenChange, taken, onAdd }: { open: boolean; onOpenChange: (open: boolean) => void; taken: string[]; onAdd: (names: string[]) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const options = PEOPLE_NAMES.filter((n) => !taken.includes(n)).map((n) => ({ value: n, label: n, description: `${PEOPLE[n]!.role} · ${PEOPLE[n]!.department}` }));

  const close = (next: boolean) => {
    if (!next) setPicked([]);
    onOpenChange(next);
  };

  return (
    <AppDialog
      open={open}
      onOpenChange={close}
      title="Add member"
      description="Pick people to add to the project team"
      footer={
        <>
          <AppButton variant="outline" onClick={() => close(false)}>
            Cancel
          </AppButton>
          <AppButton
            disabled={picked.length === 0}
            onClick={() => {
              onAdd(picked);
              close(false);
            }}
          >
            Add selected
          </AppButton>
        </>
      }
    >
      <AppCheckboxGroup label="People" hideLabel options={options} value={picked} onValueChange={setPicked} />
    </AppDialog>
  );
}
