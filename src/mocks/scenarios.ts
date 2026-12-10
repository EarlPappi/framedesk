import { WORKSPACE_IDS } from "./seed";
import type { ScenarioSettings } from "./server";

export interface ScenarioPreset {
  id: string;
  label: string;
  description: string;
  settings: Partial<ScenarioSettings>;
}

/**
 * Presets that can be applied from the scenario panel or with the
 * `?scenario=<id>` query parameter on first load.
 */
export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "slow-workspace",
    label: "Slow workspace",
    description: "Northwind Studios content takes 4 seconds to load.",
    settings: { slowWorkspace: { workspaceId: WORKSPACE_IDS.northwind, delayMs: 4000 } },
  },
  {
    id: "publish-timeout",
    label: "Publish times out after commit",
    description: "The next publish is applied on the server but the response never arrives.",
    settings: { publishTimeout: "commit" },
  },
  {
    id: "publish-lost",
    label: "Publish request lost",
    description: "The next publish times out without reaching the server.",
    settings: { publishTimeout: "drop" },
  },
  {
    id: "partial-response",
    label: "Thumbnail service down",
    description: "Video thumbnails fail to resolve. The list renders as a partial response.",
    settings: { thumbnailServiceDown: true },
  },
  {
    id: "content-outage",
    label: "Content service outage",
    description: "Content list requests fail with HTTP 503.",
    settings: { contentServiceDown: true },
  },
];

export function findPreset(id: string | null | undefined): ScenarioPreset | undefined {
  return SCENARIO_PRESETS.find((preset) => preset.id === id);
}
