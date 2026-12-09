import {
  AppFileInput,
  AppGridItem,
  type AppFileInputProps,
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
  "id" | "name" | "value" | "onValueChange" | "onBlur" | "error" | "multiple";

export type FormFileUploadProps<T extends FieldValues> = Omit<
  AppFileInputProps,
  Bound
> & {
  control: Control<T>;
  name: Path<T>;
  /** Several files: the form then holds a list of file items instead of one (or null). */
  multiple?: boolean;
  columns?: FieldColumns;
};

/** Choose one file (or several) for a FormData upload, bound to a react-hook-form field. Limit it with `accept`, `maxSize` (bytes) and `maxFiles`. */
export function FormFileUpload<T extends FieldValues>({
  control,
  name,
  multiple = false,
  columns,
  ...props
}: FormFileUploadProps<T>) {
  const { columns: styleColumns, css, ...style } = fieldStyles.file;
  return (
    <AppGridItem span={columns ?? styleColumns}>
      <FieldBox css={css}>
        <Controller
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <AppFileInput
              {...({
                ...style,
                ...props,
                id: field.name,
                name: field.name,
                multiple,
                value: field.value ?? (multiple ? [] : null),
                onValueChange: field.onChange,
                onBlur: field.onBlur,
                error: fieldState.error?.message ?? null,
              } as AppFileInputProps)}
            />
          )}
        />
      </FieldBox>
    </AppGridItem>
  );
}
