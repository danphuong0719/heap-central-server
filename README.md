# Heap Central Server

This repository is a minimal end-to-end reading analytics MVP for the internship-style test. It combines:

- a Chrome extension that tracks reading activity on supported sites
- a Next.js app that acts as the central backend and dashboard UI
- a local SQLite database that stores raw event data and derived article/session summaries

The goal is to show the core architecture clearly and make the flow runnable on a local machine without extra infrastructure.

## What this app does

- captures page lifecycle events from supported news pages
- extracts article metadata such as title, URL, and domain
- tracks active vs. idle reading time, using a 60-second idle threshold
- stores events in SQLite and derives sessions/articles from them
- exposes API endpoints for events, sessions, articles, and admin reset
- provides dashboard pages for monitoring data in near real time

## Tech stack

- Node.js 24.19.0 (recommended via nvm)
- pnpm
- Next.js 14
- React 18
- SQLite via `better-sqlite3`
- Zod for request validation
- Chrome extension (Manifest V3)

## Repository structure

```text
.
├── app/
│   ├── api/
│   │   ├── admin/
│   │   ├── articles/
│   │   ├── events/
│   │   └── sessions/
│   ├── articles/
│   ├── dashboard/
│   ├── sessions/
│   ├── layout.tsx
│   └── page.tsx
├── chrome-extension/
│   ├── manifest.json
│   └── src/
├── data/
│   └── heap.db
├── lib/
│   ├── db.ts
│   └── schemas.ts
├── ARCHITECTURE_AND_SIMPLE_SOLUTION.md
├── IMPLEMENTATION_COMPLIANCE_REVIEW.md
├── package.json
├── tsconfig.json
└── README.md
```

## Prerequisites

1. Install Node.js 24.19.0 with nvm
2. Confirm pnpm is available:
   ```bash
   pnpm -v
   ```
3. If pnpm is not installed:
   ```bash
   corepack enable
   corepack prepare pnpm@latest --activate
   ```

## Local setup

From the project root:

```bash
nvm use 24.19.0
pnpm install
pnpm dev
```

By default, the app usually runs on:

```text
http://localhost:3000
```

If 3000 is occupied, Next.js will automatically try the next available port (for example 3001 or 3002). Always check the terminal output for the exact URL.

If you need a specific port:

```bash
PORT=3001 pnpm dev
```

Then update the extension URL to match the server port you started.

## Start the application

### 1) Start the Next.js server

```bash
cd <project-folder>
nvm use 24.19.0
pnpm install
pnpm dev
```

Open these pages in the browser:

- http://localhost:3000/
- http://localhost:3000/dashboard
- http://localhost:3000/articles
- http://localhost:3000/sessions

## Load the Chrome extension

1. Open Chrome and go to:
   ```text
   chrome://extensions
   ```
2. Turn on Developer mode.
3. Click Load unpacked.
4. Select the folder:
   ```text
   <project-folder>/chrome-extension
   ```
5. The extension will register a content script for supported sites:
   - `vnexpress.net`
   - `dantri.com.vn`
   - `tuoitre.vn`

## Configure the extension server URL

The extension uses a single configured backend URL, stored in Chrome local storage instead of an array of URLs.

Important: the default backend URL is hardcoded in code to port `3000`, so the extension will use `http://localhost:3000/api/events` by default unless you override it in storage.

File to edit if you want a different default port:

- `chrome-extension/src/background.js`

Look for the value:

```js
const DEFAULT_SERVER_URL = "http://localhost:3000/api/events";
```

Use either of these storage keys to override it:

```js
chrome.storage.local.set({
  serverUrl: "http://localhost:3000/api/events",
});
```

or:

```js
chrome.storage.local.set({
  env: {
    serverUrl: "http://localhost:3000/api/events",
  },
});
```

If no value is set, the extension falls back to:

```text
http://localhost:3000/api/events
```

Important:

- the URL must point to the same port where the Next.js app is running
- if you start the app on a different port, update the value to match that port, or change the hardcoded default in `chrome-extension/src/background.js`

## Test the full flow

### 1) Open a supported article page

Visit a supported article from one of the allowed domains.

Examples:

- `https://vnexpress.net/...`
- `https://dantri.com.vn/...`
- `https://tuoitre.vn/...`

### 2) Verify the extension sends events

Open Chrome DevTools -> Console and look for messages from the background worker.

You should see logs such as:

- background service worker started
- event queued or sent
- client ID created

### 3) Verify the backend receives events

Call the API directly or check the app pages.

```bash
curl http://localhost:3000/api/events
```

You should get a JSON array of stored event objects.

### 4) Check the UI

Visit:

- http://localhost:3000/dashboard
- http://localhost:3000/articles
- http://localhost:3000/sessions

The pages refresh automatically every 5 seconds using a lightweight polling interval.

## API reference

### POST /api/events

Stores a new event from the extension.

Request body example:

```json
{
  "event_id": "evt-123",
  "event_type": "PAGE_ACTIVE",
  "client_id": "client-1",
  "session_id": "session-1",
  "article_id": "article-1",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "url": "https://vnexpress.net/...",
  "title": "Example article",
  "domain": "vnexpress.net",
  "active_duration_ms": 15000,
  "reason": "USER_ACTIVE"
}
```

### GET /api/events

Returns all stored events.

### GET /api/sessions

Returns session summaries reconstructed from raw event data.

### GET /api/articles

Returns aggregated article-level metrics.

### POST /api/admin/clear

Clears all data from all tables in the local SQLite database.

This is useful for reset/testing:

```bash
curl -X POST http://localhost:3000/api/admin/clear
```

## Database design

The app uses SQLite to keep the setup simple and local.

Main tables:

- `articles`
- `events`

The raw event model is the source of truth. Sessions and article summaries are derived from the events table, rather than treated as independent leading storage.

## Reading-time mechanism

This project follows a simple but realistic reading-time model:

- active time is counted only when the user is interacting with the page
- idle time is treated as inactivity after 60 seconds without input
- the app uses `PAGE_ACTIVE` and `PAGE_INACTIVE` state transitions
- `active_duration_ms` represents only meaningful, engaged periods of time

This differs from naive “tab open time” calculations, which would incorrectly count away-from-keyboard periods as reading time.

## Common troubleshooting

### API returns 405

This usually means a browser is trying to access a POST-only route with a GET request.

Check that you are not opening `/api/events` in the browser directly as a link.

The route supports `POST` for ingestion and `GET` for fetching data, but the browser should not use a raw link to hit the POST-only event submission path unless you intend to submit data programmatically.

### Extension cannot reach the backend

Check:

- the Next.js app is running
- the backend port matches the configured `serverUrl`
- CORS is allowed for local requests
- the extension is pointing to the correct `http://localhost:PORT/api/events`

### Events are not appearing

Check:

- the page is a supported domain
- DevTools on the extension background page shows network logs
- the storage value for `serverUrl` or `env.serverUrl` is correct
- the app is not failing to initialize the database

### Getting duplicate or old data

Use:

```bash
curl -X POST http://localhost:3000/api/admin/clear
```

Then refresh the dashboard pages.

## Notes on the MVP vs full production solution

This project is intentionally a simplified internship solution.

What it implements:

- extension-based tracking
- server-side ingestion and aggregation
- SQLite storage and local dashboard
- real-time refresh using a polling interval

What is still intentionally simplified:

- AI summarization and category classification
- production-grade session merging logic
- broad extraction fallback for all possible website structures
- advanced charts and analytics pipelines

## Additional documentation

- [ARCHITECTURE_AND_SIMPLE_SOLUTION.md](./ARCHITECTURE_AND_SIMPLE_SOLUTION.md)

## Quick start summary

```bash
nvm use 24.19.0
pnpm install
pnpm dev
```

Then:

1. load the extension from `chrome-extension/`
2. set the `serverUrl` in `chrome.storage.local` or leave the default if you use localhost:3000
3. visit a supported article page
4. view `/dashboard`, `/articles`, and `/sessions`
5. confirm events are arriving in `/api/events`
