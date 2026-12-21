import { AppRadioGroup, AppTextArea, type AppTextAreaProps } from "@techraq/ui-react";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";

type Bound = "id" | "name" | "value" | "onValueChange" | "onBlur" | "error";

/** Several lines of text bound to a react-hook-form field. */
export function FormTextArea<T extends FieldValues>({ control, name, ...props }: Omit<AppTextAreaProps, Bound> & { control: Control<T>; name: Path<T> }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <AppTextArea {...({ ...props, id: field.name, name: field.name, value: field.value ?? "", onValueChange: field.onChange, onBlur: field.onBlur, error: fieldState.error?.message ?? null } as AppTextAreaProps)} />
      )}
    />
  );
}

export interface PillOption {
  value: string;
  tone: "positive" | "warning" | "negative" | "neutral";
}

/** A row of pills (one choice, coloured when chosen) bound to a react-hook-form field. */
export function FormPills<T extends FieldValues>({ control, name, label, options, hideLabel, required }: { control: Control<T>; name: Path<T>; label: string; options: PillOption[]; hideLabel?: boolean; required?: boolean }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <AppRadioGroup
          name={field.name}
          label={label}
          hideLabel={hideLabel}
          required={required}
          appearance="segmented"
          size="sm"
          options={options.map((o) => ({ value: o.value, label: o.value, tone: o.tone }))}
          value={field.value ?? null}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message ?? null}
        />
      )}
    />
  );
}

export const ragPills: PillOption[] = [
  { value: "On track", tone: "positive" },
  { value: "At risk", tone: "warning" },
  { value: "Off track", tone: "negative" },
];
export const outcomePills: PillOption[] = [
  { value: "Done", tone: "positive" },
  { value: "Carried over", tone: "warning" },
  { value: "Dropped", tone: "neutral" },
];
