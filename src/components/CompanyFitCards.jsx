import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { cn } from '../utils/cn';

function getScoreBadgeClasses(score) {
  if (score >= 75) {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  }
  if (score >= 55) {
    return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  }
  return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
}

export default function CompanyFitCards({ matches = [], onOpenTopicGuide }) {
  const [selectedIdx, setSelectedIdx] = useState(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Official Company Fit</h2>
          <p className="text-xs text-slate-400">
            Click any company below to view Why You Fit, Critical Gaps &amp; official apply links.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 self-start sm:self-center">
          <ShieldCheck className="h-3.5 w-3.5" />
          Verified Official Portals
        </span>
      </div>

      {/* Vertical Clickable Company Stack */}
      <div className="space-y-2.5">
        {matches.map((item, idx) => {
          const isOpen = selectedIdx === idx;
          return (
            <div
              key={`${item.company}-${idx}`}
              className={cn(
                'linear-panel overflow-hidden transition-all duration-150',
                isOpen
                  ? 'border-emerald-500/50 bg-slate-900/90'
                  : 'hover:border-emerald-500/40'
              )}
            >
              {/* Clickable Company Row Header */}
              <button
                type="button"
                onClick={() => setSelectedIdx(isOpen ? null : idx)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-900/80 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      'h-9 w-9 rounded-lg border flex items-center justify-center flex-shrink-0 transition-colors',
                      isOpen
                        ? 'bg-emerald-700/90 border-emerald-500/60 text-white'
                        : 'bg-emerald-950/60 border-emerald-900/70 text-emerald-300'
                    )}
                  >
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-100 truncate">{item.company}</h3>
                    <p className="text-[11px] text-slate-400 truncate">
                      {item.archetype} &bull; {item.industry}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-shrink-0">
                  <span
                    className={cn(
                      'px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold border whitespace-nowrap',
                      getScoreBadgeClasses(item.match_score)
                    )}
                  >
                    {item.match_score}% Match
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 text-slate-400 transition-transform duration-150',
                      isOpen && 'rotate-180 text-emerald-300'
                    )}
                  />
                </div>
              </button>

              {/* Expanded Details: Why You Fit, Critical Gaps & Actions */}
              {isOpen && (
                <div className="px-4 pb-4 pt-3 border-t border-slate-800/80 space-y-4 bg-slate-950/40">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="linear-subpanel p-3.5 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Why You Fit
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-300">
                        {item.why_you_fit.map((fit, fIdx) => (
                          <li key={fIdx} className="leading-relaxed">
                            &bull; {fit}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="linear-subpanel p-3.5 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Critical Gaps
                      </div>
                      <div className="space-y-1.5">
                        {item.critical_gaps.map((gap, gIdx) => (
                          <div key={gIdx} className="flex items-center justify-between gap-2 text-xs text-slate-300">
                            <span className="leading-relaxed">&bull; {gap}</span>
                            {onOpenTopicGuide && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenTopicGuide({
                                    topic: gap,
                                    category: 'missing_gap',
                                    context: `Close critical gap for ${item.company}`,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 flex-shrink-0"
                              >
                                <Sparkles className="h-2.5 w-2.5" />
                                Learn
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-[11px] font-mono text-slate-500 truncate max-w-full sm:max-w-xs">
                      {item.direct_apply_url}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {item.linkedin_alumni_url && (
                        <a
                          href={item.linkedin_alumni_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="linear-btn-secondary text-xs py-1.5 px-3"
                        >
                          <Users className="h-3.5 w-3.5 text-sky-400" />
                          Find Alumni
                        </a>
                      )}
                      <a
                        href={item.direct_apply_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/50 text-xs font-semibold text-white py-1.5 px-3.5 transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Apply on Official Portal
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
