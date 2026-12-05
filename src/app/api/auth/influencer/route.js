import { NextResponse } from 'next/server';
import { readErpStoreAsync } from '../../../../lib/erpStore';
import { verifyPassword } from '../../../../lib/password';

export async function POST(request) {
  const { identifier, password } = await request.json();
  const clean = String(identifier || '')
    .trim()
    .replace(/^@/, '')
    .toLowerCase();

  if (!clean) {
    return NextResponse.json(
      { error: 'Enter your Username, @handle, or Phone Number' },
      { status: 400 }
    );
  }

  const store = await readErpStoreAsync();
  const matched = store.creators.find(
    (c) =>
      (c.username || '').toLowerCase() === clean ||
      c.handle.toLowerCase() === clean ||
      (c.mobile || '').trim() === clean ||
      (c.phonePe || '').trim() === clean
  );

  if (!matched) {
    return NextResponse.json(
      {
        error:
          'No approved influencer found with that username or phone number.',
      },
      { status: 404 }
    );
  }

  if (matched.password && !verifyPassword(password, matched.password)) {
    return NextResponse.json(
      { error: 'Incorrect password.' },
      { status: 401 }
    );
  }

  const { password: _pwd, ...safeCreator } = matched;
  return NextResponse.json({ creator: safeCreator });
}
