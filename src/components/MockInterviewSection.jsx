import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Lightbulb, MessageSquareCode } from 'lucide-react';
import { cn } from '../utils/cn';

export default function MockInterviewSection({ questions = [] }) {
  const [expandedMap, setExpandedMap] = useState({});

  const toggleHint = (idx) => {
    setExpandedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="linear-panel p-6 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          <MessageSquareCode className="h-5 w-5 text-indigo-400" />
          Technical Mock Interview Hub
        </h2>
        <p className="text-sm text-slate-400">
          Company-specific technical prompts with expandable architectural hints.
        </p>
      </div>

      <div className="space-y-3">
        {questions.map((item, idx) => {
          const isOpen = Boolean(expandedMap[idx]);
          return (
            <div key={idx} className="linear-subpanel p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                    {item.company}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs bg-slate-900 text-slate-300 border border-slate-800">
                    {item.category}
                  </span>
                </div>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full text-[11px] font-mono border',
                    item.difficulty?.toLowerCase() === 'hard'
                      ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                      : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                  )}
                >
                  {item.difficulty}
                </span>
              </div>

              <p className="text-sm font-medium text-slate-100 leading-relaxed">{item.question}</p>

              <div>
                <button
                  type="button"
                  onClick={() => toggleHint(idx)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {isOpen ? 'Hide Conceptual Hint' : 'Reveal Conceptual Hint'}
                  {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>

                {isOpen && (
                  <div className="mt-2.5 rounded-lg bg-indigo-950/30 border border-indigo-500/20 p-3 text-xs text-slate-300 leading-relaxed">
                    {item.conceptual_hint}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
