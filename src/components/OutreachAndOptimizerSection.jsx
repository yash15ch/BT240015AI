import React, { useState } from 'react';
import { Copy, Check, Mail, Sparkles, ArrowRight } from 'lucide-react';
import { cn } from '../utils/cn';

export default function OutreachAndOptimizerSection({
  emails = [],
  xyzOptimizations = [],
  onCopyToast,
}) {
  const [selectedEmailIdx, setSelectedEmailIdx] = useState(0);
  const [copiedId, setCopiedId] = useState(null);

  const activeEmail = emails[selectedEmailIdx] || emails[0];

  const handleCopy = async (text, key, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      if (onCopyToast) {
        onCopyToast(`${label} copied to clipboard`);
      }
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      if (onCopyToast) {
        onCopyToast('Clipboard permission denied by browser', true);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* ATS Keyword Optimizer (Google XYZ Formula) */}
      <div className="linear-panel p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              ATS Keyword Optimizer (Google XYZ Formula)
            </h2>
            <p className="text-sm text-slate-400">
              Rewrites weak lines into high-impact bullets:{' '}
              <span className="italic text-slate-300">
                &ldquo;Accomplished [X] as measured by [Y], by doing [Z]&rdquo;
              </span>
              .
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {xyzOptimizations.map((item, idx) => {
            const copyKey = `xyz-${idx}`;
            const isCopied = copiedId === copyKey;
            return (
              <div key={idx} className="linear-subpanel p-4 space-y-3">
                <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-stretch">
                  <div className="lg:col-span-5 rounded-lg bg-rose-950/20 border border-rose-500/20 p-3 space-y-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                      Detected Weak Line
                    </span>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.original_line}</p>
                    <p className="text-[11px] text-rose-300/80">{item.weakness_reason}</p>
                  </div>

                  <div className="hidden lg:flex lg:col-span-1 items-center justify-center text-slate-600">
                    <ArrowRight className="h-5 w-5" />
                  </div>

                  <div className="lg:col-span-5 rounded-lg bg-emerald-950/20 border border-emerald-500/25 p-3 space-y-2 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                          Google XYZ Rewrite
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.rewritten_xyz, copyKey, 'XYZ bullet')}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 hover:text-emerald-200"
                        >
                          {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {isCopied ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <p className="text-xs text-slate-100 leading-relaxed font-medium">
                        {item.rewritten_xyz}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {item.impact_tags.map((tag, tIdx) => (
                        <span
                          key={tIdx}
                          className="px-2 py-0.5 text-[10px] rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Cold Outreach & Referral Email Generator */}
      {activeEmail && (
        <div className="linear-panel p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
                <Mail className="h-5 w-5 text-indigo-400" />
                AI Cold Outreach &amp; Referral Email Generator
              </h2>
              <p className="text-sm text-slate-400">
                Targeted ~120-word pitch tailored to your detected projects and target company.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {emails.map((email, idx) => (
                <button
                  key={email.target_company}
                  type="button"
                  onClick={() => setSelectedEmailIdx(idx)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                    idx === selectedEmailIdx
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                  )}
                >
                  {email.target_company}
                </button>
              ))}
            </div>
          </div>

          <div className="linear-subpanel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="space-y-0.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500">Subject Line</span>
                <p className="text-sm font-medium text-slate-100">{activeEmail.subject}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300">
                  {activeEmail.word_count} words
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `Subject: ${activeEmail.subject}\n\n${activeEmail.body}`,
                      `email-${activeEmail.target_company}`,
                      `${activeEmail.target_company} outreach email`
                    )
                  }
                  className="linear-btn-primary text-xs py-1.5 px-3"
                >
                  {copiedId === `email-${activeEmail.target_company}` ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy to Clipboard
                    </>
                  )}
                </button>
              </div>
            </div>

            <pre className="whitespace-pre-wrap font-sans text-sm text-slate-300 leading-relaxed">
              {activeEmail.body}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
