import { NextResponse } from 'next/server';
import { readErpStoreAsync } from '../../../../lib/erpStore';
import { verifyPassword } from '../../../../lib/password';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const { username, password } = await request.json();
    const cleanUser = String(username || '').trim().toLowerCase();
    const rawPass = String(password || '');
    const store = await readErpStoreAsync();

    const matched = (store.clients || []).find((cl) => {
      const userOk = String(cl.username || '').trim().toLowerCase() === cleanUser;
      if (!userOk) return false;
      return (
        verifyPassword(rawPass, cl.password) ||
        (cl.portalPassword && rawPass === String(cl.portalPassword))
      );
    });

    if (!matched) {
      return NextResponse.json(
        { error: 'Invalid client username or password' },
        { status: 401 }
      );
    }

    const { password: _pwd, ...safeClient } = matched;
    return NextResponse.json({ client: safeClient });
  } catch {
    return NextResponse.json(
      { error: 'Unable to process client login.' },
      { status: 400 }
    );
  }
}
