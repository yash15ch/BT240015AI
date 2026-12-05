import React from 'react';
import { AlertTriangle, Building2, CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-react';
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

export default function CompanyFitCards({ matches = [] }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Company Fit &amp; Privacy-First Official Direct Apply
          </h2>
          <p className="text-sm text-slate-400">
            Zero third-party job board redirects — every card links directly to verified company careers portals.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 self-start sm:self-center">
          <ShieldCheck className="h-3.5 w-3.5" />
          Verified Official Portals
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {matches.map((item) => (
          <div
            key={`${item.company}-${item.archetype}`}
            className="linear-panel p-5 flex flex-col justify-between gap-5 hover:border-slate-700 transition-colors"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-lg bg-slate-800/80 border border-slate-700/70 flex items-center justify-center text-indigo-400 flex-shrink-0">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-100">{item.company}</h3>
                    <p className="text-xs text-slate-400">
                      {item.archetype} &bull; {item.industry}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    'px-2.5 py-1 rounded-full text-xs font-mono font-semibold border whitespace-nowrap',
                    getScoreBadgeClasses(item.match_score)
                  )}
                >
                  {item.match_score}% Match
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="linear-subpanel p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Why You Fit
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {item.why_you_fit.map((fit, idx) => (
                      <li key={idx} className="leading-relaxed">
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
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {item.critical_gaps.map((gap, idx) => (
                      <li key={idx} className="leading-relaxed">
                        &bull; {gap}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
              <span className="text-[11px] font-mono text-slate-500 truncate">
                {item.direct_apply_url}
              </span>
              <a
                href={item.direct_apply_url}
                target="_blank"
                rel="noopener noreferrer"
                className="linear-btn-primary text-xs py-2 px-4 whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Apply on Official Portal
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
