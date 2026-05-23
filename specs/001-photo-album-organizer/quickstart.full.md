# Quickstart: Photo Album Organizer

**Branch**: `001-photo-album-organizer`

## Prerequisites

- Node.js 20+ (LTS recommended)
- npm 9+

## Setup

```bash
npm install
```

This installs all dependencies: Express, better-sqlite3, Vite, Vitest, and Playwright.

## Development

Start the Express backend and Vite frontend in parallel:

```bash
npm run dev
```

- Express server: `http://localhost:3000` (API + static fallback)
- Vite dev server: `http://localhost:5173` (proxies `/api` → Express)

Open `http://localhost:5173` in your browser.

The SQLite database file is created automatically at `data/albums.db` on first run.

## Production Build

```bash
npm run build       # Vite bundles frontend to dist/
npm start           # Express serves dist/ + API on http://localhost:3000
```

## Testing

```bash
npm test            # Vitest unit tests
npm run test:e2e    # Playwright E2E tests (requires the server to be running)
npm run coverage    # Vitest with coverage report (target: 80%)
```

## Project Structure

```
.
├── index.html              # Vite entry point
├── vite.config.js          # Vite config (dev proxy, build output)
├── package.json
├── server/
│   ├── index.js            # Express server entry point
│   ├── db.js               # better-sqlite3 setup + schema migration
│   └── routes/
│       ├── albums.js       # /api/albums routes
│       └── photos.js       # /api/albums/:id/photos + /api/photos/:id + /api/images/:id
├── src/
│   ├── main.js             # App bootstrap + hash router init
│   ├── style.css           # Global styles (CSS custom properties, resets)
│   ├── pages/
│   │   ├── home.js         # Main page: date-grouped album grid + drag-drop
│   │   └── album.js        # Album detail page: photo tile grid + drag-drop + lightbox
│   ├── components/
│   │   ├── album-card.js   # Album card HTML factory + event binding
│   │   ├── photo-tile.js   # Photo tile HTML factory + event binding
│   │   ├── lightbox.js     # Full-screen overlay (open/close/nav/keyboard)
│   │   └── modal.js        # Create/edit album modal (name + date inputs)
│   └── lib/
│       ├── router.js       # Hash-based client-side router (~40 lines)
│       ├── api.js          # Fetch wrapper for all /api/* calls
│       └── drag-drop.js    # Reusable drag-drop controller (albums + photos)
├── data/
│   └── albums.db           # SQLite database (auto-created; gitignored)
└── tests/
    ├── unit/               # Vitest: router, api, drag-drop utilities
    └── e2e/                # Playwright: full user flow tests
```

## Key npm Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start Vite + Express in parallel (development) |
| `npm run build` | Build frontend with Vite |
| `npm start` | Run Express production server |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright E2E tests |
| `npm run coverage` | Vitest with coverage report |
| `npm run lint` | ESLint check |
| `npm run format` | Prettier format |
