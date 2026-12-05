'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  ListChecks,
  TableProperties,
  Database,
  FileBarChart2,
  Wallet,
  Plus,
  RotateCcw,
  Menu,
  X,
  Bell,
  UserPlus,
  KeyRound,
  CheckCircle2,
  ArrowLeft,
  FolderKanban,
  Home,
  Settings,
  ShieldCheck,
  LogOut,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { alertConfirm, alertError, alertSuccess } from '../utils/alerts';
import { useErpData } from '../lib/useErpData';
import AgencyHomeView from './AgencyHomeView';
import PasswordInput from './PasswordInput';
import NewClientModal from './NewClientModal';
import DashboardView from './DashboardView';
import ShortlistView from './ShortlistView';
import TrackerView from './TrackerView';
import MasterPoolView from './MasterPoolView';
import ReportsView from './ReportsView';
import AccountsView from './AccountsView';
import NewCampaignModal from './NewCampaignModal';
import InfluencerOnboardingView from './InfluencerOnboardingView';
import ClientRequestsView from './ClientRequestsView';
import SettingsModal from './SettingsModal';

export default function AdminPanel() {
  const {
    clients,
    setClients,
    creators,
    setCreators,
    creatorsMap,
    campaigns,
    setCampaigns,
    pendingOnboarding,
    setPendingOnboarding,
    clientRequests,
    setClientRequests,
    settings,
    setSettings,
    loading,
    refreshing,
    refresh,
    patchCampaignsApi,
  } = useErpData();

  const [selectedClientId, setSelectedClientId] = useState(null);
  const [activeCampaignId, setActiveCampaignId] = useState('samsung-dec-2026');
  const [activeTab, setActiveTab] = useState('home');

  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminAuthError, setAdminAuthError] = useState('');
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('digitweets_admin_auth') === '1') {
      setAdminLoggedIn(true);
    }
  }, []);

  const handleAdminLogout = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('digitweets_admin_auth');
    }
    setSelectedClientId(null);
    setActiveTab('home');
    setAdminLoggedIn(false);
    setAdminUser('');
    setAdminPass('');
    setAdminAuthError('');
    toast.info('Logged out of Admin Panel.');
  };

  const [showNewCampaignModal, setShowNewCampaignModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const activeClient = useMemo(
    () => clients.find((cl) => cl.id === selectedClientId) || null,
    [clients, selectedClientId]
  );

  const clientCampaigns = useMemo(() => {
    if (!activeClient) return campaigns;
    return campaigns.filter((c) => c.clientId === activeClient.id);
  }, [campaigns, activeClient]);

  const activeCampaign = useMemo(() => {
    const list = clientCampaigns.length > 0 ? clientCampaigns : campaigns;
    return list.find((c) => c.id === activeCampaignId) || list[0] || null;
  }, [clientCampaigns, campaigns, activeCampaignId]);

  const pendingOnboardingCount = pendingOnboarding.filter((p) => p.status === 'pending').length;
  const pendingClientReqCount = clientRequests.filter((r) => r.status === 'pending').length;
  const totalNotifications = pendingOnboardingCount + pendingClientReqCount;

  const handleOpenClientProject = (clientId, specificCampaignId = null) => {
    setSelectedClientId(clientId);
    const matching = campaigns.filter((c) => c.clientId === clientId);
    if (specificCampaignId) {
      setActiveCampaignId(specificCampaignId);
    } else if (matching.length > 0) {
      setActiveCampaignId(matching[0].id);
    }
    setActiveTab('project-dashboard');
  };

  const handleBackToHome = () => {
    setSelectedClientId(null);
    setActiveTab('home');
  };

  const handleCreateClient = async (newClient) => {
    const res = await fetch('/api/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newClient),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alertError('Create Failed', data.error || 'Could not create client.');
      return false;
    }
    setClients((prev) => [data.client, ...prev]);
    if (data.campaign) {
      setCampaigns((prev) => [data.campaign, ...prev]);
      setActiveCampaignId(data.campaign.id);
    } else {
      setActiveCampaignId('');
    }
    setSelectedClientId(data.client.id);
    setActiveTab('project-dashboard');
    return true;
  };

  const handleUpdateClient = async (updates) => {
    const res = await fetch('/api/clients', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alertError('Update Failed', data.error || 'Could not update client.');
      return false;
    }
    if (data.clients) setClients(data.clients);
    return true;
  };

  const handleDeleteClient = async (client) => {
    const ok = await alertConfirm(
      'Delete Client Project?',
      `This will permanently remove "${client.name}" and all its campaigns.`,
      'Yes, Delete'
    );
    if (!ok) return;
    const res = await fetch(`/api/clients?id=${encodeURIComponent(client.id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const data = await res.json();
      setClients(data.clients || []);
      setCampaigns(data.campaigns || []);
      if (selectedClientId === client.id) {
        setSelectedClientId(null);
        setActiveTab('home');
      }
      await alertSuccess('Client Deleted', `"${client.name}" removed from database.`);
    }
  };

  const handleCreateCampaign = async (newCamp) => {
    const res = await fetch('/api/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCamp),
    });
    if (res.ok) {
      const data = await res.json();
      setCampaigns(data.campaigns);
      setActiveCampaignId(data.campaign.id);
      setActiveTab('tracker');
    }
  };

  const handleUpdateCampaign = async (campaignId, updates) => {
    await patchCampaignsApi({ action: 'updateCampaign', campaignId, updates });
  };

  const handleDeleteCampaign = async (camp) => {
    const ok = await alertConfirm(
      'Delete Occasion?',
      `Delete "${camp.name}" and all its tracker rows?`,
      'Yes, Delete'
    );
    if (!ok) return;
    const res = await fetch(`/api/campaigns?id=${encodeURIComponent(camp.id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const data = await res.json();
      setCampaigns(data.campaigns || []);
      if (activeCampaignId === camp.id) setActiveCampaignId('');
      await alertSuccess('Occasion Deleted', `"${camp.name}" removed.`);
    }
  };

  const handleDeleteCreator = async (creator) => {
    const ok = await alertConfirm(
      'Delete Influencer?',
      `Remove ${creator.name} (@${creator.handle}) from the directory?`,
      'Yes, Delete'
    );
    if (!ok) return;
    const res = await fetch(`/api/creators?id=${encodeURIComponent(creator.id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const data = await res.json();
      setCreators(data.creators || []);
      await alertSuccess('Influencer Deleted', `@${creator.handle} removed.`);
    }
  };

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

  const handleApproveOnboarding = async (item, clientPrice) => {
    const res = await fetch('/api/onboarding', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: item.id, action: 'approve', clientPrice }),
    });
    if (res.ok) {
      const data = await res.json();
      setCreators(data.creators);
      setPendingOnboarding(data.pendingOnboarding);
    }
  };

  const handleRejectOnboarding = async (itemId) => {
    const res = await fetch('/api/onboarding', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, action: 'reject' }),
    });
    if (res.ok) {
      const data = await res.json();
      setPendingOnboarding(data.pendingOnboarding);
    }
  };

  const handleApproveClientRequest = async (reqId) => {
    const res = await fetch('/api/client-requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reqId }),
    });
    if (res.ok) {
      const data = await res.json();
      setCampaigns(data.campaigns);
      setClientRequests(data.clientRequests);
    }
  };

  const handleSaveCreator = async (creatorPayload) => {
    const res = await fetch('/api/creators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(creatorPayload),
    });
    if (res.ok) {
      const data = await res.json();
      setCreators(data.creators);
    }
  };

  const handleToggleBlacklist = async (creatorId) => {
    const res = await fetch('/api/creators', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ creatorId, action: 'toggleBlacklist' }),
    });
    if (res.ok) {
      const data = await res.json();
      setCreators(data.creators);
    }
  };

  const handleSaveSettings = async (nextSettings) => {
    setSettings(nextSettings);
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextSettings),
    });
  };

  const handleResetDemo = async () => {
    const res = await fetch('/api/bootstrap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset' }),
    });
    if (res.ok) {
      const data = await res.json();
      setClients(data.clients);
      setCreators(data.creators);
      setCampaigns(data.campaigns);
      setPendingOnboarding(data.pendingOnboarding);
      setClientRequests(data.clientRequests);
      setSettings(data.settings);
      setSelectedClientId(null);
      setActiveCampaignId(data.campaigns[0]?.id || '');
      setActiveTab('home');
      toast.success('Reset database to defaults!');
    }
  };

  const sidebarItems = !activeClient
    ? [
        { id: 'home', label: 'Overview', icon: Home },
        {
          id: 'onboarding',
          label: 'Influencer Approvals',
          icon: UserPlus,
          badge: pendingOnboardingCount,
        },
        { id: 'pool', label: 'Influencers', icon: Database },
      ]
    : [
        { id: 'project-dashboard', label: 'Project Overview', icon: LayoutDashboard },
        { id: 'pool', label: 'Add Influencers', icon: UserPlus },
        { id: 'shortlist', label: 'Influencers', icon: ListChecks },
        {
          id: 'client-requests',
          label: 'Client Approvals',
          icon: KeyRound,
          badge: pendingClientReqCount,
        },
        { id: 'tracker', label: 'Tracker Sheet', icon: TableProperties },
      ];

  if (!adminLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <img src="/digitweets-logo.png" alt="DigiTweets" className="h-9 w-auto object-contain" />
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              All Portals
            </Link>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <span className="font-bold text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-lime-400" />
                DigiTweets Admin Login
              </span>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (adminAuthLoading) return;
                setAdminAuthError('');
                setAdminAuthLoading(true);
                try {
                  const res = await fetch('/api/auth/admin', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      username: adminUser.trim(),
                      password: adminPass,
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok || !data?.ok) {
                    const msg = data?.error || 'Invalid admin username or password.';
                    setAdminAuthError(msg);
                    alertError('Login Failed', msg);
                    return;
                  }
                  if (typeof window !== 'undefined') {
                    sessionStorage.setItem('digitweets_admin_auth', '1');
                  }
                  setAdminLoggedIn(true);
                  setAdminAuthError('');
                  alertSuccess('Signed In', 'Welcome to DigiTweets Admin.');
                } catch {
                  const msg = 'Unable to reach login server. Please try again.';
                  setAdminAuthError(msg);
                  alertError('Login Failed', msg);
                } finally {
                  setAdminAuthLoading(false);
                }
              }}
              className="p-6 space-y-4 text-sm"
            >
              {adminAuthError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {adminAuthError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Admin Username</label>
                <input
                  required
                  value={adminUser}
                  onChange={(e) => setAdminUser(e.target.value)}
                  placeholder="admin"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                <PasswordInput
                  required
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                Sign In to Admin Panel
              </button>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Demo: admin / DigiTweets@2026</span>
                <button
                  type="button"
                  onClick={() => {
                    setAdminUser('admin');
                    setAdminPass('DigiTweets@2026');
                  }}
                  className="text-indigo-700 font-bold hover:underline cursor-pointer"
                >
                  Auto-Fill
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-2xs">
        <div className="px-4 h-16 flex items-center justify-between gap-3">
          {/* Left: DigiTweets Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              title={sidebarCollapsed ? 'Show Sidebar' : 'Slide Sidebar Left (Full Screen)'}
              className="hidden lg:inline-flex items-center gap-1.5 p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <img
              src="/digitweets-logo.png"
              alt="DigiTweets"
              onClick={handleBackToHome}
              className="h-9 sm:h-10 w-auto object-contain cursor-pointer"
            />
            {activeClient && (
              <button
                onClick={handleBackToHome}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}
          </div>

          {/* Center: Client Name + Occasion Dropdown inside Project */}
          <div className="hidden md:flex items-center">
            {activeClient && (
              <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-extrabold tracking-wide">
                  {activeClient.name}
                </span>
                <span className="text-[11px] font-bold uppercase text-slate-500 pl-1">Occasion:</span>
                <select
                  value={activeCampaign?.id || ''}
                  onChange={(e) => setActiveCampaignId(e.target.value)}
                  className="text-xs sm:text-sm font-bold bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-slate-900"
                >
                  {clientCampaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.status})
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => setShowNewCampaignModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Occasion
                </button>
              </div>
            )}
          </div>

          {/* Right: Refresh, Notifications, External Panel Links, & Super Admin / Client Logo */}
          <div className="flex items-center gap-2 sm:gap-3">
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
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {totalNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {totalNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-900 text-white text-xs font-bold flex justify-between">
                    <span>Notifications</span>
                    <span>{totalNotifications} Pending</span>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto text-xs">
                    {pendingOnboarding
                      .filter((p) => p.status === 'pending')
                      .map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSelectedClientId(null);
                            setActiveTab('onboarding');
                            setNotifOpen(false);
                          }}
                          className="w-full text-left p-3 hover:bg-indigo-50 flex items-start gap-2.5 cursor-pointer"
                        >
                          <UserPlus className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-slate-900">
                              New Influencer: {p.name} (@{p.handle})
                            </p>
                            <p className="text-slate-500">
                              From {p.hometown} • Click to set price & approve
                            </p>
                          </div>
                        </button>
                      ))}
                    {clientRequests
                      .filter((r) => r.status === 'pending')
                      .map((r) => (
                        <button
                          key={r.id}
                          onClick={() => {
                            handleOpenClientProject(r.clientId || 'client-sathya', r.campaignId);
                            setActiveTab('client-requests');
                            setNotifOpen(false);
                          }}
                          className="w-full text-left p-3 hover:bg-emerald-50 flex items-start gap-2.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-bold text-slate-900">
                              {r.clientName} selected {r.items.length} influencers
                            </p>
                            <p className="text-slate-500">
                              Event: {r.campaignName} • Click to call & assign
                            </p>
                          </div>
                        </button>
                      ))}
                    {totalNotifications === 0 && (
                      <p className="p-4 text-center text-slate-400">All caught up!</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {activeClient ? (
              <div className="pl-2 border-l border-slate-200 flex items-center">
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
              </div>
            ) : (
              <div className="pl-2 border-l border-slate-200 hidden sm:flex items-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-lime-300 text-xs font-extrabold tracking-wide">
                  <ShieldCheck className="w-4 h-4 text-lime-400" />
                  DigiTweets Admin
                </span>
              </div>
            )}

            <button
              onClick={handleAdminLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 flex">
        {/* Left Sidebar (Slides left smoothly for full-width view) */}
        <aside
          className={`hidden lg:flex shrink-0 flex-col justify-between bg-slate-900 text-slate-300 border-r border-slate-800 transition-all duration-300 ease-in-out overflow-hidden ${
            sidebarCollapsed ? 'w-0 border-r-0 opacity-0 pointer-events-none' : 'w-64 opacity-100'
          }`}
        >
          <div className="p-3 space-y-1">
            {activeClient && (
              <button
                onClick={handleBackToHome}
                className="w-full flex items-center gap-2 px-3 py-2 mb-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                All Client Projects
              </button>
            )}

            <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {activeClient ? `${activeClient.shortName}` : 'Admin Menu'}
            </p>

            {activeClient && (
              <div className="pb-3 mb-3 border-b border-slate-800 space-y-1">
                <div className="px-3 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-lime-400">
                    Occasions ({clientCampaigns.length})
                  </span>
                  <button
                    onClick={() => setShowNewCampaignModal(true)}
                    className="text-[10px] font-bold text-indigo-300 hover:text-white cursor-pointer"
                  >
                    + New
                  </button>
                </div>
                {clientCampaigns.map((camp) => {
                  const isCampActive = activeCampaign?.id === camp.id;
                  return (
                    <button
                      key={camp.id}
                      onClick={() => {
                        setActiveCampaignId(camp.id);
                        if (activeTab === 'home') setActiveTab('tracker');
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        isCampActive
                          ? 'bg-lime-400 text-slate-950 font-bold shadow-xs'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span className="truncate">{camp.name}</span>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                          isCampActive
                            ? 'bg-slate-900/15 text-slate-950'
                            : camp.status === 'Active'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {(camp.trackerRows || []).length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {!activeClient && (
              <div className="pt-4 mt-4 border-t border-slate-800 space-y-1">
                <div className="px-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Client Projects
                  </span>
                </div>
                {clients.map((cl) => (
                  <button
                    key={cl.id}
                    onClick={() => handleOpenClientProject(cl.id)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                  >
                    <FolderKanban className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate">{cl.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 border-t border-slate-800">
            <button
              onClick={handleAdminLogout}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-rose-600/20 text-rose-300 hover:bg-rose-600/30 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-x-0 top-16 z-40 lg:hidden bg-slate-900 text-white p-4 space-y-3 border-b border-slate-800 shadow-xl">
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
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold ${
                      activeTab === item.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Admin Canvas */}
        <main
          className={`flex-1 min-w-0 p-4 sm:p-6 w-full transition-all duration-300 ${
            sidebarCollapsed ? 'max-w-full' : 'max-w-[1440px] mx-auto'
          }`}
        >
          {loading ? (
            <div className="py-20 text-center text-sm text-slate-500">
              Loading...
            </div>
          ) : showNewClientModal || editingClient ? (
            <NewClientModal
              initialClient={editingClient}
              onClose={() => {
                setShowNewClientModal(false);
                setEditingClient(null);
              }}
              onCreateClient={handleCreateClient}
              onUpdateClient={handleUpdateClient}
            />
          ) : showNewCampaignModal || editingCampaign ? (
            <NewCampaignModal
              activeClient={activeClient}
              initialCampaign={editingCampaign}
              onClose={() => {
                setShowNewCampaignModal(false);
                setEditingCampaign(null);
              }}
              onCreate={handleCreateCampaign}
              onUpdate={handleUpdateCampaign}
            />
          ) : (
            <>
              {activeTab === 'home' && (
                <AgencyHomeView
                  clients={clients}
                  campaigns={campaigns}
                  creators={creators}
                  pendingOnboardingCount={pendingOnboardingCount}
                  pendingClientRequestsCount={pendingClientReqCount}
                  onOpenClientProject={handleOpenClientProject}
                  onOpenNewClientModal={() => setShowNewClientModal(true)}
                  onEditClient={(cl) => setEditingClient(cl)}
                  onDeleteClient={handleDeleteClient}
                  onNavigate={(tab) => setActiveTab(tab)}
                  onPreviewClientPortal={(clientId) => {
                    window.open(`/client?client=${clientId}`, '_blank');
                  }}
                />
              )}

              {activeClient && activeCampaign && (
                <div className="mb-4 bg-white border border-slate-200 rounded-xl p-1.5 flex items-center gap-1 overflow-x-auto shadow-2xs">
                  {sidebarItems.map((item) => {
                    const Icon = item.icon;
                    const isTabActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                          isTabActive
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.label}</span>
                        {item.badge > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeTab === 'project-dashboard' && activeClient && !activeCampaign && (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-xs">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {activeClient.name} — Ready for Your First Occasion
                  </h2>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    No occasions/campaigns added yet for {activeClient.shortName}. Click below to create the first campaign (e.g. Christmas, Sankranthi, Ugadi).
                  </p>
                  <button
                    onClick={() => setShowNewCampaignModal(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    + Add First Occasion
                  </button>
                </div>
              )}

              {activeTab === 'project-dashboard' && activeCampaign && (
                <DashboardView
                  campaign={activeCampaign}
                  allCampaigns={campaigns}
                  clientCampaigns={clientCampaigns}
                  activeClient={activeClient}
                  creatorsMap={creatorsMap}
                  role="agency"
                  bufferDays={settings.bufferDays}
                  onNavigate={setActiveTab}
                  onSelectCampaign={(campId) => {
                    setActiveCampaignId(campId);
                    setActiveTab('tracker');
                  }}
                  onNewOccasion={() => setShowNewCampaignModal(true)}
                  onEditCampaign={(camp) => setEditingCampaign(camp)}
                  onDeleteCampaign={handleDeleteCampaign}
                  onUpdateBranches={(campaignId, branches) =>
                    patchCampaignsApi({ action: 'updateBranches', campaignId, branches })
                  }
                />
              )}

              {activeTab === 'onboarding' && (
                <InfluencerOnboardingView
                  pendingList={pendingOnboarding}
                  onSubmitNewOnboarding={handleSubmitOnboarding}
                  onApproveOnboarding={handleApproveOnboarding}
                  onRejectOnboarding={handleRejectOnboarding}
                  onOpenStandaloneForm={() => window.open('/influencer?tab=register', '_blank')}
                />
              )}

              {activeTab === 'client-requests' && (
                <ClientRequestsView
                  activeClient={activeClient}
                  clientRequests={clientRequests.filter(
                    (r) => !activeClient || r.clientId === activeClient.id || !r.clientId
                  )}
                  creatorsMap={creatorsMap}
                  onApproveClientRequest={handleApproveClientRequest}
                  onOpenClientPortal={() =>
                    window.open(`/client?client=${activeClient?.id || 'client-sathya'}`, '_blank')
                  }
                />
              )}

              {activeTab === 'pool' && (
                <MasterPoolView
                  creators={creators}
                  clients={clients}
                  activeClient={activeClient}
                  activeCampaign={activeCampaign}
                  allCampaigns={campaigns}
                  bufferDays={settings.bufferDays}
                  hideInBufferByDefault={settings.hideInBufferByDefault}
                  onSaveCreator={handleSaveCreator}
                  onDeleteCreator={handleDeleteCreator}
                  onImportCreators={async (importedCreators) => {
                    const res = await fetch('/api/creators', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ creators: importedCreators }),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      if (data.creators) setCreators(data.creators);
                    }
                  }}
                  onToggleBlacklist={handleToggleBlacklist}
                  onBulkShareToClient={(campaignId, creatorIds, preferredLocation) =>
                    patchCampaignsApi({
                      action: 'bulkShareToClient',
                      campaignId,
                      creatorIds,
                      preferredLocation,
                    })
                  }
                  onOpenSettings={() => setShowSettingsModal(true)}
                />
              )}

              {activeTab === 'shortlist' && activeCampaign && (
                <ShortlistView
                  campaign={activeCampaign}
                  allCampaigns={campaigns}
                  creators={creators}
                  creatorsMap={creatorsMap}
                  role="agency"
                  bufferDays={settings.bufferDays}
                  hideInBufferByDefault={settings.hideInBufferByDefault}
                  onUpdateShortlistOption={(campaignId, slotId, creatorId, updates) =>
                    patchCampaignsApi({
                      action: 'updateShortlistOption',
                      campaignId,
                      slotId,
                      creatorId,
                      updates,
                    })
                  }
                  onAddShortlistOption={(campaignId, slotId, newOption) =>
                    patchCampaignsApi({
                      action: 'addShortlistOption',
                      campaignId,
                      slotId,
                      newOption,
                    })
                  }
                  onToggleNeedMore={(campaignId, slotId) =>
                    patchCampaignsApi({ action: 'toggleNeedMore', campaignId, slotId })
                  }
                  onSyncApprovedToTracker={(campaignId) =>
                    patchCampaignsApi({ action: 'syncApprovedToTracker', campaignId })
                  }
                />
              )}

              {activeTab === 'tracker' && activeCampaign && (
                <TrackerView
                  campaign={activeCampaign}
                  creatorsMap={creatorsMap}
                  creators={creators}
                  role="agency"
                  onAddTrackerRow={async (campaignId, row, newCreator) => {
                    const res = await fetch('/api/campaigns', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        action: 'addTrackerRow',
                        campaignId,
                        row,
                        newCreator,
                      }),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      if (data.campaigns) setCampaigns(data.campaigns);
                      if (newCreator) {
                        setCreators((prev) =>
                          prev.some((c) => c.id === newCreator.id) ? prev : [newCreator, ...prev]
                        );
                      }
                    }
                  }}
                  onImportTrackerRows={async (campaignId, rows, newCreators) => {
                    const res = await fetch('/api/campaigns', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        action: 'bulkImportRows',
                        campaignId,
                        rows,
                        newCreators,
                      }),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      if (data.campaigns) setCampaigns(data.campaigns);
                      if (data.creators) setCreators(data.creators);
                    }
                  }}
                  onUpdateTrackerRow={(campaignId, rowId, updates) =>
                    patchCampaignsApi({
                      action: 'updateTrackerRow',
                      campaignId,
                      rowId,
                      updates,
                    })
                  }
                  onDeleteTrackerRow={async (campaignId, rowId) => {
                    const ok = await alertConfirm(
                      'Delete Tracker Row?',
                      'Remove this influencer row from the campaign sheet?',
                      'Yes, Delete'
                    );
                    if (!ok) return;
                    await patchCampaignsApi({ action: 'deleteTrackerRow', campaignId, rowId });
                    await alertSuccess('Row Deleted', 'Tracker row removed.');
                  }}
                  onSyncReelMetrics={async (campaignId, rowId, reelUrl) => {
                    const res = await fetch('/api/reel-metrics', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ campaignId, rowId, reelUrl }),
                    });
                    if (res.ok) {
                      const data = await res.json();
                      if (data.campaigns) setCampaigns(data.campaigns);
                      toast.info(data.note || `Detected ${data.platform}`);
                    }
                  }}
                />
              )}

              {activeTab === 'reports' && activeCampaign && (
                <ReportsView
                  campaign={activeCampaign}
                  creatorsMap={creatorsMap}
                  role="agency"
                  onSubmitFinalReport={(campaignId) =>
                    patchCampaignsApi({ action: 'submitFinalReport', campaignId })
                  }
                />
              )}

              {activeTab === 'accounts' && (
                <AccountsView
                  allCampaigns={activeClient ? clientCampaigns : campaigns}
                  creatorsMap={creatorsMap}
                  onSettlePayout={(campaignId, rowId, proof) =>
                    patchCampaignsApi({ action: 'settlePayout', campaignId, rowId, proof })
                  }
                  onMarkClientPaid={(campaignId) =>
                    patchCampaignsApi({ action: 'markClientPaid', campaignId })
                  }
                />
              )}
            </>
          )}
        </main>
      </div>

      {showSettingsModal && (
        <SettingsModal
          bufferDays={settings.bufferDays}
          hideInBufferByDefault={settings.hideInBufferByDefault}
          metaAccessToken={settings.metaAccessToken || ''}
          youtubeApiKey={settings.youtubeApiKey || ''}
          onSaveSettings={handleSaveSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  );
}
