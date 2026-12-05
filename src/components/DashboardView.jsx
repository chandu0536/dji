'use client';

import React, { useEffect, useState } from 'react';
import {
  Users,
  Clock,
  CheckCircle2,
  Clapperboard,
  Eye,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  IndianRupee,
  ShieldAlert,
  Edit3,
  Trash2,
  MapPin,
  Plus,
  X,
} from 'lucide-react';
import { resolveBranchToDistrict } from '../data/locations';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  computeCampaignStats,
  formatINR,
  formatViews,
  getCooldownStatus,
  getPaymentCountdown,
} from '../utils/helpers';

export default function DashboardView({
  campaign,
  allCampaigns,
  clientCampaigns = [],
  activeClient = null,
  creatorsMap,
  role,
  bufferDays = 25,
  onNavigate,
  onSelectCampaign,
  onNewOccasion,
  onEditCampaign,
  onDeleteCampaign,
  onUpdateBranches,
}) {
  const stats = computeCampaignStats(campaign);
  const isClient = role === 'client';
  const [mounted, setMounted] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'Active' | 'Completed'
  const [branchInput, setBranchInput] = useState('');

  const campaignBranches =
    campaign.branches && campaign.branches.length > 0
      ? campaign.branches
      : (campaign.shortlistSlots || []).map((s) => s.location).filter(Boolean);

  const postedNetBill = (campaign.trackerRows || [])
    .filter((r) => r.posted)
    .reduce(
      (sum, r) => sum + (isClient ? Number(r.clientPrice) || 0 : Number(r.lockedCreatorPrice) || 0),
      0
    );

  const filteredClientCampaigns = clientCampaigns.filter((c) => {
    if (statusFilter === 'ALL') return true;
    return c.status === statusFilter;
  });
  const ongoingCount = clientCampaigns.filter((c) => c.status === 'Active').length;
  const upcomingCount = clientCampaigns.filter((c) => c.status === 'Upcoming').length;
  const completedCount = clientCampaigns.filter((c) => c.status === 'Completed').length;

  useEffect(() => {
    setMounted(true);
  }, []);

  const needMoreLocations = (campaign.shortlistSlots || []).filter((s) => s.needMoreProfiles);

  // Detect any cooldown conflicts on approved/review creators in shortlist
  const cooldownConflicts = [];
  (campaign.shortlistSlots || []).forEach((slot) => {
    slot.options.forEach((opt) => {
      if (opt.status === 'approved' || opt.status === 'review') {
        const cd = getCooldownStatus(opt.creatorId, campaign, allCampaigns, bufferDays);
        if (cd?.inCooldown) {
          cooldownConflicts.push({
            location: slot.location,
            creator: creatorsMap[opt.creatorId],
            ...cd,
          });
        }
      }
    });
  });

  const pipelineData = [
    {
      stage: 'Contacted',
      creators: stats.contacted,
      share: stats.totalCreators ? ((stats.contacted / stats.totalCreators) * 100).toFixed(1) : '0.0',
    },
    {
      stage: 'Client Approved',
      creators: stats.clientApproved,
      share: stats.totalCreators ? ((stats.clientApproved / stats.totalCreators) * 100).toFixed(1) : '0.0',
    },
    {
      stage: 'Shoot Done',
      creators: stats.shootDone,
      share: stats.totalCreators ? ((stats.shootDone / stats.totalCreators) * 100).toFixed(1) : '0.0',
    },
    {
      stage: 'Draft Given',
      creators: stats.draftGiven,
      share: stats.totalCreators ? ((stats.draftGiven / stats.totalCreators) * 100).toFixed(1) : '0.0',
    },
    {
      stage: 'Content Approved',
      creators: stats.contentApproved,
      share: stats.totalCreators ? ((stats.contentApproved / stats.totalCreators) * 100).toFixed(1) : '0.0',
    },
    {
      stage: 'Reels Posted',
      creators: stats.posted,
      share: stats.totalCreators ? ((stats.posted / stats.totalCreators) * 100).toFixed(1) : '0.0',
    },
  ];

  const topPerformers = [...(campaign.trackerRows || [])]
    .filter((r) => r.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);

  const countdown = getPaymentCountdown(campaign.reportSubmittedDate);

  return (
    <div className="space-y-6">
      {!isClient && activeClient && clientCampaigns.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {activeClient.name} — Campaigns & Occasions
              </h2>
              <p className="text-xs text-slate-500">
                Filter Ongoing, Upcoming, or Completed occasions, or click any occasion to open its Tracker Sheet.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'ALL', label: `All (${clientCampaigns.length})` },
                { id: 'Active', label: `Ongoing (${ongoingCount})` },
                { id: 'Upcoming', label: `Upcoming (${upcomingCount})` },
                { id: 'Completed', label: `Completed (${completedCount})` },
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setStatusFilter(btn.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                    statusFilter === btn.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
              {onNewOccasion && (
                <button
                  onClick={onNewOccasion}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  + New Occasion
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredClientCampaigns.map((camp) => {
              const s = computeCampaignStats(camp);
              const isCurrent = camp.id === campaign.id;
              return (
                <div
                  key={camp.id}
                  onClick={() => onSelectCampaign && onSelectCampaign(camp.id)}
                  className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                    isCurrent
                      ? 'border-indigo-600 bg-indigo-50/60'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-slate-900 truncate">{camp.name}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          camp.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : camp.status === 'Upcoming'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {camp.status === 'Active'
                          ? 'Ongoing'
                          : camp.status === 'Upcoming'
                            ? 'Upcoming'
                            : 'Completed'}
                      </span>
                      {onEditCampaign && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditCampaign(camp);
                          }}
                          className="p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                          title="Edit Occasion"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      )}
                      {onDeleteCampaign && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCampaign(camp);
                          }}
                          className="p-1 rounded hover:bg-rose-100 text-rose-600 cursor-pointer"
                          title="Delete Occasion"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    {s.totalCreators} Influencers • {s.posted} Posted
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Influencer & Reel Campaign Dashboard
            </h2>
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                campaign.status === 'Active'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : campaign.status === 'Upcoming'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
              }`}
            >
              {campaign.status === 'Active'
                ? 'Ongoing'
                : campaign.status === 'Upcoming'
                  ? 'Upcoming'
                  : 'Completed'}
            </span>
            {countdown && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                Payment Countdown: {countdown.remaining} days left
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Campaign: <span className="font-semibold text-slate-700">{campaign.name}</span> •{' '}
            {campaign.startDate} to {campaign.endDate} • Client:{' '}
            <span className="font-semibold text-slate-700">{campaign.client}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!isClient && onEditCampaign && (
            <button
              type="button"
              onClick={() => onEditCampaign(campaign)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-300 transition cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Occasion
            </button>
          )}
          {isClient && (
            <button
              onClick={() => onNavigate('shortlist')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition cursor-pointer"
            >
              Review & Approve Profiles
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Campaign Branches / Target Districts (Editable in Project Overview) */}
      {!isClient && onUpdateBranches && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" />
                {activeClient?.name || campaign.client} — {campaign.name} Branches & Target Districts
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Add branches (e.g., NAD, Gajuwaka, Guntur). Local branches automatically map to their District and prioritize matching influencers in Add Influencers.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {campaignBranches.length === 0 ? (
              <span className="text-xs text-slate-400">No branches added yet.</span>
            ) : (
              campaignBranches.map((br) => {
                const dist = resolveBranchToDistrict(br);
                return (
                  <span
                    key={br}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200"
                  >
                    <span>{br}</span>
                    {dist && dist !== br.toUpperCase() && (
                      <span className="text-[10px] font-semibold text-emerald-600">→ {dist}</span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBranches(
                          campaign.id,
                          campaignBranches.filter((b) => b !== br)
                        )
                      }
                      className="text-emerald-600 hover:text-rose-600 cursor-pointer"
                      title={`Remove ${br}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                );
              })
            )}
          </div>

          <div className="flex gap-2 max-w-md">
            <input
              type="text"
              value={branchInput}
              onChange={(e) => setBranchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && branchInput.trim()) {
                  e.preventDefault();
                  const next = branchInput.trim().toUpperCase();
                  if (!campaignBranches.some((b) => b.toUpperCase() === next)) {
                    onUpdateBranches(campaign.id, [...campaignBranches, next]);
                  }
                  setBranchInput('');
                }
              }}
              placeholder="Add branch (e.g. NAD, Gajuwaka, Guntur)..."
              className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={() => {
                if (!branchInput.trim()) return;
                const next = branchInput.trim().toUpperCase();
                if (!campaignBranches.some((b) => b.toUpperCase() === next)) {
                  onUpdateBranches(campaign.id, [...campaignBranches, next]);
                }
                setBranchInput('');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Branch
            </button>
          </div>
        </div>
      )}

      {/* Urgent Action Alerts (MoM Pain Points) */}
      {(needMoreLocations.length > 0 || stats.deadlineSlips > 0 || (!isClient && cooldownConflicts.length > 0)) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {needMoreLocations.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-amber-900">
                  Need More Profiles ({needMoreLocations.length} Locations)
                </p>
                <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                  {needMoreLocations.map((l) => l.location).join(', ')}
                </p>
                <button
                  onClick={() => onNavigate('shortlist')}
                  className="text-xs font-semibold text-amber-900 underline mt-1.5 cursor-pointer"
                >
                  Add options from Master Pool →
                </button>
              </div>
            </div>
          )}

          {stats.deadlineSlips > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start gap-3">
              <Clock className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-rose-900">
                  24h Turnaround Slippage Alert ({stats.deadlineSlips})
                </p>
                <p className="text-xs text-rose-800 mt-1">
                  Draft approved but Reel Link not posted yet. Follow up immediately.
                </p>
                <button
                  onClick={() => onNavigate('tracker')}
                  className="text-xs font-semibold text-rose-900 underline mt-1.5 cursor-pointer"
                >
                  View overdue rows in Tracker →
                </button>
              </div>
            </div>
          )}

          {!isClient && cooldownConflicts.length > 0 && (
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-orange-900">
                  25–30 Day Repeat-Creator Warning ({cooldownConflicts.length})
                </p>
                <p className="text-xs text-orange-800 mt-1">
                  {cooldownConflicts
                    .map((c) => `@${c.creator?.handle} (${c.daysAgo}d ago in ${c.campaignName})`)
                    .join('; ')}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          title="Total Influencers"
          subtitle="Active Campaign Roster"
          value={stats.totalCreators}
          icon={Users}
          color="indigo"
        />
        <KpiCard
          title="Shoot Pending"
          subtitle="Awaiting Content Capture"
          value={stats.shootPending}
          icon={Clock}
          color={stats.shootPending > 0 ? 'amber' : 'slate'}
        />
        <KpiCard
          title="Shoot Completed"
          subtitle="Shoot Done"
          value={stats.shootDone}
          icon={CheckCircle2}
          color="blue"
        />
        <KpiCard
          title="Reels Posted"
          subtitle={`${stats.totalCreators ? ((stats.posted / stats.totalCreators) * 100).toFixed(1) : 0}% Posted`}
          value={stats.posted}
          icon={Clapperboard}
          color="emerald"
        />
        <KpiCard
          title="Net Bill (Posted)"
          subtitle={isClient ? `Billed for ${stats.posted} posted` : `Payable for ${stats.posted} posted`}
          value={formatINR(postedNetBill)}
          icon={IndianRupee}
          color="emerald"
        />
      </div>

      {/* Middle Section: KPI & Budget Summary Table + Pipeline Stage Distribution Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Excel-style KPI & Budget Summary */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-slate-800 text-white flex items-center justify-between">
            <h3 className="text-sm font-semibold tracking-wide uppercase">KPI & Budget Summary</h3>
            <span className="text-xs text-slate-300">Live Sheet Sync</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-indigo-900 text-white text-xs">
                  <th className="py-2 px-3 font-semibold">KPI / Metric</th>
                  <th className="py-2 px-3 font-semibold text-right">Value</th>
                  <th className="py-2 px-3 font-semibold text-right">Target</th>
                  <th className="py-2 px-3 font-semibold">Notes / Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                <SummaryRow label="Total Influencers" value={stats.totalCreators} target="15+" note="Active roster" />
                <SummaryRow label="Shoot Pending" value={stats.shootPending} target="0" note="Awaiting shoot" />
                <SummaryRow
                  label="Shoot Completed"
                  value={stats.shootDone}
                  target={stats.totalCreators}
                  note={`${stats.totalCreators ? ((stats.shootDone / stats.totalCreators) * 100).toFixed(1) : 0}%`}
                />
                <SummaryRow
                  label="Reels Posted"
                  value={stats.posted}
                  target={stats.totalCreators}
                  note={`${stats.totalCreators ? ((stats.posted / stats.totalCreators) * 100).toFixed(1) : 0}%`}
                />
                {!isClient && (
                  <>
                    <SummaryRow
                      label="Creator Payout (Locked)"
                      value={formatINR(stats.totalQuoted)}
                      target="-"
                      note="Locked campaign quotes"
                    />
                    <SummaryRow
                      label="Client Billing (Our Price)"
                      value={formatINR(stats.totalClientPrice)}
                      target={formatINR(campaign.clientTotalBudget)}
                      note="Client package billing"
                    />
                    <SummaryRow
                      label="Net Bill (Posted Reels)"
                      value={formatINR(postedNetBill)}
                      target={`${stats.posted} Posted`}
                      note="Amount payable for posted reels"
                      highlight
                    />
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pipeline Stage Distribution Chart + Table */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-slate-800 text-white flex items-center justify-between">
            <h3 className="text-sm font-semibold tracking-wide uppercase">
              Pipeline Stage Distribution — Creators per Stage
            </h3>
            <span className="text-xs text-slate-300">6-Step Workflow</span>
          </div>

          <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center flex-1">
            <div className="md:col-span-7 h-64">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={pipelineData}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 25, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis
                      type="category"
                      dataKey="stage"
                      width={110}
                      tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }}
                    />
                    <Tooltip
                      formatter={(val) => [`${val} Creators`, 'Count']}
                      contentStyle={{ borderRadius: '8px', borderColor: '#cbd5e1', fontSize: '12px' }}
                    />
                    <Bar dataKey="creators" radius={[0, 6, 6, 0]} barSize={22}>
                      {pipelineData.map((entry, idx) => (
                        <Cell
                          key={entry.stage}
                          fill={idx === pipelineData.length - 1 ? '#10b981' : '#4f46e5'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full bg-slate-50 rounded-lg animate-pulse" />
              )}
            </div>

            <div className="md:col-span-5 border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-indigo-900 text-white">
                  <tr>
                    <th className="py-2 px-2.5">Pipeline Stage</th>
                    <th className="py-2 px-2.5 text-right">Creators</th>
                    <th className="py-2 px-2.5 text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {pipelineData.map((p) => (
                    <tr key={p.stage} className="hover:bg-slate-50">
                      <td className="py-2 px-2.5 font-medium text-slate-700">{p.stage}</td>
                      <td className="py-2 px-2.5 text-right font-semibold">{p.creators}</td>
                      <td className="py-2 px-2.5 text-right text-slate-500">{p.share}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Top Performing Reels */}
      {topPerformers.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">Top Performing Reels</h3>
            </div>
            <button
              onClick={() => onNavigate('tracker')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              View All {stats.totalCreators} Creators →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {topPerformers.map((row, idx) => {
              const creator = creatorsMap[row.creatorId];
              return (
                <div
                  key={row.id}
                  className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/70 hover:bg-white hover:shadow-xs transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                      #{idx + 1} • {row.location}
                    </span>
                  </div>
                  <p className="font-semibold text-sm text-slate-900 mt-2 truncate">
                    @{creator?.handle || row.creatorId}
                  </p>
                  <p className="text-lg font-bold text-emerald-700 mt-1">
                    {formatViews(row.views)} <span className="text-xs font-normal text-slate-500">views</span>
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ title, subtitle, value, icon: Icon, color = 'indigo' }) {
  const colorMap = {
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    slate: 'bg-slate-100 text-slate-600 border-slate-200',
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</span>
        <div className={`p-1.5 rounded-lg border ${colorMap[color]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div className="mt-2">
        <p className="text-2xl font-extrabold text-slate-900 tracking-tight">{value}</p>
        <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>
      </div>
    </div>
  );
}

function SummaryRow({ label, value, target, note, highlight }) {
  return (
    <tr className={highlight ? 'bg-emerald-50/70 font-semibold' : 'hover:bg-slate-50'}>
      <td className="py-2 px-3 text-slate-800">{label}</td>
      <td className="py-2 px-3 text-right font-semibold text-slate-900">{value}</td>
      <td className="py-2 px-3 text-right text-slate-500">{target}</td>
      <td className="py-2 px-3 text-slate-600 text-xs">{note}</td>
    </tr>
  );
}
