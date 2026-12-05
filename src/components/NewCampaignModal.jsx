'use client';

import React, { useMemo, useState } from 'react';
import { ArrowLeft, Plus, MapPin, Save, X } from 'lucide-react';
import { alertError, alertSuccess } from '../utils/alerts';
import { searchIndiaLocations } from '../data/locations';

const PRESET_BRANCHES = [
  'ANANTHAPUR',
  'ADONI',
  'KADAPA',
  'MADANAPALLI',
  'CHITTOOR',
  'TIRUPATI',
  'NELLORE',
  'CHIRALA',
  'ONGOLE',
  'GUNTUR',
  'VIJAYAWADA',
  'TADEPALLE',
  'TANUKU',
  'BHIMAVARAM',
  'RAJAMAHENDRAVARAM',
  'VISAKHAPATNAM',
  'TUNI',
];

export default function NewCampaignModal({
  activeClient,
  initialCampaign = null,
  onClose,
  onCreate,
  onUpdate,
}) {
  const isEdit = Boolean(initialCampaign?.id);
  const [name, setName] = useState(initialCampaign?.name || '');
  const [startDate, setStartDate] = useState(initialCampaign?.startDate || '2026-12-15');
  const [endDate, setEndDate] = useState(initialCampaign?.endDate || '2026-12-17');
  const [budget, setBudget] = useState(initialCampaign?.clientTotalBudget ?? 225000);
  const [status, setStatus] = useState(initialCampaign?.status || 'Active');
  const [selectedBranches, setSelectedBranches] = useState(
    initialCampaign?.shortlistSlots?.map((s) => s.location) || [
      'VIJAYAWADA',
      'TADEPALLE',
      'GUNTUR',
      'VISAKHAPATNAM',
      'TIRUPATI',
    ]
  );
  const [customBranch, setCustomBranch] = useState('');
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const [errors, setErrors] = useState({});

  const locationSuggestions = useMemo(
    () =>
      searchIndiaLocations(customBranch, 10).filter(
        (item) => !selectedBranches.includes(item.name.toUpperCase())
      ),
    [customBranch, selectedBranches]
  );

  const toggleBranch = (branch) => {
    setSelectedBranches((prev) =>
      prev.includes(branch) ? prev.filter((b) => b !== branch) : [...prev, branch]
    );
  };

  const addCustomBranch = (overrideName) => {
    const raw = typeof overrideName === 'string' ? overrideName : customBranch;
    const trimmed = raw.trim().toUpperCase();
    if (!trimmed) return;
    if (!selectedBranches.includes(trimmed)) {
      setSelectedBranches((prev) => [...prev, trimmed]);
    }
    setCustomBranch('');
    setShowLocationSuggestions(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Occasion / Campaign Name is required.';
    if (!startDate) nextErrors.startDate = 'Start Date is required.';
    if (!endDate) nextErrors.endDate = 'End Date is required.';
    if (startDate && endDate && endDate < startDate) {
      nextErrors.endDate = 'End Date cannot be earlier than Start Date.';
    }
    if (Number(budget) < 0) nextErrors.budget = 'Budget must be 0 or greater.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      alertError('Validation Error', 'Please fill in all required occasion fields.');
      return;
    }

    if (isEdit && onUpdate) {
      await onUpdate(initialCampaign.id, {
        name: name.trim(),
        startDate,
        endDate,
        status,
        clientTotalBudget: Number(budget) || 0,
      });
      await alertSuccess('Occasion Updated', `"${name.trim()}" updated successfully.`);
      onClose();
      return;
    }

    const newCampaign = {
      id: `camp-${Date.now()}`,
      clientId: activeClient?.id || '',
      name: name.trim(),
      client: activeClient?.shortName || 'Client',
      startDate,
      endDate,
      status,
      clientTotalBudget: Number(budget) || 0,
      reportSubmittedDate: null,
      clientPaymentStatus: 'Pending Report',
      shortlistSlots: selectedBranches.map((loc, idx) => ({
        id: `sl-${Date.now()}-${idx}`,
        location: loc,
        needMoreProfiles: true,
        targetCount: 1,
        options: [],
      })),
      trackerRows: [],
    };

    await onCreate(newCampaign);
    await alertSuccess(
      'Occasion Created',
      `Created "${newCampaign.name}" for ${activeClient?.shortName || 'client'}.`
    );
    onClose();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
      <div className="px-5 py-4 bg-slate-900 text-white flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>
        <div>
          <h2 className="font-bold text-sm sm:text-base">
            {isEdit
              ? `Edit Occasion — ${initialCampaign.name}`
              : `Add Special Occasion — ${activeClient?.shortName || 'Client'}`}
          </h2>
          <p className="text-[11px] text-slate-300">
            Configure occasion dates, budget, and target locations
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 text-sm">
        <div>
          {!isEdit && (
            <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
              <span className="text-[11px] font-bold text-slate-600 mr-1">Special Occasions:</span>
              {['Christmas', 'Sankranthi', 'Ugadi', 'Diwali', 'Black Friday', 'Summer Sale', 'Anniversary Sale'].map((occ) => (
                <button
                  key={occ}
                  type="button"
                  onClick={() => setName(`${occ} 2026`)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                    name === `${occ} 2026`
                      ? 'bg-indigo-600 text-white border-indigo-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {occ}
                </button>
              ))}
            </div>
          )}
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Occasion / Campaign Name <span className="text-rose-600">*</span>
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Sankranthi Mega Sale (Jan 2027)"
            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
              errors.name ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300'
            }`}
          />
          {errors.name && <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Start Date <span className="text-rose-600">*</span>
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              End Date <span className="text-rose-600">*</span>
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg ${
                errors.endDate ? 'border-rose-500' : 'border-slate-300'
              }`}
            />
            {errors.endDate && <p className="text-[11px] text-rose-600 mt-1">{errors.endDate}</p>}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Client Budget (₹)</label>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
            >
              <option value="Active">Ongoing</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        {!isEdit && (
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-indigo-600" />
              Target Locations ({selectedBranches.length} selected)
            </label>

            {selectedBranches.length > 0 && (
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200">
                {selectedBranches.map((branch) => (
                  <span
                    key={branch}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-600 text-white"
                  >
                    {branch}
                    <button
                      type="button"
                      onClick={() => toggleBranch(branch)}
                      className="text-indigo-200 hover:text-white cursor-pointer"
                      title={`Remove ${branch}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {PRESET_BRANCHES.filter((b) => !selectedBranches.includes(b)).map((branch) => (
                <button
                  type="button"
                  key={branch}
                  onClick={() => toggleBranch(branch)}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold border bg-slate-50 text-slate-600 border-slate-300 hover:bg-slate-100 transition cursor-pointer"
                >
                  + {branch}
                </button>
              ))}
            </div>

            <div className="relative">
              <div className="flex gap-2 mt-2">
                <input
                  type="text"
                  value={customBranch}
                  onFocus={() => setShowLocationSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowLocationSuggestions(false), 150)}
                  onChange={(e) => {
                    setCustomBranch(e.target.value);
                    setShowLocationSuggestions(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomBranch(locationSuggestions[0]?.name || customBranch);
                    }
                  }}
                  placeholder="Type city, district, or state (e.g., V for Visakhapatnam, H for Hyderabad)..."
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => addCustomBranch()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-white hover:bg-slate-900 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
              {showLocationSuggestions && locationSuggestions.length > 0 && (
                <div className="absolute z-20 left-0 right-16 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                  {locationSuggestions.map((item) => (
                    <button
                      key={`${item.name}-${item.type}`}
                      type="button"
                      onMouseDown={() => addCustomBranch(item.name)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-indigo-50 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="font-semibold text-slate-800">+ {item.name}</span>
                      <span className="text-[10px] text-slate-500">{item.subtitle}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {isEdit ? 'Update Occasion' : 'Create Occasion'}
          </button>
        </div>
      </form>
    </div>
  );
}
