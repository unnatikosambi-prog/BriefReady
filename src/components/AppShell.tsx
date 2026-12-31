'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  ChevronRight,
  Compass,
  FilePlus2,
  HelpCircle,
  Home,
  Menu,
  RotateCcw,
  Settings2,
  X,
} from 'lucide-react';
import type { AnalysisResponse } from '@/lib/types';

export type WorkspaceTab =
  | 'intake'
  | 'evidence'
  | 'brief'
  | 'questions'
  | 'checklist'
  | 'help';

export interface SessionHistoryItem {
  analysisId: string;
  projectLabel: string;
  domain: string;
  analyzedAt: string;
}

interface AppShellProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  analysis: AnalysisResponse | null;
  sessionHistory: SessionHistoryItem[];
  onSelectHistoryItem: (analysisId: string) => void;
  onNewAnalysis: () => void;
  onReanalyze?: () => void;
  isAnalyzing: boolean;
  aiConfigured: boolean | null;
  configuredModel: string;
  children: React.ReactNode;
}

export function AppShell({
  activeTab,
  onSelectTab,
  analysis,
  sessionHistory,
  onSelectHistoryItem,
  onNewAnalysis,
  onReanalyze,
  isAnalyzing,
  aiConfigured,
  configuredModel,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (fn: () => void) => {
    fn();
    setMobileMenuOpen(false);
  };

  // Connected 4-stage workflow indicator
  const workflowStage: 1 | 2 | 3 | 4 = isAnalyzing
    ? 2
    : !analysis || activeTab === 'intake'
      ? 1
      : activeTab === 'brief'
        ? 4
        : 3;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0a1628] text-slate-200 select-none">
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="px-4 h-14 flex items-center justify-between border-b border-slate-800/80">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex h-7 w-7 items-center justify-center rounded border border-teal-400/30 bg-teal-500/15 text-teal-300">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                <path d="M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v0a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z" />
                <path d="m9 14 2 2 4-4" />
              </svg>
            </span>
            <div>
              <div className="text-sm font-semibold tracking-tight text-white group-hover:text-teal-300 transition-colors">
                BriefReady
              </div>
              <div className="text-[10px] text-slate-400">Verification Workspace</div>
            </div>
          </Link>
        </div>

        {/* Primary Workspace Actions */}
        <div className="px-3 space-y-1">
          <button
            type="button"
            onClick={() => handleNavClick(onNewAnalysis)}
            className={`w-full flex items-center gap-2.5 rounded px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'intake' && !analysis
                ? 'bg-[#0f766e] text-white'
                : 'bg-[#122442] text-slate-100 hover:bg-[#183056]'
            }`}
          >
            <FilePlus2 className="h-3.5 w-3.5 text-teal-300 shrink-0" />
            <span>New Analysis</span>
          </button>

          {analysis && (
            <div className="pt-3 space-y-0.5">
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Active Review
              </div>
              {(
                [
                  { id: 'evidence', label: 'Evidence review', count: `${analysis.metrics.totalFindings}` },
                  { id: 'brief', label: 'Project brief', count: `${analysis.brief.sections.length}` },
                  { id: 'questions', label: 'Clarification questions', count: `${analysis.questions.length}` },
                  {
                    id: 'checklist',
                    label: 'Domain checklist',
                    count: `${
                      analysis.domainChecklist.filter(
                        (i) => i.status === 'MISSING_DECISION' || i.status === 'PARTIAL_OR_UNCLEAR'
                      ).length
                    } open`,
                  },
                ] as const
              ).map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(() => onSelectTab(item.id))}
                    className={`w-full flex items-center justify-between rounded px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#172b4d] text-white font-semibold border-l-2 border-teal-400'
                        : 'text-slate-300 hover:bg-[#11223d] hover:text-white'
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    <span className="font-mono-code text-[10px] text-slate-400">{item.count}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Session History (rendered ONLY when real analyses exist in this session) */}
          {sessionHistory.length > 0 && (
            <div className="pt-3 space-y-0.5">
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Recent Analyses (Session)
              </div>
              <div className="space-y-0.5 max-h-40 overflow-y-auto">
                {sessionHistory.map((item) => {
                  const isCurrent = analysis?.analysisId === item.analysisId;
                  return (
                    <button
                      key={item.analysisId}
                      type="button"
                      onClick={() => handleNavClick(() => onSelectHistoryItem(item.analysisId))}
                      className={`w-full rounded px-3 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#122442] text-teal-200 font-medium'
                          : 'text-slate-300 hover:bg-[#11223d] hover:text-white'
                      }`}
                    >
                      <div className="truncate">{item.projectLabel}</div>
                      <div className="text-[10px] text-slate-500 truncate">{item.domain}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Product Navigation */}
        <div className="px-3 pt-2 border-t border-slate-800/80 space-y-0.5">
          <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Resources
          </div>
          <Link
            href="/#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 rounded px-3 py-1.5 text-xs text-slate-300 hover:bg-[#11223d] hover:text-white transition-colors"
          >
            <Compass className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>How It Works</span>
          </Link>
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 rounded px-3 py-1.5 text-xs text-slate-300 hover:bg-[#11223d] hover:text-white transition-colors"
          >
            <Home className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span>Product Overview</span>
          </Link>
          <button
            type="button"
            onClick={() => handleNavClick(() => onSelectTab('help'))}
            className={`w-full flex items-center justify-between rounded px-3 py-1.5 text-xs transition-colors cursor-pointer ${
              activeTab === 'help'
                ? 'bg-[#172b4d] text-white font-semibold border-l-2 border-teal-400'
                : 'text-slate-300 hover:bg-[#11223d] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Settings2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span>Help / API Setup</span>
            </span>
            {aiConfigured !== null && (
              <span
                className={`h-2 w-2 rounded-full ${
                  aiConfigured ? 'bg-teal-400' : 'bg-amber-400'
                }`}
                title={aiConfigured ? 'Gemini API configured' : 'API key missing'}
              />
            )}
          </button>
        </div>
      </div>

      {/* Bottom Model & Status Disclosure */}
      <div className="px-4 py-3.5 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">AI Model</span>
          <span
            className={`text-[10px] font-medium ${
              aiConfigured ? 'text-teal-300' : 'text-amber-300'
            }`}
          >
            {aiConfigured === null ? 'Checking…' : aiConfigured ? 'Ready' : 'Key needed'}
          </span>
        </div>
        <div className="font-mono-code text-[11px] text-slate-200 truncate">
          {analysis?.modelUsed ?? configuredModel}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#faf8f4] text-slate-900">
      {/* Desktop Compact Vertical Sidebar */}
      <aside className="no-print hidden lg:block lg:w-56 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-slate-800">
        {sidebarContent}
      </aside>

      {/* Mobile Collapsible Navigation Bar & Drawer */}
      <header className="no-print lg:hidden sticky top-0 z-30 bg-[#0a1628] text-white border-b border-slate-800">
        <div className="px-4 h-13 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded border border-teal-400/30 bg-teal-500/15 text-teal-300">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                <path d="m9 14 2 2 4-4" />
              </svg>
            </span>
            <span className="text-sm font-semibold">BriefReady</span>
          </Link>

          <div className="flex items-center gap-2">
            {analysis && (
              <button
                type="button"
                onClick={onNewAnalysis}
                className="rounded border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                New
              </button>
            )}
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle workspace navigation"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded border border-slate-700 p-1.5 text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-800 max-h-[80vh] overflow-y-auto">
            {sidebarContent}
          </div>
        )}
      </header>

      {/* Main Workspace Canvas */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Connected Workflow Progress Strip */}
        <div className="no-print border-b border-[#e5e1d8] bg-white px-4 sm:px-6 py-2.5">
          <div className="mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Workflow progress" className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { step: 1, label: 'Request Intake', tab: 'intake' as WorkspaceTab, enabled: true },
                  {
                    step: 2,
                    label: 'Requirement Analysis',
                    tab: null,
                    enabled: false,
                  },
                  {
                    step: 3,
                    label: 'Evidence Review',
                    tab: 'evidence' as WorkspaceTab,
                    enabled: Boolean(analysis),
                  },
                  {
                    step: 4,
                    label: 'Project Brief',
                    tab: 'brief' as WorkspaceTab,
                    enabled: Boolean(analysis),
                  },
                ] as const
              ).map((s, idx) => {
                const isDone =
                  s.step < workflowStage ||
                  (s.step === 2 && Boolean(analysis) && !isAnalyzing);
                const isCurrent = s.step === workflowStage && activeTab !== 'help';

                return (
                  <React.Fragment key={s.step}>
                    {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />}
                    {s.tab && s.enabled ? (
                      <button
                        type="button"
                        onClick={() => onSelectTab(s.tab!)}
                        className={`inline-flex items-center gap-1.5 rounded px-2 py-1 transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#0a1628] text-white font-semibold'
                            : isDone
                              ? 'text-teal-900 font-medium hover:bg-[#f5f2eb]'
                              : 'text-slate-600 hover:bg-[#f5f2eb]'
                        }`}
                      >
                        <span className="font-mono-code text-[10px]">
                          {isDone && !isCurrent ? <Check className="h-3 w-3 inline text-teal-700" /> : `0${s.step}`}
                        </span>
                        <span>{s.label}</span>
                      </button>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded px-2 py-1 ${
                          isCurrent
                            ? 'bg-teal-50 text-teal-900 font-semibold border border-teal-200'
                            : isDone
                              ? 'text-teal-800 font-medium'
                              : 'text-slate-400'
                        }`}
                      >
                        <span className="font-mono-code text-[10px]">
                          {isDone ? <Check className="h-3 w-3 inline text-teal-700" /> : `0${s.step}`}
                        </span>
                        <span>{s.label}</span>
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>

            {/* Quick Context & Secondary Actions */}
            <div className="flex items-center gap-3 text-xs">
              {analysis && activeTab !== 'help' && (
                <>
                  <span className="hidden md:inline text-slate-500">
                    <strong className="font-medium text-slate-800">{analysis.projectLabel}</strong>
                    {' · '}
                    {analysis.domain}
                  </span>
                  {onReanalyze && (
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={onReanalyze}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950 disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className={`h-3 w-3 ${isAnalyzing ? 'animate-spin' : ''}`} />
                      Re-analyse
                    </button>
                  )}
                </>
              )}
              {activeTab !== 'help' && (
                <button
                  type="button"
                  onClick={() => onSelectTab('help')}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Setup</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Workspace Body */}
        <main className="flex-1 w-full mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>
    </div>
  );
}
