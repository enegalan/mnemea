use std::fs;
use std::path::PathBuf;

use argon2::Argon2;
use chacha20poly1305::aead::{Aead, KeyInit};
use chacha20poly1305::{ChaCha20Poly1305, Key, Nonce};
use rand::rngs::OsRng;
use rand::RngCore;
use tauri::Manager;
use thiserror::Error;

const VAULT_KEY_FILE: &str = "vault_key.bin";
const VAULT_KEY_MAGIC: &[u8; 4] = b"MNKV";
const VAULT_KEY_VERSION: u8 = 1;

#[derive(Debug, Error)]
pub enum VaultCryptoError {
  #[error("io error: {0}")]
  Io(#[from] std::io::Error),
  #[error("encryption error")]
  Encryption,
  #[error("decryption error")]
  Decryption,
  #[error("format error")]
  Format,
}

fn vault_key_path(app_handle: &tauri::AppHandle) -> PathBuf {
  let dir = app_handle
    .path()
    .app_config_dir()
    .expect("failed to resolve app config dir");
  let _ = fs::create_dir_all(&dir);
  dir.join(VAULT_KEY_FILE)
}

pub fn vault_exists(app_handle: &tauri::AppHandle) -> bool {
  vault_key_path(app_handle).exists()
}

fn derive_key_from_passphrase(passphrase: &str, salt: &[u8]) -> Result<Key, VaultCryptoError> {
  // Argon2id with default parameters; parameters can be tuned later.
  let argon2 = Argon2::default();
  let mut output_key = [0u8; 32];
  argon2
    .hash_password_into(passphrase.as_bytes(), salt, &mut output_key)
    .map_err(|_| VaultCryptoError::Encryption)?;
  Ok(Key::from_slice(&output_key).to_owned())
}

pub fn create_or_load_master_key(
  app_handle: &tauri::AppHandle,
  passphrase: &str,
) -> Result<[u8; 32], VaultCryptoError> {
  let path = vault_key_path(app_handle);

  if path.exists() {
    let bytes = fs::read(&path)?;
    if bytes.len() < 4 + 1 + 16 + 12 + 32 {
      return Err(VaultCryptoError::Format);
    }

    let (magic, rest) = bytes.split_at(4);
    if magic != VAULT_KEY_MAGIC {
      return Err(VaultCryptoError::Format);
    }
    let (version_slice, rest) = rest.split_at(1);
    if version_slice[0] != VAULT_KEY_VERSION {
      return Err(VaultCryptoError::Format);
    }
    let (salt, rest) = rest.split_at(16);
    let (nonce_bytes, ciphertext) = rest.split_at(12);

    let key = derive_key_from_passphrase(passphrase, salt)?;
    let cipher = ChaCha20Poly1305::new(&key);
    let nonce = Nonce::from_slice(nonce_bytes);

    let master = cipher
      .decrypt(nonce, ciphertext)
      .map_err(|_| VaultCryptoError::Decryption)?;

    if master.len() != 32 {
      return Err(VaultCryptoError::Format);
    }
    let mut out = [0u8; 32];
    out.copy_from_slice(&master);
    Ok(out)
  } else {
    // First-time setup: generate a new master key and persist encrypted.
    let mut master = [0u8; 32];
    OsRng.fill_bytes(&mut master);

    let mut salt = [0u8; 16];
    OsRng.fill_bytes(&mut salt);

    let key = derive_key_from_passphrase(passphrase, &salt)?;
    let cipher = ChaCha20Poly1305::new(&key);
    let mut nonce_bytes = [0u8; 12];
    OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);

    let ciphertext = cipher
      .encrypt(nonce, master.as_slice())
      .map_err(|_| VaultCryptoError::Encryption)?;

    let mut file_bytes = Vec::new();
    file_bytes.extend_from_slice(VAULT_KEY_MAGIC);
    file_bytes.push(VAULT_KEY_VERSION);
    file_bytes.extend_from_slice(&salt);
    file_bytes.extend_from_slice(&nonce_bytes);
    file_bytes.extend_from_slice(&ciphertext);

    fs::write(path, &file_bytes)?;

    Ok(master)
  }
}

