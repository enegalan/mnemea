import { isTauri } from "../platform/env";
import {
  createMemory as tauriCreateMemory,
  listMemories as tauriListMemories,
  updateMemory as tauriUpdateMemory,
  Memory,
} from "../api/memory";

const WEB_MEMORY_KEY = "mnemea_web_memories";

function readWebMemories(): Memory[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(WEB_MEMORY_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed;
  } catch {
    return [];
  }
}

function writeWebMemories(memories: Memory[]): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(WEB_MEMORY_KEY, JSON.stringify(memories));
  } catch {
    // Ignore storage errors for now.
  }
}

function nextWebId(memories: Memory[]): number {
  if (memories.length === 0) {
    return 1;
  }
  return Math.max(...memories.map((m) => m.id)) + 1;
}

export const memoryClient = {
  async list(): Promise<Memory[]> {
    if (isTauri) {
      return tauriListMemories();
    }
    return readWebMemories();
  },

  async create(input: {
    title: string;
    body_markdown: string;
    occurred_at: string;
  }): Promise<Memory> {
    if (isTauri) {
      return tauriCreateMemory(input);
    }

    const memories = readWebMemories();
    const now = new Date().toISOString();
    const id = nextWebId(memories);
    const uuid =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : String(id);

    const memory: Memory = {
      id,
      uuid,
      title: input.title,
      body_markdown: input.body_markdown,
      occurred_at: input.occurred_at,
      author_age_years: null,
      created_at: now,
      updated_at: now,
    };

    memories.push(memory);
    writeWebMemories(memories);
    return memory;
  },

  async update(input: {
    id: number;
    title: string;
    body_markdown: string;
    occurred_at: string;
  }): Promise<Memory> {
    if (isTauri) {
      return tauriUpdateMemory(input);
    }

    const memories = readWebMemories();
    const index = memories.findIndex((m) => m.id === input.id);
    const now = new Date().toISOString();

    if (index === -1) {
      const created: Memory = {
        id: input.id,
        uuid: String(input.id),
        title: input.title,
        body_markdown: input.body_markdown,
        occurred_at: input.occurred_at,
        author_age_years: null,
        created_at: now,
        updated_at: now,
      };
      memories.push(created);
      writeWebMemories(memories);
      return created;
    }

    const existing = memories[index];
    const updated: Memory = {
      ...existing,
      title: input.title,
      body_markdown: input.body_markdown,
      occurred_at: input.occurred_at,
      updated_at: now,
    };
    memories[index] = updated;
    writeWebMemories(memories);
    return updated;
  },
};

