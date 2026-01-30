import { invoke } from "@tauri-apps/api/core";

export interface UserProfile {
  display_name: string;
  birth_date: string | null;
  image_url: string | null;
  banner_url: string | null;
  bio: string | null;
  country: string | null;
}

export async function getUserProfile(): Promise<UserProfile> {
  return invoke<UserProfile>("get_user_profile");
}

export async function updateUserProfile(input: {
  display_name: string;
  birth_date: string | null;
  image_url: string | null;
  banner_url: string | null;
  bio: string | null;
  country: string | null;
}): Promise<UserProfile> {
  return invoke<UserProfile>("update_user_profile", input);
}

