import { AppBadge, AppProgressBar, FormatDataType, type AppTableColumn } from "@techraq/ui-react";
import { inr, statusMeta, type ProjectListItem } from "./model";

export const projectColumns: AppTableColumn<ProjectListItem>[] = [
  { id: "name", header: "Project", accessorKey: "name", minSize: 200, getHref: (p) => `/pm/projects/${p.id}` },
  { id: "client", header: "Client", accessorKey: "client" },
  { id: "owner", header: "Owner", accessorKey: "owner", enableSorting: false },
  {
    id: "status",
    header: "Status",
    accessorKey: "status",
    cell: ({ row }) => {
      const meta = statusMeta[row.original.status];
      return <AppBadge tone={meta.tone} dot>{meta.label}</AppBadge>;
    },
  },
  {
    id: "progress",
    header: "Progress",
    accessorKey: "progress",
    minSize: 140,
    cell: ({ row }) => (
      <AppProgressBar
        label={`${row.original.name} progress`}
        hideLabel
        value={row.original.progress}
        valueText={`${row.original.progress}%`}
        tone={row.original.status === "Delayed" ? "bad" : row.original.status === "AtRisk" ? "warn" : "primary"}
      />
    ),
  },
  { id: "dueDate", header: "Due", accessorKey: "dueDate", format: FormatDataType.Date, minSize: 120 },
  {
    id: "budget",
    header: "Spent / budget",
    enableSorting: false,
    align: "right",
    cell: ({ row }) => `${inr(row.original.spent)} / ${inr(row.original.budget)}`,
  },
];
