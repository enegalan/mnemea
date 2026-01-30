import { isTauri } from "../platform/env";
import { getVaultStatus, initVault, lockVault, isVaultInitialized } from "../tauri/vault";

const WEB_VAULT_UNLOCKED_KEY = "mnemea_web_vault_unlocked";
const WEB_VAULT_HASH_KEY = "mnemea_web_vault_hash";

async function sha256Hex(input: string): Promise<string> {
  if (typeof window === "undefined" || typeof crypto === "undefined" || !crypto.subtle) {
    return input;
  }

  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function browserGetStatus(): Promise<boolean> {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    const unlocked = window.localStorage.getItem(WEB_VAULT_UNLOCKED_KEY) === "true";
    const hasHash = !!window.localStorage.getItem(WEB_VAULT_HASH_KEY);
    return unlocked && hasHash;
  } catch {
    return false;
  }
}

async function browserIsInitialized(): Promise<boolean> {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return !!window.localStorage.getItem(WEB_VAULT_HASH_KEY);
  } catch {
    return false;
  }
}

async function browserInitOrUnlock(passphrase: string): Promise<void> {
  if (!passphrase) {
    throw new Error("Passphrase is required.");
  }
  if (typeof window === "undefined") {
    return;
  }

  const hash = await sha256Hex(passphrase);

  try {
    const storedHash = window.localStorage.getItem(WEB_VAULT_HASH_KEY);

    if (!storedHash) {
      // First-time setup in browser: store hash and mark as unlocked.
      window.localStorage.setItem(WEB_VAULT_HASH_KEY, hash);
      window.localStorage.setItem(WEB_VAULT_UNLOCKED_KEY, "true");
      return;
    }

    if (storedHash !== hash) {
      throw new Error("Invalid passphrase.");
    }

    window.localStorage.setItem(WEB_VAULT_UNLOCKED_KEY, "true");
  } catch (err) {
    throw err instanceof Error ? err : new Error("Could not unlock browser vault.");
  }
}

async function browserLock(): Promise<void> {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(WEB_VAULT_UNLOCKED_KEY, "false");
  } catch {
    // Ignore storage errors in browser mode.
  }
}

export const vaultClient = {
  async getStatus(): Promise<boolean> {
    if (isTauri) {
      return getVaultStatus();
    }
    return browserGetStatus();
  },

  async isInitialized(): Promise<boolean> {
    if (isTauri) {
      return isVaultInitialized();
    }
    return browserIsInitialized();
  },

  async initOrUnlock(passphrase: string): Promise<void> {
    if (isTauri) {
      return initVault(passphrase);
    }
    return browserInitOrUnlock(passphrase);
  },

  async lock(): Promise<void> {
    if (isTauri) {
      return lockVault();
    }
    return browserLock();
  },
};

