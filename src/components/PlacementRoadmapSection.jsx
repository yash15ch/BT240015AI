import React, { useState } from 'react';
import { Code2, Cpu, Network, Target } from 'lucide-react';
import { cn } from '../utils/cn';

const ROADMAP_TABS = [
  { id: 'dsa', label: 'DSA Must-Dos', key: 'dsa_must_dos', icon: Code2 },
  { id: 'cs', label: 'Core CS Subjects', key: 'core_cs_subjects', icon: Cpu },
  { id: 'sd', label: 'System Design Essentials', key: 'system_design_essentials', icon: Network },
];

export default function PlacementRoadmapSection({ roadmap, targetRole }) {
  const [activeTab, setActiveTab] = useState('dsa');
  const currentTabConfig = ROADMAP_TABS.find((t) => t.id === activeTab) || ROADMAP_TABS[0];
  const topics = roadmap?.[currentTabConfig.key] || [];

  return (
    <div className="linear-panel p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Domain-Specific Placement Mastery Roadmap
          </h2>
          <p className="text-sm text-slate-400">
            High-yield interview syllabus calibrated for{' '}
            <span className="text-indigo-300 font-medium">{targetRole}</span>.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 rounded-lg bg-slate-950/90 border border-slate-800">
          {ROADMAP_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all',
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topics.map((topic, idx) => (
          <div key={`${topic.topic}-${idx}`} className="linear-subpanel p-4 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-500">0{idx + 1}</span>
                <span
                  className={cn(
                    'px-2 py-0.5 text-[11px] font-medium rounded-full border',
                    topic.priority?.toLowerCase() === 'high'
                      ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                      : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
                  )}
                >
                  {topic.priority} Priority
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-100">{topic.topic}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{topic.details}</p>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-slate-800/80">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                <Target className="h-3 w-3 text-indigo-400" />
                Practice Targets
              </div>
              <div className="flex flex-wrap gap-1.5">
                {topic.practice_targets.map((target, tIdx) => (
                  <span
                    key={tIdx}
                    className="px-2 py-0.5 text-[11px] rounded bg-slate-900 border border-slate-800 text-slate-300"
                  >
                    {target}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
