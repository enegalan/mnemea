import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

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

const DB_DIR = path.join(__dirname, "..", "data");
const DB_PATH = path.join(DB_DIR, "public_archive.db");

function ensureDirExists(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function migrate(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS public_memory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_display_name TEXT NOT NULL,
      title TEXT NOT NULL,
      body_markdown TEXT NOT NULL,
      occurred_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS public_author_profile (
      author_display_name TEXT PRIMARY KEY,
      image_url TEXT,
      banner_url TEXT,
      bio TEXT,
      country TEXT,
      updated_at TEXT NOT NULL
    );
  `);
}

export function openDb(): Database.Database {
  ensureDirExists(DB_DIR);
  const db = new Database(DB_PATH);
  migrate(db);
  return db;
}

export function getPublicAuthorProfile(
  db: Database.Database,
  authorDisplayName: string
): PublicAuthorProfile | undefined {
  const row = db
    .prepare<[string], PublicAuthorProfile>(
      `SELECT author_display_name, image_url, banner_url, bio, country, updated_at
       FROM public_author_profile WHERE author_display_name = ?`
    )
    .get(authorDisplayName);
  return row;
}

export function upsertPublicAuthorProfile(
  db: Database.Database,
  profile: {
    author_display_name: string;
    image_url?: string | null;
    banner_url?: string | null;
    bio?: string | null;
    country?: string | null;
  }
): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO public_author_profile (author_display_name, image_url, banner_url, bio, country, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(author_display_name) DO UPDATE SET
       image_url = excluded.image_url,
       banner_url = excluded.banner_url,
       bio = excluded.bio,
       country = excluded.country,
       updated_at = excluded.updated_at`
  ).run(
    profile.author_display_name,
    profile.image_url ?? null,
    profile.banner_url ?? null,
    profile.bio ?? null,
    profile.country ?? null,
    now
  );
}

