# Mnemea

Mnemea is a desktop‑first, local‑first personal memory archive.  
It is designed to capture, structure, and preserve a human life story so it can be read and understood many decades in the future.

### Core ideas

- **Desktop‑first, local‑first**:  
  Your primary archive lives on your own machine. The app works fully offline and keeps the vault in a local SQLite database.

- **Narrative, not just notes**:  
  Each entry is a *memory* with time, narrative, meaning, emotion, and relationships, aimed at reconstructing a coherent life story instead of a loose note collection.

- **Longevity and portability**:  
  Data is stored in durable, open formats (SQLite + Markdown) and is intended to be exportable so future readers can open the archive without Mnemea’s app.

### Tech stack (current prototype)

- **Desktop shell**: Tauri 2 (Rust backend) + React + TypeScript frontend.
- **Persistence**: SQLite with WAL mode and immutable version history for memories.
- **Crypto**: Passphrase‑derived master key (Argon2 + authenticated encryption) for a vault‑style database.

### Current features

- Create and unlock a local encrypted vault using a passphrase.
- Capture memories through a guided editor (when, what happened, why it matters, how it felt).
- Store long‑form content as Markdown in an embedded SQLite database.
- View memories on a chronological timeline, including inferred author age when possible.
- See a simple thematic summary that highlights recurring people, tags, or topics.

### Repository layout

- `apps/desktop/` – Tauri desktop application (React + TypeScript UI and Rust backend).
- `packages/domain/` – Shared TypeScript domain types (memories, user, etc.).
- `packages/proto-export/` – Placeholders for future structured export schemas.
- `docs/` – Architecture and design notes.

### Development

Prerequisites:

- Node.js (LTS recommended)
- Rust toolchain compatible with Tauri 2

Install dependencies:

```bash
npm install
```

Run the desktop app in development:

```bash
npm run dev:desktop
```

Build the desktop bundle:

```bash
npm run build:desktop
```

### Status

This repository contains an early, working prototype that focuses on:

- Vault creation and unlock flow.
- Guided memory capture.
- Timeline and basic thematic overview.

Future work extends this into richer narrative views, archival‑grade media handling, structured exports, and posthumous access protocols.

