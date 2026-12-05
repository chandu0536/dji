import { NextResponse } from 'next/server';
import { readErpStore, writeErpStore } from '../../../lib/erpStore';

export async function GET() {
  const store = readErpStore();
  return NextResponse.json({ settings: store.settings });
}

export async function PATCH(request) {
  const updates = await request.json();
  const store = readErpStore();
  store.settings = {
    ...store.settings,
    ...updates,
  };
  writeErpStore(store);
  return NextResponse.json({ settings: store.settings });
}
