'use client';

import React, { useState } from 'react';
import { Check, Copy, Mail, MessageSquare, RotateCcw } from 'lucide-react';
import { copyToClipboardWithFallback } from '@/lib/clipboard';
import type { ClientCommunicationDrafts } from '@/lib/types';

interface ClientCommunicationPanelProps {
  drafts: ClientCommunicationDrafts;
  onUpdateDrafts: (updates: Partial<ClientCommunicationDrafts>) => void;
  onResetDrafts: () => void;
  onBackToQuestions: () => void;
}

export function ClientCommunicationPanel({
  drafts,
  onUpdateDrafts,
  onResetDrafts,
  onBackToQuestions,
}: ClientCommunicationPanelProps) {
  const [activeOption, setActiveOption] = useState<'MESSAGE' | 'EMAIL'>('MESSAGE');
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);

  const handleCopy = async (content: string, key: string) => {
    const ok = await copyToClipboardWithFallback(content);
    if (ok) {
      setCopyFailed(false);
      setCopiedTarget(key);
      setTimeout(() => setCopiedTarget((curr) => (curr === key ? null : curr)), 2000);
    } else {
      setCopyFailed(true);
    }
  };

  const fullEmail = `Subject: ${drafts.emailSubject}\n\n${drafts.emailBody}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-reveal">
      {/* Header */}
      <header className="border-b border-[#e5e1d8] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <span className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-teal-800 font-semibold">
            Client Communication Assistant
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-slate-950">
            Ready to clarify things with your client?
          </h1>
          <p className="text-sm text-slate-600">
            Turn unanswered questions into professional client communications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackToQuestions}
            className="rounded border border-[#d9d4c9] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-[#f5f2eb] cursor-pointer"
          >
            Edit Individual Questions
          </button>
          <button
            type="button"
            onClick={onResetDrafts}
            className="inline-flex items-center gap-1.5 rounded border border-[#d9d4c9] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-[#f5f2eb] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Regenerate drafts
          </button>
        </div>
      </header>

      {/* Format Switcher & Trust Note */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded border border-[#d9d4c9] bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveOption('MESSAGE')}
            className={`inline-flex items-center gap-2 rounded-sm px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeOption === 'MESSAGE'
                ? 'bg-[#0a1628] text-white'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Option 1 — Message (WhatsApp / Chat)
          </button>
          <button
            type="button"
            onClick={() => setActiveOption('EMAIL')}
            className={`inline-flex items-center gap-2 rounded-sm px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeOption === 'EMAIL'
                ? 'bg-[#0a1628] text-white'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            Option 2 — Email
          </button>
        </div>

        <div className="text-xs text-slate-500">
          {copyFailed ? (
            <span className="text-rose-700 font-medium">
              Clipboard access blocked — select text to copy manually.
            </span>
          ) : (
            <span>Grounded only in open gaps &amp; verified scope. Nothing sends automatically.</span>
          )}
        </div>
      </div>

      {/* Option 1: Message View */}
      {activeOption === 'MESSAGE' && (
        <section
          aria-label="Option 1 Client Message Draft"
          className="border border-[#d9d4c9] bg-white divide-y divide-[#e5e1d8]"
        >
          <div className="px-5 py-3.5 bg-[#fcfbf8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-950">
                WhatsApp / Messaging Draft
              </h2>
              <p className="text-xs text-slate-500">
                Concise, polite format preserving exclusions and avoiding already answered topics.
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleCopy(drafts.messageText, 'MESSAGE')}
              className="inline-flex items-center gap-1.5 rounded bg-[#0f766e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0d655e] cursor-pointer"
            >
              {copiedTarget === 'MESSAGE' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedTarget === 'MESSAGE' ? 'Copied Message' : 'Copy Message'}
            </button>
          </div>

          <div className="p-5 sm:p-6">
            <label htmlFor="comm-message-editor" className="sr-only">
              Editable client message text
            </label>
            <textarea
              id="comm-message-editor"
              rows={13}
              value={drafts.messageText}
              onChange={(e) => onUpdateDrafts({ messageText: e.target.value })}
              className="w-full rounded-sm border border-[#d9d4c9] bg-[#fcfbf8] px-4 py-3 text-sm leading-relaxed text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
            />
          </div>
        </section>
      )}

      {/* Option 2: Email View */}
      {activeOption === 'EMAIL' && (
        <section
          aria-label="Option 2 Client Email Draft"
          className="border border-[#d9d4c9] bg-white divide-y divide-[#e5e1d8]"
        >
          <div className="px-5 py-3.5 bg-[#fcfbf8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-950">Professional Email Draft</h2>
              <p className="text-xs text-slate-500">
                Includes structured subject line, brief context, prioritised questions, and closing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(drafts.emailSubject, 'SUBJECT')}
                className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copiedTarget === 'SUBJECT' ? (
                  <Check className="h-3.5 w-3.5 text-teal-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedTarget === 'SUBJECT' ? 'Copied Subject' : 'Copy Subject'}
              </button>

              <button
                type="button"
                onClick={() => handleCopy(fullEmail, 'EMAIL')}
                className="inline-flex items-center gap-1.5 rounded bg-[#0f766e] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0d655e] cursor-pointer"
              >
                {copiedTarget === 'EMAIL' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedTarget === 'EMAIL' ? 'Copied Email' : 'Copy Email'}
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <div>
              <label
                htmlFor="comm-email-subject"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
              >
                Email subject line
              </label>
              <input
                id="comm-email-subject"
                type="text"
                value={drafts.emailSubject}
                onChange={(e) => onUpdateDrafts({ emailSubject: e.target.value })}
                className="w-full rounded-sm border border-[#d9d4c9] bg-[#fcfbf8] px-3.5 py-2 text-sm font-medium text-slate-950 focus:border-teal-700 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="comm-email-body"
                className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1"
              >
                Email body
              </label>
              <textarea
                id="comm-email-body"
                rows={15}
                value={drafts.emailBody}
                onChange={(e) => onUpdateDrafts({ emailBody: e.target.value })}
                className="w-full rounded-sm border border-[#d9d4c9] bg-[#fcfbf8] px-4 py-3 text-sm leading-relaxed text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
