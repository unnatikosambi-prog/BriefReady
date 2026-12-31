'use client';

import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, Info, MinusCircle, Plus } from 'lucide-react';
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
    <div className="space-y-5">
      {/* Guardrail Disclosure Banner */}
      <div className="rounded-lg border border-teal-200 bg-teal-50/70 p-4 flex items-start gap-3">
        <Info className="h-5 w-5 text-teal-700 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed text-teal-950">
          <p className="font-semibold mb-0.5">
            {domain} Domain-Aware Clarification Checklist ({confirmedCount} confirmed • {missingCount}{' '}
            open decisions)
          </p>
          <p className="text-teal-900">
            Absent checklist entries are marked as <strong>recommended clarification areas / missing decisions</strong>, never as client-agreed deliverables. Review or edit notes before sending your brief.
          </p>
        </div>
      </div>

      {/* Checklist Table / Cards */}
      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <div className="divide-y divide-slate-200">
          {items.map((item) => {
            const statusConfig: Record<
              DomainChecklistItem['status'],
              { label: string; badgeCls: string; icon: React.ReactNode }
            > = {
              CONFIRMED_IN_REQUEST: {
                label: 'Confirmed in Request',
                badgeCls: 'border-emerald-200 bg-emerald-50 text-emerald-800',
                icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />,
              },
              PARTIAL_OR_UNCLEAR: {
                label: 'Partial / Unclear',
                badgeCls: 'border-amber-200 bg-amber-50 text-amber-800',
                icon: <HelpCircle className="h-3.5 w-3.5 text-amber-600" />,
              },
              MISSING_DECISION: {
                label: 'Missing Decision',
                badgeCls: 'border-rose-200 bg-rose-50 text-rose-800',
                icon: <HelpCircle className="h-3.5 w-3.5 text-rose-600" />,
              },
              NOT_APPLICABLE: {
                label: 'Excluded / N/A',
                badgeCls: 'border-slate-200 bg-slate-100 text-slate-700',
                icon: <MinusCircle className="h-3.5 w-3.5 text-slate-500" />,
              },
            };

            const cfg = statusConfig[item.status];

            return (
              <div key={item.id} className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-5 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{item.area}</h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${cfg.badgeCls}`}
                    >
                      {cfg.icon}
                      {cfg.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{item.description}</p>
                  {item.sourceQuote && (
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <span className="font-mono-code text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded px-2 py-0.5">
                        &ldquo;{item.sourceQuote}&rdquo;
                      </span>
                      {item.supportingRequirementIds[0] && (
                        <button
                          type="button"
                          onClick={() => onInspectRequirement(item.supportingRequirementIds[0])}
                          className="text-[11px] font-medium text-teal-700 hover:underline cursor-pointer"
                        >
                          Inspect in source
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
                    Checklist State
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
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="CONFIRMED_IN_REQUEST">Confirmed in Request</option>
                    <option value="PARTIAL_OR_UNCLEAR">Partial / Unclear</option>
                    <option value="MISSING_DECISION">Missing Decision (Suggested)</option>
                    <option value="NOT_APPLICABLE">Excluded / Not Applicable</option>
                  </select>
                </div>

                <div className="lg:col-span-4">
                  <label
                    htmlFor={`note-${item.id}`}
                    className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
                  >
                    Freelancer Review Note
                  </label>
                  <input
                    id={`note-${item.id}`}
                    type="text"
                    value={item.userNote}
                    onChange={(e) => onUpdateItem(item.id, { userNote: e.target.value })}
                    placeholder="Add decision or follow-up note..."
                    className="w-full rounded border border-slate-300 bg-[#fcfcfd] px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Custom Checklist Item */}
      <form
        onSubmit={handleAdd}
        className="rounded-lg border border-slate-200 bg-white p-4 flex flex-col sm:flex-row gap-3 items-end"
      >
        <div className="flex-1 w-full">
          <label
            htmlFor="new-checklist-area"
            className="block text-[11px] font-semibold text-slate-700 mb-1"
          >
            Add Custom Clarification Item
          </label>
          <input
            id="new-checklist-area"
            type="text"
            value={newArea}
            onChange={(e) => setNewArea(e.target.value)}
            placeholder="e.g., Multi-language copy support"
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>
        <div className="flex-1 w-full">
          <label
            htmlFor="new-checklist-desc"
            className="block text-[11px] font-semibold text-slate-700 mb-1"
          >
            Clarification Description
          </label>
          <input
            id="new-checklist-desc"
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="What needs client confirmation?"
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={!newArea.trim()}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#0b1628] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#13233d] disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Item
        </button>
      </form>
    </div>
  );
}
