# Application Architecture and Simple Solution Explanation

## 1. Problem definition
The internship test asks for a browser-based reading analytics system. In practical terms, the app must:

- observe when users open and interact with articles
- extract article metadata such as URL, title, domain, and content
- track whether the page is active or inactive
- store events in a database
- reconstruct sessions and article summaries from those events
- present the result in a dashboard
- optionally provide AI-based summarization and classification

The original problem is not about building a huge product. It is about showing a clear architecture and a sensible minimal solution.

## 2. Simple solution architecture
The repository follows the recommended simplified architecture:

```text
Chrome Extension
       |
       | HTTP POST /api/events
       v
Next.js App
       |
       +--> API routes
       +--> SQLite database
       +--> Dashboard pages
```

This is intentionally simpler than a multi-service system. No separate Express server, no Redis queue, no authentication system, and no external database service are needed.

## 3. Components

### 3.1 Chrome extension
The extension has two main pieces:

- `chrome-extension/src/content.js`
  - extracts article metadata from supported pages
  - tracks page lifecycle events
  - emits PAGE_ENTER, PAGE_ACTIVE, PAGE_INACTIVE, PAGE_LEAVE events
- `chrome-extension/src/background.js`
  - receives events from content scripts
  - persists failed sends locally
  - sends valid events to the local server
  - keeps a `client_id` per browser installation

### 3.2 Next.js server
The Next.js app is both the backend and dashboard host.

It exposes routes under `app/api`:

- `POST /api/events` - accepts and stores reading events
- `GET /api/events` - returns all stored events
- `GET /api/sessions` - reconstructs sessions from events
- `GET /api/articles` - aggregates per-article metrics
- `/dashboard`, `/articles`, `/sessions` - browsing pages

### 3.3 SQLite database
The storage layer is implemented using `better-sqlite3` and the database file is stored in `data/heap.db`.

The schema is intentionally minimal:

- `articles`
  - id
  - url
  - domain
  - title
  - content
  - created_at / updated_at
- `events`
  - id
  - event_id
  - client_id
  - session_id
  - article_id
  - event_type
  - timestamp
  - active_duration_ms
  - reason
  - created_at

This matches the design requirement: store raw events and derive sessions later rather than making session data the source of truth.

## 4. Why SQLite is the right choice here
SQLite is used because it satisfies the internship requirement without introducing unnecessary infrastructure.

Benefits:

- local file database
- no separate database server
- no credentials required
- easy setup for local demo
- supports unique constraints and indexed queries
- good fit for one-user local testing

This is much simpler than Postgres and more appropriate than JSON because JSON makes duplicate detection and related queries much harder.

## 5. Event model and mechanism
The core design uses events instead of a single aggregate record.

Each event includes:

- `event_id` - unique identity for deduplication
- `event_type` - PAGE_ENTER / PAGE_ACTIVE / PAGE_INACTIVE / PAGE_LEAVE
- `client_id` - browser installation identity
- `session_id` - one article lifecycle ID
- `timestamp` - exact event moment
- `url` and article metadata
- `active_duration_ms` - user active time in that interval
- `reason` - reason for state transition (idle, focus, hidden, navigation, etc.)

### Why store raw events?
Because the test wants to explain actual reading behavior, not just a final score. Events allow:

- reconstructing sessions later
- calculating active vs. total wall-clock time
- debugging edge cases such as lost tab focus or duplicate requests
- handling multiple tabs and rapid switching more intelligently

## 6. Session definition in this app
A session is defined as one article-view lifecycle in one browser tab.

The rule is simple:

- create a new `session_id` when a new tracked page lifecycle starts
- keep the same `session_id` while the tab remains the current article page even if it becomes inactive or hidden
- emit `PAGE_ACTIVE` and `PAGE_INACTIVE` events to represent engagement changes

This is intentionally simpler than a full analytics product’s session timeout model.

## 7. Reading-time definition
The solution distinguishes between:

- wall-clock time: how long the tab stayed open or how long the page existed
- actual reading time: time when the user was actively engaged with the content and not idle

This is implemented by tracking state transitions:

- when the tab becomes visible/focused and the user is active -> PAGE_ACTIVE
- when the user becomes idle or the tab hides -> PAGE_INACTIVE
- active_duration_ms is then the actual engaged time window

### Idle definition
For this MVP, the definition of “idle” is intentionally simple and explainable:

> If no activity is detected for 60 seconds, the page is treated as idle.

This includes events such as:

- no mouse movement
- no keyboard input
- no scroll interaction
- no touch / pointer input

The content script uses a timer with `IDLE_THRESHOLD_MS = 60000` and resets that timer every time user activity is detected. If the timer completes without any user activity, it emits `PAGE_INACTIVE` with `reason: "USER_IDLE"`.

### Example mechanism
```text
Active state started at t0
User keeps scrolling and typing
Timer resets on every user interaction
After 60s with no interaction
-> emit PAGE_INACTIVE
-> active_duration_ms = now - activeStartedAt

When user returns to the page
-> emit PAGE_ACTIVE
-> activeStartedAt = now
```

### Why this is a better definition than tab-open time
Consider a user opening an article and then leaving it on screen while they answer a message, or looking away from the screen for several minutes.

A naive solution would count all of that as reading time because the tab stayed open. That would be misleading.

Instead, this solution counts only the periods where the user is effectively engaged. So:

- tab visible + user active + no idle timeout = counted as reading time
- tab hidden / blurred / inactive / idle = not counted as active reading time

This is the core answer to the internship requirement: actual reading time is not simply “time the tab was open”, but the sum of active and engaged intervals.

## 8. Real-time behavior
The dashboard, articles page, and sessions page auto-refresh every 5 seconds using a simple interval-based fetch.

This is a lightweight solution for near-real-time data display without adding websockets or a message bus.

It is enough for a small local MVP and matches the requirement that the UI show fresh data without a manual reload.

## 9. What is not fully implemented yet
The project is an MVP, not a full production analytics product.

Missing or simplified items include:

- AI article summarization
- category classification with confidence
- predicted reading time
- advanced multi-tab session arbitration
- robust site-change detection and extraction fallback
- charting and deeper analytics visualizations

## 10. Final assessment
This repository is a valid simplified implementation of the internship test blueprint.

It structurally follows the required architecture:

- browser extension
- Next.js app
- local SQLite database
- event-based analytics model
- dashboard pages
- session/article derivation from raw events

The core mechanics are present and working. The remaining work is mainly advanced AI and more robust analytics behavior, not the basic architecture itself.
