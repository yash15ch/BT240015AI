import React from 'react';
import { cn } from '../utils/cn';

export default function AtsScoreGauge({ score = 0, summary = '', aiMode = '' }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const palette =
    clamped >= 78
      ? {
          stroke: '#10b981',
          text: 'text-emerald-400',
          badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
          label: 'Strong Match',
        }
      : clamped >= 55
        ? {
            stroke: '#f59e0b',
            text: 'text-amber-400',
            badge: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
            label: 'Competitive Gap',
          }
        : {
            stroke: '#f43f5e',
            text: 'text-rose-400',
            badge: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
            label: 'Needs Optimization',
          };

  return (
    <div className="linear-panel p-6 flex flex-col sm:flex-row items-center gap-6">
      <div className="relative flex-shrink-0 w-36 h-36 flex items-center justify-center">
        <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140" aria-label={`ATS score ${clamped}%`}>
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="transparent"
            stroke="rgba(30, 41, 59, 0.9)"
            strokeWidth="10"
          />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="transparent"
            stroke={palette.stroke}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn('font-mono text-3xl font-bold tracking-tight', palette.text)}>
            {clamped}%
          </span>
          <span className="text-[11px] uppercase tracking-wider text-slate-400">ATS Score</span>
        </div>
      </div>

      <div className="flex-1 text-center sm:text-left space-y-2.5">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span className={cn('px-2.5 py-0.5 text-xs font-medium rounded-full border', palette.badge)}>
            {palette.label}
          </span>
          {aiMode && (
            <span className="px-2.5 py-0.5 text-xs font-mono rounded-full bg-slate-800/80 text-slate-300 border border-slate-700/70">
              engine: {aiMode}
            </span>
          )}
        </div>
        <h3 className="text-base font-semibold text-slate-100">ATS Readiness Verdict</h3>
        <p className="text-sm text-slate-400 leading-relaxed">{summary}</p>
      </div>
    </div>
  );
}
