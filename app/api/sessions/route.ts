import { NextResponse } from "next/server";
import { listEvents } from "../../../lib/db";

export async function GET(req: Request) {
  const events = await listEvents();
  // simple projection grouping by session_id
  const sessionsMap: Record<string, any> = {};
  for (const e of events) {
    const sid = e.session_id;
    sessionsMap[sid] = sessionsMap[sid] || {
      session_id: sid,
      client_id: e.client_id,
      events: [],
    };
    sessionsMap[sid].events.push(e);
  }
  const sessions = Object.values(sessionsMap).map((s: any) => ({
    session_id: s.session_id,
    client_id: s.client_id,
    started_at: s.events[0]?.timestamp,
    ended_at: s.events.slice(-1)[0]?.timestamp,
    event_count: s.events.length,
  }));
  return NextResponse.json(sessions);
}
