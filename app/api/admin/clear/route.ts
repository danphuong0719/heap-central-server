import { NextResponse } from 'next/server';
import { clearAllData } from '../../../../lib/db';

export async function POST(req: Request) {
  try {
    const result = await clearAllData();
    return NextResponse.json({ ok: true, cleared: result });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || String(err) }, { status: 500 });
  }
}

export async function GET() {
  // For convenience allow GET to explain the endpoint
  return NextResponse.json({ ok: false, error: 'POST to this endpoint to clear all data. This action deletes all rows in articles and events.' }, { status: 405 });
}
