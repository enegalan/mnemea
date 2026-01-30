mod crypto;
mod db;

use std::sync::Mutex;

use crypto::{create_or_load_master_key, vault_exists};
use db::{
  create_memory as db_create_memory, list_memories as db_list_memories,
  list_thematic_summary as db_list_thematic_summary, update_memory as db_update_memory,
  get_user_profile as db_get_user_profile, update_user_profile as db_update_user_profile,
  Memory, ThematicNode, UserProfile, open_or_create,
};

struct VaultState {
  master_key: Option<[u8; 32]>,
}

impl VaultState {
  fn locked() -> Self {
    Self { master_key: None }
  }
}

#[tauri::command]
async fn init_vault(
  app_handle: tauri::AppHandle,
  state: tauri::State<'_, Mutex<VaultState>>,
  passphrase: String,
) -> Result<(), String> {
  let master_key =
    create_or_load_master_key(&app_handle, &passphrase).map_err(|e| e.to_string())?;

  {
    let mut guard = state.lock().map_err(|_| "state poisoned".to_string())?;
    guard.master_key = Some(master_key);
  }

  // For now, opening the DB does not depend directly on the key, but this keeps
  // the lifecycle aligned with an encrypted vault implementation.
  let _conn = open_or_create(&app_handle).map_err(|e| e.to_string())?;

  Ok(())
}

#[tauri::command]
async fn lock_vault(state: tauri::State<'_, Mutex<VaultState>>) -> Result<(), String> {
  let mut guard = state.lock().map_err(|_| "state poisoned".to_string())?;
  guard.master_key = None;
  Ok(())
}

#[tauri::command]
async fn vault_status(state: tauri::State<'_, Mutex<VaultState>>) -> Result<bool, String> {
  let guard = state.lock().map_err(|_| "state poisoned".to_string())?;
  Ok(guard.master_key.is_some())
}

#[tauri::command]
async fn vault_initialized(app_handle: tauri::AppHandle) -> Result<bool, String> {
  Ok(vault_exists(&app_handle))
}

#[tauri::command]
async fn list_memories(app_handle: tauri::AppHandle) -> Result<Vec<Memory>, String> {
  let conn = open_or_create(&app_handle).map_err(|e| e.to_string())?;
  db_list_memories(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
async fn create_memory(
  app_handle: tauri::AppHandle,
  title: String,
  body_markdown: String,
  occurred_at: String,
) -> Result<Memory, String> {
  let conn = open_or_create(&app_handle).map_err(|e| e.to_string())?;
  db_create_memory(&conn, &title, &body_markdown, &occurred_at).map_err(|e| e.to_string())
}

#[tauri::command]
async fn update_memory(
  app_handle: tauri::AppHandle,
  id: i64,
  title: String,
  body_markdown: String,
  occurred_at: String,
) -> Result<Memory, String> {
  let conn = open_or_create(&app_handle).map_err(|e| e.to_string())?;
  db_update_memory(&conn, id, &title, &body_markdown, &occurred_at).map_err(|e| e.to_string())
}

#[tauri::command]
async fn thematic_summary(app_handle: tauri::AppHandle) -> Result<Vec<ThematicNode>, String> {
  let conn = open_or_create(&app_handle).map_err(|e| e.to_string())?;
  db_list_thematic_summary(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
async fn get_user_profile(app_handle: tauri::AppHandle) -> Result<UserProfile, String> {
  let conn = open_or_create(&app_handle).map_err(|e| e.to_string())?;
  db_get_user_profile(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
async fn update_user_profile(
  app_handle: tauri::AppHandle,
  display_name: String,
  birth_date: Option<String>,
  image_url: Option<String>,
  banner_url: Option<String>,
  bio: Option<String>,
  country: Option<String>,
) -> Result<UserProfile, String> {
  let conn = open_or_create(&app_handle).map_err(|e| e.to_string())?;
  db_update_user_profile(
    &conn,
    &display_name,
    birth_date.as_deref(),
    image_url.as_deref(),
    banner_url.as_deref(),
    bio.as_deref(),
    country.as_deref(),
  )
  .map_err(|e| e.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .manage(Mutex::new(VaultState::locked()))
    .invoke_handler(tauri::generate_handler![
      init_vault,
      lock_vault,
      vault_status,
      vault_initialized,
      list_memories,
      create_memory,
      update_memory,
      thematic_summary,
      get_user_profile,
      update_user_profile
    ])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
