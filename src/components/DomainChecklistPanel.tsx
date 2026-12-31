'use client';

import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, Plus, Sparkles } from 'lucide-react';
import type {
  DeliverableGroup,
  DeliverablesChecklistItem,
  DomainChecklistItem,
  ProjectDomain,
} from '@/lib/types';

interface DomainChecklistPanelProps {
  domain: ProjectDomain;
  deliverablesChecklist: DeliverablesChecklistItem[];
  domainChecklist: DomainChecklistItem[];
  onToggleDeliverable: (id: string) => void;
  onUpdateDeliverable: (id: string, updates: Partial<DeliverablesChecklistItem>) => void;
  onAddDeliverableItem: (group: DeliverableGroup, title: string, description: string) => void;
  onUpdateDomainItem: (id: string, updates: Partial<DomainChecklistItem>) => void;
  onInspectRequirement: (requirementId: string) => void;
}

export function DomainChecklistPanel({
  domain,
  deliverablesChecklist,
  domainChecklist,
  onToggleDeliverable,
  onUpdateDeliverable,
  onAddDeliverableItem,
  onUpdateDomainItem,
  onInspectRequirement,
}: DomainChecklistPanelProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newGroup, setNewGroup] = useState<DeliverableGroup>('PENDING_CONFIRMATION');

  const confirmedItems = deliverablesChecklist.filter(
    (i) => i.group === 'CONFIRMED_DELIVERABLE'
  );
  const pendingItems = deliverablesChecklist.filter(
    (i) => i.group === 'PENDING_CONFIRMATION'
  );
  const optionalItems = deliverablesChecklist.filter(
    (i) => i.group === 'OPTIONAL_RECOMMENDATION'
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddDeliverableItem(
      newGroup,
      newTitle.trim(),
      newDesc.trim() || 'Added manually during scope review.'
    );
    setNewTitle('');
    setNewDesc('');
  };

  const renderGroupList = (
    items: DeliverablesChecklistItem[],
    emptyText: string,
    accentBorder: string
  ) => {
    if (items.length === 0) {
      return (
        <div className="px-5 py-6 text-xs text-slate-500 italic bg-white">{emptyText}</div>
      );
    }

    return (
      <div className="divide-y divide-slate-200 bg-white">
        {items.map((item) => (
          <div
            key={item.id}
            className={`p-4 sm:px-5 border-l-[3px] ${accentBorder} flex items-start gap-3`}
          >
            <input
              type="checkbox"
              checked={item.checked}
              onChange={() => onToggleDeliverable(item.id)}
              aria-label={`Check off ${item.title}`}
              className="mt-1.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700 cursor-pointer shrink-0"
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => onUpdateDeliverable(item.id, { title: e.target.value })}
                  aria-label={`Checklist title for ${item.id}`}
                  className={`w-full bg-transparent text-sm font-semibold border-b border-transparent hover:border-slate-200 focus:border-teal-700 focus:outline-none py-0.5 ${
                    item.checked ? 'line-through text-slate-400' : 'text-slate-950'
                  }`}
                />
              </div>

              <p className="text-xs leading-relaxed text-slate-600">{item.description}</p>

              {(item.sourceQuote || item.requirementId) && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {item.sourceQuote && (
                    <span className="font-mono-code text-[11px] text-slate-700 bg-[#fcfbf8] border border-slate-200 rounded px-2 py-0.5 break-words max-w-full">
                      &ldquo;{item.sourceQuote}&rdquo;
                    </span>
                  )}
                  {item.requirementId && (
                    <button
                      type="button"
                      onClick={() => onInspectRequirement(item.requirementId!)}
                      className="text-xs font-medium text-teal-800 hover:underline cursor-pointer"
                    >
                      Inspect in source →
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7 animate-reveal">
      {/* Editorial Header */}
      <header className="border-b border-[#e5e1d8] pb-4 space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-slate-950">
            Deliverables checklist
          </h1>
          <span className="text-xs text-slate-500">
            {confirmedItems.length} confirmed · {pendingItems.length} pending ·{' '}
            {optionalItems.length} optional {domain} items
          </span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Strictly separates verified confirmed client commitments from pending confirmations and
          optional {domain} recommendations. You can edit labels and check off items as you review
          them.
        </p>
      </header>

      {/* Group 1: Confirmed Deliverables */}
      <section className="border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3 bg-[#f3faf8] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-teal-950">
              1. Confirmed deliverables ({confirmedItems.length})
            </h2>
          </div>
          <span className="text-[11px] text-teal-900">
            Backed strictly by verified client wording
          </span>
        </div>
        {renderGroupList(
          confirmedItems,
          'No deliverables have been verified as confirmed yet. Pending items and optional suggestions remain separated below.',
          'border-l-teal-600'
        )}
      </section>

      {/* Group 2: Pending Confirmations */}
      <section className="border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3 bg-[#fffaf0] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-amber-700 shrink-0" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-950">
              2. Pending confirmations ({pendingItems.length})
            </h2>
          </div>
          <span className="text-[11px] text-amber-900">
            Unclear, conditional, future, or contradicted items — check off once client replies
          </span>
        </div>
        {renderGroupList(
          pendingItems,
          'No unresolved ambiguities or contradictions pending confirmation.',
          'border-l-amber-500'
        )}
      </section>

      {/* Group 3: Optional Domain Recommendations */}
      <section className="border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3 bg-[#fcfbf8] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-slate-600 shrink-0" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
              3. Optional {domain} recommendations ({optionalItems.length})
            </h2>
          </div>
          <span className="text-[11px] text-slate-600">
            Recommended clarification areas — never treated as confirmed deliverables
          </span>
        </div>
        {renderGroupList(
          optionalItems,
          `All standard ${domain} areas were already addressed in the message.`,
          'border-l-slate-400'
        )}
      </section>

      {/* Full Domain Clarification Matrix (Preserve granular domain area statuses & notes) */}
      <section className="border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3 bg-[#fcfbf8] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            {domain} domain coverage tracker ({domainChecklist.length})
          </h2>
          <span className="text-[11px] text-slate-500">
            Absent areas are marked as recommended clarification areas / missing decisions
          </span>
        </div>

        <div className="divide-y divide-slate-200">
          {domainChecklist.map((item) => {
            const statusDot: Record<DomainChecklistItem['status'], string> = {
              CONFIRMED_IN_REQUEST: 'bg-teal-600',
              PARTIAL_OR_UNCLEAR: 'bg-amber-500',
              MISSING_DECISION: 'bg-rose-600',
              NOT_APPLICABLE: 'bg-slate-400',
            };

            return (
              <div
                key={item.id}
                className="p-4 sm:px-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
              >
                <div className="lg:col-span-5 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full shrink-0 ${statusDot[item.status]}`} />
                    <h3 className="text-sm font-semibold text-slate-950">{item.area}</h3>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 pl-4">{item.description}</p>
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
                      onUpdateDomainItem(item.id, {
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
                    onChange={(e) => onUpdateDomainItem(item.id, { userNote: e.target.value })}
                    placeholder="Add note or client follow-up..."
                    className="w-full rounded border border-slate-200 bg-[#fcfbf8] px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Add Custom Checklist Item */}
      <form
        onSubmit={handleAdd}
        className="border border-slate-200 bg-white p-4 flex flex-col sm:flex-row gap-3 items-end"
      >
        <div className="w-full sm:w-48 shrink-0">
          <label
            htmlFor="new-checklist-group"
            className="block text-[11px] font-semibold text-slate-700 mb-1"
          >
            Checklist section
          </label>
          <select
            id="new-checklist-group"
            value={newGroup}
            onChange={(e) => setNewGroup(e.target.value as DeliverableGroup)}
            className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
          >
            <option value="PENDING_CONFIRMATION">Pending confirmation</option>
            <option value="OPTIONAL_RECOMMENDATION">Optional recommendation</option>
            <option value="CONFIRMED_DELIVERABLE">Confirmed (client agreed)</option>
          </select>
        </div>

        <div className="flex-1 w-full">
          <label
            htmlFor="new-checklist-area"
            className="block text-[11px] font-semibold text-slate-700 mb-1"
          >
            Item title
          </label>
          <input
            id="new-checklist-area"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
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
            placeholder="Scope note or decision to confirm..."
            className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="inline-flex items-center gap-1.5 rounded bg-[#0b1628] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#13233d] disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Add item
        </button>
      </form>
    </div>
  );
}
