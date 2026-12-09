import {
  AppGridItem,
  AppTextBox,
  type AppTextBoxProps,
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
  | "id"
  | "name"
  | "value"
  | "onChange"
  | "onValueChange"
  | "onBlur"
  | "error"
  | "ref";

export type FormTextFieldProps<T extends FieldValues> = Omit<
  AppTextBoxProps,
  Bound
> & {
  /** `control` from react-hook-form's `useForm`. */
  control: Control<T>;
  name: Path<T>;
  /** Columns of the form's 12-column AppGrid (default: half a row). */
  columns?: FieldColumns;
};

/** A one-line text, email, password or search box bound to a react-hook-form field. */
export function FormTextField<T extends FieldValues>({
  control,
  name,
  columns,
  ...props
}: FormTextFieldProps<T>) {
  const { columns: styleColumns, css, ...style } = fieldStyles.text;
  return (
    <AppGridItem span={columns ?? styleColumns}>
      <FieldBox css={css}>
        <Controller
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <AppTextBox
              {...({
                ...style,
                ...props,
                id: field.name,
                name: field.name,
                ref: field.ref,
                value: field.value ?? "",
                onValueChange: field.onChange,
                onBlur: field.onBlur,
                error: fieldState.error?.message ?? null,
              } as AppTextBoxProps)}
            />
          )}
        />
      </FieldBox>
    </AppGridItem>
  );
}
