import { AppCheckbox, AppGridItem, type AppCheckboxProps } from "@techraq/ui-react";
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form";
import { fieldStyles, type FieldColumns } from "../uistyles";
import { FieldBox } from "./FieldBox";

type Bound = "id" | "name" | "checked" | "defaultChecked" | "onCheckedChange" | "onBlur" | "error";

export type FormCheckboxProps<T extends FieldValues> = Omit<AppCheckboxProps, Bound> & {
  /** `control` from react-hook-form's `useForm`. */
  control: Control<T>;
  name: Path<T>;
  /** Columns of the form's 12-column AppGrid (default: a full row). */
  columns?: FieldColumns;
};

/** A yes/no checkbox bound to a react-hook-form field (the form holds a boolean). */
export function FormCheckbox<T extends FieldValues>({ control, name, columns, ...props }: FormCheckboxProps<T>) {
  const { columns: styleColumns, css, ...style } = fieldStyles.checkbox;
  return (
    <AppGridItem span={columns ?? styleColumns}>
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
    </AppGridItem>
  );
}
