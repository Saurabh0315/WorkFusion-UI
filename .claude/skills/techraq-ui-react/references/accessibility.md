# Accessibility: what the library does, what the app must do

The library targets WCAG 2.2 AA and the WAI-ARIA APG pattern of each widget: roles, states,
keyboard models, focus traps and returns, live announcements and contrast are built in and tested
with axe under every adapter. They only work if the app gives the inputs below. Never add `role`
or `aria-*` attributes a component already sets, and never rebuild a widget the library has.

## The app's responsibilities

- **Names.** Every control gets a visible `label` (never a placeholder instead; `hideLabel` keeps
  it for screen readers when the design has no room). Icon-only buttons: `iconOnly` +
  `ariaLabel="Delete order SO-1001"` (the prop is `ariaLabel`, camelCase; it also shows as the
  tooltip, so do not wrap it in `AppTooltip`). Repeated buttons get distinct names. Tables:
  `label` (+ `hideCaption`; `caption` is a deprecated alias), and `getRowLabel` whenever rows have
  controls. Charts: `title` (+ `hideTitle`). Toolbars, tabs, tree views, lists: their `label`.
  Decorative icons: `aria-hidden="true"`.
- **Headings and landmarks.** One `AppPageHeader` per page (the `h1`); `AppPanel title`s below it
  (`headingLevel` when nesting). `AppLayout` provides the skip link, navigation and main
  landmarks: do not add another `<main>`.
- **Page titles (WCAG 2.4.2).** Each route needs its own tab title: pass UiProvider a
  `services.documentTitle` function ("Orders" to "Orders · App") and `AppPageHeader` sets it, or
  call `usePageTitle(title)` on a page without a header; skip both when the router already sets
  it.
- **Focus after change.** After a route change call `focusPageHeading()` /
  `useFocusPageHeadingOnChange(location.pathname)`. After an action removes the focused element
  (a deleted row, a closed panel), move focus somewhere meaningful (`returnFocusId` on
  `AppConfirmDialog`, `focusById(id)`). Dialogs and drawers trap and return focus themselves.
- **Announcements.** Results of actions the user cannot see change go through `toast(...)`,
  `AppAlert live`, or an always-mounted `AppLiveRegion` whose `message` changes. Toasts with an
  action never time out; keep important errors in the page, not only in a toast.
- **Colour is never the only signal.** Badges carry text, trends carry words ("+12% on last
  week"), chart tones `ok` / `warn` / `bad` only add to the text. Theme colours come from
  `defineTheme`, which checks contrast; app markup uses tokens (`theming.md`).
- **Keyboard parity.** Anything clickable is reachable by keyboard: `onRowClick` is mouse-only, so
  pair it with `getRowHref` or `tableRowActivation`; drag-and-drop features already have keyboard
  and button alternatives, keep them visible. Context menus need another way to the same actions.
- **Scrolling regions.** Content that scrolls by itself is an `AppScrollRegion` with a `label`
  (named, focusable).
- **Errors.** Field errors through the control's `error` prop (or `form.field.*`), never a red
  paragraph beside it; `AppErrorMessage` only for a custom control without one.
- **Motion and timing.** Do not auto-advance content or time out sessions without warning;
  `theme.css` honours reduced motion for library components, so do the same in app CSS.

## Disabled with a reason

An action the user may not take stays visible and says why: `disabledReason` on `AppButton`,
`AppToggleButton`, `AppMenuButton`, `AppSplitButton`, `AppCheckbox` and `AppSwitch`, and on an
`AppMenuItem` or a nav item (`NavItem.disabledReason`). The control stays focusable and is
`aria-disabled` (not the native attribute, which drops it from the tab order and says nothing),
activating it does nothing, and the reason is its accessible description and a tooltip on hover
and on keyboard focus (a second line under the label in a menu). Never put the reason only in a
`title` or only in colour. Plain `disabled` is for a control that is truly absent from the task.

## Keyboard shortcuts

Bind shortcuts with `useHotkey`, a menu's `bindShortcuts` or `AppButton bindShortcut`, never a
hand-written `keydown` listener: they share one rule set. Keys typed in a text field stay with the
field (`allowInInputs` opts in for modified keys only), "Mod" follows the platform, and the hint
and the binding come from one string, so they never disagree.

- **Character key shortcuts (WCAG 2.1.4).** A shortcut of one letter, digit or symbol without
  Ctrl, Alt or Cmd ("?", "j") must be possible to turn off or remap, or work only while a region
  has focus. Scope it (`useHotkey("j", next, { scope: listRef })`, `AppContextMenu
bindShortcuts`), or, page-wide, give the user a setting and pass it as
  `services.characterKeyShortcuts` (false turns every page-wide one off; development warns while it
  is unset) and take the keys from settings to remap them. Such a shortcut never runs in a text
  field.
- **Name and shortcut (WCAG 4.1.2, 2.5.3).** `shortcut` on a menu item, a command or `AppButton`
  sets `aria-keyshortcuts` and hides the key caps from assistive technology, so the accessible name
  stays the visible label and the keys are read once. Do not write the keys into a label or an
  `ariaLabel` as well; an icon-only button shows them in its tooltip.
- **Discoverable.** A shortcut is an extra way in: the same action stays reachable by a visible
  control (the button, the menu item that shows the hint).

## Sticky bars, focus not obscured and drag alternatives

- **Focus not obscured (WCAG 2.4.11).** A bar that sticks over the page must not cover the focused
  element: `AppLayout stickyTopBar`, the floating bulk bar (`selection.placement: "floating"`)
  and `AppForm stickyActions` give the page a scroll padding or margin for their height, and a
  bar of the app's own does the same with `scroll-padding-bottom` and
  `var(--tr-bottom-nav-clearance, 0px)`. A non-modal drawer under a sticky top bar sets
  `--tr-drawer-inset-block-start: var(--tr-top-bar-height)` so the bar's controls stay visible.
  Test it by tabbing through a long page with the bar showing.
- **Dragging movements (WCAG 2.5.7).** Every drag has a single-pointer alternative: table row
  and kanban moves have menu items and keyboard moves; for an item dropped on `AppScheduler` keep
  the "Schedule" button that sets `placing` (place mode: arrow keys, Enter, Escape) beside the
  drag handle from `schedulerDragProps`.
- **Focus ring.** The focus ring keeps its offset (`--tr-focus-ring-offset`, 2 px; the sidebar's
  ring uses it too): do not set it to 0 in an app token, and give app markup the library's ring
  (`focus-visible:ring-ring`) rather than removing outlines (WCAG 2.4.7, 1.4.11).
- **Target size (WCAG 2.5.8).** Calendar cells never draw under 24 px
  (`--tr-calendar-cell-size`), and checkbox, radio and switch hit areas keep their 24 px in the
  layout; keep custom controls at 24 px or give them spacing.

## Message threads: what is announced

`AppConversation` is a `role="log"` and says only what arrives. A message of theirs added at the
end after the first render is announced politely ("Ana Lima: See you at ten"; several at once as
a count, "2 new messages"). Nothing is announced on the first render, for earlier messages
loaded from the top, or for the user's own messages as they are sent: the user typed them, and
hearing them read back is noise. The one thing said about a message of the user's own is its
failure ("Your message was not sent."), once, with a Retry button. So the app must not add its
own live region for sent messages, and it adds incoming messages at the end with a stable `id`
(a changed id reads as a new message).

## Listbox options and empty lists

An `AppListbox` (or `AppTransferList`) option with a `description` is named by its label and its
description together, so its name contains all the text it shows (WCAG 2.5.3, Label in Name); the
description is not also an `aria-describedby`, so it is read once. A list with no options is a
named group, not a listbox (a listbox needs options); the empty message describes it, and focus
can still go to it. Query an empty list by `getByRole("group", { name })` in tests; no axe
allow-rule is needed for either.

## Testing

Query by role and accessible name (`getByRole("button", { name: "Save order" })`), never by class
names or DOM shape (adapters render different markup). Run axe on screens (vitest-axe or
Playwright's `AxeBuilder`) and fix findings; do not disable rules globally.

Under the Fluent adapter, every page fails axe `aria-hidden-focus` on Tabster's focus sentinels
(`<i tabindex="0" aria-hidden="true" data-tabster-dummy>`, added by the `FluentProvider` root,
dialogs and movers): that is how Fluent keeps focus in place, and the sentinels hand focus on as
soon as they get it. Leave out those nodes only, not the rule, and only in Fluent runs:

```ts
const builder = new AxeBuilder({ page });
if (adapter === "fluent") builder.exclude("[data-tabster-dummy]");
const results = await builder.analyze();
// axe-core directly: axe.run({ exclude: [["[data-tabster-dummy]"]] })
```
