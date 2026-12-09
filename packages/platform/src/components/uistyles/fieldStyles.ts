import type { FieldWidth } from "@techraq/ui-react";

/**
 * The look of every kind of form field, one block per field. Edit the block of the field you want
 * to change; every FormTextField / FormSelect / ... in the app follows it. Put your own CSS in a
 * block's `css`, for example textFieldStyle.css = { "--tr-input-radius": "4px" }.
 *
 * @techraq/ui-react controls take no `className` or `style`: colours, borders, radius, height and
 * fonts come from the theme tokens (apps/shell/src/theme.ts, apps/shell/src/index.css). What can be
 * set per field kind are the props below. A single field can still override any of them:
 *
 *   <FormTextField control={control} name="code" label="Code" width="sm" columns={fieldColumns.third} />
 */

/**
 * Your own CSS for a kind of field: theme tokens (CSS custom properties) applied to every field of
 * that kind, and only to it. Example: { "--tr-input-radius": "4px", "--tr-control-height": "2.25rem" }.
 * Use tokens (`var(--tr-...)`) for colours, not hex values. Leave empty for the theme's look.
 */
export type FieldCss = Record<`--${string}`, string>;

/** How many of the form's 12 grid columns a field takes. */
export const fieldColumns = {
  /** Full row. */
  full: 12,
  /** Half a row: two fields side by side (full width on phones). */
  half: 6,
  /** A third of a row. */
  third: 4,
  /** A quarter of a row. */
  quarter: 3,
} as const;

export type FieldColumns = (typeof fieldColumns)[keyof typeof fieldColumns];

// ---------------------------------------------------------------------------------------------
// One style type per field kind
// ---------------------------------------------------------------------------------------------

export interface TextFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
  /** Grid columns of the field (1 to 12). */
  columns: FieldColumns;
  /** How wide the box is inside its column: "full" | "lg" | "md" | "sm" | "xs". */
  width: FieldWidth;
  /** An "x" button that clears the text. */
  clearable: boolean;
}

export interface SelectFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
  columns: FieldColumns;
  width: FieldWidth;
  /** "md" is the normal control height; "sm" is compact. */
  size: "md" | "sm";
  /** Lets the person clear the chosen option. */
  clearable: boolean;
  /** Type to filter the list. */
  searchable: boolean;
}

export interface MultiSelectFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
  columns: FieldColumns;
  width: FieldWidth;
  /** A clear button that empties the selection. */
  clearable: boolean;
  /** A search box over the list. */
  searchable: boolean;
  /** Adds a "Select all" entry. */
  showSelectAll: boolean;
  /** How the closed box shows the choice: names as tags, "3 selected", or comma-separated. */
  displayType: "default" | "selected-count" | "with-comma";
}

export interface NumberFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
  columns: FieldColumns;
  width: FieldWidth;
}

export interface DateFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
  columns: FieldColumns;
  width: FieldWidth;
  /** A clear button that empties the date. */
  clearable: boolean;
}

export interface FileFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
  columns: FieldColumns;
  /** List the files that were refused (too big, wrong type) under the field. */
  showRejections: boolean;
}

export interface CheckboxFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
  columns: FieldColumns;
  width: FieldWidth;
}

export interface FieldStyles {
  text: TextFieldStyle;
  select: SelectFieldStyle;
  multiSelect: MultiSelectFieldStyle;
  number: NumberFieldStyle;
  date: DateFieldStyle;
  file: FileFieldStyle;
  checkbox: CheckboxFieldStyle;
}

// ---------------------------------------------------------------------------------------------
// The styles: edit a block to restyle that kind of field everywhere
// ---------------------------------------------------------------------------------------------

export const textFieldStyle: TextFieldStyle = {
  css: {},
  columns: fieldColumns.half,
  width: "full",
  clearable: false,
};

export const selectFieldStyle: SelectFieldStyle = {
  css: {},
  columns: fieldColumns.half,
  width: "full",
  size: "md",
  clearable: true,
  searchable: false,
};

export const multiSelectFieldStyle: MultiSelectFieldStyle = {
  css: {},
  columns: fieldColumns.half,
  width: "full",
  clearable: true,
  searchable: true,
  showSelectAll: false,
  displayType: "default",
};

export const numberFieldStyle: NumberFieldStyle = {
  css: {},
  columns: fieldColumns.half,
  width: "full",
};

export const dateFieldStyle: DateFieldStyle = {
  css: {},
  columns: fieldColumns.half,
  width: "full",
  clearable: true,
};

export const fileFieldStyle: FileFieldStyle = {
  css: {},
  columns: fieldColumns.half,
  showRejections: true,
};

export const checkboxFieldStyle: CheckboxFieldStyle = {
  css: {},
  columns: fieldColumns.full,
  width: "full",
};

/** All of them, as the form components read them. */
export const fieldStyles: FieldStyles = {
  text: textFieldStyle,
  select: selectFieldStyle,
  multiSelect: multiSelectFieldStyle,
  number: numberFieldStyle,
  date: dateFieldStyle,
  file: fileFieldStyle,
  checkbox: checkboxFieldStyle,
};
