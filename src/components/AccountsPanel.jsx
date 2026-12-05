'use client';

import React from 'react';
import Link from 'next/link';
import { useErpData } from '../lib/useErpData';
import AccountsView from './AccountsView';

export default function AccountsPanel() {
  const { campaigns, creatorsMap, loading, patchCampaignsApi } = useErpData();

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
            Accounts & Payouts Panel
          </span>
          <Link
            href="/"
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            All Portals
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6">
        {loading ? (
          <div className="py-20 text-center text-sm text-slate-500">
            Loading Accounts Data...
          </div>
        ) : (
          <AccountsView
            allCampaigns={campaigns}
            creatorsMap={creatorsMap}
            onSettlePayout={(campaignId, rowId, proof) =>
              patchCampaignsApi({ action: 'settlePayout', campaignId, rowId, proof })
            }
            onMarkClientPaid={(campaignId) =>
              patchCampaignsApi({ action: 'markClientPaid', campaignId })
            }
          />
        )}
      </main>
    </div>
  );
}
