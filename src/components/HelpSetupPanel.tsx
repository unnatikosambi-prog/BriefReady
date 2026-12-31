'use client';

import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, AlertTriangle, Copy, Check } from 'lucide-react';
import { copyToClipboardWithFallback } from '@/lib/clipboard';

interface HelpSetupPanelProps {
  aiConfigured: boolean | null;
  configuredModel: string;
  onRefreshHealth: () => void;
  onBackToWorkspace: () => void;
}

export function HelpSetupPanel({
  aiConfigured,
  configuredModel,
  onRefreshHealth,
  onBackToWorkspace,
}: HelpSetupPanelProps) {
  const [copied, setCopied] = useState(false);

  const envSnippet = `GEMINI_API_KEY=your_google_ai_studio_key\nGEMINI_MODEL=${configuredModel}`;

  const handleCopy = async () => {
    const ok = await copyToClipboardWithFallback(envSnippet);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-reveal">
      <div className="flex items-center justify-between border-b border-[#e5e1d8] pb-4">
        <div>
          <span className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-teal-800 font-medium">
            Environment &amp; Security Configuration
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-slate-950 mt-1">
            API &amp; Workspace Setup
          </h1>
        </div>
        <button
          type="button"
          onClick={onBackToWorkspace}
          className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to workspace
        </button>
      </div>

      {/* Live Server Readiness Status */}
      <section className="border-b border-[#e5e1d8] pb-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {aiConfigured ? (
              <CheckCircle2 className="h-5 w-5 text-teal-700 shrink-0" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0" />
            )}
            <div>
              <h2 className="text-sm font-semibold text-slate-950">
                {aiConfigured === null
                  ? 'Checking server status...'
                  : aiConfigured
                    ? 'Gemini API is configured on the server'
                    : 'GEMINI_API_KEY is not configured in server environment'}
              </h2>
              <p className="text-xs text-slate-600">
                Active extraction model: <span className="font-mono-code">{configuredModel}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefreshHealth}
            className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Re-check status
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-600">
          API credentials are read strictly on the server inside{' '}
          <code className="font-mono-code">/api/analyze</code>. BriefReady never embeds keys in
          browser bundles or substitutes fabricated AI output when credentials are missing.
        </p>
      </section>

      {/* Local & Production Setup Instructions */}
      <section className="space-y-4 text-sm text-slate-700">
        <h2 className="text-sm font-semibold text-slate-950">
          How to configure credentials securely
        </h2>

        <div className="space-y-2 text-xs leading-relaxed">
          <p>
            <strong>1. Local development:</strong> Create a gitignored{' '}
            <code className="font-mono-code bg-[#f5f2eb] px-1.5 py-0.5 rounded">.env.local</code>{' '}
            file in the project root (do not put real keys in{' '}
            <code className="font-mono-code">.env.example</code>, which is tracked by Git):
          </p>
          <div className="relative rounded border border-[#d9d4c9] bg-[#0a1628] text-slate-100 p-3.5 font-mono-code text-xs">
            <pre className="overflow-x-auto">{envSnippet}</pre>
            <button
              type="button"
              onClick={handleCopy}
              className="mt-2 inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-sans text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              {copied ? <Check className="h-3 w-3 text-teal-400" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy template'}
            </button>
          </div>
          <p className="text-slate-500">
            Restart <code className="font-mono-code">npm run dev</code> after saving{' '}
            <code className="font-mono-code">.env.local</code> so Next.js loads the variable.
          </p>
        </div>

        <div className="space-y-1 text-xs leading-relaxed pt-2 border-t border-[#e5e1d8]">
          <p>
            <strong>2. Production (Vercel):</strong> Open{' '}
            <strong>Project Settings → Environment Variables</strong>, add{' '}
            <code className="font-mono-code">GEMINI_API_KEY</code> and{' '}
            <code className="font-mono-code">GEMINI_MODEL={configuredModel}</code>, and redeploy.
          </p>
        </div>
      </section>
    </div>
  );
}
