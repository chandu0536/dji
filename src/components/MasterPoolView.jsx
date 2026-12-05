'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Ban,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Phone,
  Lock,
  ShieldAlert,
  X,
  Send,
  Filter,
  Settings,
  Upload,
  ArrowLeft,
  Trash2,
  Eye,
  Download,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import {
  categorizeCreator,
  formatFollowers,
  formatINR,
  formatViews,
  getClientCooldownStatus,
  getTierBadgeClass,
} from '../utils/helpers';
import { DEFAULT_MARKUP_INR } from '../data/mockData';
import {
  INDIA_LOCATIONS,
  formatDistrictLabel,
  resolveBranchToDistrict,
  resolveCreatorLocation,
  searchIndiaLocations,
} from '../data/locations';
import Swal from 'sweetalert2';
import {
  downloadSampleInfluencersExcel,
  parseExcelFile,
} from '../utils/excelImport';
import { alertError, alertSuccess } from '../utils/alerts';
import { toast } from 'sonner';

export default function MasterPoolView({
  creators,
  clients = [],
  activeClient,
  activeCampaign,
  allCampaigns,
  bufferDays = 25,
  hideInBufferByDefault = true,
  onSaveCreator,
  onDeleteCreator,
  onImportCreators,
  onToggleBlacklist,
  onBulkShareToClient,
  onOpenSettings,
}) {
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [mandalFilter, setMandalFilter] = useState('ALL');
  const [compFilter, setCompFilter] = useState('ALL');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [editingCreator, setEditingCreator] = useState(null);
  const [hometownQueryFocused, setHometownQueryFocused] = useState(false);
  const [travelInput, setTravelInput] = useState('');
  const [expandedLocations, setExpandedLocations] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);

  const getCityMatches = (rawInput) => searchIndiaLocations(rawInput, 10);

  const stateOptions = useMemo(() => Object.keys(INDIA_LOCATIONS), []);
  const districtOptions = useMemo(() => {
    if (stateFilter === 'ALL') return [];
    return Object.keys(INDIA_LOCATIONS[stateFilter] || {});
  }, [stateFilter]);
  const mandalOptions = useMemo(() => {
    if (stateFilter === 'ALL' || districtFilter === 'ALL') return [];
    return INDIA_LOCATIONS[stateFilter]?.[districtFilter] || [];
  }, [stateFilter, districtFilter]);

  const filtered = useMemo(() => {
    return creators.filter((c) => {
      if (c.blacklisted) return false;

      const loc = resolveCreatorLocation(c);
      if (stateFilter !== 'ALL' && loc.state !== stateFilter) return false;
      if (districtFilter !== 'ALL' && loc.district !== districtFilter) return false;
      if (mandalFilter !== 'ALL') {
        const mf = mandalFilter.toLowerCase();
        const mandalMatch = loc.mandal.toLowerCase() === mf;
        const homeMatch = (c.hometown || '').toLowerCase() === mf;
        const travelMatch = (c.otherLocations || []).some((l) => l.toLowerCase() === mf);
        if (!mandalMatch && !homeMatch && !travelMatch) return false;
      }

      if (compFilter !== 'ALL') {
        const mode = c.compensationType || c.compensationMode || 'Paid';
        if (mode !== compFilter) return false;
      }

      if (tierFilter !== 'ALL') {
        const tier = categorizeCreator(c.followers);
        if (tier !== tierFilter) return false;
      }

      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.hometown.toLowerCase().includes(q) ||
        (c.otherLocations || []).some((l) => l.toLowerCase().includes(q)) ||
        c.mobile.includes(q)
      );
    });
  }, [creators, stateFilter, districtFilter, mandalFilter, compFilter, tierFilter, query]);

  const alreadyInCampaignIds = useMemo(() => {
    const set = new Set();
    if (!activeCampaign) return set;
    (activeCampaign.shortlistSlots || []).forEach((slot) => {
      (slot.options || []).forEach((opt) => set.add(opt.creatorId));
    });
    (activeCampaign.trackerRows || []).forEach((row) => set.add(row.creatorId));
    return set;
  }, [activeCampaign]);

  if (editingCreator) {
    return (
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEditingCreator(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <div>
            <h2 className="font-bold text-sm sm:text-base">
              {editingCreator.isNewEntry ? 'Add New Influencer' : `Edit Influencer — @${editingCreator.handle}`}
            </h2>
            <p className="text-[11px] text-slate-300">
              Update influencer profile, locations, and rates.
            </p>
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const cleanHandle = (editingCreator.handle || '').replace(/^@/, '').trim();
            const hasFollowers =
              editingCreator.followers !== '' &&
              editingCreator.followers !== null &&
              editingCreator.followers !== undefined &&
              !Number.isNaN(Number(editingCreator.followers));
            if (!editingCreator.name?.trim() || !cleanHandle || !editingCreator.hometown?.trim() || !hasFollowers) {
              alertError(
                'Validation Error',
                'Name, Instagram @handle, Location, and Followers are required.'
              );
              return;
            }
            const otherLocations = (
              editingCreator.locationsText ?? (editingCreator.otherLocations || []).join(', ')
            )
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            const payload = {
              ...editingCreator,
              name: editingCreator.name.trim(),
              handle: cleanHandle,
              hometown: editingCreator.hometown.trim().toUpperCase(),
              instagramUrl:
                editingCreator.instagramUrl &&
                editingCreator.instagramUrl !== 'https://www.instagram.com/'
                  ? editingCreator.instagramUrl
                  : `https://www.instagram.com/${cleanHandle}`,
              followers:
                editingCreator.followers !== '' && editingCreator.followers != null
                  ? Number(editingCreator.followers)
                  : null,
              avgViews:
                editingCreator.avgViews !== '' && editingCreator.avgViews != null
                  ? Number(editingCreator.avgViews)
                  : null,
              quotedRate: Number(editingCreator.quotedRate) || 0,
              clientRate: Number(editingCreator.clientRate) || 0,
              otherLocations,
            };
            delete payload.locationsText;
            delete payload.isNewEntry;
            await onSaveCreator(payload);
            await alertSuccess(
              editingCreator.isNewEntry ? 'Influencer Added' : 'Influencer Updated',
              `Saved @${cleanHandle} successfully.`
            );
            setEditingCreator(null);
          }}
          className="p-5 sm:p-6 space-y-4 text-sm"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                value={editingCreator.name}
                onChange={(e) => setEditingCreator({ ...editingCreator, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Instagram @Handle or URL <span className="text-rose-600">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  value={editingCreator.handle}
                  onChange={(e) => setEditingCreator({ ...editingCreator, handle: e.target.value })}
                  placeholder="e.g., @kiran_vlogs or https://instagram.com/..."
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const raw = (editingCreator.handle || '').trim();
                    if (!raw) {
                      alertError('Enter Handle', 'Please enter an Instagram @handle or URL first.');
                      return;
                    }
                    try {
                      const res = await fetch(
                        `/api/social-lookup?platform=instagram&handle=${encodeURIComponent(raw)}`
                      );
                      const d = await res.json();
                      if (d.followers > 0) {
                        setEditingCreator((prev) => ({
                          ...prev,
                          handle: d.handle || prev.handle,
                          name: prev.name || d.name || prev.handle,
                          followers: d.followers,
                        }));
                        alertSuccess(
                          'Followers Fetched',
                          `@${d.handle}: ${formatFollowers(d.followers)} followers`
                        );
                      } else {
                        alertError(
                          'Could Not Auto-Fetch',
                          'Instagram blocked live lookup for this profile. Please enter follower count manually.'
                        );
                      }
                    } catch {
                      alertError('Lookup Failed', 'Network error while fetching followers.');
                    }
                  }}
                  className="px-3 py-2 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer whitespace-nowrap"
                >
                  Fetch Followers
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mobile Number</label>
              <input
                value={editingCreator.mobile}
                onChange={(e) => setEditingCreator({ ...editingCreator, mobile: e.target.value })}
                placeholder="e.g., 9848012345"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Preferred Payment Method
              </label>
              <select
                value={editingCreator.paymentMethod || 'Both'}
                onChange={(e) =>
                  setEditingCreator({ ...editingCreator, paymentMethod: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
              >
                <option value="PhonePe">PhonePe / UPI Only</option>
                <option value="Bank Transfer">Bank Transfer Only</option>
                <option value="Both">Both (PhonePe + Bank)</option>
              </select>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-bold text-slate-800">
              Payment Details (PhonePe / UPI & Bank Account)
            </p>
            {(editingCreator.paymentMethod || 'Both') !== 'Bank Transfer' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PhonePe / UPI Number or ID
                </label>
                <input
                  value={editingCreator.phonePe || ''}
                  onChange={(e) => setEditingCreator({ ...editingCreator, phonePe: e.target.value })}
                  placeholder="e.g., 9848012345@ybl or 9848012345"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                />
              </div>
            )}
            {(editingCreator.paymentMethod || 'Both') !== 'PhonePe' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Holder Name
                  </label>
                  <input
                    value={editingCreator.bankAccountName || ''}
                    onChange={(e) =>
                      setEditingCreator({ ...editingCreator, bankAccountName: e.target.value })
                    }
                    placeholder="As per bank passbook"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bank Name
                  </label>
                  <input
                    value={editingCreator.bankName || ''}
                    onChange={(e) =>
                      setEditingCreator({ ...editingCreator, bankName: e.target.value })
                    }
                    placeholder="e.g., HDFC Bank, SBI"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Number
                  </label>
                  <input
                    value={editingCreator.bankAccountNumber || ''}
                    onChange={(e) =>
                      setEditingCreator({ ...editingCreator, bankAccountNumber: e.target.value })
                    }
                    placeholder="Bank Account Number"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    IFSC Code
                  </label>
                  <input
                    value={editingCreator.bankIfsc || ''}
                    onChange={(e) =>
                      setEditingCreator({
                        ...editingCreator,
                        bankIfsc: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="e.g., HDFC0001234"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-mono uppercase"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Hometown / City <span className="text-rose-600">*</span>
              </label>
              <input
                value={editingCreator.hometown}
                onFocus={() => setHometownQueryFocused(true)}
                onBlur={() => setTimeout(() => setHometownQueryFocused(false), 150)}
                onChange={(e) => {
                  setEditingCreator({ ...editingCreator, hometown: e.target.value });
                  setHometownQueryFocused(true);
                }}
                placeholder="Type V for Visakhapatnam, HYD for Hyderabad..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
              {hometownQueryFocused && getCityMatches(editingCreator.hometown).length > 0 && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                  {getCityMatches(editingCreator.hometown).map((item) => (
                    <button
                      key={`${item.name}-${item.type}`}
                      type="button"
                      onMouseDown={() => {
                        setEditingCreator({ ...editingCreator, hometown: item.name.toUpperCase() });
                        setHometownQueryFocused(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-indigo-50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="font-semibold text-slate-800">{item.name}</span>
                      <span className="text-[10px] text-slate-500">{item.subtitle}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="relative">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Other Travel Locations
              </label>
              <div className="flex gap-1.5">
                <input
                  value={travelInput}
                  onChange={(e) => setTravelInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && travelInput.trim()) {
                      e.preventDefault();
                      const matches = getCityMatches(travelInput);
                      const picked = matches[0]?.name || travelInput.trim();
                      const existing = (
                        editingCreator.locationsText ?? (editingCreator.otherLocations || []).join(', ')
                      )
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      if (!existing.some((x) => x.toLowerCase() === picked.toLowerCase())) {
                        const nextText = [...existing, picked].join(', ');
                        setEditingCreator({ ...editingCreator, locationsText: nextText });
                      }
                      setTravelInput('');
                    }
                  }}
                  placeholder="Type H, V, etc. to add city..."
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!travelInput.trim()) return;
                    const matches = getCityMatches(travelInput);
                    const picked = matches[0]?.name || travelInput.trim();
                    const existing = (
                      editingCreator.locationsText ?? (editingCreator.otherLocations || []).join(', ')
                    )
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    if (!existing.some((x) => x.toLowerCase() === picked.toLowerCase())) {
                      const nextText = [...existing, picked].join(', ');
                      setEditingCreator({ ...editingCreator, locationsText: nextText });
                    }
                    setTravelInput('');
                  }}
                  className="px-3 py-2 rounded-lg text-xs font-bold bg-slate-800 text-white hover:bg-slate-900 cursor-pointer shrink-0"
                >
                  + Add
                </button>
              </div>
              {travelInput.trim() && getCityMatches(travelInput).length > 0 && (
                <div className="absolute z-20 left-0 right-14 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                  {getCityMatches(travelInput).map((item) => (
                    <button
                      key={`${item.name}-${item.type}`}
                      type="button"
                      onMouseDown={() => {
                        const existing = (
                          editingCreator.locationsText ?? (editingCreator.otherLocations || []).join(', ')
                        )
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean);
                        if (!existing.some((x) => x.toLowerCase() === item.name.toLowerCase())) {
                          const nextText = [...existing, item.name].join(', ');
                          setEditingCreator({ ...editingCreator, locationsText: nextText });
                        }
                        setTravelInput('');
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-indigo-50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="font-semibold text-slate-800">+ {item.name}</span>
                      <span className="text-[10px] text-slate-500">{item.subtitle}</span>
                    </button>
                  ))}
                </div>
              )}
              {(editingCreator.locationsText ?? (editingCreator.otherLocations || []).join(', ')) && (
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {(editingCreator.locationsText ?? (editingCreator.otherLocations || []).join(', '))
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((loc) => (
                      <span
                        key={loc}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200"
                      >
                        {loc}
                        <button
                          type="button"
                          onClick={() => {
                            const remaining = (
                              editingCreator.locationsText ??
                              (editingCreator.otherLocations || []).join(', ')
                            )
                              .split(',')
                              .map((s) => s.trim())
                              .filter((s) => s && s !== loc)
                              .join(', ');
                            setEditingCreator({ ...editingCreator, locationsText: remaining });
                          }}
                          className="text-indigo-500 hover:text-rose-600 cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Followers <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                value={editingCreator.followers ?? ''}
                onChange={(e) => setEditingCreator({ ...editingCreator, followers: e.target.value })}
                placeholder="e.g. 50000"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Avg Views</label>
              <input
                type="number"
                value={editingCreator.avgViews ?? ''}
                onChange={(e) => setEditingCreator({ ...editingCreator, avgViews: e.target.value })}
                placeholder="null"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Creator Price (₹)</label>
              <input
                type="number"
                value={editingCreator.quotedRate}
                onChange={(e) => setEditingCreator({ ...editingCreator, quotedRate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Client Price (₹) <span className="text-[10px] font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                type="number"
                value={editingCreator.clientRate ?? ''}
                onChange={(e) => setEditingCreator({ ...editingCreator, clientRate: e.target.value })}
                placeholder="Discuss later"
                className="w-full px-3 py-2 border border-slate-300 bg-white rounded-lg font-bold text-slate-900"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 pt-1">
            <input
              type="checkbox"
              checked={editingCreator.creditEligible30Days}
              onChange={(e) =>
                setEditingCreator({ ...editingCreator, creditEligible30Days: e.target.checked })
              }
              className="rounded border-slate-300 text-indigo-600"
            />
            Eligible for 30-day Credit Cycle
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setEditingCreator(null)}
              className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              Save Influencer
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Clean Excel-style Header & Simple Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {activeClient && activeCampaign
                ? `Add Influencers — ${activeClient.shortName} (${activeCampaign.name})`
                : `Influencers (${creators.length})`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeClient && activeCampaign
                ? `Click "+ Add" on any row to add that influencer directly to ${activeClient.shortName}.`
                : 'Simple Excel-style directory of all influencers, cities, and pricing.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadSampleInfluencersExcel()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              title="Download Example Excel Format"
            >
              <Download className="w-3.5 h-3.5" />
              Sample Excel
            </button>
            {onImportCreators && (
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer">
                <Upload className="w-4 h-4" />
                Upload Excel
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const rows = await parseExcelFile(file);
                      if (rows.length === 0) {
                        alertError('Empty Excel', 'No valid influencer rows found in Excel.');
                        return;
                      }
                      const mapped = await Promise.all(
                        rows.map(async (r, i) => {
                          let autoFollowers = r.followers || 0;
                          if (!autoFollowers && r.handle) {
                            try {
                              const lk = await fetch(
                                `/api/social-lookup?platform=instagram&handle=${encodeURIComponent(r.handle)}`
                              );
                              if (lk.ok) {
                                const ld = await lk.json();
                                if (ld.followers > 0) autoFollowers = ld.followers;
                              }
                            } catch {
                              // keep 0 if lookup unavailable
                            }
                          }
                          return {
                            id: `c-xl-${Date.now()}-${i}`,
                            name: r.name,
                            handle: r.handle,
                            instagramUrl: r.instagramUrl,
                            youtubeUrl: r.youtubeUrl || null,
                            youtubeSubscribers: r.youtubeSubscribers || 0,
                            mobile: r.mobile,
                            phonePe: r.phonePe || r.mobile,
                            paymentMethod: r.paymentMethod || 'Both',
                            bankAccountName: r.bankAccountName || '',
                            bankName: r.bankName || '',
                            bankAccountNumber: r.bankAccountNumber || '',
                            bankIfsc: r.bankIfsc || '',
                            email: '',
                            state: r.state || undefined,
                            district: r.district || undefined,
                            mandal: r.mandal || undefined,
                            hometown: r.location,
                            otherLocations: [],
                            followers: autoFollowers,
                            avgViews: r.views || Math.round(autoFollowers * 0.7),
                            quotedRate: r.pricing || 0,
                            clientRate: r.ourPrice || 0,
                            compensationType: r.compensationType,
                            creditEligible30Days: true,
                            blacklisted: false,
                          };
                        })
                      );
                      await onImportCreators(mapped);
                      await alertSuccess(
                        'Excel Uploaded',
                        `Imported ${mapped.length} influencers successfully.`
                      );
                    } catch {
                      alertError('Import Failed', 'Could not read Excel file.');
                    } finally {
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            )}
            <button
              onClick={() =>
                setEditingCreator({
                  id: `c-${Date.now()}`,
                  name: '',
                  handle: '',
                  instagramUrl: 'https://www.instagram.com/',
                  mobile: '',
                  phonePe: '',
                  paymentMethod: 'Both',
                  bankAccountName: '',
                  bankName: '',
                  bankAccountNumber: '',
                  bankIfsc: '',
                  email: '',
                  hometown: '',
                  otherLocations: [],
                  followers: '',
                  avgViews: '',
                  quotedRate: '',
                  clientRate: '',
                  creditEligible30Days: true,
                  blacklisted: false,
                  blacklistReason: '',
                  isNewEntry: true,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add New Influencer
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-2 border-t border-slate-100 items-center">
          <div className="lg:col-span-3 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, @handle, city..."
              className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setDistrictFilter('ALL');
                setMandalFilter('ALL');
              }}
              className="w-full text-xs sm:text-sm font-semibold border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">State: All</option>
              {stateOptions.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={districtFilter}
              disabled={stateFilter === 'ALL'}
              onChange={(e) => {
                setDistrictFilter(e.target.value);
                setMandalFilter('ALL');
              }}
              className="w-full text-xs sm:text-sm font-semibold border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">District: All</option>
              {districtOptions.map((dist) => (
                <option key={dist} value={dist}>
                  {formatDistrictLabel(dist)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={mandalFilter}
              disabled={districtFilter === 'ALL'}
              onChange={(e) => setMandalFilter(e.target.value)}
              className="w-full text-xs sm:text-sm font-semibold border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Mandal / City: All</option>
              {mandalOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="w-full text-xs sm:text-sm font-semibold border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Tier: All</option>
              <option value="Barter">Barter (1.5k–15k)</option>
              <option value="Mini-Nano">Mini-Nano (15k–50k)</option>
              <option value="Nano">Nano (50k–100k)</option>
              <option value="Micro">Micro (100k–200k)</option>
              <option value="Macro">Macro (2L+)</option>
            </select>
          </div>

          <div className="lg:col-span-1">
            <select
              value={compFilter}
              onChange={(e) => setCompFilter(e.target.value)}
              className="w-full text-xs sm:text-sm font-semibold border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Paid/Barter</option>
              <option value="Paid">Paid</option>
              <option value="Barter">Barter</option>
            </select>
          </div>

          <div className="lg:col-span-12 flex items-center justify-end gap-3 pt-1">
            {(query ||
              stateFilter !== 'ALL' ||
              districtFilter !== 'ALL' ||
              mandalFilter !== 'ALL' ||
              tierFilter !== 'ALL' ||
              compFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStateFilter('ALL');
                  setDistrictFilter('ALL');
                  setMandalFilter('ALL');
                  setTierFilter('ALL');
                  setCompFilter('ALL');
                }}
                className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
              >
                Clear All Filters
              </button>
            )}
            <span className="text-xs font-bold text-slate-500 whitespace-nowrap">
              {filtered.length} influencers
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Selection Bar when influencers are checked for a campaign */}
      {activeClient && activeCampaign && selectedIds.length > 0 && (
        <div className="sticky top-18 z-30 bg-emerald-700 text-white rounded-xl px-4 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm font-bold">
            {selectedIds.length} Influencer{selectedIds.length > 1 ? 's' : ''} Selected for{' '}
            <span className="underline">
              {activeClient.shortName} ({activeCampaign.name})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-800 hover:bg-emerald-900 cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                onBulkShareToClient(
                  activeCampaign.id,
                  selectedIds,
                  mandalFilter !== 'ALL' ? mandalFilter : null
                );
                toast.success(
                  `Added ${selectedIds.length} influencer(s) to ${activeClient.shortName} (${activeCampaign.name})`
                );
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-extrabold bg-white text-emerald-800 hover:bg-emerald-50 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Selected ({selectedIds.length})
            </button>
          </div>
        </div>
      )}

      {/* Location-Grouped Accordion List (Click any location to expand & select influencers) */}
      {(() => {
        const campaignBranches =
          activeCampaign?.branches && activeCampaign.branches.length > 0
            ? activeCampaign.branches
            : (activeCampaign?.shortlistSlots || []).map((s) => s.location).filter(Boolean);

        const districtToBranches = {};
        const districtOrder = [];
        campaignBranches.forEach((br) => {
          const dist = resolveBranchToDistrict(br);
          if (!dist) return;
          if (!districtToBranches[dist]) {
            districtToBranches[dist] = [];
            districtOrder.push(dist);
          }
          districtToBranches[dist].push(br);
        });

        const groupMap = {};
        filtered.forEach((c) => {
          const rawLoc = (c.hometown || 'GENERAL').trim().toUpperCase() || 'GENERAL';
          const resolvedDist = resolveBranchToDistrict(rawLoc) || rawLoc;
          const loc = districtToBranches[resolvedDist] ? resolvedDist : rawLoc;
          if (!groupMap[loc]) groupMap[loc] = [];
          groupMap[loc].push(c);
        });

        const locationGroups = Object.entries(groupMap).sort((a, b) => {
          const idxA = districtOrder.indexOf(a[0]);
          const idxB = districtOrder.indexOf(b[0]);
          if (idxA !== -1 && idxB !== -1) return idxA - idxB;
          if (idxA !== -1) return -1;
          if (idxB !== -1) return 1;
          const apA = a[1].some((c) => (c.state || '').toLowerCase() === 'andhra pradesh');
          const apB = b[1].some((c) => (c.state || '').toLowerCase() === 'andhra pradesh');
          if (apA && !apB) return -1;
          if (!apA && apB) return 1;
          return b[1].length - a[1].length || a[0].localeCompare(b[0]);
        });

        if (locationGroups.length === 0) {
          return (
            <div className="bg-white border border-slate-300 rounded-xl p-10 text-center text-slate-500 text-sm">
              No matching influencers found.
            </div>
          );
        }

        return (
          <div className="space-y-3">
            {locationGroups.map(([locName, locCreators]) => {
              const isOpen = Boolean(expandedLocations[locName]);
              const matchedBranches = districtToBranches[locName] || [];
              const selectableInLoc = locCreators.filter((c) => !alreadyInCampaignIds.has(c.id));
              const selectedInLocCount = selectableInLoc.filter((c) =>
                selectedIds.includes(c.id)
              ).length;
              const allInLocSelected =
                selectableInLoc.length > 0 && selectedInLocCount === selectableInLoc.length;

              return (
                <div
                  key={locName}
                  className={`bg-white border rounded-xl shadow-xs overflow-hidden ${
                    matchedBranches.length > 0 ? 'border-emerald-400' : 'border-slate-300'
                  }`}
                >
                  {/* Location Header Bar */}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedLocations((prev) => ({ ...prev, [locName]: !prev[locName] }))
                    }
                    className={`w-full px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer text-left ${
                      matchedBranches.length > 0
                        ? 'bg-emerald-50/70 hover:bg-emerald-100/60'
                        : 'bg-slate-50 hover:bg-emerald-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4" />
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900 tracking-wide">
                          {locName}
                        </span>
                        {matchedBranches.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-600 text-white">
                            Branch: {matchedBranches.join(', ')}
                          </span>
                        )}
                        {selectedInLocCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                            {selectedInLocCount} selected
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-600 text-white shadow-2xs">
                        {locCreators.length}{' '}
                        {locCreators.length === 1 ? 'Influencer' : 'Influencers'}
                      </span>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-slate-600" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-600" />
                      )}
                    </div>
                  </button>

                  {/* Expanded Excel-Style Sheet Table for this Location */}
                  {isOpen && (
                    <div className="border-t border-slate-200 overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[960px] text-xs">
                        <thead>
                          <tr className="bg-slate-800 text-white text-[11px] uppercase tracking-wider">
                            {activeClient && activeCampaign && (
                              <th className="py-2.5 px-3 border-r border-slate-700 w-10 text-center">
                                <input
                                  type="checkbox"
                                  checked={allInLocSelected}
                                  onChange={() => {
                                    if (allInLocSelected) {
                                      const rm = new Set(selectableInLoc.map((x) => x.id));
                                      setSelectedIds((prev) => prev.filter((id) => !rm.has(id)));
                                    } else {
                                      const add = selectableInLoc.map((x) => x.id);
                                      setSelectedIds((prev) => Array.from(new Set([...prev, ...add])));
                                    }
                                  }}
                                  title="Select all in this location"
                                  className="rounded border-slate-400 cursor-pointer"
                                />
                              </th>
                            )}
                            <th className="py-2.5 px-3 border-r border-slate-700 w-10 text-center">#</th>
                            <th className="py-2.5 px-3 border-r border-slate-700">Location</th>
                            <th className="py-2.5 px-3 border-r border-slate-700">Influencer Name</th>
                            <th className="py-2.5 px-3 border-r border-slate-700">Handle & URL</th>
                            <th className="py-2.5 px-3 border-r border-slate-700">Followers</th>
                            <th className="py-2.5 px-3 border-r border-slate-700">Tier</th>
                            <th className="py-2.5 px-3 border-r border-slate-700">Mode</th>
                            <th className="py-2.5 px-3 border-r border-slate-700">YouTube</th>
                            <th className="py-2.5 px-3 border-r border-slate-700">Creator Price</th>
                            <th className="py-2.5 px-3 border-r border-slate-700">Client Price</th>
                            <th className="py-2.5 px-3 border-r border-slate-700">Account Details</th>
                            <th className="py-2.5 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {locCreators.map((c, idx) => {
                            const isAdded = alreadyInCampaignIds.has(c.id);
                            const isChecked = selectedIds.includes(c.id);

                            return (
                              <tr
                                key={c.id}
                                className={`transition ${
                                  isChecked
                                    ? 'bg-emerald-50/70'
                                    : 'hover:bg-slate-50'
                                }`}
                              >
                                {activeClient && activeCampaign && (
                                  <td className="py-2 px-3 border-r border-slate-200 text-center">
                                    {isAdded ? (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto" />
                                    ) : (
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() =>
                                          setSelectedIds((prev) =>
                                            prev.includes(c.id)
                                              ? prev.filter((id) => id !== c.id)
                                              : [...prev, c.id]
                                          )
                                        }
                                        className="rounded border-slate-300 text-emerald-600 cursor-pointer"
                                      />
                                    )}
                                  </td>
                                )}
                                <td className="py-2 px-3 border-r border-slate-200 text-center font-mono text-slate-500">
                                  {idx + 1}
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200">
                                  <span className="font-bold text-slate-800">{c.hometown}</span>
                                  {c.otherLocations?.length > 0 && (
                                    <p className="text-[11px] text-slate-500">
                                      +{c.otherLocations.join(', ')}
                                    </p>
                                  )}
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200 font-bold text-slate-900">
                                  {c.name}
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200">
                                  <div className="font-mono font-semibold text-slate-800">@{c.handle}</div>
                                  <a
                                    href={c.instagramUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] text-indigo-700 hover:underline max-w-[190px] truncate"
                                    title={c.instagramUrl}
                                  >
                                    <span className="truncate">{c.instagramUrl}</span>
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                  </a>
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200 font-semibold text-slate-800 whitespace-nowrap">
                                  {c.followers > 0 ? (
                                    formatFollowers(c.followers)
                                  ) : (
                                    <span className="text-slate-400">null</span>
                                  )}
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200 whitespace-nowrap">
                                  <span
                                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${getTierBadgeClass(
                                      categorizeCreator(c.followers)
                                    )}`}
                                  >
                                    {categorizeCreator(c.followers)}
                                  </span>
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200 whitespace-nowrap">
                                  <span
                                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded ${
                                      (c.compensationType || 'Paid') === 'Barter'
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                  >
                                    {c.compensationType || 'Paid'}
                                  </span>
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200 text-slate-700">
                                  {c.youtubeUrl ? (
                                    <a
                                      href={c.youtubeUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-rose-700 font-semibold hover:underline"
                                    >
                                      {c.youtubeSubscribers > 0
                                        ? `${formatFollowers(c.youtubeSubscribers)} Subs`
                                        : 'YouTube'}
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  ) : c.youtubeSubscribers > 0 ? (
                                    `${formatFollowers(c.youtubeSubscribers)} Subs`
                                  ) : (
                                    <span className="text-slate-400">null</span>
                                  )}
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200 font-semibold text-slate-900">
                                  {c.compensationType === 'Barter'
                                    ? 'Barter (₹0)'
                                    : formatINR(c.quotedRate)}
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200 font-bold text-indigo-700">
                                  {c.clientRate > 0 ? (
                                    formatINR(c.clientRate)
                                  ) : (
                                    <span className="text-amber-600 font-semibold">Set Price</span>
                                  )}
                                </td>
                                <td className="py-2 px-3 border-r border-slate-200 font-mono text-slate-700">
                                  <div className="font-semibold text-slate-800">{c.mobile || '-'}</div>
                                  {c.phonePe && c.phonePe !== '-' && (
                                    <div className="text-[10px] text-slate-500">UPI: {c.phonePe}</div>
                                  )}
                                  {c.bankAccountNumber && (
                                    <div className="text-[10px] text-indigo-700">
                                      {c.bankName || 'Bank'} ••••{String(c.bankAccountNumber).slice(-4)}
                                    </div>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      Swal.fire({
                                        title: `Account Details — ${c.name}`,
                                        html: `
                                          <div style="text-align:left;font-size:13px;line-height:1.8;">
                                            <div><strong>Mobile:</strong> ${c.mobile || '-'}</div>
                                            <div><strong>Payment Method:</strong> ${c.paymentMethod || 'Both'}</div>
                                            <div><strong>PhonePe / UPI:</strong> ${c.phonePe || '-'}</div>
                                            <hr style="margin:8px 0;border-color:#e2e8f0;" />
                                            <div><strong>Account Holder:</strong> ${c.bankAccountName || '-'}</div>
                                            <div><strong>Bank Name:</strong> ${c.bankName || '-'}</div>
                                            <div><strong>Account Number:</strong> ${c.bankAccountNumber || '-'}</div>
                                            <div><strong>IFSC Code:</strong> ${c.bankIfsc || '-'}</div>
                                          </div>
                                        `,
                                        confirmButtonText: 'Close',
                                        confirmButtonColor: '#4f46e5',
                                      });
                                    }}
                                    className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-indigo-50 text-[10px] font-bold text-indigo-700 border border-slate-200 cursor-pointer"
                                  >
                                    <Eye className="w-3 h-3" />
                                    Account Details
                                  </button>
                                </td>
                                <td className="py-2 px-3 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    {activeClient && activeCampaign && (
                                      isAdded ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                          <CheckCircle2 className="w-3.5 h-3.5" />
                                          Added
                                        </span>
                                      ) : (
                                        <button
                                          onClick={() => {
                                            onBulkShareToClient(
                                              activeCampaign.id,
                                              [c.id],
                                              mandalFilter !== 'ALL' ? mandalFilter : c.hometown
                                            );
                                            toast.success(
                                              `Added @${c.handle} to ${activeClient.shortName} (${activeCampaign.name})`
                                            );
                                          }}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                                        >
                                          <Plus className="w-3 h-3" />
                                          Add
                                        </button>
                                      )
                                    )}
                                    <button
                                      onClick={() => {
                                        const ytHtml = c.youtubeUrl
                                          ? `<a href="${c.youtubeUrl}" target="_blank" style="color:#be123c;text-decoration:underline;">${c.youtubeUrl}</a>`
                                          : '<span style="color:#94a3b8;">null</span>';
                                        Swal.fire({
                                          title: `${c.name} (@${c.handle})`,
                                          html: `
                                            <div style="text-align:left;font-size:13px;line-height:1.7;">
                                              <div><strong>Location:</strong> ${c.hometown || '-'}</div>
                                              <div><strong>Instagram:</strong> <a href="${c.instagramUrl}" target="_blank" style="color:#4338ca;text-decoration:underline;">${c.instagramUrl}</a></div>
                                              <div><strong>YouTube:</strong> ${ytHtml}</div>
                                              <div><strong>Followers:</strong> ${formatFollowers(c.followers || 0)}</div>
                                              <div><strong>Creator Price:</strong> ${c.compensationType === 'Barter' ? 'Barter (₹0)' : formatINR(c.quotedRate || 0)}</div>
                                              <div><strong>Client Price:</strong> ${c.clientRate > 0 ? formatINR(c.clientRate) : 'Not set yet'}</div>
                                              <div><strong>Mobile:</strong> ${c.mobile || '-'}</div>
                                              <div><strong>Payment Method:</strong> ${c.paymentMethod || 'Both'}</div>
                                              <div><strong>PhonePe / UPI:</strong> ${c.phonePe || '-'}</div>
                                              <div><strong>Bank Details:</strong> ${
                                                c.bankAccountNumber
                                                  ? `${c.bankAccountName || c.name} • ${c.bankName || ''} • A/C: ${c.bankAccountNumber} • IFSC: ${c.bankIfsc || '-'}`
                                                  : 'Not provided'
                                              }</div>
                                              <div><strong>Mode:</strong> ${c.compensationType || 'Paid'}</div>
                                            </div>
                                          `,
                                          confirmButtonColor: '#4f46e5',
                                          confirmButtonText: 'Close',
                                        });
                                      }}
                                      className="p-1.5 rounded-md border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer"
                                      title="View Details"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() =>
                                        setEditingCreator({
                                          ...c,
                                          clientRate: c.clientRate || '',
                                          locationsText: (c.otherLocations || []).join(', '),
                                        })
                                      }
                                      className="p-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                                      title="Edit Influencer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    {onDeleteCreator && (
                                      <button
                                        onClick={() => onDeleteCreator(c)}
                                        className="p-1.5 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                                        title="Delete Influencer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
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
        );
      })()}
    </div>
  );
}
