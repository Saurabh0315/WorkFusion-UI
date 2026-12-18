export type AssetStatus = "InStock" | "Assigned" | "InRepair" | "Retired";
export type AssetCategory = "Laptop" | "Monitor" | "Phone" | "Accessory" | "SoftwareLicense" | "Server";

export interface AssetListItem {
  id: string;
  assetId: string;
  assetNumber: string;
  entity: string;
  assetCategory: AssetCategory;
  subCategory: string;
  manufacturer: string;
  dateOfPurchase: string;
  warrantyExpiration: string | null;
  status: AssetStatus;
  ageingDays: number;
}

export interface AssetSummary {
  total: number;
  inStock: number;
  assigned: number;
  inRepair: number;
  totalCost: number;
}

export const statusMeta: Record<AssetStatus, { label: string; tone: "ok" | "info" | "warn" | "mute" }> = {
  InStock: { label: "In stock", tone: "ok" },
  Assigned: { label: "Assigned", tone: "info" },
  InRepair: { label: "In repair", tone: "warn" },
  Retired: { label: "Retired", tone: "mute" },
};

export const categoryLabel: Record<AssetCategory, string> = {
  Laptop: "Laptop",
  Monitor: "Monitor",
  Phone: "Phone",
  Accessory: "Accessory",
  SoftwareLicense: "Software licence",
  Server: "Server",
};

export const categories = ["Laptop", "Monitor", "Phone", "Accessory", "SoftwareLicense", "Server"] as const satisfies readonly AssetCategory[];

export const inr = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact", maximumFractionDigits: 1 }).format(value);

export type RepairStatus = "InRepair" | "Repaired" | "Unrepairable";
export const repairStatus: Record<RepairStatus, { label: string; tone: "warn" | "ok" | "bad" }> = {
  InRepair: { label: "In repair", tone: "warn" },
  Repaired: { label: "Repaired", tone: "ok" },
  Unrepairable: { label: "Unrepairable", tone: "bad" },
};

export interface RepairListItem {
  id: string;
  assetTag: string;
  assetName: string;
  issue: string;
  vendor: string;
  sentOn: string; // yyyy-MM-dd
  returnedOn: string | null;
  cost: number;
  status: RepairStatus;
}
