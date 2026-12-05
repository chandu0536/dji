import { NextResponse } from 'next/server';
import { readErpStoreAsync, writeErpStoreAsync } from '../../../lib/erpStore';
import { hashPassword } from '../../../lib/password';
import { DEFAULT_CREATOR_PASSWORD } from '../../../data/mockData';

export async function GET() {
  const store = await readErpStoreAsync();
  return NextResponse.json({ pendingOnboarding: store.pendingOnboarding });
}

export async function POST(request) {
  const entry = await request.json();
  if (!entry?.name || !entry?.mobile) {
    return NextResponse.json({ error: 'Name and phone are required' }, { status: 400 });
  }
  const store = await readErpStoreAsync();
  const saved = {
    ...entry,
    id: entry.id || `onb-${Date.now()}`,
    username: entry.username || entry.handle || entry.mobile,
    password: hashPassword(entry.password || DEFAULT_CREATOR_PASSWORD),
    compensationType: entry.compensationType || 'Paid',
    barterDetails: entry.barterDetails || '',
    youtubeUrl: entry.youtubeUrl || '',
    youtubeSubscribers: Number(entry.youtubeSubscribers) || 0,
    status: 'pending',
  };
  store.pendingOnboarding = [saved, ...store.pendingOnboarding];
  await writeErpStoreAsync(store);
  return NextResponse.json({ entry: saved, pendingOnboarding: store.pendingOnboarding });
}

export async function PATCH(request) {
  const { itemId, action, clientPrice } = await request.json();
  const store = await readErpStoreAsync();
  const item = store.pendingOnboarding.find((p) => p.id === itemId);

  if (!item) {
    return NextResponse.json({ error: 'Onboarding item not found' }, { status: 404 });
  }

  if (action === 'approve') {
    const parsedPrice = Number(clientPrice);
    if (!parsedPrice || parsedPrice <= 0) {
      return NextResponse.json(
        { error: 'Client Price must be entered before approving' },
        { status: 400 }
      );
    }

    const newCreator = {
      id: `c-${Date.now()}`,
      name: item.name,
      handle: item.handle,
      username: item.username || item.handle,
      password: hashPassword(item.password || DEFAULT_CREATOR_PASSWORD),
      instagramUrl: item.instagramUrl,
      youtubeUrl: item.youtubeUrl || '',
      youtubeSubscribers: Number(item.youtubeSubscribers) || 0,
      mobile: item.mobile,
      phonePe: item.phonePe || item.mobile,
      email: `${item.handle}@creator.in`,
      hometown: item.hometown,
      otherLocations: item.otherLocations || [],
      followers: Number(item.followers) || 10000,
      avgViews: Number(item.avgViews) || 8000,
      compensationType: item.compensationType || 'Paid',
      barterDetails: item.barterDetails || '',
      quotedRate: item.compensationType === 'Barter' ? 0 : Number(item.quotedRate) || 3000,
      clientRate: parsedPrice,
      creditEligible30Days: true,
      blacklisted: false,
      blacklistReason: '',
    };

    store.creators = [newCreator, ...store.creators];
    store.pendingOnboarding = store.pendingOnboarding.map((p) =>
      p.id === itemId ? { ...p, status: 'approved' } : p
    );
    await writeErpStoreAsync(store);
    return NextResponse.json({
      creator: newCreator,
      creators: store.creators,
      pendingOnboarding: store.pendingOnboarding,
    });
  }

  if (action === 'reject') {
    store.pendingOnboarding = store.pendingOnboarding.map((p) =>
      p.id === itemId ? { ...p, status: 'rejected' } : p
    );
    await writeErpStoreAsync(store);
    return NextResponse.json({ pendingOnboarding: store.pendingOnboarding });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
