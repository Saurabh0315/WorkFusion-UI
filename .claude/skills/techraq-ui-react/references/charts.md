# Charts and figures

Every chart is its own component and entry (`@techraq/ui-react/line-chart`, `/donut-chart`,
`/bar-series-chart` …, or the `/charts` area). Each draws accessible SVG: a required `title` (its
accessible name; `hideTitle` hides it visually only), arrow keys between points, a "Show data
table" toggle, and a legend that toggles series. Width follows the container. Props per chart are
on its page in `<pkg>/docs/api/components/`; feature option types are in
`<pkg>/dist/contract/chartFeatures.d.ts`.

## Which chart

| Show                                | Chart                                                                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A trend over time or a number range | `AppLineChart`; filled or stacked: `AppAreaChart`                                                                                                      |
| Compare categories                  | `AppBarSeriesChart` (grouped, stacked, percent, horizontal, with optional lines on a second axis); a simple ranking with values as text: `AppBarChart` |
| Parts of a whole                    | `AppDonutChart` / `AppPieChart` (few parts); one 100 % bar: `AppBreakdownBar`                                                                          |
| A single figure                     | `AppStatTile` (+ `statSparkline`, `statTarget`); against a target: `AppBulletChart`, `AppGauge`; a tiny trend: `AppSparkline`                          |
| Distribution                        | `AppHistogram`, `AppBoxPlot`                                                                                                                           |
| Relationship                        | `AppScatterChart` (bubble with `size`)                                                                                                                 |
| Matrix / per day                    | `AppHeatMap`; a value per calendar day: `AppCalendarHeatMap`                                                                                           |
| Flow, stages, hierarchy             | `AppSankeyChart`, `AppChordChart`, `AppFunnelChart`, `AppWaterfallChart`, `AppTreemap`, `AppSunburst`                                                  |
| Time blocks                         | `AppGanttChart`, `AppTraceWaterfall`, `AppScheduler`                                                                                                   |
| Prices                              | `AppCandlestickChart`, `AppOhlcChart`                                                                                                                  |

## Data

```tsx
import { AppLineChart } from "@techraq/ui-react/line-chart";

<AppLineChart
  title="Daily sign-ups"
  series={[
    { id: "signups", label: "Sign-ups", points: days.map((d) => ({ x: d.date, y: d.count })) },
  ]}
  xLabel="Day"
  yLabel="Sign-ups"
  formatValue={(n) => formatNumber(n, 0, locale)} // locale from useUiLocale()
  loading={query.isPending}
/>;
```

- **States, the same on every chart** (decision 0029): `loading`; `error` (an `Error` or
  ProblemDetails from the query) with `onRetry`, the library's error state in the plot area
  (`error={query.error} onRetry={() => query.refetch()}`): a light inline alert, or your own
  element as `error` (`<AppErrorState error={query.error} />` for the full display); `emptyText`
  for nothing to draw. A
  legend's switched-off entries are `defaultHiddenSeries`, or controlled `hiddenSeries` with
  `onHiddenSeriesChange` (donut segments and Gantt categories too). The drawing's height is
  `height` (the width follows the container); square and round charts (donut, pie, gauge, radar,
  radial, sunburst) take `size`, the side or diameter.
- Series charts take `series: { id, label, points: { x, y }[], tone? }[]`; donut and pie take
  `segments: { id, label, value, tone? }[]`; `AppBarChart` takes `items`. Check the page.
- **The x axis** (`xType`, inferred): all numbers → `"number"`; all `yyyy-MM-dd` strings →
  `"date"` (calendar days, never shifted by a zone); all ISO date-times (`2026-10-14T09:30:00Z`)
  → `"time"`; anything else → `"category"`. For intraday data use `xType="time"` with UTC ISO
  strings or epoch milliseconds (pass `xType="time"` for numbers, which otherwise infer
  `"number"`): points, tooltip, summary and data table show the instant in the provider's zone
  and locale; add `features={{ timeTicks: chartTimeTicks() }}` for ticks on round local times
  (hours, midnights, months; correct across daylight-saving days). For daily data convert instants
  to the day in the provider's zone first and use `"date"`.
- **Bars over time** (`AppBarSeriesChart`): x is a category unless you pass `xType` (`"time"`,
  `"date"` or `"number"`; never inferred). Then each bar is centred on its x, one bucket wide
  (the smallest gap between x values, or `bucket` in x units: ms, days, numbers), and
  `chartZoom` / `chartSync` work as on the line chart: give a bar chart and a line chart one
  controlled `chartZoom({ xDomain, onXDomainChange })` and one `chartSync({ syncId })` to zoom
  and hover them together.
- **Missing values**: `y: null` is a gap (a missing week, not 0): line and area charts break
  there, with no point, and the summary and data table read "No data"; a stacked area treats it
  as a gap. On a bar chart it draws no bar.
- **Categories with the same label** (two people named alike): give bar points `categoryId`
  (`{ x: person.name, categoryId: person.id, y }`); repeated labels read "Alex Smith (1 of 2)".
- **Heat map drill-down**: `AppHeatMap` and `AppCalendarHeatMap` take `onCellSelect(cell)`,
  `getCellHref(cell)` and `getCellMark(cell)` (`{ label }`, read in the cell's name and table).
- **Point and segment drill-down**: `features={{ pointActions: chartPointActions({ getHref?, onSelect? }) }}`
  on `AppLineChart`, `AppAreaChart`, `AppScatterChart`, `AppDonutChart`, `AppPieChart`. The
  callbacks get a `ChartPointRef`, narrowed by `kind`: `"point"` (`series`, `point`, `index` as
  given), `"scatter"` (the same for a scatter series) or `"segment"` (`segment`, `index`, `members`
  of the "Other" part, index -1); `chartPointActions<ChartSegmentRef>(...)` types them for one
  chart. Points with a path become links (through `linkComponent`), the others buttons; still
  one Tab stop with arrows between points; Enter, Space or a click acts; the data table's values
  (a donut's segment names) are the same links or buttons. Off by default.
- Tones are theme tokens (`ChartTone`, also called `SeriesTone`): `primary` for one brand-coloured
  series; `series1` … `series6` by default; `ok`, `warn`, `bad`, `mute` only when
  the colour means that state. Never pass colour values.
- `formatValue` for the values (money, percent, units); `AppScatterChart` has two value axes and a
  point size, so it takes `formatX`, `formatY` and `formatSize` instead; format through Intl with the provider's
  locale or the library's formatters from `@techraq/ui-react/utils`: `formatNumber(value,
fractionDigits, locale)`, `formatPercent(value, locale)` (92.5 → "92.5%"), `formatCurrency`
  (`{ currency, notation: "compact", trailingZeros: "stripIfInteger", locale }`), `formatBytes`
  and `formatDuration`.

## Features (opt-in, decision 0022)

Passed per chart in `features`, keyed by kind, each made by its function from
`@techraq/ui-react/chart-features`. A chart without features carries none of their code; options
are never chart props.

| Kind: function                                   | Charts                                                                                           | Options                                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `zoom: chartZoom()`                              | line, area, scatter, OHLC, bar series (number, date or time x)                                   | `xDomain?`, `defaultXDomain?`, `onXDomainChange?`                                         |
| `export: chartExport()`                          | every SVG chart (not `AppBarChart`, `AppBreakdownBar`, `AppSparkline`; gauge and bullet: no CSV) | `formats?: ("png" \| "svg" \| "csv")[]`, `fileName?`                                      |
| `annotations: chartAnnotations({ items })`       | line, area, scatter, bar series, small multiples, OHLC                                           | `items: { id, axis: "x" \| "y", value, label, tone? }` or `{ id, axis, from, to, label }` |
| `referenceLines: chartReferenceLines({ lines })` | line, area, bar series                                                                           | `lines: { value, label, tone?, axis? }[]`                                                 |
| `bands: chartBands()`                            | line, area                                                                                       | data in `points[].lower/upper`                                                            |
| `sync: chartSync({ syncId })`                    | line, area, scatter, bar series                                                                  | shared crosshair; scope with `<AppChartSync>`                                             |
| `live: chartLive()`                              | line, area                                                                                       | `maxPoints?`, `xWindow?`, `announceEvery?`; data from `useChartStream`                    |
| `downsample: chartDownsample()`                  | line, area, scatter                                                                              | `points?` (default 1000)                                                                  |
| `movingAverage: chartMovingAverage({ window })`  | line, area, candlestick, OHLC                                                                    | `label?`, `tone?`, `seriesId?`                                                            |
| `timeTicks: chartTimeTicks()`                    | line, area, bar series, small multiples (time and date x)                                        | `count?` (about 6 ticks); round local times in the provider's zone                        |
| `categoryActions: chartCategoryActions()`        | bar series (category axis)                                                                       | `getHref?(category)`, `onSelect?(category)`: label links or buttons, Enter on a bar       |
| `pointActions: chartPointActions()`              | line, area, scatter, donut, pie                                                                  | `getHref?(ref)`, `onSelect?(ref)`: points as links or buttons, Enter, Space or click      |
| `pareto`, `controlLimits`, `leaderboard`         | bar series / line / horizontal bar series                                                        | see the `.d.ts`                                                                           |

```tsx
import { chartExport, chartZoom } from "@techraq/ui-react/chart-features";

<AppLineChart
  title="Daily sign-ups"
  series={series}
  features={{
    zoom: chartZoom(),
    export: chartExport({ formats: ["png", "csv"], fileName: "signups" }),
  }}
/>;
```

The set of feature kinds is fixed once the chart mounts; change it by remounting (`key`).

## Dashboards

`AppStatTile` for each key figure: `label`, `value` (already formatted), `trend={{ text: "+12% on
the previous 30 days", direction: "up", tone: "good" }}` (the text carries the meaning, the tone
only colours it), `variant` (`"warn"`, `"alert"`, `"good"`) for a figure off target, `loading`,
`sparkline={statSparkline({ data, period: "30 days" })}`. Lay tiles out with `<AppStack columns={4}
gap="md">` or `AppGrid`, and charts in `AppPanel`s (`flush`) on an `AppGrid` with responsive
`columns` / `span`. When the panel heading already says the chart's title, keep `title` and add
`hideTitle`.
