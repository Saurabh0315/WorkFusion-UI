import { AppCheckbox, type AppCheckboxProps } from "@techraq/ui-react";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { fieldStyles } from "../uistyles";
import { FieldBox } from "./FieldBox";

type Bound = "id" | "name" | "checked" | "defaultChecked" | "onCheckedChange" | "onBlur" | "error";

export type FormCheckboxProps<T extends FieldValues> = Omit<AppCheckboxProps, Bound> & {
  /** `control` from react-hook-form's `useForm`. */
  control: Control<T>;
  name: Path<T>;
};

/** A yes/no checkbox bound to a react-hook-form field (the form holds a boolean). */
export function FormCheckbox<T extends FieldValues>({ control, name, ...props }: FormCheckboxProps<T>) {
  const { css, ...style } = fieldStyles.checkbox;
  return (
      <FieldBox css={css}>
        <Controller
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <AppCheckbox
              {...({
                ...style,
                ...props,
                id: field.name,
                name: field.name,
                checked: Boolean(field.value),
                onCheckedChange: field.onChange,
                onBlur: field.onBlur,
                error: fieldState.error?.message ?? null,
              } as AppCheckboxProps)}
            />
          )}
        />
      </FieldBox>
  );
}
