import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Code2,
  Copy,
  ExternalLink,
  HelpCircle,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { fetchTopicStudyGuide } from '../services/api';

export default function TopicGuideModal({
  request,
  targetRole,
  activeScanId,
  onClose,
  onToast,
}) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const loadGuide = async () => {
    if (!request?.topic) return;
    setLoading(true);
    setError('');
    setData(null);
    try {
      const resp = await fetchTopicStudyGuide({
        topic: request.topic,
        category: request.category || 'skill',
        role: targetRole,
        context: request.context || null,
        scanId: activeScanId || null,
      });
      setData(resp);
    } catch (err) {
      setError(
        err?.response?.data?.detail || 'Could not generate API study guide right now. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (request?.topic) {
      loadGuide();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.topic, request?.category, request?.context, targetRole, activeScanId]);

  if (!request) return null;

  const handleCopyCode = async () => {
    if (!data?.code_or_example) return;
    try {
      await navigator.clipboard.writeText(data.code_or_example);
      setCopied(true);
      if (onToast) onToast('Code / example copied to clipboard');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      if (onToast) onToast('Clipboard blocked by browser.', true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="linear-panel w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden border-emerald-500/35"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-start justify-between gap-3 bg-slate-950/70">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
                <Sparkles className="h-3 w-3" />
                Live API Output
              </span>
              {data?.ai_mode && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-900 border border-slate-800 text-slate-400">
                  {data.ai_mode}
                </span>
              )}
            </div>
            <h2 className="text-base font-semibold text-slate-100 truncate">{request.topic}</h2>
            <p className="text-xs text-slate-400">
              Tailored for <span className="text-emerald-300 font-medium">{targetRole}</span>
              {request.context ? ` • ${request.context}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-colors"
            aria-label="Close topic modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-200">
                  Generating tailored guide via AI API...
                </p>
                <p className="text-xs text-slate-400">
                  Fetching concepts, code example, practice task &amp; interview Q&amp;A for {request.topic}
                </p>
              </div>
            </div>
          ) : error ? (
            <div className="linear-subpanel p-5 text-center space-y-3 border-rose-500/30">
              <AlertCircle className="h-6 w-6 text-rose-400 mx-auto" />
              <p className="text-xs text-rose-200">{error}</p>
              <button type="button" onClick={loadGuide} className="linear-btn-secondary text-xs py-1.5 px-3">
                <RefreshCw className="h-3.5 w-3.5" />
                Retry API Call
              </button>
            </div>
          ) : (
            data && (
              <>
                <div className="linear-subpanel p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <BookOpen className="h-3.5 w-3.5" />
                    Overview &amp; Placement Relevance
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{data.summary}</p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{data.why_it_matters}</p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Key Concepts to Master
                  </h3>
                  <ul className="space-y-1.5">
                    {data.key_concepts.map((concept, idx) => (
                      <li
                        key={idx}
                        className="linear-subpanel px-3 py-2 text-xs text-slate-200 flex items-start gap-2"
                      >
                        <span className="font-mono text-emerald-400 font-semibold">0{idx + 1}</span>
                        <span>{concept}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Code2 className="h-3.5 w-3.5 text-indigo-400" />
                      Code / Worked Example
                    </h3>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 text-[11px] text-emerald-300 hover:text-emerald-200"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="rounded-lg bg-slate-950 border border-slate-800 p-3.5 text-[11px] font-mono text-emerald-200 overflow-x-auto leading-relaxed">
                    {data.code_or_example}
                  </pre>
                </div>

                <div className="linear-subpanel p-3.5 space-y-1.5 border-emerald-500/30 bg-emerald-500/5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <Target className="h-3.5 w-3.5" />
                    30-Min Practice Output Task
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{data.practice_task}</p>
                </div>

                <div className="linear-subpanel p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <HelpCircle className="h-3.5 w-3.5" />
                    Sample Interview Question &amp; Ideal Answer
                  </div>
                  <p className="text-xs font-medium text-slate-100">
                    Q: {data.sample_interview_qa?.question}
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    A: {data.sample_interview_qa?.answer}
                  </p>
                </div>
              </>
            )
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800/80 bg-slate-950/70 flex flex-wrap items-center justify-between gap-2">
          {data?.official_doc_url ? (
            <a
              href={data.official_doc_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-indigo-300 hover:text-indigo-200"
            >
              Official Reference Docs <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <span className="text-[11px] text-slate-500">Generated live from CareerCoPilot API</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/50 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
