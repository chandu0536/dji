'use client';

import React, { useState } from 'react';
import { X, Settings, ShieldAlert, Clock, KeyRound } from 'lucide-react';
import { toast } from 'sonner';

export default function SettingsModal({
  bufferDays,
  hideInBufferByDefault,
  metaAccessToken = '',
  youtubeApiKey = '',
  onSaveSettings,
  onClose,
}) {
  const [days, setDays] = useState(bufferDays);
  const [hideByDefault, setHideByDefault] = useState(hideInBufferByDefault);
  const [metaToken, setMetaToken] = useState(metaAccessToken);
  const [ytKey, setYtKey] = useState(youtubeApiKey);

  const handleSave = (e) => {
    e.preventDefault();
    const num = Math.max(0, Number(days) || 0);
    onSaveSettings({
      bufferDays: num,
      hideInBufferByDefault: hideByDefault,
      metaAccessToken: metaToken.trim(),
      youtubeApiKey: ytKey.trim(),
    });
    toast.success(`Saved ERP Settings (Buffer: ${num} days)`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-lime-400" />
            <div>
              <h3 className="font-bold text-sm">DigiTweets ERP Settings</h3>
              <p className="text-[11px] text-slate-300">
                Buffer Time & Free Meta / YouTube API Keys
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-sm overflow-y-auto">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-indigo-600" />
              Creator Buffer Time (Days)
            </label>
            <p className="text-xs text-slate-500 mb-2">
              Prevent repeating the same influencer for the same client until this many days have passed after their last reel (default: 25 days).
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="180"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="w-28 px-3 py-2 text-base font-extrabold border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="text-xs font-semibold text-slate-600">Days Cooldown</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={hideByDefault}
                onChange={(e) => setHideByDefault(e.target.checked)}
                className="mt-0.5 rounded border-amber-400 text-indigo-600"
              />
              <div>
                <span className="text-xs font-bold text-amber-950 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                  Hide creators inside {days || 0}-day buffer by default
                </span>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  Recently used creators stay hidden unless you toggle "Show In-Buffer Creators".
                </p>
              </div>
            </label>
          </div>

          {/* Free Meta & YouTube API Configuration */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              Free Meta Graph API & YouTube Data API (Optional Live Views Sync)
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Free Meta Instagram Graph API Token (developers.facebook.com)
              </label>
              <input
                type="password"
                value={metaToken}
                onChange={(e) => setMetaToken(e.target.value)}
                placeholder="Paste Meta Graph API access token (optional)..."
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Free YouTube Data API v3 Key (Google Cloud Console)
              </label>
              <input
                type="password"
                value={ytKey}
                onChange={(e) => setYtKey(e.target.value)}
                placeholder="Paste YouTube Data API v3 key (optional)..."
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
