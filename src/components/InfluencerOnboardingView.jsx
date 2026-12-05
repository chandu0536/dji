'use client';

import React, { useMemo, useState } from 'react';
import PasswordInput from './PasswordInput';
import {
  Link2,
  Copy,
  CheckCircle2,
  XCircle,
  ExternalLink,
  MapPin,
  Phone,
  IndianRupee,
  UserPlus,
  Bell,
  Sparkles,
  Send,
  Gift,
  X,
} from 'lucide-react';
import {
  categorizeCreator,
  formatFollowers,
  formatINR,
  getTierBadgeClass,
} from '../utils/helpers';
import { toast } from 'sonner';
import { alertConfirm, alertError, alertSuccess } from '../utils/alerts';
import { searchIndiaLocations } from '../data/locations';

function findCitySuggestions(query) {
  return searchIndiaLocations(query, 10);
}

export function PublicInfluencerForm({ onSubmitForm, onExitStandalone }) {
  // Step 1: Full Name & Phone Number
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  // Step 2: Create Username & Password
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Channel links & counts (Simple direct inputs)
  const [instagramUrl, setInstagramUrl] = useState('');
  const [followers, setFollowers] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [youtubeSubscribers, setYoutubeSubscribers] = useState('');

  // Place (with smart autocomplete: typing "vizag" -> Visakhapatnam)
  const [hometown, setHometown] = useState('');
  const [showHomeSuggestions, setShowHomeSuggestions] = useState(false);

  // Preferable Places (add one by one)
  const [placeInput, setPlaceInput] = useState('');
  const [showPlaceSuggestions, setShowPlaceSuggestions] = useState(false);
  const [selectedLocations, setSelectedLocations] = useState([]);

  // Compensation: Paid vs Barter
  const [compensationType, setCompensationType] = useState('Paid'); // 'Paid' | 'Barter'
  const [costPerReel, setCostPerReel] = useState('');
  const [barterDetails, setBarterDetails] = useState('Complimentary Food / Product Exchange');

  const [submitted, setSubmitted] = useState(false);

  const homeSuggestions = useMemo(() => findCitySuggestions(hometown), [hometown]);
  const placeSuggestions = useMemo(
    () => findCitySuggestions(placeInput).filter((c) => !selectedLocations.includes(c.name)),
    [placeInput, selectedLocations]
  );

  const addPreferredPlace = (cityName) => {
    const clean = cityName.trim();
    if (!clean) return;
    if (!selectedLocations.includes(clean)) {
      setSelectedLocations((prev) => [...prev, clean]);
    }
    setPlaceInput('');
    setShowPlaceSuggestions(false);
  };

  const removePreferredPlace = (cityName) => {
    setSelectedLocations((prev) => prev.filter((c) => c !== cityName));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanIg = instagramUrl.trim();
    let handle = cleanIg
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
      .split('/')[0]
      .split('?')[0]
      .replace(/^@/, '');
    if (!handle) {
      handle = (username || name).toLowerCase().replace(/[^a-z0-9]+/g, '_');
    }

    const finalLocations =
      selectedLocations.length > 0 ? selectedLocations : hometown.trim() ? [hometown.trim()] : [];

    const entry = {
      id: `onb-${Date.now()}`,
      name: name.trim(),
      username: (username || handle).trim().toLowerCase(),
      password: password.trim() || 'Creator@123',
      handle,
      instagramUrl: cleanIg
        ? cleanIg.startsWith('http')
          ? cleanIg
          : `https://www.instagram.com/${handle}`
        : `https://www.instagram.com/${handle}`,
      youtubeUrl: youtubeUrl.trim(),
      youtubeSubscribers: Number(youtubeSubscribers) || 0,
      mobile: phone.trim(),
      phonePe: phone.trim(),
      hometown: hometown.trim(),
      otherLocations: finalLocations,
      followers: Number(followers) || 10000,
      avgViews: Math.round((Number(followers) || 10000) * 0.8),
      compensationType,
      barterDetails: compensationType === 'Barter' ? barterDetails.trim() : '',
      quotedRate: compensationType === 'Barter' ? 0 : Number(costPerReel) || 3000,
      submittedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'pending',
    };

    await onSubmitForm(entry);
    setSubmitted(true);
    toast.success('Profile submitted! Super Admin received your notification.');
  };

  if (submitted) {
    return (
      <div className="max-w-lg mx-auto bg-white border border-emerald-200 rounded-2xl p-8 text-center shadow-sm">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-slate-900 mt-4">
          Application Sent to DigiTweets Admin!
        </h3>
        <p className="text-sm text-slate-600 mt-2">
          Once approved by Admin, you can log into your Influencer Dashboard using your{' '}
          <strong>Username / Phone</strong> and password.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => {
              setSubmitted(false);
              setName('');
              setUsername('');
              setPassword('');
              setPhone('');
              setInstagramUrl('');
              setYoutubeUrl('');
              setFollowers('');
              setYoutubeSubscribers('');
              setHometown('');
              setSelectedLocations([]);
              setCostPerReel('');
            }}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
          >
            Submit Another Profile
          </button>
          {onExitStandalone && (
            <button
              onClick={onExitStandalone}
              className="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Back
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="px-6 py-5 bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-lime-400" />
            New Influencer Registration
          </h3>
          <p className="text-xs text-indigo-200 mt-0.5">
            Fill your details below to join DigiTweets brand campaigns
          </p>
        </div>
        <img
          src="/digitweets-logo.png"
          alt="DigiTweets"
          className="h-9 bg-white rounded-lg px-2 py-1"
        />
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5 text-sm">
        {/* Step 1: Full Name & Phone Number */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            Step 1 — Basic Details
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Sai Kiran"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Phone / PhonePe Number *
              </label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., 9848012345"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Step 2: Create Username & Password */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            Step 2 — Create Login Credentials
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Create Username *
              </label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g., kiran_vizag"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Create Password *
              </label>
              <PasswordInput
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create login password"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Channel Links (Clean direct fields, no extra fetch box) */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Instagram Profile Link *
              </label>
              <input
                required
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://www.instagram.com/your_handle"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                IG Followers * {followers ? `(${categorizeCreator(followers)})` : ''}
              </label>
              <input
                required
                type="number"
                value={followers}
                onChange={(e) => setFollowers(e.target.value)}
                placeholder="e.g., 45000"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                YouTube Channel Link (Optional)
              </label>
              <input
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/@yourchannel"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                YT Subscribers
              </label>
              <input
                type="number"
                value={youtubeSubscribers}
                onChange={(e) => setYoutubeSubscribers(e.target.value)}
                placeholder="e.g., 28400"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Place (Smart Autocomplete: typing "vizag" suggests "Visakhapatnam") */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="relative">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Your Place / Hometown * (Type e.g. "vizag" to select Visakhapatnam)
            </label>
            <input
              required
              value={hometown}
              onFocus={() => setShowHomeSuggestions(true)}
              onBlur={() => setTimeout(() => setShowHomeSuggestions(false), 150)}
              onChange={(e) => {
                setHometown(e.target.value);
                setShowHomeSuggestions(true);
              }}
              placeholder="Start typing city (e.g., vizag, vjw, hyd, guntur)..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {showHomeSuggestions && homeSuggestions.length > 0 && (
              <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-44 overflow-y-auto">
                {homeSuggestions.map((item) => (
                  <button
                    type="button"
                    key={`${item.name}-${item.type}`}
                    onMouseDown={() => {
                      setHometown(item.name);
                      setShowHomeSuggestions(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-indigo-50 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-800">
                      <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                      {item.name}
                    </span>
                    <span className="text-[11px] text-slate-500">{item.subtitle}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Preferable Places (Add one by one with autocomplete) */}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Preferable Places (Add places one by one where you can shoot reels)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={placeInput}
                onFocus={() => setShowPlaceSuggestions(true)}
                onBlur={() => setTimeout(() => setShowPlaceSuggestions(false), 150)}
                onChange={(e) => {
                  setPlaceInput(e.target.value);
                  setShowPlaceSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addPreferredPlace(placeSuggestions[0]?.name || placeInput);
                  }
                }}
                placeholder="Type a city, district, or state (e.g., V, H, hyd, vjw)..."
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => addPreferredPlace(placeSuggestions[0]?.name || placeInput)}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
              >
                + Add Place
              </button>
            </div>

            {showPlaceSuggestions && placeSuggestions.length > 0 && (
              <div className="absolute z-20 left-0 right-24 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-44 overflow-y-auto">
                {placeSuggestions.map((item) => (
                  <button
                    type="button"
                    key={`${item.name}-${item.type}`}
                    onMouseDown={() => addPreferredPlace(item.name)}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-indigo-50 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-semibold text-slate-800">
                      <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                      {item.name}
                    </span>
                    <span className="text-[11px] text-slate-500">{item.subtitle}</span>
                  </button>
                ))}
              </div>
            )}

            {selectedLocations.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {selectedLocations.map((city) => (
                  <span
                    key={city}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200"
                  >
                    {city}
                    <button
                      type="button"
                      onClick={() => removePreferredPlace(city)}
                      className="text-indigo-500 hover:text-indigo-900 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Compensation Mode: Paid (Money) vs Barter System */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <label className="block text-xs font-bold text-slate-800">
            Charges for 1 Reel (Money or Barter Mode) *
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setCompensationType('Paid')}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-2 ${
                compensationType === 'Paid'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <IndianRupee className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold">Paid Reel (Money)</p>
                <p className={`text-[10px] ${compensationType === 'Paid' ? 'text-indigo-100' : 'text-slate-500'}`}>
                  Charge ₹2,000 / ₹3,000+ per reel
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setCompensationType('Barter')}
              className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-start gap-2 ${
                compensationType === 'Barter'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <Gift className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold">Barter Mode</p>
                <p className={`text-[10px] ${compensationType === 'Barter' ? 'text-indigo-100' : 'text-slate-500'}`}>
                  Food / Products exchange (No cash)
                </p>
              </div>
            </button>
          </div>

          {compensationType === 'Paid' ? (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Cost for 1 Reel (₹) *
              </label>
              <input
                required
                type="number"
                min="500"
                value={costPerReel}
                onChange={(e) => setCostPerReel(e.target.value)}
                placeholder="e.g., 3000"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-bold"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Barter Requirement (Food / Products)
              </label>
              <input
                value={barterDetails}
                onChange={(e) => setBarterDetails(e.target.value)}
                placeholder="e.g., Complimentary meal or gadget exchange"
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Send className="w-4 h-4" />
          Submit Influencer Profile for Approval
        </button>
      </form>
    </div>
  );
}

export default function InfluencerOnboardingView({
  pendingList,
  onSubmitNewOnboarding,
  onApproveOnboarding,
  onRejectOnboarding,
  onOpenStandaloneForm,
}) {
  const [showPreviewForm, setShowPreviewForm] = useState(false);
  const [markupOverrides, setMarkupOverrides] = useState({});

  const shareableLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/influencer?tab=register`
      : '/influencer?tab=register';

  const copyLink = () => {
    navigator.clipboard?.writeText(shareableLink);
    toast.success('Copied Influencer Registration Link!');
  };

  const pendingOnly = pendingList.filter((p) => p.status === 'pending');

  return (
    <div className="space-y-6">
      {/* Shareable Link Box */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-indigo-600 shrink-0" />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Influencer Onboarding Link & Approvals
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Share this link with influencers to submit their profile. Enter Client Price and approve below.
          </p>
        </div>

        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-2 bg-slate-100 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-700">
            <span className="truncate max-w-[190px]">{shareableLink}</span>
            <button
              onClick={copyLink}
              className="text-indigo-700 font-bold hover:text-indigo-900 inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>

          <button
            onClick={() => setShowPreviewForm(!showPreviewForm)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            {showPreviewForm ? 'Hide Form' : 'Add Influencer Form'}
          </button>

          <button
            onClick={onOpenStandaloneForm}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Portal
          </button>
        </div>
      </div>

      {showPreviewForm && (
        <PublicInfluencerForm
          onSubmitForm={async (entry) => {
            await onSubmitNewOnboarding(entry);
            setShowPreviewForm(false);
          }}
        />
      )}

      {/* Pending Approvals Queue */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-400" />
            <h3 className="font-bold text-sm">
              Pending Influencer Approvals ({pendingOnly.length})
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            Enter Client Price manually before approving
          </span>
        </div>

        {pendingOnly.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm">
            No pending influencer applications.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {pendingOnly.map((item) => {
              const tier = categorizeCreator(item.followers);
              const rawClientPrice = markupOverrides[item.id] ?? '';
              const parsedClientPrice = Number(rawClientPrice);
              const isBarter = item.compensationType === 'Barter';

              return (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50 transition"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                        New • {item.submittedAt}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isBarter
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {isBarter ? 'Barter Mode' : 'Paid Mode'}
                      </span>
                      <h4 className="font-bold text-base text-slate-900">{item.name}</h4>
                      <a
                        href={item.instagramUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                      >
                        @{item.handle}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getTierBadgeClass(tier)}`}>
                        IG: {formatFollowers(item.followers)} ({tier})
                      </span>
                      {item.youtubeSubscribers > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-red-50 text-red-700 border-red-200">
                          YT: {formatFollowers(item.youtubeSubscribers)} Subs
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        {item.mobile}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                        From: <strong className="text-slate-800">{item.hometown}</strong>
                      </span>
                      <span>
                        Preferable Places:{' '}
                        <strong className="text-teal-700">
                          {(item.otherLocations || []).join(', ') || item.hometown}
                        </strong>
                      </span>
                      {isBarter && item.barterDetails && (
                        <span className="text-purple-700 font-semibold">
                          Barter: {item.barterDetails}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Manual Client Price & Approve / Reject (Strictly aligned single row on desktop) */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3 lg:shrink-0">
                    <div className="w-20 shrink-0">
                      <p className="text-[10px] font-bold uppercase text-slate-500">Creator Ask</p>
                      <p className="text-sm font-extrabold text-slate-900 whitespace-nowrap">
                        {isBarter ? 'Barter (₹0)' : formatINR(item.quotedRate)}
                      </p>
                    </div>
                    <span className="text-slate-400 font-bold">→</span>
                    <div className="shrink-0">
                      <label className="block text-[10px] font-bold uppercase text-indigo-700">
                        Client Price (₹) *
                      </label>
                      <div className="flex items-center gap-1">
                        <IndianRupee className="w-3.5 h-3.5 text-indigo-600" />
                        <input
                          type="number"
                          min="1"
                          placeholder="Enter price"
                          value={rawClientPrice}
                          onChange={(e) =>
                            setMarkupOverrides({
                              ...markupOverrides,
                              [item.id]: e.target.value,
                            })
                          }
                          className="w-24 px-2 py-1 text-sm font-bold border border-indigo-300 rounded bg-white text-indigo-900 placeholder:text-slate-400 placeholder:font-normal"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={async () => {
                          if (!rawClientPrice || parsedClientPrice <= 0) {
                            alertError(
                              'Client Price Required',
                              `Please enter Client Price for @${item.handle} before approving.`
                            );
                            return;
                          }
                          await onApproveOnboarding(item, parsedClientPrice);
                          await alertSuccess(
                            'Influencer Approved',
                            `@${item.handle} added with Client Price ${formatINR(parsedClientPrice)}.`
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve & Add
                      </button>
                      <button
                        onClick={async () => {
                          const ok = await alertConfirm(
                            'Reject Influencer?',
                            `Reject application from @${item.handle}?`,
                            'Yes, Reject'
                          );
                          if (!ok) return;
                          await onRejectOnboarding(item.id);
                          await alertSuccess('Rejected', `Dismissed @${item.handle}.`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold border border-rose-300 text-rose-700 bg-white hover:bg-rose-50 cursor-pointer whitespace-nowrap"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
