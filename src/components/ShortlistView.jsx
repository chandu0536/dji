'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  X,
  ExternalLink,
  Search,
  MapPin,
  Phone,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import {
  categorizeCreator,
  formatFollowers,
  getTierBadgeClass,
} from '../utils/helpers';
import { toast } from 'sonner';

export default function ShortlistView({
  campaign,
  creatorsMap,
  role = 'agency',
  onUpdateShortlistOption,
}) {
  const isClient = role === 'client';
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedLocations, setExpandedLocations] = useState({});

  const rows = useMemo(() => {
    const slots = campaign?.shortlistSlots || [];
    const list = [];
    slots.forEach((slot) => {
      (slot.options || []).forEach((opt) => {
        const creator = creatorsMap?.[opt.creatorId];
        if (!creator) return;
        const cleanHandle = String(creator.handle || '').replace(/^@/, '').trim();
        const url =
          creator.instagramUrl && /^https?:\/\//i.test(creator.instagramUrl)
            ? creator.instagramUrl
            : cleanHandle
              ? `https://www.instagram.com/${cleanHandle}/`
              : '';
        list.push({
          slotId: slot.id,
          location: (slot.location || creator.hometown || 'GENERAL').toUpperCase(),
          creatorId: opt.creatorId,
          creator,
          handle: cleanHandle,
          url,
          followers: creator.followers,
          tier: categorizeCreator(creator.followers),
          status: opt.status || 'pending',
        });
      });
    });
    return list;
  }, [campaign, creatorsMap]);

  const counts = useMemo(() => {
    let accepted = 0;
    let rejected = 0;
    let pending = 0;
    rows.forEach((r) => {
      if (r.status === 'approved') accepted += 1;
      else if (r.status === 'rejected') rejected += 1;
      else pending += 1;
    });
    return { total: rows.length, accepted, rejected, pending };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== 'all') {
        if (statusFilter === 'accepted' && r.status !== 'approved') return false;
        if (statusFilter === 'rejected' && r.status !== 'rejected') return false;
        if (statusFilter === 'pending' && r.status !== 'pending') return false;
      }
      if (!q) return true;
      return (
        r.location.toLowerCase().includes(q) ||
        (r.creator.name || '').toLowerCase().includes(q) ||
        r.handle.toLowerCase().includes(q) ||
        r.tier.toLowerCase().includes(q)
      );
    });
  }, [rows, searchTerm, statusFilter]);

  const locationGroups = useMemo(() => {
    const map = {};
    filteredRows.forEach((r) => {
      const loc = r.location || 'GENERAL';
      if (!map[loc]) map[loc] = [];
      map[loc].push(r);
    });
    return Object.entries(map).sort(
      (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])
    );
  }, [filteredRows]);

  const handleDecision = async (row, nextStatus) => {
    if (!onUpdateShortlistOption) return;
    await onUpdateShortlistOption(campaign.id, row.slotId, row.creatorId, {
      status: nextStatus,
    });
    if (nextStatus === 'approved') {
      toast.success(
        isClient
          ? `Accepted @${row.handle} for ${campaign?.name}.`
          : `Accepted @${row.handle} — added to Tracker Sheet.`
      );
    } else {
      toast.info(`Rejected @${row.handle}.`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Influencers — {campaign?.name}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Total: <strong>{counts.total}</strong> • Accepted:{' '}
            <strong className="text-emerald-700">{counts.accepted}</strong> • Pending:{' '}
            <strong className="text-amber-700">{counts.pending}</strong> • Rejected:{' '}
            <strong className="text-rose-700">{counts.rejected}</strong>
            <span className="ml-2 text-slate-400">
              {isClient
                ? '(Click any location to view influencers & Accept or Reject)'
                : '(Accepted influencers are automatically sent to Tracker Sheet)'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search location, name, handle, tier..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white w-56 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
          >
            <option value="all">All Status ({counts.total})</option>
            <option value="pending">Pending ({counts.pending})</option>
            <option value="accepted">Accepted ({counts.accepted})</option>
            <option value="rejected">Rejected ({counts.rejected})</option>
          </select>
        </div>
      </div>

      {/* Location-Grouped Collapsible Excel Tables */}
      {locationGroups.length === 0 ? (
        <div className="bg-white border border-slate-300 rounded-xl p-10 text-center text-slate-500 text-sm">
          {rows.length === 0
            ? 'No influencers added to this project yet.'
            : 'No influencers match your current filter.'}
        </div>
      ) : (
        <div className="space-y-3">
          {locationGroups.map(([locName, locRows]) => {
            const isOpen = expandedLocations[locName] ?? true;
            const acceptedInLoc = locRows.filter((r) => r.status === 'approved').length;

            return (
              <div
                key={locName}
                className="bg-white border border-slate-300 rounded-xl shadow-xs overflow-hidden"
              >
                {/* Location Header Bar */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedLocations((prev) => ({
                      ...prev,
                      [locName]: !(prev[locName] ?? true),
                    }))
                  }
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-slate-50 hover:bg-emerald-50/50 transition cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <div>
                      <span className="font-extrabold text-sm text-slate-900 tracking-wide">
                        {locName}
                      </span>
                      {acceptedInLoc > 0 && (
                        <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {acceptedInLoc} accepted
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-600 text-white shadow-2xs">
                      {locRows.length} {locRows.length === 1 ? 'Influencer' : 'Influencers'}
                    </span>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-600" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-600" />
                    )}
                  </div>
                </button>

                {/* Excel-Format Table for this Location */}
                {isOpen && (
                  <div className="border-t border-slate-200 overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white text-left">
                          <th className="px-3 py-2.5 font-bold border-r border-slate-700 w-10 text-center">
                            #
                          </th>
                          <th className="px-3 py-2.5 font-bold border-r border-slate-700">
                            Location
                          </th>
                          <th className="px-3 py-2.5 font-bold border-r border-slate-700">
                            Influencer Name
                          </th>
                          <th className="px-3 py-2.5 font-bold border-r border-slate-700">
                            Influencer Handle
                          </th>
                          <th className="px-3 py-2.5 font-bold border-r border-slate-700">
                            Influencer URL
                          </th>
                          <th className="px-3 py-2.5 font-bold border-r border-slate-700 text-right">
                            Followers
                          </th>
                          <th className="px-3 py-2.5 font-bold border-r border-slate-700">
                            Type
                          </th>
                          <th className="px-3 py-2.5 font-bold border-r border-slate-700 text-center">
                            Status
                          </th>
                          <th className="px-3 py-2.5 font-bold text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {locRows.map((row, idx) => {
                          const isAccepted = row.status === 'approved';
                          const isRejected = row.status === 'rejected';
                          return (
                            <tr
                              key={`${row.slotId}-${row.creatorId}`}
                              className={`border-b border-slate-200 hover:bg-slate-50 ${
                                isAccepted
                                  ? 'bg-emerald-50/40'
                                  : isRejected
                                    ? 'bg-rose-50/30 opacity-75'
                                    : 'bg-white'
                              }`}
                            >
                              <td className="px-3 py-2.5 border-r border-slate-200 text-center font-mono text-slate-500">
                                {idx + 1}
                              </td>
                              <td className="px-3 py-2.5 border-r border-slate-200 font-semibold text-slate-800 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-indigo-600 shrink-0" />
                                  {row.location}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 border-r border-slate-200 font-bold text-slate-900">
                                <div>{row.creator.name || row.handle}</div>
                                {!isClient && row.creator.mobile && (
                                  <div className="text-[10px] font-normal text-slate-500 flex items-center gap-1 mt-0.5">
                                    <Phone className="w-2.5 h-2.5" />
                                    {row.creator.mobile}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 border-r border-slate-200 font-mono text-indigo-700 font-semibold whitespace-nowrap">
                                @{row.handle}
                              </td>
                              <td className="px-3 py-2.5 border-r border-slate-200 max-w-[240px]">
                                {row.url ? (
                                  <a
                                    href={row.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-indigo-600 hover:underline truncate max-w-full"
                                    title={row.url}
                                  >
                                    <span className="truncate">{row.url}</span>
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                  </a>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 border-r border-slate-200 text-right font-mono font-bold text-slate-800 whitespace-nowrap">
                                {row.followers != null ? formatFollowers(row.followers) : '—'}
                              </td>
                              <td className="px-3 py-2.5 border-r border-slate-200 whitespace-nowrap">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold border ${getTierBadgeClass(
                                    row.tier
                                  )}`}
                                >
                                  {row.tier}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 border-r border-slate-200 text-center whitespace-nowrap">
                                {isAccepted ? (
                                  <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                                    Accepted
                                  </span>
                                ) : isRejected ? (
                                  <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                                    Rejected
                                  </span>
                                ) : (
                                  <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                                    Pending
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-center whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleDecision(row, 'approved')}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                                      isAccepted
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white'
                                    }`}
                                  >
                                    <Check className="w-3 h-3" />
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDecision(row, 'rejected')}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                                      isRejected
                                        ? 'bg-rose-600 text-white'
                                        : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white'
                                    }`}
                                  >
                                    <X className="w-3 h-3" />
                                    Reject
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
