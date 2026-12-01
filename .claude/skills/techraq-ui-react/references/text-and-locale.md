# Text, languages and locale

Two kinds of text are on a screen, and they are handled differently:

| Text                    | Examples                                                                                                                                          | Where it comes from                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **The app's words**     | labels, titles, column headers, options, button text, empty-state text, toasts, validation messages                                               | the app passes them as props, through the app's own i18n if it has one |
| **The library's words** | "Close", "No results", "Page 3 of 12", "Previous page", "Rows per page", "Loading…", "Select all", announcements, the date picker's "Choose date" | `UiMessages`, set once on `UiProvider`                                 |

The library translates none of the app's data, and the app never wraps or patches a component to
change the library's words.

## Locale (formatting)

`<UiProvider locale="de-DE">` (BCP 47; default `"en"`) drives every number, date, currency,
percent, plural, the first day of the week and the 12/24-hour clock, through Intl. `"en"` is the
house style (British: 14 Mar 2026, 24-hour, weeks from Monday); `"en-US"` and every other tag use
their own conventions. Right-to-left languages (`ar`, `he`, `fa`, `ur`) set `dir="rtl"` on `<html>`
while the provider is mounted.

Read it in app code with `useUiLocale()` (`@techraq/ui-react/i18n`): `{ locale, dir,
weekStartsOn, hourCycle }`. Format the app's own values with it (`Intl.NumberFormat(locale, …)`,
`formatNumber(value, digits, locale)`), or with `useUiTime()` for dates (`time.md`). Never
hard-code `"en-US"` or a date pattern.

## Messages (the library's words in another language)

```ts
// src/i18n/ui-de.ts : one module per language, loaded only when chosen
import { plural, type UiMessages } from "@techraq/ui-react/i18n";

export const uiDe: Partial<UiMessages> = {
  close: "Schließen",
  cancel: "Abbrechen",
  noResults: "Keine Ergebnisse",
  resultCount: ({ count }) => plural("de", count, { one: "# Ergebnis", other: "# Ergebnisse" }),
  pageStatus: ({ page, count }) => `Seite ${page} von ${count}`,
  previousPage: "Vorherige Seite",
  nextPage: "Nächste Seite",
  rowsPerPage: "Zeilen pro Seite",
  // … every key the app's screens show
};
```

```tsx
const { language } = useLanguage(); // the app's own language setting
const [uiDe, setUiDe] = useState<Partial<UiMessages>>();
useEffect(() => {
  // Lazy: English users never download the German table.
  if (language === "de" && !uiDe) void import("./i18n/ui-de").then((m) => setUiDe(m.uiDe));
}, [language, uiDe]);

// Switch locale and messages together, once the German has loaded, so dates and words never
// disagree (until then the library stays fully English).
const german = language === "de" && uiDe !== undefined;
<UiProvider locale={german ? "de-DE" : "en"} messages={german ? uiDe : undefined} … />
```

- `Partial<UiMessages>`: every key is optional and missing ones stay English, so a translation can
  grow. Keys with values are functions of named arguments (`({ page, count }) => …`), checked by
  TypeScript; nothing is parsed at run time.
- The object must be stable (module-level or state, never rebuilt each render).
- Switch `locale` and `messages` together, from the same language setting as the app's own i18n
  (for i18next: `i18n.language`, and `i18n.on("languageChanged", …)`).
- The full key list with the English is `enMessages` (`@techraq/ui-react/i18n`); the types are in
  `<pkg>/dist/i18n/**/*.d.ts`. Use `enMessages` as the template when writing a translation (in a
  script or a test that checks every key is translated), not in screens: importing it adds all
  the library's English to that bundle.
- `plural(locale, count, { zero?, one?, two?, few?, many?, other })` (`#` is the count) and
  `formatList(locale, items)` follow CLDR rules; use them in the app's own messages too.
- A text prop beats the message: `emptyText`, `closeLabel`, `submitLabel`, `label`,
  `confirmLabel` … So text the app passes is the app's job to translate.
- A nested `UiProvider` merges its `messages` over the outer ones and keeps the outer `locale`
  unless it sets one.
- In a component that must show a library word itself, `useUiMessages()` returns the core words
  (with the provider's overrides).

## Not translated by the library

Data the app passes; `AM` / `PM` segments in `AppTimePicker`; the MUI adapter's react-datepicker
month names and react-select screen-reader guidance; console warnings.
