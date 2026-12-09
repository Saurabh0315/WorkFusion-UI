import {
  AppGridItem,
  AppNumberInput,
  type AppNumberInputProps,
} from "@techraq/ui-react";
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { FieldBox } from "./FieldBox";
import { fieldStyles, type FieldColumns } from "../uistyles";

type Bound =
  "id" | "name" | "value" | "onValueChange" | "onBlur" | "error" | "ref";

export type FormNumberFieldProps<T extends FieldValues> = Omit<
  AppNumberInputProps,
  Bound
> & {
  control: Control<T>;
  name: Path<T>;
  columns?: FieldColumns;
};

/** A number bound to a react-hook-form field; the form holds a number (or null), never text. */
export function FormNumberField<T extends FieldValues>({
  control,
  name,
  columns,
  ...props
}: FormNumberFieldProps<T>) {
  const { columns: styleColumns, css, ...style } = fieldStyles.number;
  return (
    <AppGridItem span={columns ?? styleColumns}>
      <FieldBox css={css}>
        <Controller
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <AppNumberInput
              {...({
                ...style,
                ...props,
                id: field.name,
                name: field.name,
                ref: field.ref,
                value: field.value ?? null,
                onValueChange: field.onChange,
                onBlur: field.onBlur,
                error: fieldState.error?.message ?? null,
              } as AppNumberInputProps)}
            />
          )}
        />
      </FieldBox>
    </AppGridItem>
  );
}
