import express from "express";
import cors from "cors";
import { openDb, PublicMemory, getPublicAuthorProfile, upsertPublicAuthorProfile } from "./db";

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: "50mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/public-memories", (_req, res) => {
  const db = openDb();
  const rows = db
    .prepare<[], PublicMemory>(
      "SELECT * FROM public_memory ORDER BY created_at DESC, id DESC"
    )
    .all();
  res.json(rows);
});

app.get("/public-memories/featured", (_req, res) => {
  const db = openDb();
  const rows = db
    .prepare<[], PublicMemory>(
      "SELECT * FROM public_memory WHERE is_featured = 1 ORDER BY created_at DESC, id DESC"
    )
    .all();
  res.json(rows);
});

app.get("/public-profile/:authorName", (req, res) => {
  const authorName = decodeURIComponent(req.params.authorName || "");
  if (!authorName) {
    return res.status(400).json({ error: "Missing author name." });
  }
  const db = openDb();
  const profile = getPublicAuthorProfile(db, authorName);
  if (!profile) {
    return res.status(404).json({ error: "Profile not found." });
  }
  res.json(profile);
});

app.put("/public-profile", (req, res) => {
  const { author_display_name, image_url, banner_url, bio, country } = req.body || {};
  if (!author_display_name) {
    return res.status(400).json({ error: "Missing author_display_name." });
  }
  const db = openDb();
  upsertPublicAuthorProfile(db, {
    author_display_name: String(author_display_name),
    image_url: image_url != null ? String(image_url) : null,
    banner_url: banner_url != null ? String(banner_url) : null,
    bio: bio != null ? String(bio) : null,
    country: country != null ? String(country) : null,
  });
  res.status(204).send();
});

app.post("/public-memories", (req, res) => {
  const {
    author_display_name,
    title,
    body_markdown,
    occurred_at,
    is_featured,
    image_url,
    banner_url,
    bio,
    country,
  } = req.body || {};

  if (!author_display_name || !title || !body_markdown || !occurred_at) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  const createdAt = new Date().toISOString();
  const db = openDb();

  if (image_url !== undefined || banner_url !== undefined || bio !== undefined || country !== undefined) {
    upsertPublicAuthorProfile(db, {
      author_display_name: String(author_display_name),
      image_url: image_url != null ? String(image_url) : null,
      banner_url: banner_url != null ? String(banner_url) : null,
      bio: bio != null ? String(bio) : null,
      country: country != null ? String(country) : null,
    });
  }

  const stmt = db.prepare(
    `INSERT INTO public_memory 
     (author_display_name, title, body_markdown, occurred_at, created_at, is_featured)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  const info = stmt.run(
    String(author_display_name),
    String(title),
    String(body_markdown),
    String(occurred_at),
    createdAt,
    is_featured ? 1 : 0
  );

  const row = db
    .prepare<[], PublicMemory>("SELECT * FROM public_memory WHERE id = ?")
    .get(info.lastInsertRowid as number);

  res.status(201).json(row);
});

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Mnemea public API listening on http://localhost:${port}`);
});

