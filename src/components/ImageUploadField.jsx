'use client';

import React, { useState } from 'react';
import { Upload, Eye, X, Trash2 } from 'lucide-react';
import { alertError, alertSuccess } from '../utils/alerts';

export default function ImageUploadField({
  label = 'Upload Image',
  value = '',
  folder = 'logos',
  onChange,
}) {
  const [uploading, setUploading] = useState(false);
  const [dimensions, setDimensions] = useState(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const measureImage = (src) => {
    if (!src) {
      setDimensions(null);
      return;
    }
    const img = new window.Image();
    img.onload = () => {
      setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = src;
  };

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alertError('Invalid File', 'Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    measureImage(objectUrl);

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      if (res.ok) {
        const data = await res.json();
        if (data.url) {
          onChange(data.url);
          alertSuccess('Image Uploaded', 'Logo uploaded successfully.');
          setUploading(false);
          return;
        }
      }
      const err = await res.json().catch(() => ({}));
      alertError('S3 Upload Failed', err.error || 'Could not upload image to S3.');
    } catch {
      alertError('Upload Error', 'Network error while uploading image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-slate-700">{label}</label>
      <div className="flex flex-wrap items-center gap-3 p-3 border border-dashed border-slate-300 rounded-xl bg-slate-50">
        {value ? (
          <div className="relative group">
            <img
              src={value}
              alt="Preview"
              onLoad={(e) => {
                if (!dimensions) {
                  setDimensions({
                    width: e.currentTarget.naturalWidth,
                    height: e.currentTarget.naturalHeight,
                  });
                }
              }}
              onClick={() => setLightboxOpen(true)}
              className="h-14 w-24 object-contain bg-white rounded-lg border border-slate-200 p-1 cursor-pointer hover:ring-2 hover:ring-indigo-500"
              title="Click to open full image"
            />
          </div>
        ) : (
          <div className="h-14 w-24 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-400">
            No Image
          </div>
        )}

        <div className="flex-1 min-w-[160px] space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Uploading to S3...' : value ? 'Change Image' : 'Upload Image'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>

            {value && (
              <>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setDimensions(null);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          {dimensions && (
            <p className="text-[11px] font-semibold text-slate-600">
              Dimensions: <span className="text-indigo-700">{dimensions.width} × {dimensions.height} px</span>
            </p>
          )}
        </div>
      </div>

      {lightboxOpen && value && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-xs font-bold">
                Image Preview {dimensions ? `(${dimensions.width} × ${dimensions.height} px)` : ''}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 bg-slate-100 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={value}
                alt="Full preview"
                className="max-w-full max-h-[65vh] object-contain rounded-lg shadow-sm bg-white p-2"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
