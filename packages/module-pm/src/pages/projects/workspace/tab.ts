import type { ProjectDetail } from "../model";
import type { Workspace } from "./types";

/** What every workspace tab receives. */
export interface TabProps {
  project: ProjectDetail;
  /** Backend project ID, absent for projects that exist only in the preview. */
  projectId: number | null;
  ws: Workspace;
  /** Applies a change to the workspace and reloads the tabs. */
  act: (change: (ws: Workspace) => void) => void;
  /** yyyy-MM-dd of today in the user's zone. */
  today: string;
  /** False when the project is archived or the user cannot write: no buttons that change anything. */
  canEdit: boolean;
  /** Milestone writes must not depend on the preview project's simulated archive state. */
  canEditMilestones: boolean;
  /** Risk writes must not depend on the preview project's simulated archive state. */
  canEditRisks: boolean;
  /** Opens another tab by its id. */
  goTab: (id: string) => void;
}
