import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import type { Event } from './schemas';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'heap.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

let db: Database.Database | null = null;

function initializeSchema(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL UNIQUE,
      domain TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      summary TEXT,
      category TEXT,
      category_confidence REAL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  database.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT NOT NULL UNIQUE,
      client_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      article_id INTEGER NOT NULL,
      event_type TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      active_duration_ms INTEGER NOT NULL DEFAULT 0,
      reason TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(article_id) REFERENCES articles(id)
    );
  `);

  database.exec(`CREATE INDEX IF NOT EXISTS idx_events_session_id ON events(session_id);`);
  database.exec(`CREATE INDEX IF NOT EXISTS idx_events_article_id ON events(article_id);`);
  database.exec(`CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp);`);
}

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_FILE);
    db.pragma('journal_mode = WAL');
    initializeSchema(db);
  }

  return db;
}

function upsertArticle(database: Database.Database, evt: Event): number {
  const articleUrl = evt.article?.url ?? evt.url;
  const articleDomain = evt.article?.domain ?? evt.domain ?? '';
  const articleTitle = evt.article?.title ?? evt.title ?? 'Untitled';
  const articleContent = evt.article?.content ?? evt.content ?? '';

  if (!articleUrl) {
    const placeholder = database.prepare(
      'INSERT OR IGNORE INTO articles (url, domain, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const now = new Date().toISOString();
    placeholder.run('', '', 'Untitled', '', now, now);
    const placeholderRow = database.prepare('SELECT id FROM articles WHERE url = ?').get('') as { id: number } | undefined;
    return Number(placeholderRow?.id ?? 1);
  }

  const existing = database.prepare('SELECT id, content, title FROM articles WHERE url = ?').get(articleUrl) as
    | { id: number; content: string; title: string }
    | undefined;

  const now = new Date().toISOString();

  if (existing) {
    database.prepare('UPDATE articles SET title = ?, content = ?, updated_at = ? WHERE id = ?').run(
      articleTitle,
      articleContent || existing.content,
      now,
      existing.id
    );
    return existing.id;
  }

  const insert = database.prepare(
    'INSERT INTO articles (url, domain, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const result = insert.run(articleUrl, articleDomain, articleTitle, articleContent, now, now);
  return Number(result.lastInsertRowid);
}

export async function saveEvent(evt: Event): Promise<{ duplicate: boolean }> {
  const database = getDb();
  const existing = database.prepare('SELECT id FROM events WHERE event_id = ?').get(evt.event_id) as { id: number } | undefined;
  if (existing) {
    return { duplicate: true };
  }

  const articleId = upsertArticle(database, evt);
  const createdAt = new Date().toISOString();
  const activeMs = typeof evt.active_duration_ms === 'number' ? evt.active_duration_ms : 0;

  database
    .prepare(
      `INSERT INTO events (event_id, client_id, session_id, article_id, event_type, timestamp, active_duration_ms, reason, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      evt.event_id,
      evt.client_id || '',
      evt.session_id,
      articleId,
      evt.event_type,
      evt.timestamp,
      activeMs,
      evt.reason || null,
      createdAt
    );

  return { duplicate: false };
}

export async function listEvents() {
  const database = getDb();
  return database
    .prepare(
      `SELECT e.*, a.url as article_url, a.title as article_title, a.content as article_content
       FROM events e
       LEFT JOIN articles a ON a.id = e.article_id
       ORDER BY e.timestamp ASC`
    )
    .all() as any[];
}

export async function clearAllData(): Promise<{ eventsDeleted: number; articlesDeleted: number }> {
  const database = getDb();
  const eventsCountRow = database.prepare('SELECT COUNT(*) as c FROM events').get() as { c: number } | undefined;
  const articlesCountRow = database.prepare('SELECT COUNT(*) as c FROM articles').get() as { c: number } | undefined;
  const eventsCount = Number(eventsCountRow?.c ?? 0);
  const articlesCount = Number(articlesCountRow?.c ?? 0);

  const deleteEvents = database.prepare('DELETE FROM events');
  const deleteArticles = database.prepare('DELETE FROM articles');

  const eventsRes = deleteEvents.run();
  const articlesRes = deleteArticles.run();

  // Optionally run VACUUM to reclaim space
  try {
    database.exec('VACUUM');
  } catch (e) {
    // ignore vacuum failures
  }

  return { eventsDeleted: eventsCount, articlesDeleted: articlesCount };
}
