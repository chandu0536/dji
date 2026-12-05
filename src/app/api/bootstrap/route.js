import { NextResponse } from 'next/server';
import {
  clearErpStoreAsync,
  readErpStoreAsync,
  sanitizeStoreForClient,
} from '../../../lib/erpStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = await readErpStoreAsync();
  return NextResponse.json(sanitizeStoreForClient(store), {
    headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
  });
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  if (body?.action === 'reset' || body?.action === 'clear') {
    const empty = await clearErpStoreAsync();
    return NextResponse.json(sanitizeStoreForClient(empty));
  }
  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
