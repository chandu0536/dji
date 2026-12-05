import { NextResponse } from 'next/server';
import { readErpStoreAsync, writeErpStoreAsync } from '../../../lib/erpStore';
import { hashPassword } from '../../../lib/password';

export async function GET() {
  const store = await readErpStoreAsync();
  return NextResponse.json({ creators: store.creators });
}

function normalizeHandleKey(handle) {
  return String(handle || '')
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .split('/')[0]
    .split('?')[0]
    .replace(/^@/, '')
    .trim()
    .toLowerCase();
}

function mergeCreatorUpdate(existing, incoming) {
  const pickNonEmpty = (nextVal, oldVal, placeholders = ['-', 'general', '']) => {
    const s = String(nextVal ?? '').trim();
    if (!s || placeholders.includes(s.toLowerCase())) return oldVal;
    return nextVal;
  };
  const nextQuoted = Number(incoming.quotedRate);
  const nextClientRate = Number(incoming.clientRate);
  const nextFollowers = Number(incoming.followers);
  const nextYtSubs = Number(incoming.youtubeSubscribers);

  return {
    ...existing,
    name: pickNonEmpty(incoming.name, existing.name, ['', existing.handle]),
    handle: existing.handle || incoming.handle,
    instagramUrl: pickNonEmpty(incoming.instagramUrl, existing.instagramUrl, ['']),
    hometown: pickNonEmpty(incoming.hometown, existing.hometown, ['general', '']),
    state: pickNonEmpty(incoming.state, existing.state, ['']),
    district: pickNonEmpty(incoming.district, existing.district, ['']),
    mandal: pickNonEmpty(incoming.mandal, existing.mandal, ['general', '']),
    followers: nextFollowers > 0 ? nextFollowers : existing.followers,
    quotedRate:
      !Number.isNaN(nextQuoted) && nextQuoted > 0 ? nextQuoted : existing.quotedRate,
    clientRate:
      !Number.isNaN(nextClientRate) && nextClientRate > 0
        ? nextClientRate
        : existing.clientRate,
    mobile: pickNonEmpty(incoming.mobile, existing.mobile, ['-', '']),
    phonePe: pickNonEmpty(incoming.phonePe, existing.phonePe, ['-', '']),
    paymentMethod: pickNonEmpty(incoming.paymentMethod, existing.paymentMethod, ['']),
    bankAccountName: pickNonEmpty(incoming.bankAccountName, existing.bankAccountName, ['']),
    bankName: pickNonEmpty(incoming.bankName, existing.bankName, ['']),
    bankAccountNumber: pickNonEmpty(incoming.bankAccountNumber, existing.bankAccountNumber, ['']),
    bankIfsc: pickNonEmpty(incoming.bankIfsc, existing.bankIfsc, ['']),
    youtubeUrl: incoming.youtubeUrl || existing.youtubeUrl || null,
    youtubeSubscribers: nextYtSubs > 0 ? nextYtSubs : existing.youtubeSubscribers || 0,
    compensationType: incoming.compensationType || existing.compensationType || 'Paid',
    id: existing.id,
    password: incoming.password || existing.password,
  };
}

export async function POST(request) {
  const payload = await request.json();
  const store = await readErpStoreAsync();

  if (Array.isArray(payload?.creators)) {
    const incoming = payload.creators;
    const byHandle = new Map();
    (store.creators || []).forEach((c) => {
      const key = normalizeHandleKey(c.handle || c.instagramUrl);
      if (key && !byHandle.has(key)) {
        byHandle.set(key, c);
      }
    });

    let addedCount = 0;
    let updatedCount = 0;

    incoming.forEach((item) => {
      const key = normalizeHandleKey(item?.handle || item?.instagramUrl);
      if (!key) return;
      const safeItem = item.password
        ? { ...item, password: hashPassword(item.password) }
        : item;
      if (byHandle.has(key)) {
        const existing = byHandle.get(key);
        byHandle.set(key, mergeCreatorUpdate(existing, safeItem));
        updatedCount += 1;
      } else {
        byHandle.set(key, safeItem);
        addedCount += 1;
      }
    });
    store.creators = Array.from(byHandle.values());
    await writeErpStoreAsync(store);
    return NextResponse.json({
      count: incoming.length,
      addedCount,
      updatedCount,
      creators: store.creators,
    });
  }

  if (!payload?.handle || !payload?.name) {
    return NextResponse.json({ error: 'Name and handle are required' }, { status: 400 });
  }

  const safePayload = payload.password
    ? { ...payload, password: hashPassword(payload.password) }
    : payload;

  const incomingKey = normalizeHandleKey(safePayload.handle);
  const existingByIdOrHandle = (store.creators || []).find(
    (c) => c.id === safePayload.id || (incomingKey && normalizeHandleKey(c.handle) === incomingKey)
  );
  if (existingByIdOrHandle) {
    const merged = mergeCreatorUpdate(existingByIdOrHandle, safePayload);
    store.creators = store.creators.map((c) =>
      c.id === existingByIdOrHandle.id ? merged : c
    );
  } else {
    store.creators = [safePayload, ...(store.creators || [])];
  }
  await writeErpStoreAsync(store);
  return NextResponse.json({ creator: safePayload, creators: store.creators });
}

export async function PATCH(request) {
  const { creatorId, action } = await request.json();
  const store = await readErpStoreAsync();

  if (action === 'toggleBlacklist') {
    store.creators = store.creators.map((c) =>
      c.id === creatorId
        ? {
            ...c,
            blacklisted: !c.blacklisted,
            blacklistReason: !c.blacklisted
              ? 'Flagged by Agency (Unresponsive / Timeline issue)'
              : '',
          }
        : c
    );
    await writeErpStoreAsync(store);
    return NextResponse.json({ creators: store.creators });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Creator ID is required' }, { status: 400 });
  }

  const store = await readErpStoreAsync();
  store.creators = store.creators.filter((c) => c.id !== id);
  await writeErpStoreAsync(store);
  return NextResponse.json({ creators: store.creators });
}
