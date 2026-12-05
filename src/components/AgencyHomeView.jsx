'use client';

import React from 'react';
import {
  Briefcase,
  Users,
  Activity,
  IndianRupee,
  Plus,
  ArrowRight,
  UserPlus,
  Wallet,
  KeyRound,
  CheckCircle2,
  Clock,
  FolderKanban,
  Edit3,
  Trash2,
  Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { computeCampaignStats, formatINR, formatViews } from '../utils/helpers';

export default function AgencyHomeView({
  clients,
  campaigns,
  creators,
  pendingOnboardingCount,
  pendingClientRequestsCount,
  onOpenClientProject,
  onOpenNewClientModal,
  onEditClient,
  onDeleteClient,
  onNavigate,
  onPreviewClientPortal,
}) {
  const activeCampaigns = campaigns.filter((c) => c.status === 'Active');

  // Aggregate agency financials across all projects
  let totalClientBilling = 0;
  let totalCreatorCost = 0;
  let totalPendingPayouts = 0;
  let totalPostedReels = 0;
  let totalViewsDelivered = 0;

  campaigns.forEach((camp) => {
    const s = computeCampaignStats(camp);
    totalClientBilling += s.totalClientPrice;
    totalCreatorCost += s.totalQuoted;
    totalPostedReels += s.posted;
    totalViewsDelivered += s.totalViews;
    (camp.trackerRows || []).forEach((r) => {
      if (r.payoutStatus !== 'Settled') {
        totalPendingPayouts += Number(r.lockedCreatorPrice) || 0;
      }
    });
  });

  const totalAgencyProfit = totalClientBilling - totalCreatorCost;

  return (
    <div className="space-y-6">
      {/* Clean DigiTweets Agency Welcome Banner (No Client Logo here!) */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Client Projects & Campaigns
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Manage client projects, influencer approvals, and active campaigns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('onboarding')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-lime-400" />
            Influencer Link & Approvals
            {pendingOnboardingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">
                {pendingOnboardingCount}
              </span>
            )}
          </button>
          <button
            onClick={onOpenNewClientModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-lime-400 hover:bg-lime-300 text-slate-950 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Client Project
          </button>
        </div>
      </div>

      {/* 4 Clean Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatTile
          label="Client Projects"
          value={clients.length}
          sub={`${campaigns.length} total campaign events`}
          icon={FolderKanban}
          tone="indigo"
        />
        <StatTile
          label="Ongoing Campaigns"
          value={activeCampaigns.length}
          sub={`${totalPostedReels} reels live • ${formatViews(totalViewsDelivered)} views`}
          icon={Activity}
          tone="emerald"
        />
        <StatTile
          label="Influencers Pool"
          value={creators.filter((c) => !c.blacklisted).length}
          sub={`${pendingOnboardingCount} new applications waiting`}
          icon={Users}
          tone="blue"
        />
        <StatTile
          label="Agency Net Profit"
          value={formatINR(totalAgencyProfit)}
          sub={`Pending creator payouts: ${formatINR(totalPendingPayouts)}`}
          icon={IndianRupee}
          tone="amber"
        />
      </div>

      {/* Client Projects Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Active Client Projects ({clients.length})
            </h2>
            <p className="text-xs text-slate-500">
              Click any client project below to open their workspace and add influencers or special occasions.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {clients.map((client) => {
            const clientCampaigns = campaigns.filter((c) => c.clientId === client.id);
            const ongoing = clientCampaigns.filter((c) => c.status === 'Active').length;
            const completed = clientCampaigns.filter((c) => c.status === 'Completed').length;

            let cBilled = 0;
            let cCost = 0;
            let cReels = 0;
            let cSettled = 0;
            clientCampaigns.forEach((camp) => {
              const s = computeCampaignStats(camp);
              cBilled += s.totalClientPrice;
              cCost += s.totalQuoted;
              cReels += s.totalCreators;
              cSettled += (camp.trackerRows || []).filter((r) => r.payoutStatus === 'Settled').length;
            });

            return (
              <div
                key={client.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  {/* Top Row: Client Logo & Info */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded ${
                            client.billingType === 'One-Time'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {client.billingType === 'One-Time' ? 'One-Time Project' : 'Monthly Retainer'}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500">
                          {client.monthlyPlan}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-900 mt-1.5">
                        {client.name}
                      </h3>
                      <p className="text-xs text-slate-500">{client.industry}</p>
                      {client.currentOccasion && (
                        <p className="text-xs font-semibold text-indigo-700 mt-1">
                          Occasion: {client.currentOccasion}
                        </p>
                      )}
                    </div>
                    {client.logo ? (
                      <img
                        src={client.logo}
                        alt={client.shortName}
                        className="h-11 w-20 object-contain rounded-lg border border-slate-200 bg-white p-1 shrink-0"
                      />
                    ) : (
                      <div className="h-11 w-16 rounded-lg bg-slate-900 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                        {client.shortName}
                      </div>
                    )}
                  </div>

                  {/* Metrics Grid inside Client Card */}
                  <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-400">Ongoing</p>
                      <p className="text-base font-extrabold text-emerald-700">{ongoing}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-400">
                        {client.billingType === 'One-Time' ? 'Project Budget' : 'Monthly Budget'}
                      </p>
                      <p className="text-sm font-extrabold text-slate-800">
                        {formatINR(client.agreedBudget || 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-400">Agency Profit</p>
                      <p className="text-base font-extrabold text-indigo-700">
                        {formatINR(cBilled - cCost)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 px-1">
                    <span>
                      {completed} Done • {cSettled}/{cReels} Paid • {client.paymentTerms || '30-Day Credit'}
                    </span>
                    <span>
                      POC: <strong className="text-slate-800">{client.pocName || client.shortName}</strong>
                      {client.pocPhone && client.pocPhone !== '-' ? ` (${client.pocPhone})` : ''}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 font-mono text-slate-700">
                    <span>
                      ID: <strong className="text-slate-900">{client.username || '—'}</strong>
                    </span>
                    <span>
                      Pass: <strong className="text-indigo-700">{client.portalPassword || '—'}</strong>
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    onClick={() => onOpenClientProject(client.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                  >
                    Open Project
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onPreviewClientPortal(client.id)}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
                    title="Open Client Admin Panel"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Client Panel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const origin = typeof window !== 'undefined' ? window.location.origin : '';
                      const link = `${origin}/client?client=${client.id}`;
                      const pwd = client.portalPassword || client.password || '—';
                      const msg = `${client.shortName || client.name} Client Portal Login\nPortal Link: ${link}\nLogin ID: ${client.username || '—'}\nPassword: ${pwd}`;
                      navigator.clipboard?.writeText(msg);
                      toast.success(`Copied ${client.shortName || client.name} login details!`);
                    }}
                    className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                    title="Copy Client Login ID & Password"
                  >
                    <Copy className="w-3.5 h-3.5 text-indigo-600" />
                  </button>
                  {onEditClient && (
                    <button
                      onClick={() => onEditClient(client)}
                      className="p-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                      title="Edit Client"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onDeleteClient && (
                    <button
                      onClick={() => onDeleteClient(client)}
                      className="p-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                      title="Delete Client"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Create New Client Card */}
          <button
            onClick={onOpenNewClientModal}
            className="border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-2 transition min-h-[230px] cursor-pointer group"
          >
            <div className="w-12 h-12 rounded-full bg-slate-100 group-hover:bg-indigo-100 text-slate-500 group-hover:text-indigo-600 flex items-center justify-center transition">
              <Plus className="w-6 h-6" />
            </div>
            <p className="font-bold text-sm text-slate-800">Add New Client Project</p>
            <p className="text-xs text-slate-500 max-w-[220px]">
              Upload client logo, set monthly plan & generate their Admin Panel login
            </p>
          </button>
        </div>
      </div>

      {/* Bottom Quick Action Strips (Pending Approvals + Accounts Payouts + Client Requests) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <QuickActionPanel
          title="Influencer Onboarding Queue"
          count={pendingOnboardingCount}
          description="New creators who filled your registration form link are waiting for approval."
          buttonLabel="Review Applications"
          icon={UserPlus}
          tone="amber"
          onClick={() => onNavigate('onboarding')}
        />
        <QuickActionPanel
          title="Client Selection Requests"
          count={pendingClientRequestsCount}
          description="Influencers requested by clients from their Admin Panel ready to call & schedule."
          buttonLabel="View Client Requests"
          icon={Briefcase}
          tone="indigo"
          onClick={() => onNavigate('client-requests')}
        />
        <QuickActionPanel
          title="Accounts & Payout Proofs"
          count={formatINR(totalPendingPayouts)}
          description="Upload Payment Successful screenshots so creators receive verified settlement proof."
          buttonLabel="Open Accounts Portal"
          icon={Wallet}
          tone="emerald"
          onClick={() => onNavigate('accounts')}
        />
      </div>

      {/* Recent Campaigns Status Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-sm text-slate-900">
            All Events Status Snapshot
          </h3>
          <span className="text-xs text-slate-500">Click an event's client to manage</span>
        </div>
        <div className="divide-y divide-slate-100">
          {campaigns.map((camp) => {
            const clientObj = clients.find((cl) => cl.id === camp.clientId);
            const s = computeCampaignStats(camp);
            return (
              <div
                key={camp.id}
                onClick={() => onOpenClientProject(camp.clientId, camp.id)}
                className="px-5 py-3.5 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 hover:bg-slate-50 cursor-pointer transition"
              >
                <div className="lg:col-span-5 flex items-center gap-3 min-w-0">
                  {clientObj?.logo ? (
                    <img
                      src={clientObj.logo}
                      alt={clientObj.shortName}
                      className="h-8 w-12 object-contain rounded border border-slate-200 bg-white p-0.5 shrink-0"
                    />
                  ) : (
                    <span className="px-2 py-1 rounded bg-slate-200 text-xs font-bold shrink-0">
                      {camp.client}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">{camp.name}</p>
                    <p className="text-xs text-slate-500">
                      {camp.startDate} to {camp.endDate}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-5 items-center gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block">Reels</span>
                    <span className="font-bold text-slate-800 whitespace-nowrap">
                      {s.posted}/{s.totalCreators} Posted
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Creator Cost</span>
                    <span className="font-bold text-slate-700 whitespace-nowrap">
                      {formatINR(s.totalQuoted)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Client Billed</span>
                    <span className="font-bold text-slate-900 whitespace-nowrap">
                      {formatINR(s.totalClientPrice)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Agency Profit</span>
                    <span className="font-extrabold text-emerald-700 whitespace-nowrap">
                      {formatINR(s.netProfit)}
                    </span>
                  </div>
                  <div className="sm:text-right">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold whitespace-nowrap ${
                        camp.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      {camp.status === 'Active' ? (
                        <Clock className="w-3 h-3" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {camp.status}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatTile({ label, value, sub, icon: Icon, tone }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    blue: 'bg-sky-50 text-sky-600 border-sky-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
  };
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</span>
        <div className={`p-2 rounded-xl border ${tones[tone]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">{value}</p>
      <p className="text-xs text-slate-500 mt-1">{sub}</p>
    </div>
  );
}

function QuickActionPanel({ title, count, description, buttonLabel, icon: Icon, tone, onClick }) {
  const badges = {
    amber: 'bg-amber-100 text-amber-900',
    indigo: 'bg-indigo-100 text-indigo-900',
    emerald: 'bg-emerald-100 text-emerald-900',
  };
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-slate-700" />
            <h4 className="font-bold text-sm text-slate-900">{title}</h4>
          </div>
          <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${badges[tone]}`}>
            {count}
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-2 leading-relaxed">{description}</p>
      </div>
      <button
        onClick={onClick}
        className="w-full py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
      >
        {buttonLabel} →
      </button>
    </div>
  );
}
