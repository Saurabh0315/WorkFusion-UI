import type { ComponentType } from "react";
import type { RouteObject } from "react-router";
import type { MockRoute } from "./mock";

/** An entry in the sidebar for one module. */
export interface ModuleNavItem {
  id: string;
  label: string;
  /** Path under the module's basePath ("" is the module's home). */
  path: string;
  icon?: ComponentType<{ "aria-hidden"?: boolean | "true" }>;
  /** Permission needed to see the item; the module's `requires` always applies. */
  requires?: string;
  /** Show the item in the top group under Home instead of under the module's own heading. */
  pinned?: boolean;
}

/**
 * What a module package gives the shell. The shell builds the sidebar and the routes from the
 * manifests, showing a module only when the user holds its `requires` permission.
 */
export interface ModuleManifest {
  /** Same id as the .NET module, its schema and its permission prefix: "pm", "iam" ... */
  id: string;
  label: string;
  basePath: string;
  /** Usually "<id>.access". */
  requires: string;
  icon: ComponentType<{ "aria-hidden"?: boolean | "true" }>;
  description: string;
  nav: readonly ModuleNavItem[];
  /** Routes under basePath. Use `lazy` so each page is its own chunk. */
  routes: RouteObject[];
  /** Static API responses used instead of the backend while VITE_USE_MOCK is not "false". */
  mocks?: readonly MockRoute[];
}
