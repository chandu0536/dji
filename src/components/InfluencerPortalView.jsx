'use client';

import React, { useMemo, useState } from 'react';
import PasswordInput from './PasswordInput';
import {
  UserCheck,
  UserPlus,
  Clapperboard,
  IndianRupee,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  Image as ImageIcon,
  LogOut,
  Send,
  X,
  Wallet,
  Gift,
  Video,
  AtSign,
  KeyRound,
} from 'lucide-react';
import {
  categorizeCreator,
  detectPlatformFromUrl,
  formatFollowers,
  formatINR,
  formatViews,
  getTierBadgeClass,
} from '../utils/helpers';
import { PublicInfluencerForm } from './InfluencerOnboardingView';
import { toast } from 'sonner';

export default function InfluencerPortalView({
  campaigns,
  initialAuthTab = 'login',
  onSubmitOnboarding,
  onSubmitReelUrl,
  onBackToAdmin,
}) {
  const [authTab, setAuthTab] = useState(initialAuthTab); // 'login' | 'register'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loadingAuth, setLoadingAuth] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loggedCreator, setLoggedCreator] = useState(null);
  const [reelDrafts, setReelDrafts] = useState({});
  const [proofModal, setProofModal] = useState(null);

  const handleLogin = async (e, overrideId = null, overridePass = null) => {
    if (e) e.preventDefault();
    const idToUse = (overrideId ?? identifier).trim();
    const passToUse = overridePass ?? password;
    if (!idToUse) return;
    setLoadingAuth(true);
    setAuthError('');

    try {
      const res = await fetch('/api/auth/influencer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: idToUse, password: passToUse }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Influencer login failed');
      } else {
        setLoggedCreator(data.creator);
        toast.success(`Welcome ${data.creator.name} (@${data.creator.handle})!`);
      }
    } catch {
      setAuthError('Network error signing in.');
    } finally {
      setLoadingAuth(false);
    }
  };

  const assignments = useMemo(() => {
    if (!loggedCreator) return [];
    const list = [];
    campaigns.forEach((camp) => {
      (camp.trackerRows || []).forEach((row) => {
        if (row.creatorId === loggedCreator.id) {
          list.push({
            campaignId: camp.id,
            campaignName: camp.name,
            clientName: camp.client,
            row,
          });
        }
      });
    });
    return list;
  }, [campaigns, loggedCreator]);

  const totalAssigned = assignments.length;
  const reelsPosted = assignments.filter((a) => a.row.posted).length;
  const settledAmount = assignments
    .filter((a) => a.row.payoutStatus === 'Settled')
    .reduce((s, a) => s + (Number(a.row.lockedCreatorPrice) || 0), 0);
  const pendingAmount = assignments
    .filter((a) => a.row.payoutStatus !== 'Settled')
    .reduce((s, a) => s + (Number(a.row.lockedCreatorPrice) || 0), 0);

  if (!loggedCreator) {
    return (
      <div className="max-w-2xl mx-auto py-4 space-y-6">
        {/* Clean Modern Tab Switcher */}
        <div className="flex items-center justify-center gap-2 bg-white border border-slate-200 p-1.5 rounded-xl w-fit mx-auto shadow-2xs">
          <button
            onClick={() => setAuthTab('login')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
              authTab === 'login'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            Creator Login
          </button>
          <button
            onClick={() => setAuthTab('register')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
              authTab === 'register'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            New Influencer Registration
          </button>
        </div>

        {authTab === 'login' ? (
          <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <img
                src="/digitweets-logo.png"
                alt="DigiTweets"
                className="h-8 bg-white rounded-md px-2 py-0.5"
              />
              <span className="text-xs font-bold text-lime-400">Influencer Panel</span>
            </div>

            <form onSubmit={(e) => handleLogin(e)} className="p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-indigo-600" />
                  Influencer Login
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Sign in with your <strong>Username or Phone Number</strong> and <strong>Password</strong> to see assigned shoots, paste your Reel URL, and view payment proofs.
                </p>
              </div>

              {authError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {authError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Username / @Handle / Phone Number
                </label>
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g., vizag_tech_reels or 9848554433"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Password
                </label>
                <PasswordInput
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={loadingAuth}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition cursor-pointer disabled:opacity-60"
              >
                {loadingAuth ? 'Signing In...' : 'Open My Influencer Dashboard'}
              </button>
            </form>
          </div>
        ) : (
          <PublicInfluencerForm
            onSubmitForm={onSubmitOnboarding}
            onExitStandalone={onBackToAdmin}
          />
        )}
      </div>
    );
  }

  const tier = categorizeCreator(loggedCreator.followers);
  const isBarter = loggedCreator.compensationType === 'Barter';

  return (
    <div className="space-y-6">
      {/* Creator Profile Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-lime-400 text-slate-950 text-[11px] font-extrabold uppercase">
              Influencer Dashboard
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getTierBadgeClass(tier)}`}>
              {tier} • IG {formatFollowers(loggedCreator.followers)}
            </span>
            {loggedCreator.youtubeSubscribers > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-red-500/20 text-red-200 border border-red-400/40">
                <Video className="w-3 h-3" />
                YT {formatFollowers(loggedCreator.youtubeSubscribers)} Subs
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded ${
                isBarter
                  ? 'bg-purple-500/30 text-purple-200 border border-purple-400/40'
                  : 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/40'
              }`}
            >
              {isBarter ? <Gift className="w-3 h-3" /> : <IndianRupee className="w-3 h-3" />}
              {isBarter ? 'Barter Creator' : `Rate: ${formatINR(loggedCreator.quotedRate)} / Reel`}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold">{loggedCreator.name}</h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
            <a
              href={loggedCreator.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-lime-300 font-semibold hover:underline"
            >
              <AtSign className="w-3.5 h-3.5" />@{loggedCreator.handle}{' '}
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-indigo-400" />
              {loggedCreator.hometown}
              {loggedCreator.otherLocations?.length > 0 &&
                ` (+ ${loggedCreator.otherLocations.join(', ')})`}
            </span>
            <span className="inline-flex items-center gap-1 font-mono">
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              PhonePe: {loggedCreator.phonePe || loggedCreator.mobile}
            </span>
          </div>
        </div>

        <button
          onClick={() => setLoggedCreator(null)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer self-start lg:self-center"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <InfStat label="Assigned Campaigns" value={totalAssigned} icon={Clapperboard} tone="indigo" />
        <InfStat label="Reels Posted" value={`${reelsPosted} / ${totalAssigned}`} icon={CheckCircle2} tone="blue" />
        <InfStat label="Money Received" value={formatINR(settledAmount)} icon={Wallet} tone="emerald" />
        <InfStat label="Pending Payout" value={formatINR(pendingAmount)} icon={IndianRupee} tone="amber" />
      </div>

      {/* Assigned Campaigns + Reel URL Submit + Payment Proof Viewer */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
          <h3 className="font-bold text-sm">My Brand Campaigns & Payment Proofs</h3>
          <span className="text-xs text-slate-400">
            Copy & Paste your Posted Reel URL below, then track Payment Proof Screenshot
          </span>
        </div>

        {assignments.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No campaigns assigned yet. Once DigiTweets Admin assigns you to a client event, your shoot details will appear here!
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {assignments.map(({ campaignId, campaignName, clientName, row }) => {
              const isSettled = row.payoutStatus === 'Settled';
              const isImageProof =
                typeof row.payoutScreenshot === 'string' &&
                row.payoutScreenshot.startsWith('data:image');
              const draftVal = reelDrafts[row.id] ?? row.reelUrl ?? '';

              return (
                <div
                  key={row.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[11px] font-bold">
                        {clientName}
                      </span>
                      <h4 className="font-bold text-base text-slate-900">{campaignName}</h4>
                      <span className="text-xs font-semibold text-slate-600">
                        • Shoot Location: <strong>{row.location}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span>Shoot: <strong>{row.shootTimeDate || 'TBD'}</strong></span>
                      <span>Draft By: <strong>{row.draftVideoBy || 'TBD'}</strong></span>
                      <span>
                        Your Payout:{' '}
                        <strong className="text-slate-900">
                          {row.lockedCreatorPrice === 0
                            ? 'Barter Exchange'
                            : formatINR(row.lockedCreatorPrice)}
                        </strong>
                      </span>
                      {row.views > 0 && (
                        <span>
                          Views: <strong className="text-indigo-700">{formatViews(row.views)}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full lg:w-auto">
                    <div className="flex items-center gap-1.5 w-full sm:w-auto">
                      {detectPlatformFromUrl(draftVal) && (
                        <span
                          className={`px-2 py-1 rounded text-[10px] font-bold shrink-0 ${
                            detectPlatformFromUrl(draftVal) === 'YouTube'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-pink-100 text-pink-800'
                          }`}
                        >
                          {detectPlatformFromUrl(draftVal)}
                        </span>
                      )}
                      <input
                        type="text"
                        value={draftVal}
                        onChange={(e) =>
                          setReelDrafts({ ...reelDrafts, [row.id]: e.target.value })
                        }
                        placeholder="Paste Instagram / YouTube URL..."
                        className="flex-1 sm:w-56 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          if (!draftVal.trim()) {
                            toast.error('Please enter your Instagram or YouTube Reel URL.');
                            return;
                          }
                          onSubmitReelUrl(campaignId, row.id, draftVal.trim());
                          toast.success(
                            `${detectPlatformFromUrl(draftVal) || 'Reel'} URL submitted to DigiTweets!`
                          );
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer shrink-0"
                      >
                        <Send className="w-3 h-3" />
                        {row.posted ? 'Update' : 'Submit'}
                      </button>
                    </div>

                    {isSettled ? (
                      <button
                        onClick={() =>
                          setProofModal({
                            campaignName,
                            clientName,
                            row,
                            isImageProof,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        Paid {formatINR(row.lockedCreatorPrice)} • View Proof
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
                        <Clock className="w-3.5 h-3.5" />
                        Payout Pending
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Payment Proof Modal */}
      {proofModal && (
        <div
          onClick={() => setProofModal(null)}
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-5 max-w-md w-full shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  Payment Successful Proof
                </h4>
                <p className="text-xs text-slate-500">
                  {proofModal.clientName} — {proofModal.campaignName}
                </p>
              </div>
              <button
                onClick={() => setProofModal(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {proofModal.isImageProof ? (
              <img
                src={proofModal.row.payoutScreenshot}
                alt="Payment proof"
                className="w-full rounded-xl border border-slate-200 max-h-80 object-contain bg-slate-50"
              />
            ) : (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-1">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-xs font-bold uppercase text-emerald-800">
                  Amount Credited to PhonePe ({loggedCreator.phonePe || loggedCreator.mobile})
                </p>
                <p className="text-3xl font-extrabold text-emerald-700">
                  {formatINR(proofModal.row.lockedCreatorPrice)}
                </p>
                <p className="text-xs font-mono text-slate-600 pt-1">
                  {proofModal.row.payoutScreenshot || 'UPI Settled'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function InfStat({ label, value, icon: Icon, tone }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    blue: 'bg-sky-50 text-sky-600 border-sky-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
  };
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</span>
        <div className={`p-1.5 rounded-lg border ${tones[tone]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-extrabold text-slate-900 mt-2">{value}</p>
    </div>
  );
}
