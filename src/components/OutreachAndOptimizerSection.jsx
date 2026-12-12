import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Mail,
  PenLine,
  Sparkles,
  Users,
} from 'lucide-react';
import { cn } from '../utils/cn';

export default function OutreachAndOptimizerSection({
  emails = [],
  xyzOptimizations = [],
  onCopyToast,
}) {
  const [selectedEmailIdx, setSelectedEmailIdx] = useState(0);
  const [copiedId, setCopiedId] = useState(null);

  // Interactive XYZ bullet customization
  const [editingXyzIdx, setEditingXyzIdx] = useState(null);
  const [customXyzBullets, setCustomXyzBullets] = useState({});

  // Interactive Cold Email personalization
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [customBodies, setCustomBodies] = useState({});

  const activeEmail = emails[selectedEmailIdx] || emails[0];

  const personalizedBody = useMemo(() => {
    if (!activeEmail) return '';
    const base = customBodies[activeEmail.target_company] ?? activeEmail.body;
    const rec = recipientName.trim() || 'Hiring Manager';
    const snd = senderName.trim() || 'Candidate';
    return base
      .replace(/\[Hiring Manager \/ Alumni Name\]/gi, rec)
      .replace(/\[Your Name\]/gi, snd);
  }, [activeEmail, customBodies, recipientName, senderName]);

  const liveWordCount = useMemo(() => {
    const clean = personalizedBody.trim();
    return clean ? clean.split(/\s+/).length : 0;
  }, [personalizedBody]);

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

  const getBulletText = (idx, fallback) => customXyzBullets[idx] ?? fallback;

  return (
    <div className="space-y-6">
      {/* ATS Keyword Optimizer (Google XYZ Formula) */}
      <div className="linear-panel p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              ATS Keyword Optimizer (Google XYZ Formula)
            </h2>
            <p className="text-sm text-slate-400">
              Turns vague resume lines into recruiter-ready bullets. Edit your real numbers via{' '}
              <span className="text-indigo-300 font-medium">Customize</span>, then copy-paste into your resume.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
              <span className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-slate-300">
                <strong className="text-emerald-400">[X] Accomplished:</strong> Result / Goal
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-slate-300">
                <strong className="text-indigo-300">[Y] Measured by:</strong> Number / Metric
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-slate-300">
                <strong className="text-amber-300">[Z] By doing:</strong> Tech Stack / Action
              </span>
            </div>
          </div>

          {xyzOptimizations.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const allBullets = xyzOptimizations
                  .map((item, idx) => `• ${getBulletText(idx, item.rewritten_xyz)}`)
                  .join('\n');
                handleCopy(allBullets, 'xyz-all', 'All XYZ bullets');
              }}
              className="linear-btn-secondary text-xs py-2 px-3 self-start sm:self-center whitespace-nowrap"
            >
              {copiedId === 'xyz-all' ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-indigo-400" />
              )}
              {copiedId === 'xyz-all' ? 'Copied All' : 'Copy All Bullets'}
            </button>
          )}
        </div>

        <div className="space-y-3">
          {xyzOptimizations.map((item, idx) => {
            const copyKey = `xyz-${idx}`;
            const isCopied = copiedId === copyKey;
            const isEditing = editingXyzIdx === idx;
            const bulletValue = getBulletText(idx, item.rewritten_xyz);

            return (
              <div key={idx} className="linear-subpanel p-4 space-y-3">
                <div className="grid grid-cols-1 lg:grid-cols-11 gap-3 items-stretch">
                  <div className="lg:col-span-5 rounded-lg bg-rose-950/20 border border-rose-500/20 p-3 space-y-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                      Before (Weak Resume Line)
                    </span>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.original_line}</p>
                    <p className="text-[11px] text-rose-300/80">
                      <strong>Why it&apos;s weak:</strong> {item.weakness_reason}
                    </p>
                  </div>

                  <div className="hidden lg:flex lg:col-span-1 items-center justify-center text-slate-600">
                    <ArrowRight className="h-5 w-5" />
                  </div>

                  <div className="lg:col-span-5 rounded-lg bg-emerald-950/20 border border-emerald-500/25 p-3 space-y-2 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                          After (Strong XYZ Bullet — Paste in Resume)
                        </span>
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setEditingXyzIdx(isEditing ? null : idx)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-300 hover:text-indigo-200"
                          >
                            <PenLine className="h-3 w-3" />
                            {isEditing ? 'Done' : 'Customize'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(bulletValue, copyKey, 'XYZ bullet')}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300 hover:text-emerald-200"
                          >
                            {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            {isCopied ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </div>

                      {isEditing ? (
                        <textarea
                          rows={3}
                          value={bulletValue}
                          onChange={(e) =>
                            setCustomXyzBullets((prev) => ({ ...prev, [idx]: e.target.value }))
                          }
                          className="linear-input text-xs resize-y"
                        />
                      ) : (
                        <p className="text-xs text-slate-100 leading-relaxed font-medium">
                          {bulletValue}
                        </p>
                      )}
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
                Personalize names, find alumni on LinkedIn, and launch directly in Gmail or your email app.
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

          {/* Personalization Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-slate-400">
                Recipient / Alumni Name
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g., Ananya Verma"
                className="linear-input py-2 text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-slate-400">Your Name</label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="e.g., Rahul Pawar"
                className="linear-input py-2 text-xs"
              />
            </div>
          </div>

          <div className="linear-subpanel p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div className="space-y-0.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-500">Subject Line</span>
                <p className="text-sm font-medium text-slate-100">{activeEmail.subject}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-900 border border-slate-800 text-slate-300">
                {liveWordCount} words
              </span>
            </div>

            <textarea
              rows={7}
              value={personalizedBody}
              onChange={(e) =>
                setCustomBodies((prev) => ({
                  ...prev,
                  [activeEmail.target_company]: e.target.value,
                }))
              }
              className="linear-input font-sans text-sm text-slate-200 leading-relaxed resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <a
                href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(
                  `${activeEmail.target_company} software engineer`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="linear-btn-secondary text-xs py-1.5 px-3"
              >
                <Users className="h-3.5 w-3.5 text-indigo-400" />
                Find {activeEmail.target_company} Alumni
              </a>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(
                    activeEmail.subject
                  )}&body=${encodeURIComponent(personalizedBody)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="linear-btn-secondary text-xs py-1.5 px-3"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-emerald-400" />
                  Open in Gmail
                </a>
                <a
                  href={`mailto:?subject=${encodeURIComponent(
                    activeEmail.subject
                  )}&body=${encodeURIComponent(personalizedBody)}`}
                  className="linear-btn-secondary text-xs py-1.5 px-3"
                >
                  <Mail className="h-3.5 w-3.5 text-indigo-400" />
                  Email App
                </a>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `Subject: ${activeEmail.subject}\n\n${personalizedBody}`,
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
          </div>
        </div>
      )}
    </div>
  );
}
