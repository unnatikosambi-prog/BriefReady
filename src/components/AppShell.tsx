'use client';

import React from 'react';
import {
  FileCheck2,
  FileText,
  HelpCircle,
  ListChecks,
  RotateCcw,
  SplitSquareHorizontal,
} from 'lucide-react';
import type { AnalysisResponse } from '@/lib/types';

export type WorkspaceTab = 'intake' | 'evidence' | 'checklist' | 'questions' | 'brief';

interface AppShellProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  analysis: AnalysisResponse | null;
  onResetToIntake: () => void;
  onReanalyze?: () => void;
  isAnalyzing: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  requiresAnalysis: boolean;
}> = [
  {
    id: 'intake',
    label: 'Request Intake',
    shortLabel: 'Intake',
    icon: FileText,
    requiresAnalysis: false,
  },
  {
    id: 'evidence',
    label: 'Evidence Review',
    shortLabel: 'Evidence',
    icon: SplitSquareHorizontal,
    requiresAnalysis: true,
  },
  {
    id: 'checklist',
    label: 'Domain Checklist',
    shortLabel: 'Checklist',
    icon: ListChecks,
    requiresAnalysis: true,
  },
  {
    id: 'questions',
    label: 'Client Questions',
    shortLabel: 'Questions',
    icon: HelpCircle,
    requiresAnalysis: true,
  },
  {
    id: 'brief',
    label: 'Project Brief',
    shortLabel: 'Brief',
    icon: FileCheck2,
    requiresAnalysis: true,
  },
];

export function AppShell({
  activeTab,
  onSelectTab,
  analysis,
  onResetToIntake,
  onReanalyze,
  isAnalyzing,
  children,
}: AppShellProps) {
  function getBadgeCount(id: WorkspaceTab): number | null {
    if (!analysis) return null;
    switch (id) {
      case 'evidence':
        return analysis.metrics.totalFindings;
      case 'checklist':
        return analysis.domainChecklist.filter(
          (i) => i.status === 'MISSING_DECISION' || i.status === 'PARTIAL_OR_UNCLEAR'
        ).length;
      case 'questions':
        return analysis.questions.length;
      case 'brief':
        return analysis.brief.sections.length;
      default:
        return null;
    }
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-[#f7f8fa]">
      {/* Compact Midnight Navy Navigation Rail (Desktop) */}
      <aside className="no-print hidden lg:flex lg:w-60 lg:flex-col lg:justify-between bg-[#0b1628] text-slate-200 border-r border-slate-800 shrink-0">
        <div>
          {/* Product Identity */}
          <div className="px-5 py-5 border-b border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-teal-500/15 border border-teal-400/30 text-teal-400">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                  <path d="M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z" />
                  <path d="m9 14 2 2 4-4" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-bold tracking-tight text-white">BriefReady</div>
                <div className="text-[11px] text-slate-400">Scope Verification Layer</div>
              </div>
            </div>
          </div>

          {/* Navigation Steps */}
          <nav className="px-3 py-4 space-y-1" aria-label="Workspace navigation">
            <div className="px-2 pb-2 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              Workflow
            </div>
            {NAV_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const disabled = item.requiresAnalysis && !analysis;
              const isActive = activeTab === item.id;
              const count = getBadgeCount(item.id);

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center justify-between rounded-md px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#13233d] text-white border-l-2 border-teal-400'
                      : disabled
                        ? 'text-slate-600 cursor-not-allowed'
                        : 'text-slate-300 hover:bg-[#13233d]/60 hover:text-white cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="font-mono-code text-[10px] text-slate-500">0{idx + 1}</span>
                    <Icon className={`h-4 w-4 ${isActive ? 'text-teal-400' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </span>
                  {count !== null && (
                    <span
                      className={`font-mono-code rounded px-1.5 py-0.5 text-[10px] ${
                        isActive ? 'bg-teal-500/20 text-teal-300' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Analysis Summary inside Rail */}
          {analysis && (
            <div className="mx-3 mt-2 rounded-md border border-slate-800 bg-[#0f1d32] p-3">
              <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase mb-2">
                Verification Ledger
              </div>
              <dl className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-400">Confirmed</dt>
                  <dd className="font-mono-code font-semibold text-emerald-400">
                    {analysis.metrics.confirmedCount}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-400">Exclusions</dt>
                  <dd className="font-mono-code font-semibold text-slate-300">
                    {analysis.metrics.exclusionCount}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-400">Unclear</dt>
                  <dd className="font-mono-code font-semibold text-amber-400">
                    {analysis.metrics.unclearCount}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-400">Missing</dt>
                  <dd className="font-mono-code font-semibold text-rose-400">
                    {analysis.metrics.missingCount}
                  </dd>
                </div>
                {(analysis.metrics.contradictionCount > 0 ||
                  analysis.metrics.scopeTensionCount > 0) && (
                  <div className="flex items-center justify-between border-t border-slate-800 pt-1.5">
                    <dt className="text-rose-300">Conflicts / Tensions</dt>
                    <dd className="font-mono-code font-semibold text-rose-400">
                      {analysis.metrics.contradictionCount + analysis.metrics.scopeTensionCount}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>

        {/* Footer Integrity & Model Disclosure */}
        <div className="px-4 py-4 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-2">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-500">
              Guardrail Policy
            </span>
            <span>No silent assumptions. Human review holds final authority.</span>
          </div>
          {analysis && (
            <div className="pt-1 border-t border-slate-800/70">
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">
                Extraction Model
              </span>
              <span className="font-mono-code text-teal-300">{analysis.modelUsed}</span>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {/* Mobile Brand */}
              <div className="flex lg:hidden items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded bg-[#0b1628] text-teal-400">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                    <path d="m9 14 2 2 4-4" />
                  </svg>
                </div>
                <span className="text-sm font-bold text-slate-900">BriefReady</span>
              </div>

              <div className="hidden lg:block h-4 w-px bg-slate-200" />

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-sm sm:text-base font-semibold text-slate-900">
                    {analysis ? analysis.projectLabel : 'New Project Clarification'}
                  </h1>
                  {analysis && (
                    <span className="shrink-0 rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {analysis.domain}
                    </span>
                  )}
                </div>
                <p className="hidden sm:block text-xs text-slate-500">
                  {analysis
                    ? `Analysed ${new Date(analysis.analyzedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })} • Original wording preserved verbatim`
                    : 'Paste one informal client request to separate verified scope from ambiguity and missing decisions.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {analysis && onReanalyze && (
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={onReanalyze}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className={`h-3.5 w-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                  Re-analyse
                </button>
              )}
              {analysis && (
                <button
                  type="button"
                  onClick={onResetToIntake}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0b1628] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#13233d] cursor-pointer"
                >
                  Edit / New Request
                </button>
              )}
            </div>
          </div>

          {/* Mobile Tab Bar */}
          <nav
            className="mt-3 flex lg:hidden gap-1 overflow-x-auto pb-1"
            aria-label="Mobile workspace navigation"
          >
            {NAV_ITEMS.map((item) => {
              const disabled = item.requiresAnalysis && !analysis;
              const isActive = activeTab === item.id;
              const count = getBadgeCount(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectTab(item.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                    isActive
                      ? 'bg-[#0b1628] text-white'
                      : disabled
                        ? 'text-slate-400 bg-slate-100 cursor-not-allowed'
                        : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                  }`}
                >
                  <span>{item.shortLabel}</span>
                  {count !== null && (
                    <span className="font-mono-code text-[10px] opacity-80">({count})</span>
                  )}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Main Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
