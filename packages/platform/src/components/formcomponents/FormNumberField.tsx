import {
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
import { fieldStyles } from "../uistyles";

type Bound =
  "id" | "name" | "value" | "onValueChange" | "onBlur" | "error" | "ref";

export type FormNumberFieldProps<T extends FieldValues> = Omit<
  AppNumberInputProps,
  Bound
> & {
  control: Control<T>;
  name: Path<T>;
};

/** A number bound to a react-hook-form field; the form holds a number (or null), never text. */
export function FormNumberField<T extends FieldValues>({
  control,
  name,
  ...props
}: FormNumberFieldProps<T>) {
  const { css, ...style } = fieldStyles.number;
  return (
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
  );
}
