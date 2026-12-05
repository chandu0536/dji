'use client';

import React, { useState } from 'react';
import { ArrowLeft, Building2, KeyRound, Phone, Save } from 'lucide-react';
import ImageUploadField from './ImageUploadField';
import PasswordInput from './PasswordInput';
import { alertError, alertSuccess } from '../utils/alerts';

export default function NewClientModal({ initialClient = null, onClose, onCreateClient, onUpdateClient }) {
  const isEdit = Boolean(initialClient?.id);
  const [name, setName] = useState(initialClient?.name || '');
  const [shortName, setShortName] = useState(initialClient?.shortName || '');
  const [industry, setIndustry] = useState(initialClient?.industry || 'Retail & Electronics');
  const [logoPreview, setLogoPreview] = useState(initialClient?.logo || '');

  // Client Contact Personal Details
  const [pocName, setPocName] = useState(initialClient?.pocName || '');
  const [pocPhone, setPocPhone] = useState(initialClient?.pocPhone || '');

  // Client Admin Panel Credentials (plain text here; hashed on server before DB save)
  const [username, setUsername] = useState(initialClient?.username || '');
  const [password, setPassword] = useState(initialClient?.portalPassword || '');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleNameChange = (val) => {
    setName(val);
    if (!isEdit) {
      setShortName(val.split(' ')[0] || '');
      const slug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      setUsername(slug ? `${slug}_client` : '');
    }
  };

  const validate = () => {
    const next = {};
    if (!name.trim()) next.name = 'Company Name is required.';
    if (!shortName.trim()) next.shortName = 'Short Name is required.';
    if (!username.trim() || username.trim().length < 3) {
      next.username = 'Username must be at least 3 characters.';
    }
    if (!isEdit && (!password.trim() || password.trim().length < 6)) {
      next.password = 'Password is required (min 6 characters).';
    }
    if (isEdit && password.trim() && password.trim().length < 6) {
      next.password = 'New password must be at least 6 characters.';
    }
    if (pocPhone.trim() && pocPhone.trim() !== '-' && !/^\d{10}$/.test(pocPhone.trim().replace(/\D/g, ''))) {
      next.pocPhone = 'Enter a valid 10-digit phone number.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      alertError('Validation Error', 'Please fix the highlighted required fields.');
      return;
    }

    setSaving(true);
    try {
      if (isEdit && onUpdateClient) {
        const ok = await onUpdateClient({
          id: initialClient.id,
          name: name.trim(),
          shortName: shortName.trim(),
          logo: logoPreview,
          industry: industry.trim(),
          pocName: pocName.trim() || `${shortName.trim()} Team`,
          pocPhone: pocPhone.trim() || '-',
          username: username.trim(),
          password: password.trim() || undefined,
        });
        if (ok) {
          await alertSuccess('Client Updated', `${name.trim()} details saved successfully.`);
          onClose();
        }
      } else {
        const newClient = {
          id: `client-${Date.now()}`,
          name: name.trim(),
          shortName: shortName.trim(),
          logo: logoPreview || '',
          username: username.trim(),
          password: password.trim(),
          industry: industry.trim(),
          pocName: pocName.trim() || `${shortName.trim()} Team`,
          pocPhone: pocPhone.trim() || '-',
          createdAt: new Date().toISOString().slice(0, 10),
        };
        const ok = await onCreateClient(newClient);
        if (ok) {
          await alertSuccess(
            'Client Project Created',
            `${newClient.name} project created successfully.`
          );
          onClose();
        }
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
      <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-lime-400" />
            <div>
              <h2 className="font-bold text-sm sm:text-base">
                {isEdit ? `Edit Client — ${initialClient.name}` : 'Create New Client Project'}
              </h2>
              <p className="text-[11px] text-slate-300">
                Enter company details, contact info, and client login credentials
              </p>
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Company Name <span className="text-rose-600">*</span>
            </label>
            <input
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g., Sathya Electronics Pvt Ltd"
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none ${
                errors.name ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
            {errors.name && <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Short Name <span className="text-rose-600">*</span>
            </label>
            <input
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              placeholder="e.g., Sathya"
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none ${
                errors.shortName ? 'border-rose-500 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
            {errors.shortName && <p className="text-[11px] text-rose-600 mt-1">{errors.shortName}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <ImageUploadField
            label="Company Logo"
            value={logoPreview}
            folder="logos"
            onChange={setLogoPreview}
          />

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Industry Type
            </label>
            <input
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="e.g., Retail & Electronics, Jewellery, Fashion"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-indigo-600" />
              Client Contact Details
            </p>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Contact Person Name
              </label>
              <input
                value={pocName}
                onChange={(e) => setPocName(e.target.value)}
                placeholder="Contact Person Name"
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Phone / WhatsApp Number (10 digits)
              </label>
              <input
                value={pocPhone}
                onChange={(e) => setPocPhone(e.target.value)}
                placeholder="e.g., 9848011223"
                className={`w-full px-3 py-1.5 text-xs border rounded-lg bg-white ${
                  errors.pocPhone ? 'border-rose-500' : 'border-slate-300'
                }`}
              />
              {errors.pocPhone && <p className="text-[11px] text-rose-600 mt-1">{errors.pocPhone}</p>}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-3">
            <p className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              Client Panel Login
            </p>
            <div>
              <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                Username <span className="text-rose-600">*</span>
              </label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="sathya_client"
                className={`w-full px-3 py-1.5 text-xs font-mono border rounded-lg bg-white ${
                  errors.username ? 'border-rose-500' : 'border-indigo-200'
                }`}
              />
              {errors.username && <p className="text-[11px] text-rose-600 mt-1">{errors.username}</p>}
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                {isEdit ? 'New Password (leave blank to keep existing)' : 'Password *'}
              </label>
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isEdit ? 'Enter new password to change...' : 'Min 6 characters'}
                className={`w-full px-3 py-1.5 text-xs font-mono border rounded-lg bg-white ${
                  errors.password ? 'border-rose-500' : 'border-indigo-200'
                }`}
              />
              {errors.password && <p className="text-[11px] text-rose-600 mt-1">{errors.password}</p>}
            </div>
          </div>
        </div>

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
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : isEdit ? 'Update Client' : 'Create Client Project'}
          </button>
        </div>
      </form>
    </div>
  );
}
