'use client';

import React, { useMemo, useState } from 'react';
import PasswordInput from './PasswordInput';
import {
  Lock,
  LogIn,
  Eye,
  IndianRupee,
  Clapperboard,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Search,
  ShoppingBag,
  Send,
  PlayCircle,
  X,
  Plus,
  Check,
  Sparkles,
  Users,
} from 'lucide-react';
import { DEFAULT_MARKUP_INR } from '../data/mockData';
import {
  categorizeCreator,
  computeCampaignStats,
  detectPlatformFromUrl,
  formatFollowers,
  formatINR,
  formatViews,
  getCooldownStatus,
  getTierBadgeClass,
} from '../utils/helpers';
import { toast } from 'sonner';

export function ClientLoginGate({ clients = [], onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/client', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (res.ok && data.client) {
        onLoginSuccess(data.client);
        toast.success(`Welcome ${data.client.shortName} Team! Logged into Client Admin Panel.`);
      } else {
        setError(data.error || 'Invalid client username or password.');
      }
    } catch {
      const matched = clients.find(
        (cl) =>
          String(cl.username || '').trim().toLowerCase() === username.trim().toLowerCase() &&
          (cl.portalPassword === password || cl.password === password)
      );
      if (matched) {
        onLoginSuccess(matched);
        toast.success(`Welcome ${matched.shortName} Team!`);
      } else {
        setError('Unable to reach server.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[75vh] flex items-center justify-center overflow-hidden rounded-2xl py-10 px-4">
      {/* Animated Background: Orbiting Dots + Instagram, WhatsApp, YouTube Circles */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        {/* Outer Orbit Ring */}
        <div className="relative w-[460px] h-[460px] sm:w-[560px] sm:h-[560px] rounded-full border border-dashed border-indigo-200/70 animate-spin [animation-duration:36s]">
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-gradient-to-tr from-pink-500 to-amber-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm">
            IG
          </span>
          <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm">
            WA
          </span>
          <span className="absolute top-1/2 -left-3 -translate-y-1/2 w-7 h-7 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm">
            YT
          </span>
          <span className="absolute top-1/2 -right-2 -translate-y-1/2 w-3 h-3 rounded-full bg-indigo-400/70" />
          <span className="absolute top-[18%] right-[12%] w-2.5 h-2.5 rounded-full bg-pink-400/70" />
          <span className="absolute bottom-[18%] left-[12%] w-2.5 h-2.5 rounded-full bg-emerald-400/70" />
        </div>

        {/* Inner Orbit Ring (Counter-direction feel via different speed) */}
        <div className="absolute w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] rounded-full border border-dotted border-slate-300/80 animate-spin [animation-duration:22s] [animation-direction:reverse]">
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-pink-500/75" />
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-emerald-500/75" />
          <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-3 rounded-full bg-rose-500/75" />
          <span className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-indigo-500/75" />
        </div>
      </div>

      {/* Clean Client Portal Card (No Images/Logos) */}
      <div className="relative z-10 max-w-md w-full bg-white/95 backdrop-blur-sm border border-slate-200 rounded-2xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <span className="text-base font-extrabold tracking-tight">
            Client Portal
          </span>
          <span className="text-[11px] font-semibold text-indigo-300 uppercase tracking-wider">
            DigiTweets
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-indigo-600" />
              Client Portal Sign In
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Sign in with the Username & Password shared by DigiTweets to view your campaign progress and live reels.
            </p>
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Username</label>
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter client username"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <PasswordInput
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            {submitting ? 'Signing In...' : 'Sign In to Client Portal'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ClientEventDashboard({ campaign, creatorsMap }) {
  const [selectedReelRow, setSelectedReelRow] = useState(null);
  const stats = computeCampaignStats(campaign);
  const rows = campaign?.trackerRows || [];
  const goingOnCount = stats.totalCreators - stats.posted;

  return (
    <div className="space-y-6">
      {/* Event Summary Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
            Event Performance Overview
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">{campaign.name}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {campaign.startDate} to {campaign.endDate} • Status:{' '}
            <span className="font-semibold text-slate-700">{campaign.status}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
            {stats.posted} / {stats.totalCreators} Reels Live
          </span>
        </div>
      </div>

      {/* 3 Clean Client KPI Cards (Shoot Pending, Shoot Completed, Reels Posted) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <ClientKpiCard
          title="Shoot Pending"
          value={stats.shootPending}
          sub="Awaiting Shoot"
          icon={Clock}
          accent={stats.shootPending > 0 ? 'amber' : 'slate'}
        />
        <ClientKpiCard
          title="Shoot Completed"
          value={stats.shootDone}
          sub="Ready / Editing"
          icon={CheckCircle2}
          accent="slate"
        />
        <ClientKpiCard
          title="Reels Posted"
          value={stats.posted}
          sub="Live Reels"
          icon={Clapperboard}
          accent="emerald"
        />
      </div>

      {/* Influencers & Click-to-View Reels List */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
          <h3 className="font-bold text-sm">
            Event Influencers & Reels ({rows.length}) — Click to View
          </h3>
          <span className="text-xs text-slate-400">Live Campaign Feed</span>
        </div>

        {rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No influencers assigned yet for this event. Go to <strong>Browse & Select Influencers</strong> to request creators!
          </div>
        ) : (
          <>
            {/* Mobile Card View (Phone-Friendly) */}
            <div className="md:hidden divide-y divide-slate-200">
              {rows.map((row) => {
                const c = creatorsMap[row.creatorId] || {};
                const platform = detectPlatformFromUrl(row.reelUrl) || row.platform;
                return (
                  <div key={row.id} className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900 text-sm">{c.name || row.creatorId}</p>
                        <p className="text-indigo-700 font-medium">
                          @{c.handle} • {row.location}
                        </p>
                      </div>
                      {platform && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            platform === 'YouTube'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-pink-100 text-pink-800'
                          }`}
                        >
                          {platform}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-end bg-slate-50 rounded-lg px-3 py-2">
                      <span>
                        Views:{' '}
                        <strong className="text-indigo-700">
                          {row.views > 0 ? formatViews(row.views) : '-'}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      {row.posted ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" /> Posted
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800">
                          <Clock className="w-3 h-3" /> Going On
                        </span>
                      )}
                      {row.posted && row.reelUrl && (
                        <button
                          onClick={() => setSelectedReelRow({ row, creator: c })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold bg-indigo-600 text-white cursor-pointer"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          Click & View
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Excel-Style Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[880px] text-xs">
                <thead>
                  <tr className="bg-[#4c467a] text-white text-[11px] tracking-wide">
                    <th className="py-2 px-3 border-r border-white/15">Location</th>
                    <th className="py-2 px-3 border-r border-white/15">Profile Link</th>
                    <th className="py-2 px-3 border-r border-white/15">Followers</th>
                    <th className="py-2 px-3 border-r border-white/15">Type</th>
                    <th className="py-2 px-3 border-r border-white/15 text-center">Client Approval</th>
                    <th className="py-2 px-3 border-r border-white/15 text-center">Shoot Done</th>
                    <th className="py-2 px-3 border-r border-white/15 text-center">Posted</th>
                    <th className="py-2 px-3 border-r border-white/15">URL</th>
                    <th className="py-2 px-3 text-right">Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.map((row) => {
                    const c = creatorsMap[row.creatorId] || {};
                    const tier = categorizeCreator(c.followers || 0);
                    return (
                      <tr key={row.id} className="hover:bg-slate-50 bg-white">
                        <td className="py-2 px-3 border-r border-slate-200 font-semibold text-slate-900 whitespace-nowrap">
                          {row.location}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 whitespace-nowrap">
                          <a
                            href={c.instagramUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline"
                          >
                            {c.handle || row.creatorId}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 font-semibold text-slate-800 whitespace-nowrap">
                          {formatFollowers(c.followers || 0)}
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                            {tier}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              row.clientApproval === 'Approved'
                                ? 'bg-emerald-500 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {row.clientApproval || 'Pending'}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              row.shootDone
                                ? 'bg-emerald-500 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {row.shootDone ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              row.posted
                                ? 'bg-emerald-500 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {row.posted ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-r border-slate-200 whitespace-nowrap">
                          {row.posted && row.reelUrl ? (
                            <a
                              href={row.reelUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-indigo-700 font-semibold hover:underline"
                            >
                              reel link
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                          {row.views > 0 ? Number(row.views).toLocaleString('en-IN') : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Click & View Reel Modal */}
      {selectedReelRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm">
                  Reel Proof — {selectedReelRow.creator?.name}
                </h4>
                <p className="text-xs text-slate-400">
                  @{selectedReelRow.creator?.handle} • {selectedReelRow.row.location}
                </p>
              </div>
              <button
                onClick={() => setSelectedReelRow(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-xl bg-gradient-to-br from-indigo-950 via-purple-900 to-rose-900 text-white p-6 text-center space-y-2">
                <PlayCircle className="w-12 h-12 mx-auto text-white/90" />
                <p className="text-sm font-bold">{campaign.name}</p>
                <p className="text-2xl font-extrabold">
                  {formatViews(selectedReelRow.row.views)} Views
                </p>
                <p className="text-xs text-indigo-200">
                  Followers: {formatFollowers(selectedReelRow.creator?.followers || 0)}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <a
                  href={selectedReelRow.row.reelUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2"
                >
                  Open Instagram Reel <ExternalLink className="w-4 h-4" />
                </a>
                <a
                  href={selectedReelRow.creator?.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2"
                >
                  View Creator Profile <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ClientBrowseInfluencers({
  creators,
  campaign,
  allCampaigns = [],
  activeClient,
  bufferDays = 25,
  hideInBufferByDefault = true,
  onSendClientSelection,
}) {
  const [locationFilter, setLocationFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBufferCreators, setShowBufferCreators] = useState(!hideInBufferByDefault);

  // Collect all unique cities across hometown + willing locations
  const allCities = useMemo(() => {
    const set = new Set();
    creators
      .filter((c) => !c.blacklisted)
      .forEach((c) => {
        if (c.hometown) set.add(c.hometown);
        c.otherLocations.forEach((l) => set.add(l));
      });
    return Array.from(set).sort();
  }, [creators]);

  const visibleCreators = creators.filter((c) => {
    if (c.blacklisted) return false;
    const cd = getCooldownStatus(c.id, campaign, allCampaigns, bufferDays);
    if (!showBufferCreators && cd?.inCooldown) return false;
    if (locationFilter !== 'ALL') {
      const f = locationFilter.toLowerCase();
      const matchHome = c.hometown.toLowerCase() === f;
      const matchOther = c.otherLocations.some((l) => l.toLowerCase() === f);
      if (!matchHome && !matchOther) return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.handle.toLowerCase().includes(q) ||
      c.hometown.toLowerCase().includes(q) ||
      c.otherLocations.some((l) => l.toLowerCase().includes(q))
    );
  });

  const getClientPrice = (c) => c.clientRate ?? c.quotedRate + DEFAULT_MARKUP_INR;

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectedTotalCost = selectedIds.reduce((sum, id) => {
    const c = creators.find((x) => x.id === id);
    return sum + (c ? getClientPrice(c) : 0);
  }, 0);

  const handleSubmitSelection = () => {
    if (selectedIds.length === 0) {
      toast.error('Please select at least 1 influencer first.');
      return;
    }
    const items = selectedIds.map((id) => {
      const c = creators.find((x) => x.id === id);
      return {
        creatorId: id,
        requestedLocation: locationFilter !== 'ALL' ? locationFilter : c.hometown,
        clientPrice: getClientPrice(c),
        creatorCost: c.quotedRate,
      };
    });

    onSendClientSelection({
      id: `req-${Math.random().toString(36).slice(2, 9)}`,
      campaignId: campaign.id,
      campaignName: campaign.name,
      clientId: activeClient?.id || campaign.clientId,
      clientName: activeClient?.shortName || campaign.client || 'Client',
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'pending',
      items,
      totalClientCost: selectedTotalCost,
    });
    setSelectedIds([]);
    toast.success(`Sent ${items.length} selected influencers to DigiTweets team!`);
  };

  return (
    <div className="space-y-5">
      {/* Filter & Cart Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              Browse & Select Influencers for {campaign.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Filter by city (including creators willing to travel to Hyderabad, Vijayawada, Visakhapatnam, etc.), review cost & followers, and send your selection directly to DigiTweets.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-2.5">
            <ShoppingBag className="w-5 h-5 text-indigo-700" />
            <div>
              <p className="text-xs font-bold text-indigo-900">
                {selectedIds.length} Selected • {formatINR(selectedTotalCost)}
              </p>
              <p className="text-[11px] text-indigo-700">Ready to send to agency</p>
            </div>
            <button
              onClick={handleSubmitSelection}
              disabled={selectedIds.length === 0}
              className="ml-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Send Request
            </button>
          </div>
        </div>

        {/* Location & Search Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="text-sm font-semibold border border-slate-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="ALL">All Shoot Locations ({allCities.length} cities)</option>
              {allCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search influencer name, @handle, or city..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showBufferCreators}
              onChange={(e) => setShowBufferCreators(e.target.checked)}
              className="rounded border-amber-400 text-indigo-600"
            />
            Show creators inside {bufferDays}-day buffer
          </label>
        </div>
      </div>

      {/* Influencer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visibleCreators.map((c) => {
          const isSelected = selectedIds.includes(c.id);
          const clientPrice = getClientPrice(c);
          const tier = categorizeCreator(c.followers);

          return (
            <div
              key={c.id}
              className={`bg-white rounded-xl border p-4 transition flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'border-indigo-600 ring-2 ring-indigo-200 bg-indigo-50/20'
                  : 'border-slate-200 hover:shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900">{c.name}</h4>
                    <a
                      href={c.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                    >
                      @{c.handle}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getTierBadgeClass(tier)}`}>
                    {tier}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-3 bg-slate-50 rounded-lg p-2.5 border border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-500 text-[10px] uppercase font-semibold">Followers</p>
                    <p className="font-bold text-slate-900 text-sm">{formatFollowers(c.followers)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-[10px] uppercase font-semibold">Reel Cost</p>
                    <p className="font-extrabold text-indigo-700 text-sm">{formatINR(clientPrice)}</p>
                  </div>
                </div>

                <div className="mt-3 text-xs space-y-1">
                  <p className="text-slate-700">
                    <span className="font-semibold">From:</span> {c.hometown}
                  </p>
                  {c.otherLocations.length > 0 && (
                    <p className="text-slate-500">
                      <span className="font-semibold text-slate-700">Can shoot in:</span>{' '}
                      {c.otherLocations.join(', ')}
                    </p>
                  )}
                  {(() => {
                    const cd = getCooldownStatus(c.id, campaign, allCampaigns, bufferDays);
                    if (!cd) return null;
                    return (
                      <p
                        className={`text-[11px] font-bold mt-1 px-2 py-0.5 rounded w-fit ${
                          cd.inCooldown
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {cd.inCooldown
                          ? `Used ${cd.daysAgo} days ago (${cd.campaignName})`
                          : `Last reel ${cd.daysAgo} days ago`}
                      </p>
                    );
                  })()}
                </div>
              </div>

              <button
                onClick={() => toggleSelect(c.id)}
                className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {isSelected ? (
                  <>
                    <Check className="w-4 h-4" /> Selected for Campaign
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" /> Select Influencer
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ClientKpiCard({ title, value, sub, icon: Icon, accent }) {
  const styles = {
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
  };
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</span>
        <div className={`p-1.5 rounded-lg border ${styles[accent]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-extrabold text-slate-900 mt-2">{value}</p>
      <p className="text-xs text-slate-500 mt-0.5">{sub}</p>
    </div>
  );
}
