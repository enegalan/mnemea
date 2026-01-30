import { invoke } from "@tauri-apps/api/core";

export interface ThematicNode {
  label: string;
  count: number;
}

export async function fetchThematicSummary(): Promise<ThematicNode[]> {
  return invoke<ThematicNode[]>("thematic_summary");
}

