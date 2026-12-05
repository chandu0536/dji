'use client';

import React from 'react';
import {
  KeyRound,
  Copy,
  CheckCircle2,
  Phone,
  ExternalLink,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { formatFollowers, formatINR } from '../utils/helpers';
import { toast } from 'sonner';

export default function ClientRequestsView({
  activeClient,
  clientRequests,
  creatorsMap,
  onApproveClientRequest,
  onOpenClientPortal,
}) {
  const clientName = activeClient?.shortName || 'Client';
  const username = activeClient?.username || '—';
  const password = activeClient?.portalPassword || activeClient?.password || '—';
  const clientPortalLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/client${activeClient?.id ? `?client=${activeClient.id}` : ''}`
      : `/client${activeClient?.id ? `?client=${activeClient.id}` : ''}`;

  const copyText = (val, label) => {
    navigator.clipboard?.writeText(val);
    toast.success(`Copied ${label}: ${val}`);
  };

  const copyFullLogin = () => {
    const payload = `${clientName} Client Portal Login\nPortal Link: ${clientPortalLink}\nLogin ID: ${username}\nPassword: ${password}`;
    navigator.clipboard?.writeText(payload);
    toast.success(`Copied ${clientName} Login ID & Password!`);
  };

  return (
    <div className="space-y-6">
      {/* Client Login Credentials Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-indigo-600" />
              Part 2: Client Portal Access & Selection Requests
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Share these login details with <strong>{clientName}</strong>. They will log in, filter influencers by city, see your marked-up Client Price, and send their selection back to you.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={copyFullLogin}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Copy Portal Link, Login ID, and Password"
            >
              <Copy className="w-3.5 h-3.5 text-indigo-600" />
              Copy Login
            </button>
            <button
              onClick={onOpenClientPortal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              Open Client Login Portal
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Client Portal Link</p>
              <p className="font-mono text-slate-800 truncate max-w-[200px]">{clientPortalLink}</p>
            </div>
            <button
              onClick={() => copyText(clientPortalLink, 'Client Portal Link')}
              className="text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Username</p>
              <p className="font-mono font-bold text-slate-900 text-sm">{username}</p>
            </div>
            <button
              onClick={() => copyText(username, 'Username')}
              className="text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Password</p>
              <p className="font-mono font-bold text-slate-900 text-sm">{password}</p>
            </div>
            <button
              onClick={() => copyText(password, 'Password')}
              className="text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Incoming Selection Requests from Sathya */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-400" />
            <h3 className="font-bold text-sm">
              Incoming Client Influencer Requests ({clientRequests.length})
            </h3>
          </div>
          <span className="text-xs text-slate-400">Call Creators & Assign to Tracker</span>
        </div>

        {clientRequests.length === 0 ? (
          <div className="p-10 text-center text-slate-500 text-sm space-y-2">
            <Sparkles className="w-7 h-7 text-indigo-400 mx-auto" />
            <p>
              No client requests yet. Switch to <strong>Client Portal</strong>, log in as Sathya, select influencers by city, and click <strong>Send Request</strong> to see it arrive here!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {clientRequests.map((req) => (
              <div key={req.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          req.status === 'assigned'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {req.status === 'assigned' ? 'Assigned to Tracker' : 'New Request'}
                      </span>
                      <h4 className="font-bold text-slate-900">
                        {req.clientName} — {req.campaignName}
                      </h4>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Received {req.createdAt} • {req.items.length} Influencers • Total Billed:{' '}
                      <strong className="text-slate-800">{formatINR(req.totalClientCost)}</strong>
                    </p>
                  </div>

                  {req.status !== 'assigned' && (
                    <button
                      onClick={() => {
                        onApproveClientRequest(req.id);
                        toast.success(`Added ${req.items.length} creators into ${req.campaignName} Tracker!`);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Call & Assign All to Tracker
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {req.items.map((item) => {
                    const c = creatorsMap[item.creatorId] || {};
                    return (
                      <div
                        key={item.creatorId}
                        className="border border-slate-200 rounded-lg p-3 bg-slate-50 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-sm text-slate-900">{c.name}</p>
                          <p className="text-xs text-indigo-700">
                            @{c.handle} • {formatFollowers(c.followers || 0)}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">
                            Shoot City: <strong>{item.requestedLocation}</strong>
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                          <span className="inline-flex items-center gap-1 font-mono text-slate-800">
                            <Phone className="w-3 h-3 text-emerald-600" />
                            {c.mobile}
                          </span>
                          <span className="font-bold text-slate-700">
                            Cost {formatINR(item.creatorCost)} → {formatINR(item.clientPrice)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
