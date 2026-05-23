# Quickstart: Photo Album Organizer

**Branch**: `001-photo-album-organizer`

## Prerequisites

Node.js 20+ (LTS), npm 9+

## Setup & Run

```bash
npm install
npm run dev      # Vite :5173 + Express :3000 in parallel
```

Open `http://localhost:5173`. SQLite DB auto-created at `data/albums.db` on first run.

## Production

```bash
npm run build    # Vite bundles frontend to dist/
npm start        # Express serves dist/ + API on :3000
```

## Testing

```bash
npm test              # Vitest unit tests
npm run test:e2e      # Playwright E2E (server must be running)
npm run coverage      # Vitest coverage report (target: 80%)
```

## Project Structure

```
index.html              # Vite entry
vite.config.js          # Dev proxy /api → :3000, build → dist/
server/
├── index.js            # Express server
├── db.js               # SQLite init + schema migration
└── routes/
    ├── albums.js       # /api/albums routes
    └── photos.js       # /api/photos + /api/images routes
src/
├── main.js             # App bootstrap + router init
├── style.css           # Global styles
├── pages/
│   ├── home.js         # Main page: album grid + DnD
│   └── album.js        # Album detail: photo tiles + DnD + lightbox
├── components/
│   ├── album-card.js
│   ├── photo-tile.js
│   ├── lightbox.js
│   └── modal.js
└── lib/
    ├── router.js       # Hash router
    ├── api.js          # Fetch wrapper
    └── drag-drop.js    # DnD + keyboard fallback
data/albums.db          # SQLite (auto-created; gitignored)
tests/unit/             # Vitest
tests/e2e/              # Playwright
```

## npm Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Vite + Express (development) |
| `npm run build` | Build frontend |
| `npm start` | Production server |
| `npm test` | Unit tests |
| `npm run test:e2e` | E2E tests |
| `npm run coverage` | Coverage report |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |

<!-- token-budget: compacted (level=medium) on 2026-05-23; original at quickstart.full.md -->
