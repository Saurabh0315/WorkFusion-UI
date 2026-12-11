import {
  AppDatePicker,
  type AppDatePickerProps,
} from "@techraq/ui-react";
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { FieldBox } from "./FieldBox";
import { fieldStyles } from "../uistyles";

type Bound = "id" | "name" | "value" | "onValueChange" | "onBlur" | "error";

export type FormDateFieldProps<T extends FieldValues> = Omit<
  AppDatePickerProps,
  Bound
> & {
  control: Control<T>;
  name: Path<T>;
};

/** A calendar date bound to a react-hook-form field. The form holds yyyy-MM-dd text, which never shifts with the time zone. */
export function FormDateField<T extends FieldValues>({
  control,
  name,
  ...props
}: FormDateFieldProps<T>) {
  const { css, ...style } = fieldStyles.date;
  return (
      <FieldBox css={css}>
        <Controller
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <AppDatePicker
              {...({
                ...style,
                ...props,
                id: field.name,
                name: field.name,
                value: field.value ?? null,
                onValueChange: field.onChange,
                onBlur: field.onBlur,
                error: fieldState.error?.message ?? null,
              } as AppDatePickerProps)}
            />
          )}
        />
      </FieldBox>
  );
}
