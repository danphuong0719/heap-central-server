import { NextResponse } from 'next/server';
import { eventSchema } from '../../../lib/schemas';
import { saveEvent, listEvents } from '../../../lib/db';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonWithCors(body: any, status = 200) {
  return NextResponse.json(body, { status, headers: CORS_HEADERS });
}

export async function OPTIONS() {
  // reply to preflight
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  try {
    const events = await listEvents();
    return jsonWithCors({ ok: true, events });
  } catch (err: any) {
    return jsonWithCors({ ok: false, error: err?.message || String(err) }, 500);
  }
}

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const parsed = eventSchema.parse(payload);
    const res = await saveEvent(parsed);
    return jsonWithCors({ ok: true, duplicate: res.duplicate });
  } catch (err: any) {
    return jsonWithCors({ ok: false, error: err?.message || String(err) }, 400);
  }
}
