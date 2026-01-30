import { profileClient } from "./profileClient";

export interface PublicMemory {
  id: number;
  author_display_name: string;
  title: string;
  body_markdown: string;
  occurred_at: string;
  created_at: string;
  is_featured: number;
}

export interface PublicAuthorProfile {
  author_display_name: string;
  image_url: string | null;
  banner_url: string | null;
  bio: string | null;
  country: string | null;
  updated_at: string;
}

const API_BASE = "http://localhost:4000";

export async function fetchPublicProfile(
  authorName: string
): Promise<PublicAuthorProfile | null> {
  const res = await fetch(
    `${API_BASE}/public-profile/${encodeURIComponent(authorName)}`
  );
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error("Could not load public profile.");
  }
  return res.json();
}

export async function syncPublicProfile(payload?: {
  author_display_name: string;
  image_url?: string | null;
  banner_url?: string | null;
  bio?: string | null;
  country?: string | null;
}): Promise<void> {
  const profile = payload ?? await profileClient.get();
  const displayName =
    (payload?.author_display_name ?? profile.display_name) || "Author";
  const res = await fetch(`${API_BASE}/public-profile`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      author_display_name: displayName,
      image_url:
        payload !== undefined
          ? (payload.image_url ?? null)
          : (profile.image_url ?? null),
      banner_url:
        payload !== undefined
          ? (payload.banner_url ?? null)
          : (profile.banner_url ?? null),
      bio:
        payload !== undefined
          ? (payload.bio ?? null)
          : (profile.bio ?? null),
      country:
        payload !== undefined
          ? (payload.country ?? null)
          : (profile.country ?? null),
    }),
  });
  if (!res.ok) {
    throw new Error("Could not sync public profile.");
  }
}

export async function fetchFeaturedPublicMemories(): Promise<PublicMemory[]> {
  const res = await fetch(`${API_BASE}/public-memories/featured`);
  if (!res.ok) {
    throw new Error("Could not load featured memories.");
  }
  return res.json();
}

export async function fetchAllPublicMemories(): Promise<PublicMemory[]> {
  const res = await fetch(`${API_BASE}/public-memories`);
  if (!res.ok) {
    throw new Error("Could not load public memories.");
  }
  return res.json();
}

export async function publishPublicMemory(input: {
  title: string;
  body_markdown: string;
  occurred_at: string;
  is_featured?: boolean;
}): Promise<PublicMemory> {
  const profile = await profileClient.get();
  const displayName = profile.display_name || "Author";

  const res = await fetch(`${API_BASE}/public-memories`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...input,
      author_display_name: displayName,
      is_featured: input.is_featured ?? true,
      image_url: profile.image_url ?? null,
      banner_url: profile.banner_url ?? null,
      bio: profile.bio ?? null,
      country: profile.country ?? null,
    }),
  });

  if (!res.ok) {
    throw new Error("Could not publish memory.");
  }

  return res.json();
}

