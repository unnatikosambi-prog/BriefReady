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
  const [viewMode, setViewMode] = useState<'BOARD' | 'DOMAIN'>('BOARD');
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

  const renderColumnList = (
    items: DeliverablesChecklistItem[],
    emptyText: string,
    accentBorder: string
  ) => {
    if (items.length === 0) {
      return (
        <div className="p-4 text-xs text-slate-500 italic">{emptyText}</div>
      );
    }

    return (
      <div className="divide-y divide-slate-200">
        {items.map((item) => (
          <div
            key={item.id}
            className={`p-3 border-l-[3px] ${accentBorder} flex items-start gap-2.5`}
          >
            <input
              type="checkbox"
              checked={item.checked}
              onChange={() => onToggleDeliverable(item.id)}
              aria-label={`Check off ${item.title}`}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700 cursor-pointer shrink-0"
            />
            <div className="flex-1 min-w-0 space-y-1">
              <input
                type="text"
                value={item.title}
                onChange={(e) => onUpdateDeliverable(item.id, { title: e.target.value })}
                aria-label={`Checklist title for ${item.id}`}
                className={`w-full bg-transparent text-[13px] font-semibold border-b border-transparent hover:border-slate-200 focus:border-teal-700 focus:outline-none ${
                  item.checked ? 'line-through text-slate-400' : 'text-slate-950'
                }`}
              />
              <p className="text-xs leading-snug text-slate-600">{item.description}</p>

              {(item.sourceQuote || item.requirementId) && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {item.sourceQuote && (
                    <span className="font-mono-code text-[10px] text-slate-700 bg-[#fcfbf8] border border-slate-200 rounded px-1.5 py-0.5 break-words max-w-full">
                      &ldquo;{item.sourceQuote}&rdquo;
                    </span>
                  )}
                  {item.requirementId && (
                    <button
                      type="button"
                      onClick={() => onInspectRequirement(item.requirementId!)}
                      className="text-[11px] font-medium text-teal-800 hover:underline cursor-pointer"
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
    <div className="space-y-4 animate-reveal">
      {/* Compact Header & Sub-View Switcher */}
      <header className="border-b border-[#e5e1d8] pb-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-medium text-slate-950">
            Deliverables checklist
          </h1>
          <p className="text-xs text-slate-600">
            {confirmedItems.length} confirmed · {pendingItems.length} pending ·{' '}
            {optionalItems.length} optional {domain} items (checkable &amp; editable)
          </p>
        </div>

        <div className="inline-flex rounded border border-[#d9d4c9] bg-white p-0.5 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('BOARD')}
            className={`rounded-sm px-3 py-1 text-xs font-medium cursor-pointer ${
              viewMode === 'BOARD' ? 'bg-[#0a1628] text-white' : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            Actionable Board (3 columns)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('DOMAIN')}
            className={`rounded-sm px-3 py-1 text-xs font-medium cursor-pointer ${
              viewMode === 'DOMAIN' ? 'bg-[#0a1628] text-white' : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            {domain} Coverage ({domainChecklist.length})
          </button>
        </div>
      </header>

      {viewMode === 'BOARD' ? (
        /* Side-by-Side 3-Column Board Fits in 1 Viewport Instead of Stacking 3 Tall Tables */
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-0 border border-slate-200 bg-white divide-y xl:divide-y-0 xl:divide-x divide-slate-200 xl:h-[calc(100vh-17rem)] xl:min-h-[340px] xl:overflow-hidden">
          {/* Column 1: Confirmed Deliverables */}
          <section className="flex flex-col min-h-0 max-h-[340px] xl:max-h-none xl:h-full">
            <div className="px-4 py-2.5 bg-[#f3faf8] border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-700 shrink-0" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-teal-950">
                  1. Confirmed deliverables ({confirmedItems.length})
                </h2>
              </div>
              <span className="text-[10px] text-teal-800 font-medium">Verified scope only</span>
            </div>
            <div className="flex-1 overflow-y-auto brief-scroll">
              {renderColumnList(
                confirmedItems,
                'No deliverables verified as confirmed yet.',
                'border-l-teal-600'
              )}
            </div>
          </section>

          {/* Column 2: Pending Confirmations */}
          <section className="flex flex-col min-h-0 max-h-[340px] xl:max-h-none xl:h-full">
            <div className="px-4 py-2.5 bg-[#fffaf0] border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-950">
                  2. Pending confirmations ({pendingItems.length})
                </h2>
              </div>
              <span className="text-[10px] text-amber-900 font-medium">Unclear / missing</span>
            </div>
            <div className="flex-1 overflow-y-auto brief-scroll">
              {renderColumnList(
                pendingItems,
                'No open ambiguities or conflicts pending.',
                'border-l-amber-500'
              )}
            </div>
          </section>

          {/* Column 3: Optional Domain Recommendations */}
          <section className="flex flex-col min-h-0 max-h-[340px] xl:max-h-none xl:h-full">
            <div className="px-4 py-2.5 bg-[#fcfbf8] border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                  3. Optional {domain} recommendations ({optionalItems.length})
                </h2>
              </div>
              <span className="text-[10px] text-slate-500 font-medium">Not agreed scope</span>
            </div>
            <div className="flex-1 overflow-y-auto brief-scroll">
              {renderColumnList(
                optionalItems,
                `All standard ${domain} areas were covered.`,
                'border-l-slate-400'
              )}
            </div>
          </section>
        </div>
      ) : (
        /* Domain Coverage Tracker in Bounded Container */
        <section className="border border-slate-200 bg-white xl:max-h-[calc(100vh-17rem)] overflow-y-auto brief-scroll">
          <div className="px-4 py-2 bg-[#fcfbf8] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-10">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              {domain} domain coverage tracker ({domainChecklist.length})
            </h2>
            <span className="text-[11px] text-slate-500">
              Absent areas stay Missing / Recommended — never auto-confirmed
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
                  className="p-3 sm:px-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                >
                  <div className="lg:col-span-5">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full shrink-0 ${statusDot[item.status]}`} />
                      <h3 className="text-xs font-semibold text-slate-950">{item.area}</h3>
                    </div>
                    <p className="text-[11px] leading-snug text-slate-600 pl-4">{item.description}</p>
                  </div>

                  <div className="lg:col-span-3">
                    <select
                      id={`status-${item.id}`}
                      aria-label={`Status for ${item.area}`}
                      value={item.status}
                      onChange={(e) =>
                        onUpdateDomainItem(item.id, {
                          status: e.target.value as DomainChecklistItem['status'],
                          isRecommendedClarification:
                            e.target.value === 'MISSING_DECISION' ||
                            e.target.value === 'PARTIAL_OR_UNCLEAR',
                        })
                      }
                      className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-teal-700 focus:outline-none"
                    >
                      <option value="CONFIRMED_IN_REQUEST">Confirmed in request</option>
                      <option value="PARTIAL_OR_UNCLEAR">Partial / unclear</option>
                      <option value="MISSING_DECISION">Missing decision (recommended)</option>
                      <option value="NOT_APPLICABLE">Excluded / not applicable</option>
                    </select>
                  </div>

                  <div className="lg:col-span-4">
                    <input
                      id={`note-${item.id}`}
                      type="text"
                      aria-label={`Review note for ${item.area}`}
                      value={item.userNote}
                      onChange={(e) => onUpdateDomainItem(item.id, { userNote: e.target.value })}
                      placeholder="Add note or follow-up..."
                      className="w-full rounded border border-slate-200 bg-[#fcfbf8] px-2.5 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Compact Inline Add Custom Checklist Item */}
      <form
        onSubmit={handleAdd}
        className="border border-slate-200 bg-white px-3.5 py-2.5 flex flex-col sm:flex-row gap-2.5 items-center"
      >
        <select
          id="new-checklist-group"
          aria-label="Checklist section"
          value={newGroup}
          onChange={(e) => setNewGroup(e.target.value as DeliverableGroup)}
          className="w-full sm:w-44 shrink-0 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
        >
          <option value="PENDING_CONFIRMATION">Pending confirmation</option>
          <option value="OPTIONAL_RECOMMENDATION">Optional recommendation</option>
          <option value="CONFIRMED_DELIVERABLE">Confirmed deliverable</option>
        </select>

        <input
          id="new-checklist-area"
          type="text"
          aria-label="Item title"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add item title (e.g., Analytics tracking)..."
          className="w-full sm:flex-1 rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
        />

        <input
          id="new-checklist-desc"
          type="text"
          aria-label="Description"
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          placeholder="Note or clarification detail..."
          className="w-full sm:flex-1 rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
        />

        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1 rounded bg-[#0b1628] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#13233d] disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Add item
        </button>
      </form>
    </div>
  );
}
