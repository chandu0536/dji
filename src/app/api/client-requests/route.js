import { NextResponse } from 'next/server';
import { readErpStoreAsync, writeErpStoreAsync } from '../../../lib/erpStore';

export async function GET() {
  const store = await readErpStoreAsync();
  return NextResponse.json({ clientRequests: store.clientRequests });
}

export async function POST(request) {
  const req = await request.json();
  const store = await readErpStoreAsync();
  store.clientRequests = [req, ...store.clientRequests];
  await writeErpStoreAsync(store);
  return NextResponse.json({ request: req, clientRequests: store.clientRequests });
}

export async function PATCH(request) {
  const { reqId } = await request.json();
  const store = await readErpStoreAsync();
  const req = store.clientRequests.find((r) => r.id === reqId);

  if (!req) {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 });
  }

  store.campaigns = store.campaigns.map((camp) => {
    if (camp.id !== req.campaignId) return camp;
    const existingCreators = new Set(camp.trackerRows.map((r) => r.creatorId));
    const addedRows = req.items
      .filter((it) => !existingCreators.has(it.creatorId))
      .map((it) => ({
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        location: it.requestedLocation,
        creatorId: it.creatorId,
        lockedCreatorPrice: it.creatorCost,
        clientPrice: it.clientPrice,
        contacted: false,
        clientApproval: 'Approved',
        shootTimeDate: 'Call & Schedule',
        draftVideoBy: 'TBD',
        shootDone: false,
        draftGiven: false,
        contentApproved: false,
        posted: false,
        reelUrl: '',
        views: 0,
        deadlineSlip: false,
        payoutStatus: 'Pending',
        payoutScreenshot: null,
      }));
    return { ...camp, trackerRows: [...camp.trackerRows, ...addedRows] };
  });

  store.clientRequests = store.clientRequests.map((r) =>
    r.id === reqId ? { ...r, status: 'assigned' } : r
  );

  await writeErpStoreAsync(store);
  return NextResponse.json({
    campaigns: store.campaigns,
    clientRequests: store.clientRequests,
  });
}
