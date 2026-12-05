'use client';

import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Copy,
  Upload,
  Wallet,
  IndianRupee,
  Image as ImageIcon,
  AlertCircle,
  Send,
  ExternalLink,
} from 'lucide-react';
import {
  computeCampaignStats,
  formatINR,
  getPaymentCountdown,
} from '../utils/helpers';
import { toast } from 'sonner';

export default function AccountsView({
  allCampaigns,
  creatorsMap,
  onSettlePayout,
  onMarkClientPaid,
}) {
  const [selectedCampaignId, setSelectedCampaignId] = useState(
    allCampaigns.find((c) => c.id === 'black-friday-2026')?.id || allCampaigns[0]?.id
  );
  const [proofModalData, setProofModalData] = useState(null);

  const selectedCampaign =
    allCampaigns.find((c) => c.id === selectedCampaignId) || allCampaigns[0];

  const rows = selectedCampaign?.trackerRows || [];
  const totalPayout = rows.reduce((s, r) => s + (r.lockedCreatorPrice || 0), 0);
  const settledAmount = rows
    .filter((r) => r.payoutStatus === 'Settled')
    .reduce((s, r) => s + (r.lockedCreatorPrice || 0), 0);
  const pendingAmount = totalPayout - settledAmount;

  const handleCopy = (text, label) => {
    navigator.clipboard?.writeText(text);
    toast.success(`Copied ${label}: ${text}`);
  };

  const handleFileUpload = (campaignId, rowId, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onSettlePayout(campaignId, rowId, reader.result);
      toast.success('Payment screenshot uploaded & creator payout marked Settled!');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* Client 30-Day Receivables Countdown Cards */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Accounts & 30-Day Payment Countdown
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Track pending Sathya receivables (30-day cycle from report submission) & settle creator PhonePe payouts.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-200">
            <Wallet className="w-4 h-4" />
            Accounts Team Access
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {allCampaigns.map((camp) => {
            const stats = computeCampaignStats(camp);
            const countdown = getPaymentCountdown(camp.reportSubmittedDate);
            const isPaid = camp.clientPaymentStatus === 'Received';

            return (
              <div
                key={camp.id}
                onClick={() => setSelectedCampaignId(camp.id)}
                className={`rounded-xl border p-4 cursor-pointer transition ${
                  camp.id === selectedCampaignId
                    ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-200'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{camp.name}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Billed: <span className="font-semibold text-slate-800">{formatINR(stats.totalClientPrice)}</span>
                    </p>
                  </div>
                  {isPaid ? (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Paid
                    </span>
                  ) : countdown ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                      <Clock className="w-3 h-3" />
                      {countdown.remaining}d left
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      Active
                    </span>
                  )}
                </div>

                {countdown && !isPaid && (
                  <div className="mt-3">
                    <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                      <span>Submitted: {camp.reportSubmittedDate}</span>
                      <span>Due: {countdown.dueDate}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{ width: `${Math.min(100, (countdown.elapsed / 30) * 100)}%` }}
                      />
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onMarkClientPaid(camp.id);
                        toast.success(`Marked ${camp.name} client invoice as Received!`);
                      }}
                      className="mt-2.5 w-full py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Mark Client Payment Received
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Creator Settlements Table */}
      <div className="bg-white border border-slate-300 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm">
              Creator PhonePe Payouts — {selectedCampaign?.name}
            </h3>
            <p className="text-xs text-slate-400">
              Settled: {formatINR(settledAmount)} • Pending: {formatINR(pendingAmount)}
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
              Total Payout: {formatINR(totalPayout)}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300 text-xs font-bold uppercase text-slate-700">
                <th className="py-2.5 px-3">Location</th>
                <th className="py-2.5 px-3">Creator</th>
                <th className="py-2.5 px-3">PhonePe Number</th>
                <th className="py-2.5 px-3">Credit Term</th>
                <th className="py-2.5 px-3 text-right">Locked Payout</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3">Payment Proof / Settle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {rows.map((row) => {
                const c = creatorsMap[row.creatorId] || {};
                const isSettled = row.payoutStatus === 'Settled';
                const isImageProof =
                  typeof row.payoutScreenshot === 'string' &&
                  row.payoutScreenshot.startsWith('data:image');

                return (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-slate-800 text-xs">
                      {row.location}
                    </td>
                    <td className="py-2.5 px-3">
                      <p className="font-bold text-slate-900 text-xs sm:text-sm">{c.name || row.creatorId}</p>
                      <p className="text-xs text-slate-500">@{c.handle}</p>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="inline-flex items-center gap-1.5 font-mono text-xs bg-slate-100 px-2 py-1 rounded border border-slate-200">
                        <span>{c.phonePe || c.mobile || '-'}</span>
                        <button
                          onClick={() => handleCopy(c.phonePe || c.mobile, 'PhonePe')}
                          className="text-indigo-600 hover:text-indigo-800 cursor-pointer"
                          title="Copy PhonePe Number"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-xs">
                      {c.creditEligible30Days ? (
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                          30-Day Credit
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                          Immediate
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      <span className="inline-flex items-center">
                        <IndianRupee className="w-3.5 h-3.5 text-slate-500" />
                        {formatINR(row.lockedCreatorPrice).replace('₹', '')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {isSettled ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Settled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                          <AlertCircle className="w-3.5 h-3.5" />
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {isSettled ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() =>
                              setProofModalData({
                                row,
                                creator: c,
                                campaignName: selectedCampaign.name,
                                isImageProof,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            View / Send Proof
                          </button>
                          <button
                            onClick={() => {
                              const link = `${window.location.origin}/receipt/${row.id}`;
                              handleCopy(link, 'Influencer Payment Receipt Link');
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                            title="Copy Receipt Link to send to Influencer"
                          >
                            <Send className="w-3 h-3" />
                            Send to Creator
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            Upload Proof
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleFileUpload(selectedCampaign.id, row.id, e.target.files?.[0])
                              }
                            />
                          </label>
                          <button
                            onClick={() => {
                              const ref = `UPI Ref #${Math.floor(1000000000 + Math.random() * 9000000000)}`;
                              onSettlePayout(selectedCampaign.id, row.id, ref);
                              toast.success(`Settled @${c.handle} (${ref})`);
                            }}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            Quick Settle
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Influencer Payment Proof Receipt Modal */}
      {proofModalData && (
        <div
          onClick={() => setProofModalData(null)}
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-5 max-w-md w-full shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    Payment Proof Sent to Influencer
                  </h4>
                  <p className="text-xs text-slate-500">
                    @{proofModalData.creator?.handle} • {proofModalData.campaignName}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                PAID {formatINR(proofModalData.row.lockedCreatorPrice)}
              </span>
            </div>

            {proofModalData.isImageProof ? (
              <img
                src={proofModalData.row.payoutScreenshot}
                alt="Payment confirmation"
                className="w-full rounded-xl border border-slate-200 max-h-80 object-contain bg-slate-50"
              />
            ) : (
              <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 p-5 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-emerald-950">Payment Successful</p>
                <p className="text-2xl font-extrabold text-emerald-700">
                  {formatINR(proofModalData.row.lockedCreatorPrice)}
                </p>
                <p className="text-xs text-slate-600 font-mono">
                  {proofModalData.row.payoutScreenshot || 'UPI Settled'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Paid to PhonePe: {proofModalData.creator?.phonePe || proofModalData.creator?.mobile}
                </p>
              </div>
            )}

            <div className="flex gap-2">
              <a
                href={`/receipt/${proofModalData.row.id}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
              >
                Open Influencer Receipt Page
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={() => setProofModalData(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
