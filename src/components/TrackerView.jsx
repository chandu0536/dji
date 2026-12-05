'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  flexRender,
} from '@tanstack/react-table';
import {
  Lock,
  ExternalLink,
  Search,
  AlertCircle,
  Download,
  ArrowUpDown,
  IndianRupee,
  CheckCircle2,
  Clock,
  RefreshCw,
  Plus,
  Upload,
  Trash2,
} from 'lucide-react';
import {
  categorizeCreator,
  computeCampaignStats,
  detectPlatformFromUrl,
  exportCampaignToExcel,
  formatFollowers,
  formatINR,
  formatViews,
  getTierBadgeClass,
} from '../utils/helpers';
import { parseExcelFile } from '../utils/excelImport';
import { alertError, alertSuccess } from '../utils/alerts';
import { toast } from 'sonner';

function BufferedCellInput({
  value,
  onCommit,
  type = 'text',
  numeric = false,
  placeholder = '',
  className = '',
}) {
  const [draft, setDraft] = useState(value ?? '');
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) {
      setDraft(value ?? '');
    }
  }, [value]);

  const commit = (rawDraft = draft) => {
    if (numeric || type === 'number') {
      const cleaned = String(rawDraft ?? '').replace(/[^0-9.]/g, '');
      const nextVal = cleaned ? Number(cleaned) || 0 : 0;
      const prevVal = Number(value) || 0;
      if (nextVal !== prevVal) {
        onCommit(nextVal);
      }
    } else {
      const nextVal = String(rawDraft ?? '');
      const prevVal = String(value ?? '');
      if (nextVal !== prevVal) {
        onCommit(nextVal);
      }
    }
  };

  return (
    <input
      type="text"
      inputMode={numeric || type === 'number' ? 'numeric' : 'text'}
      placeholder={placeholder}
      value={draft}
      onFocus={() => {
        focusedRef.current = true;
      }}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={(e) => {
        focusedRef.current = false;
        commit(e.target.value);
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') {
          e.preventDefault();
          focusedRef.current = false;
          commit(e.currentTarget.value);
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          setDraft(value ?? '');
          focusedRef.current = false;
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
}

export default function TrackerView({
  campaign,
  creatorsMap,
  creators = [],
  role,
  onUpdateTrackerRow,
  onAddTrackerRow,
  onDeleteTrackerRow,
  onImportTrackerRows,
  onSyncReelMetrics,
}) {
  const isClient = role === 'client';
  const [globalFilter, setGlobalFilter] = useState('');
  const [sorting, setSorting] = useState([]);
  const [onlyPending, setOnlyPending] = useState(false);
  const [showAddRow, setShowAddRow] = useState(false);
  const [selectedExistingId, setSelectedExistingId] = useState('');
  const [draftRow, setDraftRow] = useState({
    location: '',
    name: '',
    handle: '',
    followers: 30000,
    pricing: 5000,
    ourPrice: 8000,
    mobile: '',
    contacted: true,
  });

  const handleSelectExistingCreator = (cid) => {
    setSelectedExistingId(cid);
    const found = creators.find((c) => c.id === cid);
    if (found) {
      setDraftRow({
        location: found.hometown || '',
        name: found.name || '',
        handle: found.handle || '',
        followers: found.followers || 30000,
        pricing: found.quotedRate || 0,
        ourPrice: found.clientRate || (found.quotedRate || 0) + 3000,
        mobile: found.mobile || '',
        contacted: true,
      });
    }
  };

  const handleCreateInlineRow = async (e) => {
    e.preventDefault();
    if (!onAddTrackerRow) return;
    const cleanHandle = draftRow.handle.replace(/^@/, '').trim();
    if (!draftRow.location.trim() || (!selectedExistingId && !cleanHandle && !draftRow.name.trim())) {
      toast.error('Please enter Location and Influencer Name / Handle.');
      return;
    }

    let creatorId = selectedExistingId;
    let newCreator = null;
    if (!creatorId) {
      creatorId = `c-${Date.now()}`;
      newCreator = {
        id: creatorId,
        name: draftRow.name.trim() || cleanHandle,
        handle: cleanHandle || draftRow.name.trim().toLowerCase().replace(/\s+/g, '_'),
        instagramUrl: `https://www.instagram.com/${cleanHandle || 'creator'}`,
        mobile: draftRow.mobile.trim() || '-',
        phonePe: draftRow.mobile.trim() || '-',
        email: '',
        hometown: draftRow.location.trim().toUpperCase(),
        otherLocations: [],
        followers: Number(draftRow.followers) || 30000,
        avgViews: Math.round((Number(draftRow.followers) || 30000) * 0.8),
        quotedRate: Number(draftRow.pricing) || 0,
        clientRate: Number(draftRow.ourPrice) || 0,
        creditEligible30Days: true,
        blacklisted: false,
      };
    }

    const row = {
      id: `tr-${Date.now()}`,
      location: draftRow.location.trim().toUpperCase(),
      creatorId,
      lockedCreatorPrice: Number(draftRow.pricing) || 0,
      clientPrice: Number(draftRow.ourPrice) || 0,
      contacted: Boolean(draftRow.contacted),
      clientApproval: 'Pending',
      shootTimeDate: '',
      draftVideoBy: '',
      shootDone: false,
      draftGiven: false,
      contentApproved: false,
      posted: false,
      reelUrl: '',
      views: 0,
      deadlineSlip: false,
      payoutStatus: 'Pending',
      payoutScreenshot: null,
    };

    await onAddTrackerRow(campaign.id, row, newCreator);
    await alertSuccess(
      'Row Added',
      `Added ${newCreator ? newCreator.name : draftRow.name} to ${campaign.name}`
    );
    setSelectedExistingId('');
    setDraftRow({
      location: '',
      name: '',
      handle: '',
      followers: 30000,
      pricing: 5000,
      ourPrice: 8000,
      mobile: '',
      contacted: true,
    });
    setShowAddRow(false);
  };

  const stats = computeCampaignStats(campaign);

  const creatorsMapRef = useRef(creatorsMap);
  const onUpdateRef = useRef(onUpdateTrackerRow);
  const onSyncRef = useRef(onSyncReelMetrics);
  const onDeleteRef = useRef(onDeleteTrackerRow);
  useEffect(() => {
    creatorsMapRef.current = creatorsMap;
    onUpdateRef.current = onUpdateTrackerRow;
    onSyncRef.current = onSyncReelMetrics;
    onDeleteRef.current = onDeleteTrackerRow;
  }, [creatorsMap, onUpdateTrackerRow, onSyncReelMetrics, onDeleteTrackerRow]);

  const tableData = useMemo(() => {
    const base = campaign.trackerRows || [];
    if (onlyPending) {
      return base.filter((r) => !r.posted || r.deadlineSlip);
    }
    return base;
  }, [campaign.trackerRows, onlyPending]);

  const columns = useMemo(() => {
    const cols = [
      {
        accessorKey: 'location',
        header: 'Location',
        cell: ({ getValue }) => (
          <span className="font-semibold text-slate-900 whitespace-nowrap text-xs">
            {getValue()}
          </span>
        ),
      },
      {
        id: 'creator',
        header: 'Creator Profile Link',
        accessorFn: (row) => creatorsMapRef.current[row.creatorId]?.handle || row.creatorId,
        cell: ({ row }) => {
          const c = creatorsMapRef.current[row.original.creatorId];
          if (!c) return row.original.creatorId;
          return (
            <a
              href={c.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline whitespace-nowrap"
            >
              {c.handle}
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          );
        },
      },
      {
        id: 'followers',
        header: 'Followers',
        accessorFn: (row) => creatorsMapRef.current[row.creatorId]?.followers || 0,
        cell: ({ getValue }) => (
          <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
            {formatFollowers(getValue())}
          </span>
        ),
      },
    ];

    if (!isClient) {
      cols.push({
        accessorKey: 'lockedCreatorPrice',
        header: 'Pricing',
        cell: ({ getValue }) => (
          <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
            {formatINR(getValue())}
          </span>
        ),
      });
    }

    cols.push({
      accessorKey: 'clientPrice',
      header: 'Our Price',
      cell: ({ row, getValue }) =>
        isClient ? (
          <span className="text-xs font-bold text-slate-900 whitespace-nowrap">
            {formatINR(getValue())}
          </span>
        ) : (
          <BufferedCellInput
            type="number"
            value={getValue()}
            onCommit={(nextVal) =>
              onUpdateRef.current?.(campaign.id, row.original.id, {
                clientPrice: nextVal,
              })
            }
            className="w-20 text-xs font-semibold px-1.5 py-1 border border-slate-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        ),
    });

    if (!isClient) {
      cols.push({
        id: 'mobile',
        header: 'Contact Number',
        accessorFn: (row) => creatorsMapRef.current[row.creatorId]?.mobile || '-',
        cell: ({ getValue }) => (
          <span className="text-xs font-mono text-slate-700 whitespace-nowrap">{getValue()}</span>
        ),
      });
    }

    cols.push({
      id: 'type',
      header: 'Type',
      accessorFn: (row) => categorizeCreator(creatorsMapRef.current[row.creatorId]?.followers || 0),
      cell: ({ getValue }) => {
        const tier = getValue();
        return (
          <span className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
            {tier}
          </span>
        );
      },
    });

    if (!isClient) {
      cols.push({
        accessorKey: 'contacted',
        header: 'Contacted',
        cell: ({ row, getValue }) => (
          <StatusPill
            active={getValue()}
            labelOn="Yes"
            labelOff="No"
            onClick={() =>
              onUpdateRef.current?.(campaign.id, row.original.id, { contacted: !getValue() })
            }
          />
        ),
      });
    }

    cols.push(
      {
        accessorKey: 'clientApproval',
        header: 'Client Approval',
        cell: ({ row, getValue }) => {
          const approved = getValue() === 'Approved';
          return (
            <StatusPill
              active={approved}
              labelOn="Approved"
              labelOff="Pending"
              onClick={async () => {
                await onUpdateRef.current?.(campaign.id, row.original.id, {
                  clientApproval: approved ? 'Pending' : 'Approved',
                });
                alertSuccess('Status Updated', `Client Approval set to ${approved ? 'Pending' : 'Approved'}`);
              }}
            />
          );
        },
      },
      {
        accessorKey: 'shootTimeDate',
        header: 'Shoot Time & Date',
        cell: ({ row, getValue }) =>
          isClient ? (
            <span className="text-xs text-slate-700 whitespace-nowrap">{getValue() || '-'}</span>
          ) : (
            <BufferedCellInput
              type="text"
              placeholder="e.g. 24-12, 11am"
              value={getValue() || ''}
              onCommit={(nextVal) =>
                onUpdateRef.current?.(campaign.id, row.original.id, { shootTimeDate: nextVal })
              }
              className="w-28 text-xs px-2 py-1 rounded border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          ),
      },
      {
        accessorKey: 'draftVideoBy',
        header: 'Draft Video by',
        cell: ({ row, getValue }) =>
          isClient ? (
            <span className="text-xs text-slate-700 whitespace-nowrap">{getValue() || '-'}</span>
          ) : (
            <BufferedCellInput
              type="text"
              placeholder="e.g. 25-12, 4pm"
              value={getValue() || ''}
              onCommit={(nextVal) =>
                onUpdateRef.current?.(campaign.id, row.original.id, { draftVideoBy: nextVal })
              }
              className="w-28 text-xs px-2 py-1 rounded border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          ),
      },
      {
        accessorKey: 'shootDone',
        header: 'Shoot Done',
        cell: ({ row, getValue }) => (
          <StatusPill
            active={getValue()}
            labelOn="Yes"
            labelOff="Pending"
            disabled={isClient}
            onClick={async () => {
              await onUpdateRef.current?.(campaign.id, row.original.id, { shootDone: !getValue() });
              alertSuccess('Status Updated', `Shoot Done: ${!getValue() ? 'Yes' : 'Pending'}`);
            }}
          />
        ),
      },
      {
        accessorKey: 'draftGiven',
        header: 'Draft Given',
        cell: ({ row, getValue }) => (
          <StatusPill
            active={getValue()}
            labelOn="Yes"
            labelOff="Pending"
            disabled={isClient}
            onClick={async () => {
              await onUpdateRef.current?.(campaign.id, row.original.id, { draftGiven: !getValue() });
              alertSuccess('Status Updated', `Draft Given: ${!getValue() ? 'Yes' : 'Pending'}`);
            }}
          />
        ),
      },
      {
        accessorKey: 'contentApproved',
        header: 'Approved',
        cell: ({ row, getValue }) => (
          <StatusPill
            active={getValue()}
            labelOn="Yes"
            labelOff="Review"
            onClick={async () => {
              await onUpdateRef.current?.(campaign.id, row.original.id, { contentApproved: !getValue() });
              alertSuccess('Status Updated', `Approved: ${!getValue() ? 'Yes' : 'Review'}`);
            }}
          />
        ),
      },
      {
        accessorKey: 'posted',
        header: 'Posted',
        cell: ({ row, getValue }) => {
          const isPosted = getValue();
          const slip = row.original.deadlineSlip && !isPosted;
          return (
            <div className="flex items-center gap-1">
              <StatusPill
                active={isPosted}
                labelOn="Yes"
                labelOff={slip ? 'Overdue' : 'Pending'}
                danger={!isPosted && slip}
                disabled={isClient}
                onClick={() =>
                  onUpdateRef.current?.(campaign.id, row.original.id, {
                    posted: !isPosted,
                    deadlineSlip: false,
                  })
                }
              />
            </div>
          );
        },
      },
      {
        accessorKey: 'reelUrl',
        header: 'Reel URL',
        cell: ({ row, getValue }) => {
          const val = getValue() || '';
          if (isClient) {
            return val ? (
              <a
                href={val}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline whitespace-nowrap"
              >
                reel link <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span className="text-xs text-slate-400">Pending</span>
            );
          }
          return (
            <div className="flex items-center gap-1">
              <BufferedCellInput
                type="text"
                placeholder="Paste reel URL..."
                value={val}
                onCommit={(nextUrl) => {
                  const isUrl = /^https?:\/\//i.test(nextUrl.trim());
                  onUpdateRef.current?.(campaign.id, row.original.id, {
                    reelUrl: nextUrl.trim(),
                    ...(isUrl ? { posted: true, shootDone: true } : {}),
                  });
                  if (isUrl && onSyncRef.current) {
                    onSyncRef.current(campaign.id, row.original.id, nextUrl.trim());
                  }
                }}
                className="w-32 text-xs px-1.5 py-1 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              {val && (
                <a href={val} target="_blank" rel="noreferrer" className="text-indigo-600">
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: 'views',
        header: 'Views',
        cell: ({ row, getValue }) =>
          isClient ? (
            <span className="text-xs font-semibold text-slate-900 whitespace-nowrap">
              {Number(getValue() || 0).toLocaleString('en-IN')}
            </span>
          ) : (
            <div className="flex items-center gap-1">
              <BufferedCellInput
                type="number"
                value={getValue()}
                onCommit={(nextVal) =>
                  onUpdateRef.current?.(campaign.id, row.original.id, {
                    views: nextVal,
                  })
                }
                className="w-20 text-xs font-semibold text-right px-2 py-1 border border-slate-200 rounded bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              {onSyncRef.current && row.original.reelUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onSyncRef.current?.(campaign.id, row.original.id, row.original.reelUrl)
                  }
                  title="Fetch Live Views"
                  className="p-1 rounded border border-slate-200 bg-white hover:bg-indigo-50 text-indigo-600 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ),
      }
    );

    if (!isClient && onDeleteRef.current) {
      cols.push({
        id: 'delete',
        header: '',
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => onDeleteRef.current?.(campaign.id, row.original.id)}
            title="Delete Row"
            className="p-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        ),
      });
    }

    return cols;
  }, [campaign.id, isClient]);

  const table = useReactTable({
    data: tableData,
    columns,
    getRowId: (row) => row.id,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="space-y-5">
      {/* Margin & Pipeline Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Influencer & Reel Tracking Database
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              6-step execution tracker for <span className="font-semibold text-slate-700">{campaign.name}</span>.
              {!isClient && ' Creator rates are locked per campaign so master pool updates never change historical margins.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isClient && onAddTrackerRow && (
              <button
                onClick={() => setShowAddRow(!showAddRow)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Influencer Row
              </button>
            )}
            {!isClient && onImportTrackerRows && (
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-slate-800 text-white hover:bg-slate-900 transition cursor-pointer">
                <Upload className="w-4 h-4" />
                Upload Excel
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const parsed = await parseExcelFile(file);
                      if (parsed.length === 0) {
                        toast.error('No valid rows found in Excel file.');
                        return;
                      }
                      const newCreators = [];
                      const rows = parsed.map((r, i) => {
                        const existing = creators.find(
                          (c) => c.handle.toLowerCase() === r.handle.toLowerCase()
                        );
                        const cid = existing ? existing.id : `c-xl-${Date.now()}-${i}`;
                        if (!existing) {
                          newCreators.push({
                            id: cid,
                            name: r.name,
                            handle: r.handle,
                            instagramUrl: r.instagramUrl,
                            mobile: r.mobile,
                            phonePe: r.mobile,
                            email: '',
                            state: r.state || undefined,
                            district: r.district || undefined,
                            mandal: r.mandal || undefined,
                            hometown: r.location,
                            otherLocations: [],
                            followers: r.followers || 30000,
                            avgViews: r.views || 0,
                            quotedRate: r.pricing || 0,
                            clientRate: r.ourPrice || r.pricing || 0,
                            compensationType: r.compensationType,
                            creditEligible30Days: true,
                            blacklisted: false,
                          });
                        }
                        return {
                          id: `tr-xl-${Date.now()}-${i}`,
                          location: r.location,
                          creatorId: cid,
                          lockedCreatorPrice: r.pricing || existing?.quotedRate || 0,
                          clientPrice: r.ourPrice || existing?.clientRate || 0,
                          contacted: r.contacted,
                          clientApproval: r.clientApproval,
                          shootTimeDate: r.shootTimeDate,
                          draftVideoBy: r.draftVideoBy,
                          shootDone: r.shootDone,
                          draftGiven: r.draftGiven,
                          contentApproved: r.contentApproved,
                          posted: r.posted,
                          reelUrl: r.reelUrl,
                          views: r.views,
                          deadlineSlip: false,
                          payoutStatus: 'Pending',
                          payoutScreenshot: null,
                        };
                      });
                      await onImportTrackerRows(campaign.id, rows, newCreators);
                      toast.success(`Imported ${rows.length} rows into ${campaign.name}!`);
                    } catch {
                      toast.error('Could not parse Excel sheet.');
                    } finally {
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            )}
            <button
              onClick={async () => {
                await exportCampaignToExcel(campaign, creatorsMap, !isClient);
                toast.success('Exported Tracker Sheet to Excel (.xlsx)');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export Excel (.xlsx)
            </button>
          </div>
        </div>

        {/* Simple Inline Excel Row Adder */}
        {!isClient && showAddRow && (
          <form
            onSubmit={handleCreateInlineRow}
            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800">
                Add Influencer directly to {campaign.name}
              </span>
              {creators.length > 0 && (
                <select
                  value={selectedExistingId}
                  onChange={(e) => handleSelectExistingCreator(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  <option value="">-- Or Pick Existing Influencer --</option>
                  {creators.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (@{c.handle}) — {c.hometown} ({formatFollowers(c.followers)})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              <input
                required
                value={draftRow.location}
                onChange={(e) => setDraftRow({ ...draftRow, location: e.target.value })}
                placeholder="Location *"
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
              <input
                required={!selectedExistingId}
                value={draftRow.name}
                onChange={(e) => setDraftRow({ ...draftRow, name: e.target.value })}
                placeholder="Name (e.g. Naveen) *"
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
              <input
                value={draftRow.handle}
                onChange={(e) => setDraftRow({ ...draftRow, handle: e.target.value })}
                onBlur={async () => {
                  const h = draftRow.handle.replace(/^@/, '').trim();
                  if (!h || selectedExistingId) return;
                  try {
                    const res = await fetch(
                      `/api/social-lookup?platform=instagram&handle=${encodeURIComponent(h)}`
                    );
                    if (res.ok) {
                      const d = await res.json();
                      if (d.followers > 0) {
                        setDraftRow((prev) => ({
                          ...prev,
                          followers: d.followers,
                          name: prev.name || d.name || prev.handle,
                        }));
                      }
                    }
                  } catch {
                    // ignore lookup fallback
                  }
                }}
                placeholder="@handle"
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="number"
                value={draftRow.followers}
                onChange={(e) => setDraftRow({ ...draftRow, followers: e.target.value })}
                placeholder="Followers (30000)"
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="number"
                value={draftRow.pricing}
                onChange={(e) => setDraftRow({ ...draftRow, pricing: e.target.value })}
                placeholder="Pricing (₹)"
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
              <input
                type="number"
                value={draftRow.ourPrice}
                onChange={(e) => setDraftRow({ ...draftRow, ourPrice: e.target.value })}
                placeholder="Our Price (₹)"
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
              <input
                value={draftRow.mobile}
                onChange={(e) => setDraftRow({ ...draftRow, mobile: e.target.value })}
                placeholder="Contact Number"
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700 cursor-pointer"
              >
                Add Row
              </button>
            </div>
          </form>
        )}

        {/* Agency Internal Margin Tracker */}
        {!isClient && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-900 text-white rounded-xl p-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Client Quoted / Billed</p>
              <p className="text-xl font-extrabold mt-0.5">{formatINR(stats.totalClientPrice)}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Actual Creator Payouts (Locked)</p>
              <p className="text-xl font-extrabold mt-0.5 text-amber-300">{formatINR(stats.totalQuoted)}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Net Campaign Profit</p>
              <p className="text-xl font-extrabold mt-0.5 text-emerald-400 flex items-center gap-1">
                <IndianRupee className="w-4 h-4" />
                {formatINR(stats.netProfit).replace('₹', '')}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Profit Margin & Views</p>
              <p className="text-xl font-extrabold mt-0.5 text-indigo-300">
                {stats.marginPct}% <span className="text-xs font-normal text-slate-300">({formatViews(stats.totalViews)} views)</span>
              </p>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search location or @handle..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyPending}
                onChange={(e) => setOnlyPending(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              Show Only Pending / Overdue ({stats.totalCreators - stats.posted})
            </label>
          </div>
        </div>
      </div>

      {/* Mobile Card View (Phone-Friendly) */}
      <div className="md:hidden space-y-3">
        {table.getRowModel().rows.map((row) => {
          const r = row.original;
          const c = creatorsMap[r.creatorId] || {};
          const p = detectPlatformFromUrl(r.reelUrl) || r.platform;
          return (
            <div
              key={row.id}
              className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 text-sm">{c.name || r.creatorId}</span>
                  <p className="text-indigo-700 font-semibold">
                    @{c.handle} • {r.location}
                  </p>
                </div>
                {p && (
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      p === 'YouTube' ? 'bg-red-100 text-red-800' : 'bg-pink-100 text-pink-800'
                    }`}
                  >
                    {p}
                  </span>
                )}
              </div>

              {!isClient && (
                <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-lg p-2 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Cost</span>
                    <span className="font-bold">{formatINR(r.lockedCreatorPrice)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Client</span>
                    <span className="font-bold">{formatINR(r.clientPrice)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Profit</span>
                    <span className="font-bold text-emerald-700">
                      +{formatINR((r.clientPrice || 0) - (r.lockedCreatorPrice || 0))}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-slate-700">
                  Views: {formatViews(r.views || 0)}
                </span>
                <div className="flex items-center gap-2">
                  {r.reelUrl && (
                    <a
                      href={r.reelUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-600 font-bold inline-flex items-center gap-1"
                    >
                      Reel <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      r.payoutStatus === 'Settled'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {r.payoutStatus}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop TanStack React Table Spreadsheet Grid */}
      <div className="hidden md:block bg-white border border-slate-300 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="bg-[#4c467a] text-white text-[11px] tracking-wide">
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      onClick={header.column.getToggleSortingHandler()}
                      className="py-2 px-2.5 font-semibold border-r border-white/15 whitespace-nowrap cursor-pointer select-none hover:bg-[#3e3966]"
                    >
                      <div className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="w-3 h-3 opacity-50" />
                      </div>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-10 text-center text-slate-500 text-sm">
                    No matching rows found.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={`transition ${
                      row.original.deadlineSlip && !row.original.posted
                        ? 'bg-rose-50/80 hover:bg-rose-50'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="py-1.5 px-2.5 border-r border-slate-200 align-middle bg-white">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ active, labelOn, labelOff, danger, disabled, onClick }) {
  const base =
    'inline-flex items-center justify-center min-w-[54px] px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition whitespace-nowrap';
  if (active) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`${base} bg-emerald-500 text-white ${disabled ? 'cursor-default' : 'hover:bg-emerald-600 cursor-pointer'}`}
      >
        {labelOn}
      </button>
    );
  }
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${
        danger
          ? 'bg-rose-100 text-rose-800 border border-rose-200'
          : 'bg-slate-100 text-slate-700 border border-slate-200'
      } ${disabled ? 'cursor-default' : 'hover:opacity-90 cursor-pointer'}`}
    >
      {labelOff}
    </button>
  );
}
