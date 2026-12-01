# Forms

`useAppForm` + `AppForm` (from `@techraq/ui-react/forms` or `/form`) wrap react-hook-form and
zod: the form holds plain values, controls bind with one spread, and a failed save puts the
server's messages on the fields. zod checks are a convenience; the server is the gate.

Under a strict CSP, call `z.config({ jitless: true })` before the first schema (zod 4 otherwise
probes `new Function("")`, which a `script-src` without `'unsafe-eval'` reports as a violation);
`setup.md` has the detail.

## A form

```tsx
import { z } from "zod";
import { AppForm, AppFormField, AppFormSection, useAppForm } from "@techraq/ui-react/forms";
import { AppSelect, AppSwitch, AppTextBox, AppDatePicker } from "@techraq/ui-react/inputs";

const schema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name: at least 2 characters.")
    .max(50, "Display name: at most 50 characters."),
  email: z.email("Email: enter an address like name@example.com."),
  timeZone: z.string().nullable(),
  weeklyDigest: z.boolean(),
  birthDate: z.string().nullable(), // a calendar date, yyyy-MM-dd
});
type Values = z.infer<typeof schema>;

function ProfileForm({
  profile,
  onReload,
}: {
  profile: Values & { version: string };
  onReload: () => void;
}) {
  const form = useAppForm<Values>({
    id: "profile", // field ids are profile_displayName, ...
    schema,
    defaultValues: profile,
    onSubmit: async (values) => {
      await api.put("/api/me", { ...values, version: profile.version }); // must throw the problem on failure
      toast.success("Profile saved");
    },
  });

  return (
    <AppForm
      form={form}
      title="Profile"
      submitLabel="Save profile"
      guardUnsavedChanges
      onReload={onReload}
    >
      <AppFormSection id="profile-about" title="About you">
        <AppFormField size={6}>
          <AppTextBox
            {...form.field.text("displayName")}
            inputType="text"
            label="Display name"
            required
          />
        </AppFormField>
        <AppFormField size={6}>
          <AppTextBox
            {...form.field.text("email")}
            inputType="email"
            label="Email"
            autoComplete="email"
            required
          />
        </AppFormField>
        <AppFormField size={6}>
          <AppSelect
            {...form.field.select("timeZone")}
            label="Time zone"
            options={ZONE_OPTIONS}
            searchable
          />
        </AppFormField>
        <AppFormField size={6}>
          <AppDatePicker {...form.field.date("birthDate")} label="Date of birth" />
        </AppFormField>
        <AppFormField size={12}>
          <AppSwitch {...form.field.checkbox("weeklyDigest")} label="Weekly digest" />
        </AppFormField>
      </AppFormSection>
    </AppForm>
  );
}
```

- **Bind every control with `form.field.<kind>(path)`**: it spreads `id`, `name`, `value` (or
  `checked`), `error`, `readOnly` and the change handler. You add `label` (and `inputType` on
  `AppTextBox`). Kinds: `text` (AppTextBox), `textArea`, `number` (AppNumberInput), `select`,
  `multiSelect`, `checkboxGroup` (AppCheckboxGroup: `string[]`), `listbox` (AppListbox: a
  value, or `listbox(path, { multiple: true })` for `string[]`, which also spreads `multiple`),
  `transferList` (AppTransferList: `string[]`, its error under the chosen list), `autocomplete`,
  `date` (yyyy-MM-dd), `dateTime` (UTC ISO), `dateRange`,
  `checkbox` (AppCheckbox and AppSwitch), `choice` (AppRadioGroup, AppSegmentedChoice), `rating`,
  `time`, `tags`, `masked`, `currency`, `otp`, `range`, `color` (AppColorPicker), `swatch`
  (AppSwatchPicker), `file` (AppFileInput: a file item or null), `files` (AppFileUpload or
  AppFileInput `multiple`: `AppFileItem[]`), `dropZone` (AppFileDropZone: `AppDroppedFile[]`),
  `calendar` (an inline AppCalendar: yyyy-MM-dd or null; `calendar(path, { mode: "range" })` for
  `{ from, to }`, which also spreads `mode`), `treeView` (AppTreeView: the checked ids,
  `string[]`; it spreads `selectionMode: "multiple"`, and the error as `fieldError`, since the
  tree's `error` is its load error). Never wire `value` / `onChange` by hand.
- **AppCalendar and AppTreeView as fields** draw no label by default (the label only names the
  grid or tree): pass `hideLabel={false}` to show it with the required mark, plus `helperText`
  and `required`. The error and hint become the control's description; focus-first-error lands
  on the calendar's focusable day or the tree. `readOnly` (and a form's view mode) keeps them
  focusable and browsable but unchangeable. A permission tree: `cascade` (with
  `selectionMode="multiple"`, which the binder sets) checks a parent's enabled descendants and
  shows a partly checked parent as `aria-checked="mixed"`; the value holds the checked leaf ids
  only (store leaves; derive areas).
- `AppForm` draws the title, the error summary, the conflict banner and the Save button
  (`submitLabel`; `cancel={{ label, onClick }}` adds Cancel; `hideActions` when Save lives in a
  dialog footer). `layout="horizontal"` (default) is a 12-column grid where `AppFormField size` is
  the columns (full width on phones); `layout="vertical"` stacks.
- `useAppForm` also returns `isDirty`, `isSubmitting`, `values`, `setFieldValue`, `errorOf`,
  `submit`. `readOnly: true` renders every bound control as label and value text (view mode);
  `disabled: true` disables every bound control and Save, and `submit()` does nothing.
- `submit()` ignores a call while one is in flight (a double click saves once); `isSubmitting`
  is true until it settles.
- `values` (a memoised object) loads new values without remounting: each new identity resets the
  form to it (unsaved edits and errors go).
- **After a save** the form holds the submitted values as its new baseline (clean). For an "Add
  another" form (add a holiday, then the next) pass `resetOnSuccess: "defaults"` (DynamicForm:
  `resetOnSuccess="defaults"`): each save empties the row back to `defaultValues`. Or call
  `form.reset(...)` inside `onSubmit`: a reset there stands (the library no longer puts the
  submitted values back over it). Use `form.reset`, not `form.form.reset`. `resetOnSuccess:
false` leaves the form dirty for the app to reset itself.
- **Async checks** (is this name taken?): `asyncValidators: { username: async (value, { signal,
values }) => (taken ? "That name is taken." : null) }`, debounced by `asyncDebounce` (400 ms),
  never run on an empty value, re-run and awaited on submit; a rejected check counts as passed.
  Wrap the field in `<AppFormField name="username">` so it is `aria-busy` with a "Checking…"
  status while the check runs (in the control's `aria-describedby`; a message the check returns
  is announced when it ends); `form.isValidating(path)` says the same. For checks that come and
  go with the values (a conditional field, each row of a field array) pass a function:
  `asyncValidators: (values) => (values.team ? {} : { username: check })`.
- Message text says the field and the fix ("Email: enter an address like …"); it is the app's own
  text, so it goes through the app's i18n if the app has one.

## Server errors (problem details)

When `onSubmit` **rejects** with an object that has a numeric `status` (RFC 9457 /
ValidationProblemDetails: `status`, `title`, `detail`, `code`, `correlationId`, `errors`):

- **400 with `errors`**: each message lands on its field. Keys match case-insensitively and in
  ASP.NET shapes (`DisplayName`, `$.displayName`, `Items[0].Name` → `items.0.name`); unknown keys go
  to the error summary above the form; focus moves to the first field in error.
- **409 with `code: "stale"`**: a conflict banner with "Reload latest", which calls `onReload`
  (pass it: refetch the record and return the new values, or pass them as `values`; the form resets
  to them and the banner closes).
- **Anything else** (401, 403, 500, network): the summary shows the problem's `title` and `detail`.

So the API client must reject with the problem body, not a bare `Error("Request failed")`:

```ts
async function put(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw Object.assign(new Error(problem.title ?? response.statusText), {
      status: response.status,
      ...problem,
    });
  }
  return response.json();
}
```

If the app already has a client whose error class nests the body (`new ApiError(status,
problem)`), keep it and copy the problem's fields onto the error in its constructor
(`Object.assign(this, { title, detail, errors, code, correlationId: problem.traceId })`) rather
than wrapping each call. (axios: rethrow `{ status: error.response.status, ...error.response.data
}`.) Do not catch the
error inside `onSubmit` and show your own toast: that hides it from the form. Forms not built on
`useAppForm` can split an error themselves with `splitServerError(error, fieldNames)` →
`{ fields, other }`, and `asProblem`, `isStaleConflict`, `problemMessage`, `mapServerErrors`
(all from `@techraq/ui-react/forms`).

## Unsaved changes

`guardUnsavedChanges` on `AppForm` (and `AppDialogForm`, `AppWizard`, `DynamicForm`) asks before
an in-app navigation (through the `useNavigationBlocker` service, `setup.md`) and before a page
unload. For a custom screen: `useUnsavedChangesGuard(when)` and `<UnsavedChangesDialog
blocker={…} />`; for a drawer or panel that closes without navigating, build the blocker from
local state (`screens.md`, "Edit a record in a drawer").

- **One prompt per page.** Several guards dirty at once (a comment and a revision form) ask once
  per attempt: the first dirty guard holds the navigation and the page unload, the others stay
  free. Discard leaves (every form's changes go), Stay keeps them all. No coordination needed.
- **Closing a dialog or drawer.** `confirmClose` (no function needed) sees a plain `<form>` bound
  to `useAppForm`, even when `useAppForm` is called in the component that renders the dialog: it
  asks while a form whose bound fields are inside is dirty and not saving. Pass a function only
  for state the form does not hold (a chosen file, a search box): `confirmClose={() => file !==
null}`, which is OR-ed with the forms inside.
- **A save outside `onSubmit`.** Only a successful `onSubmit` rebaselines the form. A second save
  path (a "Save as draft" button next to a wizard, an autosave) must call `form.reset(values)` with
  the values it saved, or the form stays dirty and the guard still asks before leaving.
- **Blur.** Every binder that binds a control with `onBlur` passes it (text and number fields,
  select, autocomplete, choice, multiSelect, the date, time, tag, rating, range, colour and swatch
  pickers), so `getFieldState(path).isTouched` and `validateOn: "blur"` work for all of them.

## Variants

- **In a dialog**: `AppDialogForm form={form} open onOpenChange title submitLabel` (from
  `@techraq/ui-react/dialog-form`): Save is busy and the dialog cannot close while `onSubmit` runs,
  server errors land on fields, a successful save closes it, closing with changes asks first.
- **Repeated groups**: `<AppFieldArray {...form.fieldArray("contacts")} label="Contacts"
itemLabel="Contact" newItem={() => ({ name: "" })} renderRow={(row) => <AppTextBox
{...form.field.text(`contacts.${row.index}.name`)} inputType="text" label="Name" />} />`
  (`min`, `max`, `removeMode`).
- **Steps**: `AppWizard form={form} steps={[{ id, title, fields: ["email"], render: (form) => … }]}`
  validates each step's `fields` before Next.
- **From configuration**: `DynamicForm` (`@techraq/ui-react/dynamic-form`) with `id`,
  `defaultValues`, `fields: { label, name, type: FieldType.TextBox, size: 6, required?, options?,
requiredWhen? }[]`, `sections`, `schema`, `onSubmit`. Use it for config-driven CRUD forms;
  hand-written screens read better with `AppForm`. Save shows by default when `onSubmit` is
  given (`showActions={false}` when a dialog footer submits). A `FieldType.Custom` field binds
  its own control with `render: ({ value, onChange, onBlur, error, id, name, required, disabled,
readOnly }) => …`. A disabled field is not validated (as in HTML) but still submitted. A TextBox
  with `inputType: "number"` submits a number (null when empty). `values` and `disabled` work as
  on `useAppForm`. Save refuses the limits the fields show, with the fields' own messages: a
  Number's or number TextBox's `min` / `max`, a TextBox's, TextArea's or Password's `maxLength`,
  and a masked currency's `maskedInputProps.min` / `max`. A field's id is its name, and its help,
  error and label elements take `-help`, `-error` and `-label`: do not name one field `<other>-help`
  next to a field `<other>` (development builds warn once).
- **DynamicForm field rules**: a field's `validate: (value, { values, path, row }) => message |
null` runs with its other rules; `asyncValidate: async (value, { values, path, row, signal }) =>
message | null` is the server check (debounced by the form's `asyncDebounce`, 400 ms; aborted
  and dropped when the field changes again; awaited by Save; skipped for an empty value, a hidden
  or disabled field, or a value the other rules refuse; a rejection counts as passed). A field
  list stored as JSON keeps its rules apart: `validators={{ sku: { validate, asyncValidate },
"contacts.email": { asyncValidate } }}` (by name; a repeating group's row field by "<group>.<field>").
  Numbers reach the rules as numbers; the messages land on the field and in the error summary.
- **Questionnaires from a JSON definition**: `parseFormDefinition` + `AppFormRenderer`
  (`@techraq/ui-react/form-renderer`, `/form-schema`).

## File fields

`AppFileInput` (one file, or `multiple`) and `AppFileUpload` (a list with remove buttons) take the
same value and the same `accept`, `maxSize`, `maxFiles` and `onReject` (only `AppFileUpload` has
`width`; give `AppFileInput` its width through the `AppFormField` size or its layout parent). The value is: a `File`, or a file already on the server as
`{ id, name, size, url }` (shown with a download link). Both enforce `accept`, `maxSize` and
`maxFiles`; refused files go to `onReject` (`{ name, reason, message }[]`, reason `"type"`,
`"size"` or `"count"`).

```tsx
const [files, setFiles] = useState<AppFileItem[]>(record.attachments); // [{ id, name, size, url }]

<AppFileUpload
  name="attachments"
  label="Attachments"
  accept={["application/pdf", "image/*"]}
  maxSize={10 * 1024 * 1024}
  maxFiles={5}
  value={files}
  onValueChange={setFiles}
  onReject={(rejections) => toast.error(rejections[0].message)}
/>;
```

- **Existing files** go in `value` / `defaultValue`. They are never re-submitted: send the ids to
  keep, and the new files as `File`s. `diffFileItems(initial, current)` gives
  `{ added, kept, removed }` (a replaced single file is one removed and one added):

```tsx
const { added, kept, removed } = diffFileItems(record.attachments, files);
const form = new FormData();
for (const f of added) form.append("attachments", f as File);
for (const f of kept) form.append("keepFileIds", (f as AppExistingFile).id!);
await api.post("/api/records", form);
```

- In a native `<form>` the `File`s post under `name`, and `keepName="keepFileIds"` (all three file
  components) adds one hidden input per listed server file with an `id` (also when `readOnly`, so
  a view-only post deletes nothing; not when `disabled`).

### AppFileDropZone uploads

`onUpload(file, { onProgress, signal })` uploads each file as it is added. Resolve with the
server's `{ id, url, name }`: the entry gets `serverId`, a download link and the stored name, so
no side map from `File` to attachment id. Reject with
`new FileUploadError("Quota exceeded.", { retryable: false })` (or the API client's
ProblemDetails) to show and announce that message with the file (`entry.error`); the
`retryable: false` option hides Retry. Any other rejection shows "Upload failed"
(a "Failed to fetch" is not for users). `maxConcurrentUploads={3}` queues a large drop ("Waiting to
upload"). `keepName` posts the kept and uploaded `serverId`s.

Hold Save until uploads end: `uploadsSettled(files)` in the schema (your words), or
`onUploadsSettledChange` for a flag of your own:

```tsx
const schema = z.object({
  attachments: z
    .array(z.custom<AppDroppedFile>())
    .refine(uploadsSettled, "Wait for the uploads to finish.")
    .refine(
      (files) => !files.some((f) => f.status === "error"),
      "Remove or retry the failed files.",
    ),
});
// <AppFileDropZone {...form.field.dropZone("attachments")} label="Attachments" onUpload={upload} />
// on submit: values.attachments.map((f) => f.serverId)
```

- **Reset after submit**: controlled `value={[]}` (`null` for a single `AppFileInput`).
- **Single file**: `AppFileInput value={file} onValueChange={setFile}` with `file: File | null`.
- **View page**: `readOnly` lists the files as download links.
- **Small files as base64**: `AppFileUpload readAs="dataUrl"` gives items with a `data:` URL in
  `url` (a third bigger than the file, held in memory; small files only).
- `FileUpload`, `allowedTypes`, `maxFileSize` and `onError` are deprecated: use `AppFileUpload`,
  `accept`, `maxSize` and `onReject`.

## Choice controls outside a form library

AppSelect, AppRadioGroup, AppSegmentedChoice, AppCheckboxGroup, AppMultiSelect, AppAutocomplete,
AppListbox, AppTransferList, AppTreeView and AppTagInput follow one convention (decision 0027):

- **Controlled** when the `value` prop is passed at all, even as `undefined` (empty); leave it out,
  optionally with `defaultValue`, and the control keeps its own value. A wrapper that wants the
  uncontrolled mode must not forward `value={undefined}`. From 0.4.0 the same key rule holds for
  AppSlider, AppRangeSlider, AppCalendar, AppColorPicker, AppSwatchPicker, AppToggleGroup and
  AppSearchInput too (decision 0030, DATE-11).
- **`onValueChange(value, detail)`**: `detail.option` for a single choice (null when cleared),
  `detail.options` for a multiple choice, so the label needs no second lookup. On AppAutocomplete
  read `detail?.option` (the option's own fields on `detail` are deprecated).
- **`name` is optional**, and every control submits natively through hidden inputs: a plain
  `<form>` and `new FormData(form)` see the value under `name` ("" when empty), a multiple choice
  as repeated entries (`formData.getAll(name)`), nothing for a disabled control; AppTagInput
  submits the tags, not the text being typed. From 0.5.0 a control without `name` submits nothing
  (decision 0030, CHOICE-03): give `name` to every control a native form must receive. View mode (`readOnly`) still submits, AppOtpInput included; a password never.
- **AppTreeView** as a picker: `onValueChange(ids, { nodes })`, `name` posts the selected ids.
- **AppTransferList** is a full field: `label` shows above both lists (`hideLabel`), `helperText`,
  `required` (stops a plain submit while nothing is chosen) and `error` (shown under the chosen
  list, which is `aria-invalid`).
- **Selection limits**: `minSelected` / `maxSelected` on AppMultiSelect, AppCheckboxGroup,
  AppListbox (`multiple`) and AppTransferList ("pick up to 3 reviewers"). At `maxSelected` the
  options not chosen are disabled and the count ("2 of 3 selected") is described and announced;
  a value outside the limits is kept and flagged (`aria-invalid`, "Select up to 3 options."),
  fewer than `minSelected` once focus leaves after a change (empty is left to `required`), and a
  plain `<form>` submit stops on it. With AppForm put the same limits in the schema; its message
  wins through `error`:

  ```tsx
  const schema = z.object({ reviewers: z.array(z.string()).min(1).max(3, "Pick up to 3.") });
  <AppMultiSelect
    {...form.field.multiSelect("reviewers")}
    label="Reviewers"
    options={people}
    minSelected={1}
    maxSelected={3}
  />;
  ```

- **Long lists**: `virtualize` on AppAutocomplete, AppMultiSelect, AppListbox and AppTransferList
  draws only the options in view (`aria-setsize` / `aria-posinset`; the keyboard's option is
  always drawn). Use it from a few hundred options; options must be one line (36 px).

Limits (decision 0027): AppNumberInput, AppDatePicker, AppDateTimePicker, AppTimePicker,
AppDateRangePicker, AppSlider, AppRangeSlider and AppMaskedInput currency take `min` / `max`; a
value outside them is still reported, shown with the range message and `aria-invalid`; `clamp`
snaps it to the bound on blur. A slider draws an out-of-range value at the end of its track but
keeps and posts it until the thumb moves. Validate the range in the schema when the save must
refuse it (DynamicForm refuses it itself). AppDatePicker's `minDate` / `maxDate` are deprecated
names for `min` / `max`. AppDateTimePicker takes AppTimePicker's `minuteStep`, `withSeconds` and
`hourCycle` and AppDatePicker's `dateFormat` and `placeholder`.

**Money** (FORM-11): the money input is `AppMaskedInput mask="currency"` (a number out; the
provider's currency unless `currency` is given; `min` / `max`), bound with `form.field.currency`
and in DynamicForm `FieldType.Masked` with `maskedInputProps: { mask: "currency" }`. Do not edit
money in `AppTextBox format="Currency"` (its value is text) or a plain AppNumberInput (no
currency format); `AppTextBox format` is for showing a number formatted.

## Values

Calendar dates are `yyyy-MM-dd` strings, instants UTC ISO strings, times of day `HH:mm`; send them
to the API as they are (`time.md`). Optional fields are `null`, not `""`, for selects, dates and
numbers.
