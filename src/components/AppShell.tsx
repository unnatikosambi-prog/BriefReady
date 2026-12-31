'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import type { AnalysisResponse } from '@/lib/types';

export type WorkspaceTab = 'intake' | 'evidence' | 'brief' | 'questions' | 'checklist';

interface AppShellProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  analysis: AnalysisResponse | null;
  onResetToIntake: () => void;
  onReanalyze?: () => void;
  isAnalyzing: boolean;
  children: React.ReactNode;
}

const REVIEW_TABS: Array<{
  id: Exclude<WorkspaceTab, 'intake'>;
  label: string;
}> = [
  { id: 'evidence', label: 'Evidence review' },
  { id: 'brief', label: 'Project brief' },
  { id: 'questions', label: 'Client questions' },
  { id: 'checklist', label: 'Checklist' },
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
  function getTabMeta(id: Exclude<WorkspaceTab, 'intake'>): string | null {
    if (!analysis) return null;
    switch (id) {
      case 'evidence':
        return `${analysis.metrics.totalFindings}`;
      case 'brief':
        return '10';
      case 'questions':
        return `${analysis.questions.length}`;
      case 'checklist': {
        const openCount = analysis.domainChecklist.filter(
          (i) => i.status === 'MISSING_DECISION' || i.status === 'PARTIAL_OR_UNCLEAR'
        ).length;
        return `${openCount} open`;
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#faf8f4] text-slate-900">
      {/* Strong Midnight Navy Application Header */}
      <header className="no-print sticky top-0 z-30 bg-[#0a1628] text-slate-100 border-b border-slate-800">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <div className="flex h-15 items-center justify-between gap-4">
            {/* Brand + Context */}
            <div className="flex items-center gap-3 min-w-0">
              <Link href="/" className="flex items-center gap-2.5 group shrink-0">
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
                <span className="text-sm font-semibold tracking-tight text-white group-hover:text-teal-300 transition-colors">
                  BriefReady
                </span>
              </Link>

              <span className="hidden sm:inline text-slate-600">/</span>

              {analysis ? (
                <div className="hidden sm:flex items-center gap-2 min-w-0">
                  <span className="truncate max-w-[220px] text-xs font-medium text-slate-200">
                    {analysis.projectLabel}
                  </span>
                  <span className="hidden md:inline rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-300">
                    {analysis.domain}
                  </span>
                </div>
              ) : (
                <span className="hidden sm:inline text-xs font-medium text-slate-300">
                  Verification Workspace
                </span>
              )}
            </div>

            {/* Desktop Workspace View Tabs */}
            {analysis && (
              <nav
                aria-label="Workspace views"
                className="hidden lg:flex items-center gap-1 self-stretch"
              >
                {REVIEW_TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  const meta = getTabMeta(tab.id);
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onSelectTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 h-full text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-teal-400 text-white'
                          : 'border-transparent text-slate-300 hover:text-white'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {meta && (
                        <span
                          className={`font-mono-code text-[10px] ${
                            isActive ? 'text-teal-300' : 'text-slate-400'
                          }`}
                        >
                          {meta}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            )}

            {/* Right Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {analysis ? (
                <>
                  {onReanalyze && (
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={onReanalyze}
                      className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900/60 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className={`h-3.5 w-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                      <span className="hidden sm:inline">Re-analyse</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onResetToIntake}
                    className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      activeTab === 'intake'
                        ? 'bg-[#0f766e] text-white'
                        : 'border border-slate-700 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    Edit request
                  </button>
                </>
              ) : (
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Product overview
                </Link>
              )}
            </div>
          </div>

          {/* Mobile / Tablet View Navigation */}
          {analysis && (
            <nav
              aria-label="Mobile workspace navigation"
              className="flex lg:hidden items-center gap-1 overflow-x-auto border-t border-slate-800 py-1.5 -mx-1 px-1"
            >
              <button
                type="button"
                onClick={onResetToIntake}
                className={`shrink-0 rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  activeTab === 'intake'
                    ? 'bg-[#0f766e] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Request
              </button>
              {REVIEW_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const meta = getTabMeta(tab.id);
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onSelectTab(tab.id)}
                    className={`shrink-0 inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      isActive
                        ? 'bg-[#0f766e] text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {meta && <span className="font-mono-code text-[10px] opacity-80">({meta})</span>}
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </header>

      {/* Main Workspace Canvas */}
      <main className="flex-1 w-full mx-auto max-w-[1440px] px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
