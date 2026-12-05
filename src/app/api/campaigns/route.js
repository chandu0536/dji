import { NextResponse } from 'next/server';
import { readErpStoreAsync, writeErpStoreAsync } from '../../../lib/erpStore';
import { DEFAULT_MARKUP_INR } from '../../../data/mockData';
import { detectPlatformFromUrl, TODAY_ISO } from '../../../utils/helpers';

export async function GET() {
  const store = await readErpStoreAsync();
  return NextResponse.json({ campaigns: store.campaigns });
}

export async function POST(request) {
  const newCamp = await request.json();
  if (!newCamp?.name) {
    return NextResponse.json({ error: 'Campaign name is required' }, { status: 400 });
  }
  const store = await readErpStoreAsync();
  store.campaigns = [newCamp, ...store.campaigns];
  await writeErpStoreAsync(store);
  return NextResponse.json({ campaign: newCamp, campaigns: store.campaigns });
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Campaign ID is required' }, { status: 400 });
  }
  const store = await readErpStoreAsync();
  store.campaigns = store.campaigns.filter((c) => c.id !== id);
  await writeErpStoreAsync(store);
  return NextResponse.json({ campaigns: store.campaigns });
}

export async function PATCH(request) {
  const body = await request.json();
  const { action, campaignId } = body;
  const store = await readErpStoreAsync();

  const creatorsMap = {};
  store.creators.forEach((c) => {
    creatorsMap[c.id] = c;
  });

  if (action === 'updateShortlistOption') {
    const { slotId, creatorId, updates } = body;
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      let targetLocation = '';
      const updatedSlots = camp.shortlistSlots.map((slot) => {
        if (slot.id !== slotId) return slot;
        targetLocation = slot.location;
        return {
          ...slot,
          options: slot.options.map((opt) =>
            opt.creatorId === creatorId ? { ...opt, ...updates } : opt
          ),
        };
      });

      let updatedTrackerRows = [...(camp.trackerRows || [])];
      if (updates?.status === 'approved' && targetLocation) {
        const alreadyInTracker = updatedTrackerRows.some(
          (r) => r.location === targetLocation && r.creatorId === creatorId
        );
        if (!alreadyInTracker) {
          const c = creatorsMap[creatorId];
          const lockedRate = Number(c?.quotedRate) || 0;
          const clientRate = c?.clientRate != null ? Number(c.clientRate) : 0;
          updatedTrackerRows.push({
            id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            location: targetLocation,
            creatorId,
            lockedCreatorPrice: lockedRate,
            clientPrice: clientRate,
            contacted: false,
            clientApproval: 'Approved',
            shootTimeDate: 'TBD',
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
          });
        }
      } else if (updates?.status === 'rejected' && targetLocation) {
        updatedTrackerRows = updatedTrackerRows.filter(
          (r) => !(r.location === targetLocation && r.creatorId === creatorId && !r.posted)
        );
      }

      return {
        ...camp,
        shortlistSlots: updatedSlots,
        trackerRows: updatedTrackerRows,
      };
    });
  } else if (action === 'addShortlistOption') {
    const { slotId, newOption } = body;
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        shortlistSlots: camp.shortlistSlots.map((slot) =>
          slot.id !== slotId
            ? slot
            : { ...slot, options: [...slot.options, newOption] }
        ),
      };
    });
  } else if (action === 'toggleNeedMore') {
    const { slotId } = body;
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        shortlistSlots: camp.shortlistSlots.map((slot) =>
          slot.id === slotId
            ? { ...slot, needMoreProfiles: !slot.needMoreProfiles }
            : slot
        ),
      };
    });
  } else if (action === 'bulkShareToClient') {
    const { creatorIds = [], preferredLocation = null } = body;
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      const updatedSlots = [...(camp.shortlistSlots || [])];

      creatorIds.forEach((cid) => {
        const creator = creatorsMap[cid];
        if (!creator) return;
        const locName = (preferredLocation || creator.hometown || 'GENERAL').toUpperCase();
        const existingIdx = updatedSlots.findIndex(
          (s) => s.location.toUpperCase() === locName
        );
        const optionObj = {
          creatorId: cid,
          status: 'pending',
          remarks: `Shared from Pool (${creator.hometown})`,
          isNew: true,
        };

        if (existingIdx >= 0) {
          const slot = updatedSlots[existingIdx];
          if (!slot.options.some((o) => o.creatorId === cid)) {
            updatedSlots[existingIdx] = {
              ...slot,
              needMoreProfiles: false,
              options: [...slot.options, optionObj],
            };
          }
        } else {
          updatedSlots.push({
            id: `sl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            location: locName,
            needMoreProfiles: false,
            targetCount: 1,
            options: [optionObj],
          });
        }
      });

      return { ...camp, shortlistSlots: updatedSlots };
    });
  } else if (action === 'syncApprovedToTracker') {
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      const existingKeys = new Set(
        camp.trackerRows.map((r) => `${r.location}__${r.creatorId}`)
      );
      const newRows = [];
      camp.shortlistSlots.forEach((slot) => {
        slot.options
          .filter((o) => o.status === 'approved')
          .forEach((o) => {
            const key = `${slot.location}__${o.creatorId}`;
            if (!existingKeys.has(key)) {
              const c = creatorsMap[o.creatorId];
              const lockedRate = c?.quotedRate || 8000;
              newRows.push({
                id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                location: slot.location,
                creatorId: o.creatorId,
                lockedCreatorPrice: lockedRate,
                clientPrice: c?.clientRate ?? lockedRate + DEFAULT_MARKUP_INR,
                contacted: false,
                clientApproval: 'Approved',
                shootTimeDate: 'TBD',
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
              });
            }
          });
      });
      return { ...camp, trackerRows: [...camp.trackerRows, ...newRows] };
    });
  } else if (action === 'updateTrackerRow') {
    const { rowId, updates } = body;
    const enrichedUpdates = { ...updates };
    if (typeof enrichedUpdates.reelUrl === 'string') {
      enrichedUpdates.platform = detectPlatformFromUrl(enrichedUpdates.reelUrl);
    }
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        trackerRows: camp.trackerRows.map((row) =>
          row.id === rowId ? { ...row, ...enrichedUpdates } : row
        ),
      };
    });
  } else if (action === 'influencerSubmitReel') {
    const { rowId, reelUrl } = body;
    const detectedPlatform = detectPlatformFromUrl(reelUrl);
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        trackerRows: camp.trackerRows.map((row) =>
          row.id === rowId
            ? {
                ...row,
                reelUrl,
                platform: detectedPlatform,
                posted: Boolean(reelUrl),
                shootDone: true,
                draftGiven: true,
                contentApproved: true,
                deadlineSlip: false,
              }
            : row
        ),
      };
    });
  } else if (action === 'updateBranches') {
    const { branches = [] } = body;
    store.campaigns = store.campaigns.map((camp) =>
      camp.id === campaignId ? { ...camp, branches } : camp
    );
  } else if (action === 'submitFinalReport') {
    store.campaigns = store.campaigns.map((camp) =>
      camp.id === campaignId
        ? {
            ...camp,
            status: 'Completed',
            reportSubmittedDate: TODAY_ISO,
            clientPaymentStatus: 'Countdown Active',
          }
        : camp
    );
  } else if (action === 'settlePayout') {
    const { rowId, proof } = body;
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        trackerRows: camp.trackerRows.map((r) =>
          r.id === rowId ? { ...r, payoutStatus: 'Settled', payoutScreenshot: proof } : r
        ),
      };
    });
  } else if (action === 'addTrackerRow') {
    const { row, newCreator } = body;
    if (newCreator && !store.creators.some((c) => c.id === newCreator.id)) {
      store.creators = [newCreator, ...store.creators];
    }
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        trackerRows: [...(camp.trackerRows || []), row],
      };
    });
  } else if (action === 'bulkImportRows') {
    const { rows = [], newCreators = [] } = body;
    const existingHandles = new Set(store.creators.map((c) => c.handle.toLowerCase()));
    const toAdd = newCreators.filter((c) => c?.handle && !existingHandles.has(c.handle.toLowerCase()));
    if (toAdd.length > 0) {
      store.creators = [...toAdd, ...store.creators];
    }
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        trackerRows: [...(camp.trackerRows || []), ...rows],
      };
    });
    writeErpStore(store);
    return NextResponse.json({ campaigns: store.campaigns, creators: store.creators });
  } else if (action === 'updateCampaign') {
    const { updates } = body;
    store.campaigns = store.campaigns.map((camp) =>
      camp.id === campaignId ? { ...camp, ...updates } : camp
    );
  } else if (action === 'deleteTrackerRow') {
    const { rowId } = body;
    store.campaigns = store.campaigns.map((camp) => {
      if (camp.id !== campaignId) return camp;
      return {
        ...camp,
        trackerRows: (camp.trackerRows || []).filter((r) => r.id !== rowId),
      };
    });
  } else if (action === 'markClientPaid') {
    store.campaigns = store.campaigns.map((camp) =>
      camp.id === campaignId ? { ...camp, clientPaymentStatus: 'Received' } : camp
    );
  } else {
    return NextResponse.json({ error: 'Unsupported campaign action' }, { status: 400 });
  }

  await writeErpStoreAsync(store);
  return NextResponse.json({ campaigns: store.campaigns });
}
