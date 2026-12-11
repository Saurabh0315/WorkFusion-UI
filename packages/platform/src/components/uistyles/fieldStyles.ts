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
 *   <FormTextField control={control} name="code" label="Code" width="sm" />
 */

/**
 * Your own CSS for a kind of field: theme tokens (CSS custom properties) applied to every field of
 * that kind, and only to it. Example: { "--tr-input-radius": "4px", "--tr-control-height": "2.25rem" }.
 * Use tokens (`var(--tr-...)`) for colours, not hex values. Leave empty for the theme's look.
 */
export type FieldCss = Record<`--${string}`, string>;

/**
 * How much of the form's 12-column grid a field takes, at each screen size (phone, small, large).
 * The form components do not lay themselves out: the page puts each in an `AppGridItem`,
 * `<AppGridItem span={fieldColumns.third}>`, or writes its own span such as `{ base: 12, md: 6, xl: 3 }`.
 */
export const fieldColumns = {
  /** Full row. */
  full: 12,
  /** Half a row from the small breakpoint up; a full row on phones. */
  half: { base: 12, sm: 6 },
  /** A third of a row from the large breakpoint, half on small screens, full on phones. */
  third: { base: 12, sm: 6, lg: 4 },
  /** Two thirds of a row from the large breakpoint; a full row below. */
  twoThirds: { base: 12, lg: 8 },
  /** A quarter of a row from the large breakpoint, half on small screens, full on phones. */
  quarter: { base: 12, sm: 6, lg: 3 },
} as const;

export type FieldColumns = (typeof fieldColumns)[keyof typeof fieldColumns];

// ---------------------------------------------------------------------------------------------
// One style type per field kind
// ---------------------------------------------------------------------------------------------

export interface TextFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
  /** How wide the box is inside its column: "full" | "lg" | "md" | "sm" | "xs". */
  width: FieldWidth;
  /** An "x" button that clears the text. */
  clearable: boolean;
}

export interface SelectFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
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
  width: FieldWidth;
}

export interface DateFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
  width: FieldWidth;
  /** A clear button that empties the date. */
  clearable: boolean;
}

export interface FileFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
  /** List the files that were refused (too big, wrong type) under the field. */
  showRejections: boolean;
}

export interface CheckboxFieldStyle {
  /** Your own CSS tokens for this kind of field (see FieldCss). */
  css: FieldCss;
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
  width: "full",
  clearable: false,
};

export const selectFieldStyle: SelectFieldStyle = {
  css: {},
  width: "full",
  size: "md",
  clearable: true,
  searchable: false,
};

export const multiSelectFieldStyle: MultiSelectFieldStyle = {
  css: {},
  width: "full",
  clearable: true,
  searchable: true,
  showSelectAll: false,
  displayType: "default",
};

export const numberFieldStyle: NumberFieldStyle = {
  css: {},
  width: "full",
};

export const dateFieldStyle: DateFieldStyle = {
  css: {},
  width: "full",
  clearable: true,
};

export const fileFieldStyle: FileFieldStyle = {
  css: {},
  showRejections: true,
};

export const checkboxFieldStyle: CheckboxFieldStyle = {
  css: {},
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
