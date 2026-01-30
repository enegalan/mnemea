import { invoke } from "@tauri-apps/api/core";

export interface Memory {
  id: number;
  uuid: string;
  title: string;
  body_markdown: string;
  occurred_at: string;
  author_age_years: number | null;
  created_at: string;
  updated_at: string;
}

export async function listMemories(): Promise<Memory[]> {
  return invoke<Memory[]>("list_memories");
}

export async function createMemory(input: {
  title: string;
  body_markdown: string;
  occurred_at: string;
}): Promise<Memory> {
  return invoke<Memory>("create_memory", input);
}

export async function updateMemory(input: {
  id: number;
  title: string;
  body_markdown: string;
  occurred_at: string;
}): Promise<Memory> {
  return invoke<Memory>("update_memory", input);
}

