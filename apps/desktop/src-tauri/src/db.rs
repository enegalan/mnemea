use chrono::{Datelike, NaiveDate, Utc};
use rusqlite::{named_params, Connection, OptionalExtension};
use tauri::Manager;

const DB_FILE_NAME: &str = "mnemea_vault.db";

#[derive(Debug, serde::Serialize)]
pub struct Memory {
  pub id: i64,
  pub uuid: String,
  pub title: String,
  pub body_markdown: String,
  pub occurred_at: String,
  pub author_age_years: Option<i64>,
  pub created_at: String,
  pub updated_at: String,
}

#[derive(Debug, serde::Serialize)]
pub struct UserProfile {
  pub display_name: String,
  pub birth_date: Option<String>,
  pub image_url: Option<String>,
  pub banner_url: Option<String>,
  pub bio: Option<String>,
  pub country: Option<String>,
}

pub fn open_or_create(app_handle: &tauri::AppHandle) -> rusqlite::Result<Connection> {
  let app_dir = app_handle
    .path()
    .app_config_dir()
    .expect("failed to resolve app config dir");

  std::fs::create_dir_all(&app_dir).expect("failed to create app config dir");

  let db_path = app_dir.join(DB_FILE_NAME);
  let mut conn = Connection::open(db_path)?;

  apply_pragmas(&mut conn)?;
  migrate(&mut conn)?;

  Ok(conn)
}

fn apply_pragmas(conn: &mut Connection) -> rusqlite::Result<()> {
  conn.pragma_update(None, "journal_mode", "WAL")?;
  conn.pragma_update(None, "foreign_keys", "ON")?;
  conn.pragma_update(None, "synchronous", "FULL")?;
  Ok(())
}

fn migrate(conn: &mut Connection) -> rusqlite::Result<()> {
  conn.execute_batch(
    r#"
    CREATE TABLE IF NOT EXISTS user (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      birth_date TEXT,
      image_url TEXT,
      banner_url TEXT,
      bio TEXT,
      country TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS memory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      body_markdown TEXT NOT NULL,
      occurred_at TEXT NOT NULL,
      author_age_years INTEGER,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );

    CREATE TABLE IF NOT EXISTS person (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS place (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tag (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uuid TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS memory_person (
      memory_id INTEGER NOT NULL,
      person_id INTEGER NOT NULL,
      PRIMARY KEY (memory_id, person_id),
      FOREIGN KEY (memory_id) REFERENCES memory(id) ON DELETE CASCADE,
      FOREIGN KEY (person_id) REFERENCES person(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS memory_place (
      memory_id INTEGER NOT NULL,
      place_id INTEGER NOT NULL,
      PRIMARY KEY (memory_id, place_id),
      FOREIGN KEY (memory_id) REFERENCES memory(id) ON DELETE CASCADE,
      FOREIGN KEY (place_id) REFERENCES place(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS memory_tag (
      memory_id INTEGER NOT NULL,
      tag_id INTEGER NOT NULL,
      PRIMARY KEY (memory_id, tag_id),
      FOREIGN KEY (memory_id) REFERENCES memory(id) ON DELETE CASCADE,
      FOREIGN KEY (tag_id) REFERENCES tag(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS memory_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      memory_id INTEGER NOT NULL,
      version_index INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      delta_json TEXT NOT NULL,
      FOREIGN KEY(memory_id) REFERENCES memory(id)
    );

    CREATE TRIGGER IF NOT EXISTS trg_memory_insert_version
    AFTER INSERT ON memory
    BEGIN
      INSERT INTO memory_versions (memory_id, version_index, created_at, delta_json)
      VALUES (NEW.id, 1, NEW.created_at, json_object(
        'title', NEW.title,
        'body_markdown', NEW.body_markdown,
        'occurred_at', NEW.occurred_at,
        'author_age_years', NEW.author_age_years
      ));
    END;

    CREATE TRIGGER IF NOT EXISTS trg_memory_update_version
    AFTER UPDATE ON memory
    BEGIN
      INSERT INTO memory_versions (memory_id, version_index, created_at, delta_json)
      VALUES (
        NEW.id,
        (SELECT IFNULL(MAX(version_index), 0) + 1 FROM memory_versions WHERE memory_id = NEW.id),
        NEW.updated_at,
        json_object(
          'title', CASE WHEN NEW.title != OLD.title THEN NEW.title ELSE NULL END,
          'body_markdown', CASE WHEN NEW.body_markdown != OLD.body_markdown THEN NEW.body_markdown ELSE NULL END,
          'occurred_at', CASE WHEN NEW.occurred_at != OLD.occurred_at THEN NEW.occurred_at ELSE NULL END,
          'author_age_years', CASE WHEN NEW.author_age_years != OLD.author_age_years THEN NEW.author_age_years ELSE NULL END
        )
      );
    END;
    "#,
  )?;

  // Best-effort schema upgrades for existing databases to add new profile fields.
  let _ = conn.execute("ALTER TABLE user ADD COLUMN image_url TEXT", []);
  let _ = conn.execute("ALTER TABLE user ADD COLUMN banner_url TEXT", []);
  let _ = conn.execute("ALTER TABLE user ADD COLUMN bio TEXT", []);
  let _ = conn.execute("ALTER TABLE user ADD COLUMN country TEXT", []);

  // Ensure there is at least one user row; this keeps Phase 1 simple.
  let now = Utc::now().to_rfc3339();
  conn.execute(
    "INSERT OR IGNORE INTO user (id, uuid, display_name, birth_date, image_url, banner_url, bio, country, created_at, updated_at)
     VALUES (1, :uuid, 'Author', NULL, NULL, NULL, NULL, NULL, :now, :now)",
    named_params! {
      ":uuid": uuid::Uuid::new_v4().to_string(),
      ":now": now,
    },
  )?;

  Ok(())
}

#[derive(Debug, serde::Serialize)]
pub struct ThematicNode {
  pub label: String,
  pub count: i64,
}

pub fn list_thematic_summary(conn: &Connection) -> rusqlite::Result<Vec<ThematicNode>> {
  let mut out = Vec::new();

  // People
  let mut stmt = conn.prepare(
    "SELECT p.name AS label, COUNT(mp.memory_id) AS cnt
     FROM person p
     JOIN memory_person mp ON mp.person_id = p.id
     GROUP BY p.id
     ORDER BY cnt DESC",
  )?;
  let rows = stmt.query_map([], |row| {
    Ok(ThematicNode {
      label: row.get(0)?,
      count: row.get(1)?,
    })
  })?;
  for r in rows {
    out.push(r?);
  }

  // Tags
  let mut stmt_tags = conn.prepare(
    "SELECT t.name AS label, COUNT(mt.memory_id) AS cnt
     FROM tag t
     JOIN memory_tag mt ON mt.tag_id = t.id
     GROUP BY t.id
     ORDER BY cnt DESC",
  )?;
  let rows_tags = stmt_tags.query_map([], |row| {
    Ok(ThematicNode {
      label: row.get(0)?,
      count: row.get(1)?,
    })
  })?;
  for r in rows_tags {
    out.push(r?);
  }

  Ok(out)
}

fn load_author_birth_date(conn: &Connection) -> rusqlite::Result<Option<NaiveDate>> {
  let mut stmt = conn.prepare("SELECT birth_date FROM user WHERE id = 1")?;
  let birth: Option<String> = stmt.query_row([], |row| row.get(0)).optional()?;
  if let Some(birth_str) = birth {
    if birth_str.is_empty() {
      return Ok(None);
    }
    if let Ok(date) = NaiveDate::parse_from_str(&birth_str, "%Y-%m-%d") {
      return Ok(Some(date));
    }
  }
  Ok(None)
}

fn recalculate_author_ages(conn: &Connection, birth: NaiveDate) -> rusqlite::Result<()> {
  let mut stmt = conn.prepare("SELECT id, occurred_at FROM memory WHERE deleted_at IS NULL")?;
  let rows = stmt.query_map([], |row| {
    let id: i64 = row.get(0)?;
    let occurred_at: String = row.get(1)?;
    Ok((id, occurred_at))
  })?;

  for row in rows {
    let (id, occurred_at) = row?;
    let age = compute_age_years(Some(birth), &occurred_at);
    conn.execute(
      "UPDATE memory SET author_age_years = :age WHERE id = :id",
      named_params! {
        ":id": id,
        ":age": age,
      },
    )?;
  }

  Ok(())
}

fn compute_age_years(birth: Option<NaiveDate>, occurred_at: &str) -> Option<i64> {
  let birth = birth?;
  let occurred_date = NaiveDate::parse_from_str(occurred_at, "%Y-%m-%d").ok()?;
  let years = occurred_date.year() - birth.year()
    - if (occurred_date.month(), occurred_date.day()) < (birth.month(), birth.day()) {
      1
    } else {
      0
    };
  Some(years as i64)
}

pub fn create_memory(
  conn: &Connection,
  title: &str,
  body_markdown: &str,
  occurred_at: &str,
) -> rusqlite::Result<Memory> {
  let now = Utc::now().to_rfc3339();
  let uuid = uuid::Uuid::new_v4().to_string();
  let birth = load_author_birth_date(conn)?;
  let age = compute_age_years(birth, occurred_at);

  conn.execute(
    "INSERT INTO memory (uuid, title, body_markdown, occurred_at, author_age_years, created_at, updated_at)
     VALUES (:uuid, :title, :body, :occurred_at, :age, :created_at, :updated_at)",
    named_params! {
      ":uuid": uuid,
      ":title": title,
      ":body": body_markdown,
      ":occurred_at": occurred_at,
      ":age": age,
      ":created_at": &now,
      ":updated_at": &now,
    },
  )?;

  let id = conn.last_insert_rowid();
  get_memory_by_id(conn, id)
}

pub fn update_memory(
  conn: &Connection,
  id: i64,
  title: &str,
  body_markdown: &str,
  occurred_at: &str,
) -> rusqlite::Result<Memory> {
  let now = Utc::now().to_rfc3339();
  let birth = load_author_birth_date(conn)?;
  let age = compute_age_years(birth, occurred_at);

  conn.execute(
    "UPDATE memory
     SET title = :title,
         body_markdown = :body,
         occurred_at = :occurred_at,
         author_age_years = :age,
         updated_at = :updated_at
     WHERE id = :id",
    named_params! {
      ":id": id,
      ":title": title,
      ":body": body_markdown,
      ":occurred_at": occurred_at,
      ":age": age,
      ":updated_at": &now,
    },
  )?;

  get_memory_by_id(conn, id)
}

pub fn get_user_profile(conn: &Connection) -> rusqlite::Result<UserProfile> {
  let mut stmt = conn.prepare(
    "SELECT display_name, birth_date, image_url, banner_url, bio, country
     FROM user
     WHERE id = 1",
  )?;
  let profile = stmt.query_row([], |row| {
    Ok(UserProfile {
      display_name: row.get(0)?,
      birth_date: row.get(1)?,
      image_url: row.get(2).ok(),
      banner_url: row.get(3).ok(),
      bio: row.get(4).ok(),
      country: row.get(5).ok(),
    })
  })?;
  Ok(profile)
}

pub fn update_user_profile(
  conn: &Connection,
  display_name: &str,
  birth_date: Option<&str>,
  image_url: Option<&str>,
  banner_url: Option<&str>,
  bio: Option<&str>,
  country: Option<&str>,
) -> rusqlite::Result<UserProfile> {
  conn.execute(
    "UPDATE user
     SET display_name = :display_name,
         birth_date = :birth_date,
         image_url = :image_url,
         banner_url = :banner_url,
         bio = :bio,
         country = :country,
         updated_at = :updated_at
     WHERE id = 1",
    named_params! {
      ":display_name": display_name,
      ":birth_date": birth_date,
      ":image_url": image_url,
      ":banner_url": banner_url,
      ":bio": bio,
      ":country": country,
      ":updated_at": Utc::now().to_rfc3339(),
    },
  )?;

  if let Some(birth_str) = birth_date {
    if let Ok(birth) = NaiveDate::parse_from_str(birth_str, "%Y-%m-%d") {
      let _ = recalculate_author_ages(conn, birth);
    }
  }

  get_user_profile(conn)
}

pub fn list_memories(conn: &Connection) -> rusqlite::Result<Vec<Memory>> {
  let mut stmt = conn.prepare(
    "SELECT id, uuid, title, body_markdown, occurred_at, author_age_years, created_at, updated_at
     FROM memory
     WHERE deleted_at IS NULL
     ORDER BY occurred_at ASC, created_at ASC",
  )?;

  let rows = stmt.query_map([], |row| {
    Ok(Memory {
      id: row.get(0)?,
      uuid: row.get(1)?,
      title: row.get(2)?,
      body_markdown: row.get(3)?,
      occurred_at: row.get(4)?,
      author_age_years: row.get(5)?,
      created_at: row.get(6)?,
      updated_at: row.get(7)?,
    })
  })?;

  let mut out = Vec::new();
  for item in rows {
    out.push(item?);
  }
  Ok(out)
}

pub fn get_memory_by_id(conn: &Connection, id: i64) -> rusqlite::Result<Memory> {
  let mut stmt = conn.prepare(
    "SELECT id, uuid, title, body_markdown, occurred_at, author_age_years, created_at, updated_at
     FROM memory
     WHERE id = :id",
  )?;
  let mem = stmt.query_row(named_params! {":id": id}, |row| {
    Ok(Memory {
      id: row.get(0)?,
      uuid: row.get(1)?,
      title: row.get(2)?,
      body_markdown: row.get(3)?,
      occurred_at: row.get(4)?,
      author_age_years: row.get(5)?,
      created_at: row.get(6)?,
      updated_at: row.get(7)?,
    })
  })?;
  Ok(mem)
}


