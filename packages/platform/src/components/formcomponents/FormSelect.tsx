import { AppGridItem, AppSelect, type AppSelectProps } from "@techraq/ui-react";
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { FieldBox } from "./FieldBox";
import { fieldStyles, type FieldColumns } from "../uistyles";

type Bound = "id" | "name" | "value" | "onValueChange" | "onBlur" | "error";

export type FormSelectProps<T extends FieldValues> = Omit<
  AppSelectProps,
  Bound
> & {
  control: Control<T>;
  name: Path<T>;
  columns?: FieldColumns;
};

/** Pick one option from a short list (up to about 15), bound to a react-hook-form field. For a long list use an autocomplete. */
export function FormSelect<T extends FieldValues>({
  control,
  name,
  columns,
  ...props
}: FormSelectProps<T>) {
  const { columns: styleColumns, css, ...style } = fieldStyles.select;
  return (
    <AppGridItem span={columns ?? styleColumns}>
      <FieldBox css={css}>
        <Controller
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <AppSelect
              {...({
                ...style,
                ...props,
                id: field.name,
                name: field.name,
                value: field.value ?? null,
                onValueChange: field.onChange,
                onBlur: field.onBlur,
                error: fieldState.error?.message ?? null,
              } as AppSelectProps)}
            />
          )}
        />
      </FieldBox>
    </AppGridItem>
  );
}
