import { invoke } from "@tauri-apps/api/core";

export async function initVault(passphrase: string): Promise<void> {
  await invoke("init_vault", { passphrase });
}

export async function lockVault(): Promise<void> {
  await invoke("lock_vault");
}

export async function getVaultStatus(): Promise<boolean> {
  return invoke<boolean>("vault_status");
}

export async function isVaultInitialized(): Promise<boolean> {
  return invoke<boolean>("vault_initialized");
}

