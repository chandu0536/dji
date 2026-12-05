import { NextResponse } from 'next/server';
import {
  readErpStoreAsync,
  sanitizeStoreForClient,
  writeErpStoreAsync,
} from '../../../lib/erpStore';
import { hashPassword } from '../../../lib/password';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = await readErpStoreAsync();
  return NextResponse.json(
    { clients: sanitizeStoreForClient(store).clients },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  );
}

export async function POST(request) {
  const newClient = await request.json();
  if (!newClient?.name || !newClient?.username || !newClient?.password) {
    return NextResponse.json(
      { error: 'Company Name, Username, and Password are required' },
      { status: 400 }
    );
  }

  const store = await readErpStoreAsync();
  const duplicateUser = store.clients.some(
    (c) => c.username.toLowerCase() === newClient.username.trim().toLowerCase()
  );
  if (duplicateUser) {
    return NextResponse.json(
      { error: 'Client username already exists' },
      { status: 409 }
    );
  }

  const cleanClient = {
    ...newClient,
    id: newClient.id || `client-${Date.now()}`,
    username: newClient.username.trim(),
    password: hashPassword(newClient.password),
    portalPassword: newClient.password.trim(),
    passwordVersion: 1,
    createdAt: newClient.createdAt || new Date().toISOString().slice(0, 10),
  };
  delete cleanClient.initialEventConfig;

  store.clients = [cleanClient, ...store.clients];
  await writeErpStoreAsync(store);

  const { password: _pwd, ...safeClient } = cleanClient;
  return NextResponse.json({
    client: { ...safeClient, hasPassword: true },
    clients: sanitizeStoreForClient(store).clients,
  });
}

export async function PATCH(request) {
  const body = await request.json();
  if (!body?.id || !body?.name) {
    return NextResponse.json(
      { error: 'Client ID and Company Name are required' },
      { status: 400 }
    );
  }

  const store = await readErpStoreAsync();
  const existing = store.clients.find((c) => c.id === body.id);
  if (!existing) {
    return NextResponse.json({ error: 'Client not found' }, { status: 404 });
  }

  const updatedClient = {
    ...existing,
    name: body.name.trim(),
    shortName: (body.shortName || existing.shortName).trim(),
    industry: (body.industry ?? existing.industry).trim(),
    logo: body.logo !== undefined ? body.logo : existing.logo,
    pocName: (body.pocName ?? existing.pocName).trim(),
    pocPhone: (body.pocPhone ?? existing.pocPhone).trim(),
    username: (body.username || existing.username).trim(),
    password:
      body.password && body.password.trim()
        ? hashPassword(body.password.trim())
        : existing.password,
    portalPassword:
      body.password && body.password.trim()
        ? body.password.trim()
        : existing.portalPassword,
    passwordVersion:
      body.password && body.password.trim()
        ? (Number(existing.passwordVersion) || 1) + 1
        : Number(existing.passwordVersion) || 1,
  };

  store.clients = store.clients.map((c) => (c.id === body.id ? updatedClient : c));
  await writeErpStoreAsync(store);

  const { password: _pwd, ...safeClient } = updatedClient;
  return NextResponse.json({
    client: { ...safeClient, hasPassword: true },
    clients: sanitizeStoreForClient(store).clients,
  });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Client ID is required' }, { status: 400 });
  }

  const store = await readErpStoreAsync();
  store.clients = store.clients.filter((c) => c.id !== id);
  store.campaigns = store.campaigns.filter((camp) => camp.clientId !== id);
  await writeErpStoreAsync(store);

  return NextResponse.json({
    clients: sanitizeStoreForClient(store).clients,
    campaigns: store.campaigns,
  });
}
