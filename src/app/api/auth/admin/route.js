import { NextResponse } from 'next/server';
import { verifyPassword } from '../../../../lib/password';

export async function POST(request) {
  try {
    const body = await request.json();
    const username = String(body?.username || '').trim();
    const password = String(body?.password || '');

    const expectedUser = process.env.ADMIN_USERNAME || 'admin';
    const expectedPass = process.env.ADMIN_PASSWORD || 'DigiTweets@2026';

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Username and password are required.' },
        { status: 400 }
      );
    }

    const userMatch = username.toLowerCase() === expectedUser.toLowerCase();
    const passMatch = expectedPass.startsWith('$2')
      ? await verifyPassword(password, expectedPass)
      : password === expectedPass;

    if (!userMatch || !passMatch) {
      return NextResponse.json(
        { error: 'Invalid admin username or password.' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      ok: true,
      admin: { username: expectedUser, role: 'super_admin' },
    });
  } catch (err) {
    console.error('Admin login error:', err);
    return NextResponse.json(
      { error: 'Failed to authenticate admin.' },
      { status: 500 }
    );
  }
}
