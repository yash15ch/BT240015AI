import React, { useState } from 'react';
import { BookOpen, Code2, Cpu, ExternalLink, Network, Sparkles, Target } from 'lucide-react';
import { cn } from '../utils/cn';
import { getTopicSubLinks } from '../utils/resourceLinks';

const ROADMAP_TABS = [
  { id: 'dsa', label: 'DSA Must-Dos', key: 'dsa_must_dos', icon: Code2 },
  { id: 'cs', label: 'Core CS Subjects', key: 'core_cs_subjects', icon: Cpu },
  { id: 'sd', label: 'System Design Essentials', key: 'system_design_essentials', icon: Network },
];

const TAB_RESOURCES = {
  dsa: [
    { label: 'LeetCode Top Interview 150', url: 'https://leetcode.com/studyplan/top-interview-150/' },
    { label: 'NeetCode 150 Roadmap', url: 'https://neetcode.io/roadmap' },
    { label: 'Striver A2Z DSA Sheet', url: 'https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2/' },
  ],
  cs: [
    { label: 'GeeksforGeeks DBMS', url: 'https://www.geeksforgeeks.org/dbms/' },
    { label: 'GeeksforGeeks Operating Systems', url: 'https://www.geeksforgeeks.org/operating-systems/' },
    { label: 'MDN HTTP & Networking Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP' },
  ],
  sd: [
    { label: 'System Design Primer (GitHub)', url: 'https://github.com/donnemartin/system-design-primer' },
    { label: 'ByteByteGo Architecture Blog', url: 'https://blog.bytebytego.com/' },
    { label: 'Redis Caching & Rate Limiting Docs', url: 'https://redis.io/docs/latest/' },
  ],
};

export default function PlacementRoadmapSection({ roadmap, targetRole, onOpenTopicGuide }) {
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

            <div className="space-y-3 pt-3 border-t border-slate-800/80">
              {/* Sub-topic breakdown: every concept inside the topic gets Concept + LeetCode */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  <BookOpen className="h-3 w-3 text-emerald-400" />
                  Concepts &amp; LeetCode Topics
                </span>
                <div className="space-y-1.5">
                  {getTopicSubLinks(activeTab, topic.topic, topic.practice_targets).map((sub) => (
                    <div
                      key={sub.label}
                      className="flex items-center justify-between gap-2 rounded-md bg-slate-900/90 border border-slate-800 px-2.5 py-1.5"
                    >
                      <span className="text-[11px] font-medium text-slate-200 truncate">
                        {sub.label}
                      </span>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenTopicGuide?.({
                              topic: sub.label,
                              category: activeTab,
                              context: `Core concept for ${topic.topic}`,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                        >
                          <BookOpen className="h-2.5 w-2.5" />
                          Concept
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenTopicGuide?.({
                              topic: `${sub.label} LeetCode Problems & Patterns`,
                              category: 'dsa',
                              context: `High-yield problems for ${topic.topic}`,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-500/15 border border-indigo-500/35 text-indigo-200 hover:bg-indigo-500/25 transition-colors"
                        >
                          <Code2 className="h-2.5 w-2.5" />
                          Practice
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  <Target className="h-3 w-3 text-indigo-400" />
                  Practice Problems
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {topic.practice_targets.map((target, tIdx) => (
                    <button
                      key={tIdx}
                      type="button"
                      onClick={() =>
                        onOpenTopicGuide?.({
                          topic: target,
                          category: activeTab,
                          context: `Worked solution & approach for ${topic.topic}`,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded-md bg-slate-900 border border-slate-800 text-emerald-200 hover:border-emerald-500/60 hover:bg-emerald-500/15 transition-colors"
                    >
                      <span>{target}</span>
                      <Sparkles className="h-2.5 w-2.5 text-emerald-400 flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Direct Curated Study Resources Bar */}
      <div className="linear-subpanel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
          <BookOpen className="h-4 w-4 text-emerald-400 flex-shrink-0" />
          <span>Direct {currentTabConfig.label} Resources:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(TAB_RESOURCES[activeTab] || []).map((res) => (
            <a
              key={res.url}
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 border border-slate-700/80 text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300 transition-colors"
            >
              <span>{res.label}</span>
              <ExternalLink className="h-3 w-3 text-emerald-400" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
