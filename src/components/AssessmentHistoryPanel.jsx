import React, { useState } from 'react';
import {
  Bot,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '../utils/cn';

export default function AssessmentHistoryPanel({
  aptitudeHistory = [],
  interviewHistory = [],
  onNavigate,
}) {
  const [expandedSessionId, setExpandedSessionId] = useState(null);

  return (
    <div className="space-y-6">
      {/* Proctored Aptitude Test History */}
      <div className="linear-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-indigo-400" />
              Proctored Aptitude Test History
            </h3>
            <p className="text-xs text-slate-400">
              Section-wise accuracy and proctoring integrity across all Round-1 attempts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/assessment')}
            className="linear-btn-secondary text-xs py-1.5 px-3"
          >
            Take Aptitude Test
          </button>
        </div>

        {aptitudeHistory.length === 0 ? (
          <div className="linear-subpanel py-8 text-center text-xs text-slate-400">
            No aptitude assessments completed yet. Launch the 20-question Round-1 simulator to record your first scorecard.
          </div>
        ) : (
          <div className="space-y-3">
            {aptitudeHistory.map((item) => (
              <div key={item.id} className="linear-subpanel p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-100">{item.target_role}</span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border',
                          item.tab_violations === 0
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                        )}
                      >
                        {item.tab_violations === 0 ? (
                          <ShieldCheck className="h-3 w-3" />
                        ) : (
                          <ShieldAlert className="h-3 w-3" />
                        )}
                        {item.proctoring_status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {new Date(item.created_at).toLocaleString()} &bull; {item.correct_count}/
                      {item.total_questions} correct
                    </p>
                  </div>

                  <span
                    className={cn(
                      'px-2.5 py-1 rounded-full text-xs font-mono font-semibold border',
                      item.score >= 70
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : item.score >= 45
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    )}
                  >
                    {item.score}%
                  </span>
                </div>

                {item.section_breakdown?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {item.section_breakdown.map((sec) => (
                      <div
                        key={sec.section}
                        className="rounded-md bg-slate-900/90 border border-slate-800 px-3 py-2 flex items-center justify-between text-[11px]"
                      >
                        <span className="text-slate-300 truncate pr-2">{sec.section}</span>
                        <span className="font-mono text-indigo-300 font-semibold">{sec.accuracy}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI Video Mock Interview History */}
      <div className="linear-panel p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <Bot className="h-4 w-4 text-indigo-400" />
              AI Video Mock Interview Sessions
            </h3>
            <p className="text-xs text-slate-400">
              Review spoken transcripts, keyword coverage, and AI rubric feedback from past interviews.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/mock-interview')}
            className="linear-btn-secondary text-xs py-1.5 px-3"
          >
            Start Mock Interview
          </button>
        </div>

        {interviewHistory.length === 0 ? (
          <div className="linear-subpanel py-8 text-center text-xs text-slate-400">
            No mock interview sessions saved yet. Enter the AI Video Interview Room to practice 10 resume-tailored questions.
          </div>
        ) : (
          <div className="space-y-3">
            {interviewHistory.map((session) => {
              const isOpen = expandedSessionId === session.id;
              const feedbackList = session.ai_feedback || [];
              return (
                <div key={session.id} className="linear-subpanel p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-slate-100">{session.role}</span>
                        <span className="px-2 py-0.5 rounded text-[11px] bg-slate-900 border border-slate-800 text-slate-300 font-mono">
                          {feedbackList.length} answered
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {new Date(session.created_at).toLocaleString()} &bull; Clarity:{' '}
                        {session.communication_score}%
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                        {session.overall_score}% Overall
                      </span>
                      {feedbackList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedSessionId(isOpen ? null : session.id)}
                          className="linear-btn-secondary text-xs py-1 px-2.5"
                        >
                          {isOpen ? (
                            <>
                              Hide <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              Details <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {isOpen && feedbackList.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      {feedbackList.map((entry, idx) => (
                        <div
                          key={entry.question_id || idx}
                          className="rounded-lg bg-slate-900/80 border border-slate-800 p-3 space-y-1.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-indigo-300">
                              Q{idx + 1}: {entry.category || 'Technical'}
                            </span>
                            <span className="font-mono text-slate-300">
                              Tech {entry.technical_accuracy}% &bull; Clarity{' '}
                              {entry.communication_clarity}% &bull; KW {entry.keyword_match_pct}%
                            </span>
                          </div>
                          <p className="text-slate-200 font-medium">{entry.question}</p>
                          <p className="text-slate-400">
                            <span className="text-slate-300 font-medium">Transcript:</span>{' '}
                            {entry.transcript}
                          </p>
                          <p className="text-slate-400">{entry.feedback_summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
