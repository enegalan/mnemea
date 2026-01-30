import { isTauri } from "../platform/env";
import {
  fetchThematicSummary as tauriFetchThematicSummary,
  ThematicNode,
} from "../api/thematic";
import { memoryClient } from "./memoryClient";

function extractEmotion(body: string): string | null {
  const match = body.match(/_Emotion:\s*(.+?)_/i);
  return match && match[1] ? match[1].trim() : null;
}

export const thematicClient = {
  async fetchSummary(): Promise<ThematicNode[]> {
    if (isTauri) {
      return tauriFetchThematicSummary();
    }

    // Browser fallback: group memories by emotion instead of year.
    const memories = await memoryClient.list();
    const map: { [label: string]: number } = {};

    memories.forEach((m) => {
      const label = extractEmotion(m.body_markdown) || "No emotion";
      if (!map[label]) {
        map[label] = 0;
      }
      map[label] += 1;
    });

    return Object.keys(map)
      .sort((a, b) => map[b] - map[a])
      .map((label) => ({
        label,
        count: map[label],
      }));
  },
};

