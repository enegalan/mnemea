import { isTauri } from "../platform/env";
import type { UserProfile } from "../api/profile";
import { getUserProfile as tauriGetUserProfile, updateUserProfile as tauriUpdateUserProfile } from "../api/profile";

const WEB_PROFILE_NAME_KEY = "mnemea_web_profile_display_name";
const WEB_PROFILE_BIRTH_KEY = "mnemea_web_profile_birth_date";
const WEB_PROFILE_IMAGE_KEY = "mnemea_web_profile_image_url";
const WEB_PROFILE_BANNER_KEY = "mnemea_web_profile_banner_url";
const WEB_PROFILE_BIO_KEY = "mnemea_web_profile_bio";
const WEB_PROFILE_COUNTRY_KEY = "mnemea_web_profile_country";

function readWebProfile(): UserProfile {
  if (typeof window === "undefined") {
    return {
      display_name: "Author",
      birth_date: null,
      image_url: null,
      banner_url: null,
      bio: null,
      country: null,
    };
  }

  try {
    const name = window.localStorage.getItem(WEB_PROFILE_NAME_KEY) ?? "Author";
    const birth = window.localStorage.getItem(WEB_PROFILE_BIRTH_KEY);
    return {
      display_name: name,
      birth_date: birth && birth.length > 0 ? birth : null,
      image_url: window.localStorage.getItem(WEB_PROFILE_IMAGE_KEY),
      banner_url: window.localStorage.getItem(WEB_PROFILE_BANNER_KEY),
      bio: window.localStorage.getItem(WEB_PROFILE_BIO_KEY),
      country: window.localStorage.getItem(WEB_PROFILE_COUNTRY_KEY),
    };
  } catch {
    return {
      display_name: "Author",
      birth_date: null,
      image_url: null,
      banner_url: null,
      bio: null,
      country: null,
    };
  }
}

function writeWebProfile(profile: UserProfile): UserProfile {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(WEB_PROFILE_NAME_KEY, profile.display_name);
      if (profile.birth_date) {
        window.localStorage.setItem(WEB_PROFILE_BIRTH_KEY, profile.birth_date);
      } else {
        window.localStorage.removeItem(WEB_PROFILE_BIRTH_KEY);
      }
      if (profile.image_url) {
        window.localStorage.setItem(WEB_PROFILE_IMAGE_KEY, profile.image_url);
      } else {
        window.localStorage.removeItem(WEB_PROFILE_IMAGE_KEY);
      }
      if (profile.banner_url) {
        window.localStorage.setItem(WEB_PROFILE_BANNER_KEY, profile.banner_url);
      } else {
        window.localStorage.removeItem(WEB_PROFILE_BANNER_KEY);
      }
      if (profile.bio) {
        window.localStorage.setItem(WEB_PROFILE_BIO_KEY, profile.bio);
      } else {
        window.localStorage.removeItem(WEB_PROFILE_BIO_KEY);
      }
      if (profile.country) {
        window.localStorage.setItem(WEB_PROFILE_COUNTRY_KEY, profile.country);
      } else {
        window.localStorage.removeItem(WEB_PROFILE_COUNTRY_KEY);
      }
    } catch {
      // Ignore storage errors in browser mode.
    }
  }
  return profile;
}

export const profileClient = {
  async get(): Promise<UserProfile> {
    if (isTauri) {
      return tauriGetUserProfile();
    }
    return readWebProfile();
  },

  async update(input: {
    display_name: string;
    birth_date: string | null;
    image_url: string | null;
    banner_url: string | null;
    bio: string | null;
    country: string | null;
  }): Promise<UserProfile> {
    if (isTauri) {
      return tauriUpdateUserProfile(input);
    }
    const profile: UserProfile = {
      display_name: input.display_name || "Author",
      birth_date: input.birth_date,
      image_url: input.image_url,
      banner_url: input.banner_url,
      bio: input.bio,
      country: input.country,
    };
    return writeWebProfile(profile);
  },
};

