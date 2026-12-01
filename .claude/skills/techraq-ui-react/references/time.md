# Time zones, instants and dates

Three kinds of value, never mixed:

| Kind                                                          | Shape          | Example                  | Shown                                                   |
| ------------------------------------------------------------- | -------------- | ------------------------ | ------------------------------------------------------- |
| **Instant** (something happened at a moment)                  | UTC ISO string | `"2026-03-14T09:30:00Z"` | in the viewer's zone: the provider's `timeZone` service |
| **Calendar date** (a birthday, a due date, an effective date) | `yyyy-MM-dd`   | `"2026-03-14"`           | as that date everywhere, never converted through a zone |
| **Time of day** (opening hours)                               | `HH:mm`        | `"09:30"`                | as written                                              |

The API sends and receives these strings as they are. Do not turn them into `Date` objects for
display, do not call `new Date("2026-03-14")` (it is UTC midnight and shows as 13 March west of
Greenwich), and do not format with `toLocaleString()` or date-fns `format()` in screens.

## The zone

The zone is a service, set once (`setup.md`):

```tsx
const services = useMemo(
  // With no zone the browser-zone default applies: the provider skips `undefined` values, so
  // the key may be left out or set to `undefined`.
  () => ({ ...rest, ...(user.timeZone ? { timeZone: user.timeZone } : {}) }),
  [user.timeZone],
);
<UiProvider services={services} … />
```

Without it the browser's zone is used. A screen that must show another zone (a site's local
time) wraps that part in a nested `<UiProvider adapter="tailwind" fallback={null}
renderError={() => null} services={{ timeZone: site.timeZone }}>`, or passes `timeZone` to the
plain helpers below.

## Showing values

In tables, give the column a format and pass the raw string:
`{ accessorKey: "occurredAt", format: FormatDataType.DateTime }` (instant, provider's zone) or
`FormatDataType.Date` (calendar date, unshifted).

Elsewhere, `useUiTime()` (`@techraq/ui-react/utils`) gives the helpers bound to the provider's
zone, locale and clock:

```tsx
const time = useUiTime();
time.formatDateTime(event.occurredAt); // "14 Mar 2026, 13:30"
time.formatDateTime(event.occurredAt, { showZone: true }); // "14 Mar 2026, 13:30 GMT+4"
time.formatDate(event.occurredAt); // the day, in the zone
time.formatTime(event.occurredAt); // "13:30"
time.zoneName(); // "GMT+4" (the zone's short offset now)
time.today(); // "2026-03-14" in the zone
time.timeZone;
time.locale;
time.now();
```

Calendar dates: `formatCalendarDate(policy.effectiveDate, time.locale)` ("14 Mar 2026"), or
`time.formatData(FormatDataType.Date, value)`. Ranges: `formatDateRange`. Put the text in a
`<time dateTime={iso}>` when it stands alone. Components that take instants already show them in
the zone: `AppTimeline` (`whenUtc`), `AppScheduler`, `AppGanttChart`, `AppTraceWaterfall`,
`AppCandlestickChart`, `useDayGroups`.

## Editing values

| Value           | Control                                                                        | Emits                                  |
| --------------- | ------------------------------------------------------------------------------ | -------------------------------------- |
| Instant         | `AppDateTimePicker` (`showZone` to say the zone)                               | UTC ISO, edited in the provider's zone |
| Calendar date   | `AppDatePicker`                                                                | `yyyy-MM-dd`                           |
| Period of dates | `AppDateRangePicker` (`presets`, `preset` / `onPresetChange`, `todayTimeZone`) | `{ from, to }` calendar dates          |
| Time of day     | `AppTimePicker`                                                                | `HH:mm`                                |

Limits are `min` / `max` on every picker (`minDate` / `maxDate` on AppDatePicker are deprecated
names). A typed value outside them is still reported and shown with the range message and
`aria-invalid`; `clamp` snaps it to the bound on blur (decision 0027). `isDateDisabled` refuses
days (weekends, holidays): the calendar disables them and a typed one is flagged, never clamped.
`clearable` adds a clear button, `defaultMonth` sets the month an empty calendar opens on, and the
calendar's Month and Year selects jump to a far month. In a plain `<form>` the pickers submit their
value under `name` (AppDateRangePicker: `<name>.from`, `<name>.to`).

App presets mix with the built-in keys in `presets`: `{ key: "quarter", label: "This quarter",
range: (today, { weekStartsOn }) => ({ from: format(startOfQuarter(parseISO(today)),
"yyyy-MM-dd"), to: today }) }`. `today` is `yyyy-MM-dd` in `todayTimeZone` (else the provider's
zone): work the range out with calendar maths on it (date-fns `parseISO` / `addDays` /
`format`), never `new Date()` or a zone conversion. The key is what `onPresetChange` reports,
`preset` accepts (keep it in the URL) and the form submits as `<name>.preset`; it must not be a
built-in key. Each is one radio of the same group, with the built-ins' keyboard and naming.

A date range is calendar dates. When the API wants instants ("events from the start of `from` to
the end of `to` in the user's zone"), convert at the edge:

```ts
const fromUtc = zonedInputToUtcIso(`${range.from}T00:00`, time.timeZone);
const toUtc = zonedInputToUtcIso(`${dayAfter(range.to)}T00:00`, time.timeZone); // exclusive end; dayAfter: the app's helper adding one calendar day
```

## Charts

Line, area and scatter charts do not convert zones: x is a number, a `yyyy-MM-dd` day or a
category. Bucket instants into days in the provider's zone before charting daily data; for
intraday data pass epoch milliseconds and `formatX={(x) => time.formatTime(Number(x))}`.

## Clock and tests

"Today", relative presets and day groups read the `now` service. Never call `new Date()` for
"now" in a screen (use `time.now()` or `time.today()`), so tests can pass
`services={{ now: () => new Date("2026-03-14T09:00:00Z"), timeZone: "Asia/Dubai" }}`.
