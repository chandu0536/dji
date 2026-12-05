'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  RefreshCw,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { alertError } from '../utils/alerts';
import { useErpData } from '../lib/useErpData';
import {
  ClientEventDashboard,
  ClientLoginGate,
} from './ClientPortalView';
import ShortlistView from './ShortlistView';

export default function ClientPanel() {
  const {
    clients,
    creatorsMap,
    campaigns,
    loading,
    refreshing,
    refresh,
    patchCampaignsApi,
  } = useErpData();

  const [authenticatedClientId, setAuthenticatedClientId] = useState(null);
  const [clientIdParam, setClientIdParam] = useState('');
  const [activeCampaignId, setActiveCampaignId] = useState('');
  const [activeTab, setActiveTab] = useState('client-dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const handleClientLogout = (reason) => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('digitweets_client_auth');
      sessionStorage.removeItem('digitweets_client_campaign');
      sessionStorage.removeItem('digitweets_client_pwd_ver');
    }
    setAuthenticatedClientId(null);
    if (reason) {
      alertError('Session Expired', reason);
    } else {
      toast.info('Signed out of Client Portal.');
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      if (p.get('client')) setClientIdParam(p.get('client'));
      const savedClientId = sessionStorage.getItem('digitweets_client_auth');
      if (savedClientId) setAuthenticatedClientId(savedClientId);
      const savedCampId = sessionStorage.getItem('digitweets_client_campaign');
      if (savedCampId) setActiveCampaignId(savedCampId);
    }
  }, []);

  const activeClient = useMemo(
    () => clients.find((cl) => cl.id === authenticatedClientId) || null,
    [clients, authenticatedClientId]
  );

  useEffect(() => {
    if (!authenticatedClientId || !activeClient || typeof window === 'undefined') return;
    const savedVer = sessionStorage.getItem('digitweets_client_pwd_ver');
    const liveVer = String(activeClient.passwordVersion || 1);
    if (savedVer && savedVer !== liveVer) {
      handleClientLogout('Your password was changed. Please sign in again with the new password.');
    }
  }, [authenticatedClientId, activeClient]);

  const clientCampaigns = useMemo(() => {
    if (!activeClient) return [];
    return campaigns.filter((c) => c.clientId === activeClient.id);
  }, [campaigns, activeClient]);

  const activeCampaign = useMemo(() => {
    return (
      clientCampaigns.find((c) => c.id === activeCampaignId) ||
      clientCampaigns[0] ||
      null
    );
  }, [clientCampaigns, activeCampaignId]);

  const sidebarItems = [
    { id: 'client-dashboard', label: 'Home (Event Overview)', icon: LayoutDashboard },
    { id: 'client-browse', label: 'Influencers', icon: ListChecks },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Client Portal Header: DigiTweets (Left) | Event Selector (Center) | Client Logo (Right) */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-2xs">
        <div className="px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {activeClient && (
              <>
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 cursor-pointer"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                  title={sidebarCollapsed ? 'Show Sidebar' : 'Hide Sidebar'}
                  className="hidden lg:inline-flex items-center gap-1.5 p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                >
                  <Menu className="w-4 h-4" />
                </button>
              </>
            )}
            <img
              src="/digitweets-logo.png"
              alt="DigiTweets"
              className="h-9 sm:h-10 w-auto object-contain"
            />
          </div>

          <div className="hidden md:flex items-center">
            {activeClient && clientCampaigns.length > 0 ? (
              <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <span className="text-[11px] font-bold uppercase text-slate-500 pl-1">
                  Event:
                </span>
                <select
                  value={activeCampaign?.id || ''}
                  onChange={(e) => {
                    setActiveCampaignId(e.target.value);
                    if (typeof window !== 'undefined') {
                      sessionStorage.setItem('digitweets_client_campaign', e.target.value);
                    }
                  }}
                  className="text-xs sm:text-sm font-bold bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-slate-900"
                >
                  {clientCampaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.status})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <span className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
                Client Admin Panel
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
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
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 hidden sm:inline"
            >
              All Portals
            </Link>
            {activeClient && (
              <div className="pl-2 border-l border-slate-200 flex items-center gap-2.5">
                {activeClient.logo ? (
                  <img
                    src={activeClient.logo}
                    alt={activeClient.shortName}
                    className="h-8 sm:h-9 w-auto object-contain"
                  />
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-extrabold">
                    {activeClient.shortName}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleClientLogout()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white transition cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {loading ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
          Loading Client Portal...
        </div>
      ) : !activeClient ? (
        <main className="flex-1 p-4 sm:p-8 flex items-center justify-center">
          <div className="w-full">
            <ClientLoginGate
              clients={clients}
              defaultClient={
                clients.find((c) => c.id === clientIdParam) || clients[0]
              }
              onLoginSuccess={(matchedClient) => {
                setAuthenticatedClientId(matchedClient.id);
                const firstCamp = campaigns.find((c) => c.clientId === matchedClient.id);
                if (firstCamp) setActiveCampaignId(firstCamp.id);
                if (typeof window !== 'undefined') {
                  sessionStorage.setItem('digitweets_client_auth', matchedClient.id);
                  sessionStorage.setItem(
                    'digitweets_client_pwd_ver',
                    String(matchedClient.passwordVersion || 1)
                  );
                  if (firstCamp) {
                    sessionStorage.setItem('digitweets_client_campaign', firstCamp.id);
                  }
                }
              }}
            />
          </div>
        </main>
      ) : (
        <div className="flex-1 flex">
          <aside
            className={`hidden lg:flex shrink-0 flex-col justify-between bg-slate-900 text-slate-300 border-r border-slate-800 transition-all duration-300 ease-in-out overflow-hidden ${
              sidebarCollapsed ? 'w-0 border-r-0 opacity-0 pointer-events-none' : 'w-64 opacity-100'
            }`}
          >
            <div className="p-3 space-y-1">
              <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {activeClient.shortName} Client Menu
              </p>
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-3 border-t border-slate-800">
              <button
                onClick={() => handleClientLogout()}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </aside>

          {mobileMenuOpen && (
            <div className="fixed inset-x-0 top-16 z-40 lg:hidden bg-slate-900 text-white p-4 space-y-3 border-b border-slate-800 shadow-xl">
              <select
                value={activeCampaign?.id || ''}
                onChange={(e) => setActiveCampaignId(e.target.value)}
                className="w-full text-xs font-semibold border border-slate-700 rounded-lg px-2.5 py-2 bg-slate-800 text-white"
              >
                {clientCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                {sidebarItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold ${
                        activeTab === item.id
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <main className="flex-1 min-w-0 p-4 sm:p-6 max-w-[1360px] mx-auto w-full">
            {activeTab === 'client-dashboard' && activeCampaign && (
              <ClientEventDashboard campaign={activeCampaign} creatorsMap={creatorsMap} />
            )}

            {activeTab === 'client-browse' && activeCampaign && (
              <ShortlistView
                campaign={activeCampaign}
                creatorsMap={creatorsMap}
                role="client"
                onUpdateShortlistOption={(campaignId, slotId, creatorId, updates) =>
                  patchCampaignsApi({
                    action: 'updateShortlistOption',
                    campaignId,
                    slotId,
                    creatorId,
                    updates,
                  })
                }
              />
            )}
          </main>
        </div>
      )}
    </div>
  );
}
