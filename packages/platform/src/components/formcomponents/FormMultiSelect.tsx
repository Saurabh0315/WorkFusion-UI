import {
  AppGridItem,
  AppMultiSelect,
  type AppMultiSelectProps,
} from "@techraq/ui-react";
import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import { FieldBox } from "./FieldBox";
import { fieldStyles, type FieldColumns } from "../uistyles";

type Bound = "id" | "name" | "value" | "onValueChange" | "onBlur" | "error";

export type FormMultiSelectProps<T extends FieldValues> = Omit<
  AppMultiSelectProps,
  Bound
> & {
  control: Control<T>;
  name: Path<T>;
  columns?: FieldColumns;
};

/** Pick several options from a searchable list, bound to a react-hook-form field (the form holds a list of values). */
export function FormMultiSelect<T extends FieldValues>({
  control,
  name,
  columns,
  ...props
}: FormMultiSelectProps<T>) {
  const { columns: styleColumns, css, ...style } = fieldStyles.multiSelect;
  return (
    <AppGridItem span={columns ?? styleColumns}>
      <FieldBox css={css}>
        <Controller
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <AppMultiSelect
              {...({
                ...style,
                ...props,
                id: field.name,
                name: field.name,
                value: field.value ?? [],
                onValueChange: field.onChange,
                onBlur: field.onBlur,
                error: fieldState.error?.message ?? null,
              } as AppMultiSelectProps)}
            />
          )}
        />
      </FieldBox>
    </AppGridItem>
  );
}
