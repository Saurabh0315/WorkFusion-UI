import { useQuery } from "@tanstack/react-query";
import { ApiError, getAssetMasterDropdowns, getRiskOwners } from "@techraq-platform/platform";

export interface ServerInventoryOption {
  value: string;
  label: string;
}

export function useServerInventoryLookup(type: string, enabled = true) {
  return useQuery({
    queryKey: ["server-inventory-lookup", type],
    queryFn: async ({ signal }) => (await getAssetMasterDropdowns(type, 0, signal))
      .map((item) => ({ value: String(item.id), label: item.name })),
    enabled,
  });
}

export function useServerInventoryEmployees(enabled = true) {
  return useQuery({
    queryKey: ["server-inventory-employees"],
    queryFn: async ({ signal }) => (await getRiskOwners<{ entityId: number; name: string }>(signal))
      .map((employee) => ({ value: String(employee.entityId), label: employee.name })),
    enabled,
  });
}

export function serverInventoryError(error: unknown): string {
  if (error instanceof ApiError && error.detail) return error.detail;
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}
