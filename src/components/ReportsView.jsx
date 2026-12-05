'use client';

import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Presentation,
  FileText,
  Send,
  ExternalLink,
  CheckCircle2,
  Eye,
  Trophy,
  Clock,
} from 'lucide-react';
import {
  computeCampaignStats,
  exportCampaignToExcel,
  exportCampaignToPDF,
  exportCampaignToPPT,
  formatFollowers,
  formatViews,
  getPaymentCountdown,
} from '../utils/helpers';
import { toast } from 'sonner';

export default function ReportsView({
  campaign,
  creatorsMap,
  role,
  onSubmitFinalReport,
}) {
  const isClient = role === 'client';
  const [exportingPPT, setExportingPPT] = useState(false);

  const stats = computeCampaignStats(campaign);
  const countdown = getPaymentCountdown(campaign.reportSubmittedDate);
  const rows = campaign.trackerRows || [];
  const topReel = [...rows].sort((a, b) => (b.views || 0) - (a.views || 0))[0];

  const handlePPT = async () => {
    try {
      setExportingPPT(true);
      await exportCampaignToPPT(campaign, creatorsMap);
      toast.success('Downloaded Proof-of-Work PowerPoint (.pptx)!');
    } catch (err) {
      toast.error('Could not generate PPTX: ' + err.message);
    } finally {
      setExportingPPT(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Export Actions Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Automated Campaign Reports & Proof-of-Work Deck
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            One-click export for <span className="font-semibold text-slate-700">{campaign.name}</span> — eliminates manual screenshot pasting & courier delays.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handlePPT}
            disabled={exportingPPT}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-orange-600 text-white hover:bg-orange-700 transition cursor-pointer disabled:opacity-60"
          >
            <Presentation className="w-4 h-4" />
            {exportingPPT ? 'Generating PPTX...' : 'Download PPT (.pptx)'}
          </button>

          <button
            onClick={async () => {
              await exportCampaignToPDF(campaign, creatorsMap);
              toast.success('Downloaded Sathya Final Report (.pdf)!');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            Download PDF (.pdf)
          </button>

          <button
            onClick={async () => {
              await exportCampaignToExcel(campaign, creatorsMap, !isClient);
              toast.success('Downloaded Excel Sheet (.xlsx)!');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Download Excel (.xlsx)
          </button>

          {!isClient && !campaign.reportSubmittedDate && (
            <button
              onClick={() => {
                onSubmitFinalReport(campaign.id);
                toast.success('Final Report submitted to Sathya! 30-day payment countdown started.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Submit Report & Start 30d Timer
            </button>
          )}
        </div>
      </div>

      {/* Report Status & Top Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase">Campaign</p>
          <p className="text-base font-bold text-slate-900 mt-1">{campaign.name}</p>
          <p className="text-xs text-slate-500 mt-0.5">{stats.posted} of {stats.totalCreators} Reels Live</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase">Total Reel Views</p>
          <p className="text-2xl font-extrabold text-indigo-700 mt-1 flex items-center gap-1.5">
            <Eye className="w-5 h-5" />
            {formatViews(stats.totalViews)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Avg {formatViews(stats.avgViews)} views / reel</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase">Top Performer</p>
          {topReel && topReel.views > 0 ? (
            <>
              <p className="text-base font-bold text-emerald-700 mt-1 flex items-center gap-1.5">
                <Trophy className="w-4 h-4" />
                @{creatorsMap[topReel.creatorId]?.handle}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {topReel.location} • {formatViews(topReel.views)} views
              </p>
            </>
          ) : (
            <p className="text-sm text-slate-400 mt-1">Views pending update</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-semibold text-slate-500 uppercase">Client Payment Cycle</p>
          {countdown ? (
            <>
              <p className="text-base font-bold text-amber-700 mt-1 flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                {countdown.remaining} Days Remaining
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Submitted {campaign.reportSubmittedDate} • Due {countdown.dueDate}
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-bold text-slate-700 mt-1">Ready to Submit</p>
              <p className="text-xs text-slate-500 mt-0.5">30-day timer starts on submission</p>
            </>
          )}
        </div>
      </div>

      {/* Sathya Final Report Preview Table */}
      <div className="bg-white border border-slate-300 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3 bg-indigo-950 text-white flex items-center justify-between">
          <span className="font-bold text-sm tracking-wide">
            SATHYA FINAL REPORT FORMAT — {campaign.name.toUpperCase()}
          </span>
          <span className="text-xs text-indigo-200">Auto-captured Reel Proof Preview</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300 text-xs font-bold uppercase text-slate-700">
                <th className="py-2.5 px-3 border-r border-slate-200">#</th>
                <th className="py-2.5 px-3 border-r border-slate-200">Location / Branch</th>
                <th className="py-2.5 px-3 border-r border-slate-200">Influencer Handle</th>
                <th className="py-2.5 px-3 border-r border-slate-200">Followers</th>
                <th className="py-2.5 px-3 border-r border-slate-200">Reel URL</th>
                <th className="py-2.5 px-3 border-r border-slate-200 text-right">Viewership</th>
                <th className="py-2.5 px-3 text-center">Post Proof</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {rows.map((row, idx) => {
                const c = creatorsMap[row.creatorId] || {};
                return (
                  <tr key={row.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 border-r border-slate-200 text-slate-500">{idx + 1}</td>
                    <td className="py-2.5 px-3 border-r border-slate-200 font-semibold text-slate-800">
                      {row.location}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 text-indigo-700 font-medium">
                      @{c.handle || row.creatorId}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 text-slate-600">
                      {formatFollowers(c.followers || 0)}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200">
                      {row.reelUrl ? (
                        <a
                          href={row.reelUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:underline"
                        >
                          {row.reelUrl}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-rose-600 font-semibold">Pending Reel Upload</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 text-right font-bold text-slate-900">
                      {formatViews(row.views || 0)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {row.posted ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Captured
                        </span>
                      ) : (
                        <span className="text-xs text-amber-700 font-medium">Awaiting</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
