import { NextResponse } from 'next/server';
import { listEvents } from '../../../lib/db';

export async function GET(req: Request) {
  const events = await listEvents();
  const articlesMap: Record<string, any> = {};
  for (const e of events) {
    const url = e.url || e.article?.url || e.article_url;
    if (!url) continue;
    articlesMap[url] = articlesMap[url] || { url, title: e.title || e.article?.title || e.article_title, sessions: 0, total_reading_time_ms: 0 };
    if (typeof e.active_duration_ms === 'number') articlesMap[url].total_reading_time_ms += e.active_duration_ms;
    // rough sessions: count PAGE_ENTER
    if (e.event_type === 'PAGE_ENTER') articlesMap[url].sessions += 1;
  }
  return NextResponse.json(Object.values(articlesMap));
}
