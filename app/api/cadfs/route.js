// file: app/api/cadfs/route.js
import { NextResponse } from 'next/server';
import { readCadFS, writeCadFS } from '@/lib/cadfsStore';

export async function GET() {
  try {
    const data = await readCadFS();
    return NextResponse.json({ ok: true, data });
  } catch (e) {
    return NextResponse.json(
      { ok: false, reason: String(e?.message ?? e) },
      { status: 500 }
    );
  }
}

export async function PUT(req) {
  let body;
  try {
    body = await req.json();
  } catch (e) {
    return NextResponse.json(
      { ok: false, reason: String(e?.message ?? e) },
      { status: 400 }
    );
  }

  const data = body?.data ?? body;
  if (!data || typeof data !== 'object' || !Array.isArray(data.folders)) {
    return NextResponse.json({ ok: false, reason: 'invalid payload' }, { status: 400 });
  }

  try {
    const merged = await writeCadFS(data);
    return NextResponse.json({ ok: true, data: merged });
  } catch (e) {
    return NextResponse.json(
      { ok: false, reason: String(e?.message ?? e) },
      { status: 500 }
    );
  }
}