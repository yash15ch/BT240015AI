import React from 'react';
import { Award, Bot, CheckCircle2, FileText, ShieldCheck, X } from 'lucide-react';
import { cn } from '../utils/cn';

export default function AssessmentReportModal({
  isOpen,
  onClose,
  activeScan,
  latestAptitude,
  latestInterview,
}) {
  if (!isOpen) return null;

  const atsScore = activeScan?.ats_score ?? null;
  const aptScore = latestAptitude?.score ?? null;
  const intScore = latestInterview?.overall_score ?? null;

  const availableScores = [atsScore, aptScore, intScore].filter((s) => s !== null);
  const compositeScore = availableScores.length
    ? Math.round(availableScores.reduce((a, b) => a + b, 0) / availableScores.length)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="linear-panel max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 border-indigo-500/30">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-indigo-400">
              <Award className="h-4 w-4" />
              CAREERCOPILOT 360° REPORT CARD
            </div>
            <h2 className="text-xl font-bold text-slate-100">
              Unified Placement &amp; Proctored Assessment Report
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            aria-label="Close report modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Composite Readiness Banner */}
        <div className="linear-subpanel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-indigo-950/20 border-indigo-500/30">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-wider text-indigo-300 font-semibold">
              Overall Placement Readiness
            </span>
            <p className="text-sm text-slate-300">
              {compositeScore >= 75
                ? 'Offer-Ready Candidate — strong resume alignment, aptitude accuracy, and technical communication.'
                : compositeScore >= 50
                  ? 'Competitive Candidate — complete remaining rounds and close targeted keyword gaps.'
                  : 'Foundational Stage — run all 3 evaluations (ATS, Aptitude, Video Mock) to benchmark readiness.'}
            </p>
          </div>
          <div className="text-left sm:text-right flex-shrink-0">
            <span className="text-3xl font-mono font-bold text-indigo-300">{compositeScore}%</span>
            <p className="text-[11px] text-slate-400">{availableScores.length}/3 Pillars Completed</p>
          </div>
        </div>

        {/* 3-Pillar Score Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. ATS Resume */}
          <div className="linear-subpanel p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-indigo-400" />
                ATS Resume Score
              </span>
              <span className="font-mono text-sm font-bold text-indigo-300">
                {atsScore !== null ? `${atsScore}%` : 'Pending'}
              </span>
            </div>
            {activeScan ? (
              <div className="text-xs text-slate-400 space-y-1">
                <p className="text-slate-300 truncate">{activeScan.filename}</p>
                <p>Role: {activeScan.target_role}</p>
                <p>
                  Skills: {activeScan.analysis.skill_matrix.detected_skills.length} matched /{' '}
                  {activeScan.analysis.skill_matrix.missing_gaps.length} gaps
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Upload a resume to unlock ATS metrics.</p>
            )}
          </div>

          {/* 2. Proctored Aptitude */}
          <div className="linear-subpanel p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Aptitude Round-1
              </span>
              <span className="font-mono text-sm font-bold text-emerald-300">
                {aptScore !== null ? `${aptScore}%` : 'Pending'}
              </span>
            </div>
            {latestAptitude ? (
              <div className="text-xs text-slate-400 space-y-1">
                <p className="text-slate-300">
                  {latestAptitude.correct_count}/{latestAptitude.total_questions} Correct
                </p>
                <p
                  className={cn(
                    latestAptitude.tab_violations === 0 ? 'text-emerald-400' : 'text-amber-300'
                  )}
                >
                  {latestAptitude.proctoring_status}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Complete the proctored test in /assessment.</p>
            )}
          </div>

          {/* 3. AI Video Mock Interview */}
          <div className="linear-subpanel p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Bot className="h-3.5 w-3.5 text-amber-400" />
                AI Video Interview
              </span>
              <span className="font-mono text-sm font-bold text-amber-300">
                {intScore !== null ? `${intScore}%` : 'Pending'}
              </span>
            </div>
            {latestInterview ? (
              <div className="text-xs text-slate-400 space-y-1">
                <p className="text-slate-300">
                  Communication: {latestInterview.communication_score}%
                </p>
                <p>
                  {latestInterview.ai_feedback?.length || 0} response(s) evaluated
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Answer prompts in /mock-interview.</p>
            )}
          </div>
        </div>

        {/* Section-by-Section Aptitude Detail */}
        {latestAptitude?.section_breakdown?.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Aptitude Section Breakdown
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {latestAptitude.section_breakdown.map((sec) => (
                <div key={sec.section} className="linear-subpanel p-3 flex items-center justify-between text-xs">
                  <span className="text-slate-300">{sec.section}</span>
                  <span className="font-mono font-semibold text-indigo-300">{sec.accuracy}%</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Latest Mock Interview Transcripts */}
        {latestInterview?.ai_feedback?.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Latest AI Interview Transcripts &amp; Feedback
            </h3>
            <div className="space-y-2">
              {latestInterview.ai_feedback.map((entry, idx) => (
                <div key={idx} className="linear-subpanel p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      {entry.question}
                    </span>
                    <span className="font-mono text-indigo-300 whitespace-nowrap">
                      {entry.overall_question_score}%
                    </span>
                  </div>
                  <p className="text-slate-400">{entry.feedback_summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-slate-800">
          <button type="button" onClick={onClose} className="linear-btn-primary text-xs">
            Close Report Card
          </button>
        </div>
      </div>
    </div>
  );
}
