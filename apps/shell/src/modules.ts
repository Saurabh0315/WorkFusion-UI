import { hyrioModule } from "@techraq-platform/module-hyrio";
import { infraModule } from "@techraq-platform/module-infra";
import { configModule } from "@techraq-platform/module-config";
import { pmModule } from "@techraq-platform/module-pm";
import type { ModuleManifest } from "@techraq-platform/platform";

/** Every module, in sidebar order. Adding a module = one line here + one line in the API's Program.cs. */
export const modules: readonly ModuleManifest[] = [pmModule, hyrioModule, infraModule, configModule];
