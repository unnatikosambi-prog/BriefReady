'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import type { DomainChecklistItem, ProjectDomain } from '@/lib/types';

interface DomainChecklistPanelProps {
  domain: ProjectDomain;
  items: DomainChecklistItem[];
  onUpdateItem: (id: string, updates: Partial<DomainChecklistItem>) => void;
  onAddItem: (area: string, description: string) => void;
  onInspectRequirement: (requirementId: string) => void;
}

export function DomainChecklistPanel({
  domain,
  items,
  onUpdateItem,
  onAddItem,
  onInspectRequirement,
}: DomainChecklistPanelProps) {
  const [newArea, setNewArea] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newArea.trim()) return;
    onAddItem(newArea.trim(), newDesc.trim() || 'Custom clarification area added during review.');
    setNewArea('');
    setNewDesc('');
  };

  const confirmedCount = items.filter((i) => i.status === 'CONFIRMED_IN_REQUEST').length;
  const missingCount = items.filter(
    (i) => i.status === 'MISSING_DECISION' || i.status === 'PARTIAL_OR_UNCLEAR'
  ).length;

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-reveal">
      {/* Editorial Disclosure Header */}
      <div className="border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-2xl font-medium text-slate-950">
            {domain} clarification checklist
          </h1>
          <span className="text-xs text-slate-500">
            {confirmedCount} confirmed in request · {missingCount} open decisions
          </span>
        </div>
        <p className="text-xs text-slate-600 mt-1">
          Absent checklist entries are marked as recommended clarification areas / missing decisions,
          never as client-agreed deliverables.
        </p>
      </div>

      {/* Checklist Rows */}
      <div className="rounded-md border border-slate-200 bg-white divide-y divide-slate-200">
        {items.map((item) => {
          const statusDot: Record<DomainChecklistItem['status'], string> = {
            CONFIRMED_IN_REQUEST: 'bg-teal-600',
            PARTIAL_OR_UNCLEAR: 'bg-amber-500',
            MISSING_DECISION: 'bg-rose-600',
            NOT_APPLICABLE: 'bg-slate-400',
          };

          return (
            <div
              key={item.id}
              className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
            >
              <div className="lg:col-span-5 space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full shrink-0 ${statusDot[item.status]}`} />
                  <h2 className="text-sm font-semibold text-slate-950">{item.area}</h2>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 pl-4">{item.description}</p>
                {item.sourceQuote && (
                  <div className="pl-4 pt-1 flex flex-wrap items-center gap-2">
                    <span className="font-mono-code text-[11px] text-slate-700 bg-[#fcfbf8] border border-slate-200 rounded px-2 py-0.5">
                      &ldquo;{item.sourceQuote}&rdquo;
                    </span>
                    {item.supportingRequirementIds[0] && (
                      <button
                        type="button"
                        onClick={() => onInspectRequirement(item.supportingRequirementIds[0])}
                        className="text-xs font-medium text-teal-800 hover:underline cursor-pointer"
                      >
                        Inspect in source →
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor={`status-${item.id}`}
                  className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
                >
                  Status
                </label>
                <select
                  id={`status-${item.id}`}
                  value={item.status}
                  onChange={(e) =>
                    onUpdateItem(item.id, {
                      status: e.target.value as DomainChecklistItem['status'],
                      isRecommendedClarification:
                        e.target.value === 'MISSING_DECISION' ||
                        e.target.value === 'PARTIAL_OR_UNCLEAR',
                    })
                  }
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-teal-700 focus:outline-none"
                >
                  <option value="CONFIRMED_IN_REQUEST">Confirmed in request</option>
                  <option value="PARTIAL_OR_UNCLEAR">Partial / unclear</option>
                  <option value="MISSING_DECISION">Missing decision (recommended)</option>
                  <option value="NOT_APPLICABLE">Excluded / not applicable</option>
                </select>
              </div>

              <div className="lg:col-span-4">
                <label
                  htmlFor={`note-${item.id}`}
                  className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
                >
                  Review note
                </label>
                <input
                  id={`note-${item.id}`}
                  type="text"
                  value={item.userNote}
                  onChange={(e) => onUpdateItem(item.id, { userNote: e.target.value })}
                  placeholder="Add note or client follow-up..."
                  className="w-full rounded border border-slate-200 bg-[#fcfbf8] px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Checklist Area */}
      <form
        onSubmit={handleAdd}
        className="rounded-md border border-slate-200 bg-white p-4 flex flex-col sm:flex-row gap-3 items-end"
      >
        <div className="flex-1 w-full">
          <label
            htmlFor="new-checklist-area"
            className="block text-[11px] font-semibold text-slate-700 mb-1"
          >
            Add custom clarification item
          </label>
          <input
            id="new-checklist-area"
            type="text"
            value={newArea}
            onChange={(e) => setNewArea(e.target.value)}
            placeholder="e.g., Analytics & cookie consent"
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
          />
        </div>
        <div className="flex-1 w-full">
          <label
            htmlFor="new-checklist-desc"
            className="block text-[11px] font-semibold text-slate-700 mb-1"
          >
            Description
          </label>
          <input
            id="new-checklist-desc"
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="What decision does the client need to confirm?"
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={!newArea.trim()}
          className="inline-flex items-center gap-1.5 rounded bg-[#0b1628] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#13233d] disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Add item
        </button>
      </form>
    </div>
  );
}
