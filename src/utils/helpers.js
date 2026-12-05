export function detectPlatformFromUrl(url) {
  const u = String(url || '').toLowerCase();
  if (!u.trim()) return '';
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'YouTube';
  if (u.includes('instagram.com') || u.includes('instagr.am')) return 'Instagram';
  return 'Other';
}

export function extractYouTubeVideoId(url) {
  const s = String(url || '');
  const shortMatch = s.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  if (shortMatch?.[1]) return shortMatch[1];
  const shortsMatch = s.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/);
  if (shortsMatch?.[1]) return shortsMatch[1];
  const watchMatch = s.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (watchMatch?.[1]) return watchMatch[1];
  return null;
}

export function categorizeCreator(followers) {
  const f = Number(followers) || 0;
  if (f <= 0) return 'Pending';
  if (f >= 200000) return 'Macro';
  if (f >= 100000) return 'Micro';
  if (f >= 50000) return 'Nano';
  if (f >= 15000) return 'Mini-Nano';
  return 'Barter';
}

export function getTierBadgeClass(tier) {
  switch (tier) {
    case 'Macro':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'Micro':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'Nano':
      return 'bg-teal-100 text-teal-800 border-teal-200';
    case 'Mini-Nano':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'Barter':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function formatINR(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatFollowers(count) {
  const num = Number(count) || 0;
  if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
  if (num >= 1000) {
    const k = num / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return String(num);
}

export function formatViews(count) {
  return new Intl.NumberFormat('en-IN').format(Number(count) || 0);
}

// Reference date matching MoM Dec 4, 2026
export const TODAY_ISO = '2026-12-04';

export function daysBetween(dateA, dateB) {
  const a = new Date(dateA);
  const b = new Date(dateB);
  const diff = Math.abs(b.getTime() - a.getTime());
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

export const DEFAULT_BUFFER_DAYS = 25;

/**
 * Finds the most recent campaign for the same client where the creator participated
 * and evaluates against the configurable bufferDays (default 25 days).
 */
export function getClientCooldownStatus(
  creatorId,
  clientId,
  allCampaigns,
  bufferDays = DEFAULT_BUFFER_DAYS,
  excludeCampaignId = null,
  referenceDate = TODAY_ISO
) {
  let closest = null;

  for (const camp of allCampaigns || []) {
    if (excludeCampaignId && camp.id === excludeCampaignId) continue;
    if (clientId && camp.clientId && camp.clientId !== clientId) continue;

    const usedInTracker = camp.trackerRows?.some(
      (r) => r.creatorId === creatorId && (r.posted || r.clientApproval === 'Approved')
    );
    const usedInShortlist = camp.shortlistSlots?.some((s) =>
      s.options?.some((o) => o.creatorId === creatorId && o.status === 'approved')
    );

    if (usedInTracker || usedInShortlist) {
      const contentDate = camp.endDate || camp.startDate || TODAY_ISO;
      const days = daysBetween(contentDate, referenceDate);
      if (!closest || days < closest.daysAgo) {
        closest = {
          inCooldown: days < bufferDays,
          daysAgo: days,
          daysRemaining: Math.max(0, bufferDays - days),
          bufferDays,
          campaignName: camp.name,
          lastContentDate: contentDate,
        };
      }
    }
  }

  return closest;
}

/**
 * Checks if a creator was already used in another campaign for the same client
 * within bufferDays (default 25 days) of the current campaign's start date.
 */
export function getCooldownStatus(
  creatorId,
  currentCampaign,
  allCampaigns,
  bufferDays = DEFAULT_BUFFER_DAYS
) {
  if (!currentCampaign) return null;
  const targetDate = currentCampaign.startDate || TODAY_ISO;
  return getClientCooldownStatus(
    creatorId,
    currentCampaign.clientId,
    allCampaigns,
    bufferDays,
    currentCampaign.id,
    targetDate
  );
}

/**
 * Checks if the same creator is already approved in a DIFFERENT location/branch slot
 * in the same campaign (e.g., VJW 1 & VJW 3).
 */
export function getBranchConflict(creatorId, currentSlotId, shortlistSlots) {
  const conflicts = [];
  for (const slot of shortlistSlots || []) {
    if (slot.id === currentSlotId) continue;
    const isApprovedHere = slot.options?.some(
      (opt) => opt.creatorId === creatorId && opt.status === 'approved'
    );
    if (isApprovedHere) {
      conflicts.push(slot.location);
    }
  }
  return conflicts;
}

export function getPaymentCountdown(reportSubmittedDate) {
  if (!reportSubmittedDate) return null;
  const elapsed = daysBetween(reportSubmittedDate, TODAY_ISO);
  const remaining = Math.max(0, 30 - elapsed);
  return {
    elapsed,
    remaining,
    dueDate: new Date(new Date(reportSubmittedDate).getTime() + 30 * 86400000)
      .toISOString()
      .slice(0, 10),
  };
}

export function computeCampaignStats(campaign) {
  const rows = campaign?.trackerRows || [];
  const totalCreators = rows.length;
  const contacted = rows.filter((r) => r.contacted).length;
  const clientApproved = rows.filter((r) => r.clientApproval === 'Approved').length;
  const shootDone = rows.filter((r) => r.shootDone).length;
  const shootPending = totalCreators - shootDone;
  const draftGiven = rows.filter((r) => r.draftGiven).length;
  const contentApproved = rows.filter((r) => r.contentApproved).length;
  const posted = rows.filter((r) => r.posted).length;
  const totalQuoted = rows.reduce((s, r) => s + (Number(r.lockedCreatorPrice) || 0), 0);
  const totalClientPrice = rows.reduce((s, r) => s + (Number(r.clientPrice) || 0), 0);
  const netProfit = totalClientPrice - totalQuoted;
  const marginPct = totalClientPrice > 0 ? ((netProfit / totalClientPrice) * 100).toFixed(1) : '0.0';
  const totalViews = rows.reduce((s, r) => s + (Number(r.views) || 0), 0);
  const avgViews = posted > 0 ? Math.round(totalViews / posted) : 0;
  const deadlineSlips = rows.filter((r) => r.deadlineSlip && !r.posted).length;

  return {
    totalCreators,
    contacted,
    clientApproved,
    shootDone,
    shootPending,
    draftGiven,
    contentApproved,
    posted,
    totalQuoted,
    totalClientPrice,
    netProfit,
    marginPct,
    totalViews,
    avgViews,
    deadlineSlips,
  };
}

// ======================== EXPORT PLUGINS ========================

export async function exportCampaignToExcel(campaign, creatorsMap, includeInternalMargin = true) {
  const XLSX = await import('xlsx');
  const rows = (campaign.trackerRows || []).map((row, idx) => {
    const c = creatorsMap[row.creatorId] || {};
    const base = {
      'S.No': idx + 1,
      Location: row.location,
      'Creator Name': c.name || row.creatorId,
      'Instagram Handle': `@${c.handle || ''}`,
      'Profile URL': c.instagramUrl || '',
      Followers: c.followers || 0,
      Category: categorizeCreator(c.followers || 0),
      Contacted: row.contacted ? 'Yes' : 'No',
      'Client Approval': row.clientApproval,
      'Shoot Time & Date': row.shootTimeDate || '-',
      'Draft Video By': row.draftVideoBy || '-',
      'Shoot Done': row.shootDone ? 'Yes' : 'No',
      'Draft Given': row.draftGiven ? 'Yes' : 'No',
      Approved: row.contentApproved ? 'Yes' : 'No',
      Posted: row.posted ? 'Yes' : 'No',
      'Reel URL': row.reelUrl || '-',
      Views: row.views || 0,
    };
    if (includeInternalMargin) {
      return {
        ...base,
        'Creator Quoted (Locked)': row.lockedCreatorPrice,
        'Client Billing (Our Price)': row.clientPrice,
        'Net Margin (INR)': row.clientPrice - row.lockedCreatorPrice,
        'PhonePe Number': c.phonePe || c.mobile || '',
        'Payout Status': row.payoutStatus,
      };
    }
    return base;
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Campaign Report');
  const safeName = campaign.name.replace(/[^a-z0-9]+/gi, '_');
  XLSX.writeFile(wb, `DigiTweets_Sathya_${safeName}.xlsx`);
}

export async function exportCampaignToPDF(campaign, creatorsMap) {
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const doc = new jsPDF({ orientation: 'landscape' });
  const stats = computeCampaignStats(campaign);

  doc.setFillColor(30, 41, 59);
  doc.rect(0, 0, 297, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(`DigiTweets × SATHYA — Final Campaign Report`, 14, 12);
  doc.setFontSize(10);
  doc.text(
    `${campaign.name}  |  Creators: ${stats.totalCreators}  |  Reels Posted: ${stats.posted}/${stats.totalCreators}  |  Total Views: ${formatViews(stats.totalViews)}`,
    14,
    20
  );

  const tableRows = (campaign.trackerRows || []).map((row, idx) => {
    const c = creatorsMap[row.creatorId] || {};
    return [
      idx + 1,
      row.location,
      `@${c.handle || row.creatorId}`,
      formatFollowers(c.followers || 0),
      categorizeCreator(c.followers || 0),
      row.posted ? 'Posted' : 'In Progress',
      row.reelUrl || 'Pending',
      formatViews(row.views || 0),
    ];
  });

  autoTable(doc, {
    startY: 32,
    head: [['#', 'Location', 'Influencer Handle', 'Followers', 'Tier', 'Status', 'Reel URL', 'Views']],
    body: tableRows,
    styles: { fontSize: 8.5, cellPadding: 3 },
    headStyles: { fillColor: [55, 48, 163], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  const safeName = campaign.name.replace(/[^a-z0-9]+/gi, '_');
  doc.save(`Sathya_Final_Report_${safeName}.pdf`);
}

export async function exportCampaignToPPT(campaign, creatorsMap) {
  const { default: PptxGenJS } = await import('pptxgenjs');
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  const stats = computeCampaignStats(campaign);

  // Slide 1: Cover Slide
  const cover = pptx.addSlide();
  cover.background = { color: '1E1B4B' };
  cover.addText('DigiTweets × SATHYA', {
    x: 0.8,
    y: 1.4,
    w: 8.4,
    h: 0.8,
    fontSize: 34,
    bold: true,
    color: 'FFFFFF',
  });
  cover.addText(`Proof-of-Work & Final Campaign Report\n${campaign.name}`, {
    x: 0.8,
    y: 2.3,
    w: 8.4,
    h: 1.2,
    fontSize: 20,
    color: 'C7D2FE',
  });
  cover.addText(`Generated on ${TODAY_ISO}  •  Automated Campaign Portal`, {
    x: 0.8,
    y: 4.5,
    w: 8.4,
    h: 0.4,
    fontSize: 12,
    color: '94A3B8',
  });

  // Slide 2: KPI Summary Slide
  const kpiSlide = pptx.addSlide();
  kpiSlide.addText(`${campaign.name} — Performance Summary`, {
    x: 0.6,
    y: 0.4,
    w: 8.8,
    h: 0.5,
    fontSize: 22,
    bold: true,
    color: '1E293B',
  });

  const kpiBoxes = [
    { label: 'Total Creators', val: String(stats.totalCreators) },
    { label: 'Reels Posted', val: `${stats.posted} / ${stats.totalCreators}` },
    { label: 'Total Views', val: formatViews(stats.totalViews) },
    { label: 'Avg Views / Reel', val: formatViews(stats.avgViews) },
  ];
  kpiBoxes.forEach((b, i) => {
    const x = 0.6 + i * 2.25;
    kpiSlide.addShape(pptx.ShapeType.roundRect, {
      x,
      y: 1.2,
      w: 2.05,
      h: 1.3,
      fill: { color: 'F1F5F9' },
      line: { color: 'CBD5E1', width: 1 },
    });
    kpiSlide.addText(b.val, { x, y: 1.35, w: 2.05, h: 0.6, align: 'center', fontSize: 20, bold: true, color: '3730A3' });
    kpiSlide.addText(b.label, { x, y: 1.95, w: 2.05, h: 0.4, align: 'center', fontSize: 11, color: '475569' });
  });

  // Slide 3+: Creator Proof Table (chunked 8 per slide)
  const rows = campaign.trackerRows || [];
  const chunkSize = 8;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const slide = pptx.addSlide();
    slide.addText(`Reel Proof-of-Work (${i + 1}–${i + chunk.length} of ${rows.length})`, {
      x: 0.5,
      y: 0.35,
      w: 9,
      h: 0.45,
      fontSize: 18,
      bold: true,
      color: '1E293B',
    });

    const tableData = [
      [
        { text: 'Location', options: { bold: true, fill: '3730A3', color: 'FFFFFF' } },
        { text: 'Influencer Handle', options: { bold: true, fill: '3730A3', color: 'FFFFFF' } },
        { text: 'Followers', options: { bold: true, fill: '3730A3', color: 'FFFFFF' } },
        { text: 'Views', options: { bold: true, fill: '3730A3', color: 'FFFFFF' } },
        { text: 'Reel URL', options: { bold: true, fill: '3730A3', color: 'FFFFFF' } },
      ],
      ...chunk.map((r) => {
        const c = creatorsMap[r.creatorId] || {};
        return [
          r.location,
          `@${c.handle || r.creatorId}`,
          formatFollowers(c.followers || 0),
          formatViews(r.views || 0),
          r.reelUrl || 'Pending',
        ];
      }),
    ];

    slide.addTable(tableData, {
      x: 0.5,
      y: 0.95,
      w: 9.0,
      fontSize: 10,
      border: { pt: 1, color: 'CBD5E1' },
      rowH: 0.45,
    });
  }

  const safeName = campaign.name.replace(/[^a-z0-9]+/gi, '_');
  await pptx.writeFile({ fileName: `Sathya_ProofOfWork_${safeName}.pptx` });
}
