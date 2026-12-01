# Theming

The look is a set of `--tr-*` CSS variables in three tiers: a few **brand inputs** go into
`defineTheme`, which derives every **system token** (`--tr-primary`, `--tr-surface`,
`--tr-text-muted`, `--tr-ok-bg` …) for light and dark and checks each text and UI pair against
WCAG 2.2 AA; optional **component tokens** (`--tr-sidebar-bg`, `--tr-button-radius`,
`--tr-table-header-bg` …) change one component. Components read only the variables, so a theme
reaches every component and every adapter. Never restyle a library component by targeting its
classes or wrapping it in coloured markup.

## From least to most effort

1. **A preset**: `theme={presets.navy}` (`default`, `navy` (the EMS look), `slate`, `emerald`, `clean`).
2. **A brand theme**: one module holds the brand values; this is the only place in the app where
   colour values are written.

   ```ts
   // src/theme.ts
   import { defineTheme } from "@techraq/ui-react/theme";

   export const brandTheme = defineTheme({
     name: "acme",
     primary: "#0B5FFF", // required
     accent: "#FF6B00", // links and focus ring; derived from primary when left out
     neutral: "#64748B", // tints the greys (optional)
     fontSans: "Inter, system-ui, sans-serif",
     radius: 10, // px, the md step (sm = radius − 4, large surfaces radius + 4)
     density: "compact", // "compact" | "comfortable" | "spacious"
     overrides: { "nav-bg": "#0A1A3F" }, // any system token, light (kebab-case names)
     dark: { overrides: { "nav-bg": "#050D20" } },
   });
   // brandTheme.warnings lists every shade it adjusted for contrast, and given values that fail.
   ```

   ```tsx
   <UiProvider adapter="tailwind" theme={brandTheme} … />   // module-level object: stable
   ```

   Check `brandTheme.warnings` once (log it in development): a given value that fails contrast is
   kept but reported (`adjusted: false`); tell the user rather than silently shipping it. Load
   the font itself (a `@font-face` or a font package); `fontSans` only names it.

3. **One token in CSS**, loaded after `theme.css`, when the app has no `theme` prop (values set by
   `UiProvider theme` are inline on `<html>` and win over a stylesheet, so with a `theme` prop
   override through `defineTheme` instead):

   ```css
   :root { --tr-radius: 4px; }
   :root[data-theme="dark"] { … }
   ```

4. **One component**: component tokens, in CSS after `theme.css` or as defaults that read system
   tokens: `--tr-sidebar-bg`, `--tr-sidebar-text`, `--tr-sidebar-active-bg`, `--tr-button-radius`,
   `--tr-button-height`, `--tr-table-header-bg`, `--tr-table-row-height`, `--tr-card-radius`,
   `--tr-card-shadow`, `--tr-input-border`, `--tr-input-radius`, `--tr-dialog-radius`,
   `--tr-popover-shadow`. Prefer a system-token override in `defineTheme` (it gets a dark value and
   a contrast check); a component token in CSS gets neither, so give light and dark values and
   check the text on it yourself.

`withTokens(preset, { radius: "6px", "font-mono": "..." })` (from `@techraq/ui-react/presets`)
changes non-colour tokens (fonts, radii, sizes, spacing, motion) at run time with no colour
engine. It throws on a colour: a colour moves contrast pairs, which only `defineTheme` checks. Put
a brand colour through `defineTheme`, or at build time through the `techraq-ui-theme` CLI.

A `Theme` is plain JSON: store one per tenant and pass it, or write it to a stylesheet with
`themeToCss(theme)` (no JavaScript at run time; works under a strict CSP).

## The app's own markup

The app's own elements (a banner, a custom card) use the same tokens through Tailwind:

| Want                    | Write                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| Brand fill + text on it | `bg-primary text-primary-foreground` (hover `hover:bg-primary-hover`)                                   |
| Page / card surface     | `bg-background`, `bg-card`; muted: `bg-muted`                                                           |
| Text, secondary text    | `text-foreground`, `text-muted-foreground`                                                              |
| Lines                   | `border-border`, control borders `border-input`, focus `ring-ring`                                      |
| A soft brand tint       | `bg-accent text-accent-foreground` (the primary tint)                                                   |
| Status                  | `bg-(--tr-ok-bg) text-(--tr-ok-text)`, likewise `warn`, `bad`, `info`, `mute`; solids `--tr-ok-solid` … |
| Radius, shadow          | `rounded-md` (`--tr-radius`), `rounded-xl` (large), `shadow-(--tr-elevation-1)`                         |
| Type                    | `text-xs` … `text-2xl` read the type ramp; `text-label`, `text-title`, `text-heading`                   |
| Any token               | `bg-(--tr-surface-muted)`, `text-(--tr-link)`                                                           |

Not allowed in app UI code: hex / `rgb()` / `hsl()` / `oklch()` values, Tailwind palette classes
(`bg-blue-600`, `text-white`, `text-gray-500`), arbitrary colours (`bg-[#0B5FFF]`) and pixel font
sizes (`text-[13px]`). They ignore dark mode and the tenant's theme, and skip the contrast check.
Hex values belong only in the `defineTheme` input (and a CSS token override). Library components
take no `className` or `style` at all.

## Component tokens added in 0.4

All are opt-in: unset, or at their default, the look is the one the library had.

| Token                                              | Default                                              | Changes                                                                                                                       |
| -------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `--tr-sidebar-hover-bg`, `--tr-sidebar-hover-text` | `--tr-sidebar-active-bg`, `--tr-sidebar-active-text` | An `AppLayout` or `AppNav` entry under the pointer; set them apart from the active entry (keep the text at 4.5:1 on the fill) |
| `--tr-sidebar-border`                              | unset: each adapter keeps its own line               | The lines that close off the sidebar's logo, footer and user block and `AppNav`'s collapse toggle                             |
| `--tr-calendar-cell-size`                          | 36 px (never drawn under 24 px, WCAG 2.5.8)          | `AppCalendar`'s day cells and weekday headers, also in the date pickers' popup                                                |
| `--tr-choice-indent`                               | `--tr-space-2` (8 px)                                | The space before each box or circle of a checkbox or radio group in the Fluent adapter; `0` lines it up with the legend       |
| `--tr-drawer-inset-block-start`                    | unset (`0px`)                                        | Where a non-modal side drawer starts; `var(--tr-top-bar-height)` puts it under a `stickyTopBar`                               |
| `--tr-bottom-nav-clearance`                        | set only while `bottomNav` shows                     | Read it as `var(--tr-bottom-nav-clearance, 0px)` for a sticky or fixed bar of the app's own                                   |
| `--tr-panel-header-bg`, `--tr-panel-header-border` | `surface-muted`, `border`                            | `transparent` for a plain panel (`recipes.md`)                                                                                |

## Component tokens added in 0.5

All are opt-in: unset, the look is the one the library had.

| Token                                                                                 | Default                                    | Changes                                                                                |
| ------------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------- |
| `--tr-sidebar-active-indicator`, `--tr-sidebar-active-indicator-width`                | `--tr-primary`, `0px`                      | A bar on the leading edge of the current `AppLayout` / `AppNav` entry (`3px` draws it) |
| `--tr-row-selected-indicator`, `--tr-row-selected-indicator-width`                    | `--tr-primary`, `0px`                      | A bar on the leading edge of a selected `AppTable` row                                 |
| `--tr-avatar-bg`, `--tr-avatar-text`                                                  | `primary-tint`, `primary-text`             | The `AppAvatar` and `AppPersona` initials disc                                         |
| `--tr-user-mark-bg`, `--tr-user-mark-text`                                            | `primary`, `on-primary`                    | The signed-in user's circle in `AppLayout`'s top bar                                   |
| `--tr-sidebar-user-mark-bg`, `--tr-sidebar-user-mark-text`                            | `sidebar-active-bg`, `sidebar-active-text` | The user's circle in the sidebar's user block                                          |
| `--tr-table-header-size`, `--tr-table-header-line-height`, `--tr-table-header-weight` | the `label` step                           | The table header's type (12 px beside 13 px labels)                                    |
| `--tr-table-header-transform`, `--tr-table-header-tracking`                           | `none`, `normal`                           | Header case (`uppercase`) and letter spacing; reaches a sortable header's button       |
| `--tr-carousel-thumbnail-height`                                                      | 4 rem                                      | `AppCarousel` `picker="thumbnails"`                                                    |
| `--tr-font-weight-heading`                                                            | 600                                        | `AppHeading` and `AppPageHeader`'s title weight (500 for Medium headings)              |

### A client's brand is the app's theme, not a library one

The library ships no client look. Build the theme in the app from the brand's tokens with
`defineTheme` (`primary`, `neutral`, `ok`/`warn`/`bad`/`info`, `fontSans`, `radius`, `fontScale`,
`overrides` for any system token), pass it to `UiProvider theme` or write it out with
`themeToCss`. `defineTheme` checks the contrast pairs and reports the ones a brand's palette
fails: a bright brand green fails as text on white (use it as a fill with dark text, and a darker
shade for text, links and the focus ring), and a status colour fails under white text (use a
darker fill). Follow WCAG 2.2 AA over the design file where they differ, and say so. `AppBadge`
`info` reads the `info` tokens; `AppAlert` `info` reads the primary tint pair.

## Change one component

A token set on a wrapper reaches the components inside it when they read it where they are drawn.
Set the `--tr-sidebar-*` tokens themselves, not `--tr-nav-*`: the sidebar ones are built from the
nav ones at `:root`, so a `--tr-nav-*` value on a wrapper does nothing. Stat figures in the text
colour instead of the brand colour: `<div className="[--tr-primary-text:var(--tr-text)]">` around
the tiles (`--tr-primary-text` is the primary used as text; it also colours selected labels and
active links inside the wrapper). The whole list is `<pkg>/docs/theming.md`.

## Opt in, never change a default

A change to a default look is a variant, a prop or a token the app sets, never a different
default, so an upgrade does not move an existing screen. Look for the opt-in first
(`recipes.md`); the standards (WCAG 2.2 AA, the APG pattern) are the floor, and `defineTheme`
reports what fails contrast.

## Dark mode

`theme.css` follows the OS, or `data-theme="light" | "dark"` on `<html>`. `useThemeMode()`
(`@techraq/ui-react/theme`) gives `{ mode, resolvedMode, setMode }` for a switch. A theme from
`defineTheme` has both modes; `dark.primary` and `dark.overrides` tune the dark one.

To keep the choice across loads without a flash of the other mode:

```tsx
const { mode, setMode } = useThemeMode({ storageKey: "app-theme" }); // stores "light" | "dark" | "system"
```

```ts
// vite.config.ts: a plugin that inlines the pre-paint script in <head>
import { themeModeScript } from "@techraq/ui-react/theme";
const themeMode = {
  name: "theme-mode",
  transformIndexHtml: (html: string) =>
    html.replace(
      "</head>",
      `<script>${themeModeScript({ storageKey: "app-theme" })}</script></head>`,
    ),
};
```

`techraq-ui-theme boot --storage-key app-theme --out public/theme-boot.js` writes the same script
as a file, for `<script src="/theme-boot.js">` under a policy with no inline script (`setup.md`).
A dark-first app puts `data-theme="dark"` on `<html>`; a stored choice still wins.

The script (a few hundred bytes, no library code) sets `data-theme` from storage before the first
paint; "system" or nothing stored leaves it to `prefers-color-scheme`. Under a CSP without
`'unsafe-inline'`, put the server's nonce on that `<script>` or allow its SHA-256 hash in
`script-src` (the hash changes only with the key). `setThemeMode(mode, { storageKey })` does the
same outside React. A custom theme applied by `UiProvider theme={…}` arrives after the first
paint; for no flash of the default colours either, write it with `themeToCss` at build time.

## The full token list

This guide names the common tokens only. Every system and component token, with its default and
what it changes, is the table in `<pkg>/docs/theming.md` ("Foundations" and the component token
tables); `<pkg>` is `node_modules/@techraq/ui-react`. Check it before writing CSS for a library
component's size, colour or radius: a token usually exists.

## Fit a kanban board to the width

`--tr-kanban-column-width` (default 18rem) is one fixed width per open `AppKanban` column. To
share the width the board has between N columns instead, make a wrapper a size container and set
the token from the container's width (`cqi`); the gap between columns is `--tr-space-2`:

```css
.board-fit {
  container-type: inline-size;
  /* 7 columns, never narrower than 8rem (the board then scrolls sideways) */
  --tr-kanban-column-width: max(8rem, calc((100cqi - 7 * var(--tr-space-2)) / 7));
}
```

```tsx
<div className="board-fit"><AppKanban … /></div>
```

## Charts and data colours

Series use `--tr-chart-1` … `6` through the tones `series1` … `series6` (and `ok`, `warn`, `bad`,
`mute` for meaning); heat maps use `--tr-heat-0` … `7`. Change them with `overrides`
(`"chart-1": "#…"`), never by passing colours to a chart.

## Migrating old CSS

`--ems-*` became `--tr-*`, and some names changed (`--tr-navy` → `--tr-primary`, `--foreground` →
`--tr-text`, `--muted-foreground` → `--tr-text-muted`, `--border` → `--tr-border` …). The full map
is "Theming (0.2.0)" in `<pkg>/MIGRATING-FROM-EMS.md`; Tailwind class names did not change.
