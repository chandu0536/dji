'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { useErpData } from '../lib/useErpData';
import InfluencerPortalView from './InfluencerPortalView';

export default function InfluencerPanel() {
  const {
    campaigns,
    setPendingOnboarding,
    loading,
    refreshing,
    refresh,
    patchCampaignsApi,
  } = useErpData();

  const [initialTab, setInitialTab] = useState('login');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      if (p.get('tab') === 'register' || p.get('register') === 'influencer') {
        setInitialTab('register');
      }
    }
  }, []);

  const handleSubmitOnboarding = async (entry) => {
    const res = await fetch('/api/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    if (res.ok) {
      const data = await res.json();
      setPendingOnboarding(data.pendingOnboarding);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <img
            src="/digitweets-logo.png"
            alt="DigiTweets"
            className="h-9 sm:h-10 w-auto object-contain"
          />
          <span className="text-sm font-extrabold uppercase tracking-wider text-slate-700 hidden sm:inline">
            Influencer Dashboard Panel
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refresh(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-60"
              title="Refresh live data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              All Portals
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6">
        {loading ? (
          <div className="py-20 text-center text-sm text-slate-500">
            Loading Influencer Portal...
          </div>
        ) : (
          <InfluencerPortalView
            key={initialTab}
            campaigns={campaigns}
            initialAuthTab={initialTab}
            onSubmitOnboarding={handleSubmitOnboarding}
            onSubmitReelUrl={(campaignId, rowId, reelUrl) =>
              patchCampaignsApi({
                action: 'influencerSubmitReel',
                campaignId,
                rowId,
                reelUrl,
              })
            }
          />
        )}
      </main>
    </div>
  );
}
