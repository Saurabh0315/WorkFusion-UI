import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useLocation, useSearchParams } from "react-router";

type Section = "milestones" | "risks";
type ItemAction = "edit" | "delete" | "close" | "complete";
type ProjectAction = "add" | "filter" | ItemAction;
const actions: Record<Section, readonly ProjectAction[]> = {
  milestones: ["add", "edit", "delete", "complete"],
  risks: ["add", "edit", "delete", "close", "filter"],
};

/** URL-driven dialogs only load records; a URL must never execute a write. */
export function useProjectAction<T>(section: Section, projectId: number | null, canEdit: boolean, load: (id: number, signal: AbortSignal) => Promise<T>) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const currentLocation = useRef<string | null>(location.key);
  useEffect(() => {
    currentLocation.current = location.key;
    return () => { currentLocation.current = null; };
  }, [location.key]);
  const rawAction = params.get("action");
  const rawId = params.get("itemId");
  const action = actions[section].find((value) => value === rawAction) ?? null;
  const itemId = rawId && /^[1-9]\d*$/.test(rawId) && Number.isSafeInteger(Number(rawId)) ? Number(rawId) : null;
  const needsItem = action === "edit" || action === "delete" || action === "close" || action === "complete";
  const hasAction = rawAction !== null || rawId !== null;
  const invalid = !hasAction ? null
    : action !== "filter" && !canEdit ? "You do not have permission to change this project."
    : projectId === null ? "A saved project is required."
    : !action ? "The requested project action is not supported."
    : needsItem && itemId === null ? "The action URL must contain a valid itemId."
    : !needsItem && rawId !== null ? "This action does not accept an itemId."
    : null;
  const detail = useQuery({
    queryKey: [`pm-${section}-action`, projectId, action, itemId],
    queryFn: ({ signal }) => {
      if (itemId === null) throw new Error("Choose an item.");
      return load(itemId, signal);
    },
    enabled: !invalid && needsItem,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const open = (...args: [action: "add" | "filter"] | [action: ItemAction, itemId: number]) => {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("tab", section);
      next.set("action", args[0]);
      if (args[1] !== undefined) next.set("itemId", String(args[1]));
      else next.delete("itemId");
      return next;
    });
  };
  const dismiss = () => {
    // A request finishing after Back/Forward must not close a different dialog.
    if (currentLocation.current !== location.key) return;
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete("action");
      next.delete("itemId");
      return next;
    }, { replace: true });
  };
  return {
    key: location.key,
    action: invalid ? null : action,
    itemId,
    item: !invalid && needsItem && !detail.isFetching && !detail.error ? detail.data ?? null : null,
    loading: !invalid && needsItem && detail.isFetching,
    error: invalid ? new Error(invalid) : needsItem ? detail.error : null,
    retry: invalid ? undefined : () => { void detail.refetch(); },
    open,
    dismiss,
  };
}
