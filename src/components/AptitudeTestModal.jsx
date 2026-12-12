import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bookmark,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Maximize2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import useWebcam from '../hooks/useWebcam';
import { fetchAptitudeQuestions, submitAptitudeAssessment } from '../services/api';
import { cn } from '../utils/cn';
import WebcamProctorOverlay from './WebcamProctorOverlay';

const MAX_TAB_VIOLATIONS = 3;

function formatTimer(seconds) {
  const mins = Math.floor(Math.max(0, seconds) / 60);
  const secs = Math.max(0, seconds) % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function AptitudeTestModal({
  targetRole,
  onRoleChange,
  onToast,
  onCompleted,
  onOpenReportModal,
  latestResult,
}) {
  const { videoRef, cameraActive, isStarting, error: camError, startWebcam, stopWebcam } = useWebcam({
    withAudio: false,
  });

  const [phase, setPhase] = useState('preflight'); // preflight | active | submitted
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [questionSet, setQuestionSet] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(1200);
  const [tabViolations, setTabViolations] = useState(0);
  const [proctoringLogs, setProctoringLogs] = useState([]);
  const [fullscreenWarning, setFullscreenWarning] = useState(false);
  const [result, setResult] = useState(latestResult || null);

  const answersRef = useRef(answers);
  const tabViolationsRef = useRef(tabViolations);
  const logsRef = useRef(proctoringLogs);
  const questionSetRef = useRef(questionSet);
  const secondsLeftRef = useRef(secondsLeft);
  const submittedOnceRef = useRef(false);

  answersRef.current = answers;
  tabViolationsRef.current = tabViolations;
  logsRef.current = proctoringLogs;
  questionSetRef.current = questionSet;
  secondsLeftRef.current = secondsLeft;

  const finalizeSubmission = useCallback(
    async (reason = 'manual') => {
      if (submittedOnceRef.current || !questionSetRef.current) return;
      submittedOnceRef.current = true;
      setSubmitting(true);

      const qSet = questionSetRef.current;
      const elapsed = Math.max(1, (qSet.duration_seconds || 1200) - secondsLeftRef.current);
      const formattedAnswers = qSet.questions.map((q) => ({
        question_id: q.id,
        selected_index: answersRef.current[q.id] ?? null,
      }));

      try {
        const saved = await submitAptitudeAssessment({
          exam_id: qSet.exam_id || null,
          role: qSet.role,
          answers: formattedAnswers,
          tab_violations: tabViolationsRef.current,
          time_taken_seconds: elapsed,
          proctoring_logs: [
            ...logsRef.current,
            {
              event_type: 'submission',
              timestamp: new Date().toISOString(),
              details: `Assessment submitted (${reason})`,
            },
          ],
        });
        setResult(saved);
        setPhase('submitted');
        setFullscreenWarning(false);
        stopWebcam();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        if (onCompleted) onCompleted(saved);
        if (onToast) {
          onToast(
            reason === 'violation'
              ? 'Assessment auto-submitted after 3 tab-switch violations.'
              : reason === 'timeout'
                ? 'Time expired — assessment auto-submitted.'
                : '20-Question Assessment evaluated and saved!'
          );
        }
      } catch (err) {
        submittedOnceRef.current = false;
        const msg = err?.response?.data?.detail || 'Failed to submit assessment.';
        if (onToast) onToast(msg, true);
      } finally {
        setSubmitting(false);
      }
    },
    [onCompleted, onToast, stopWebcam]
  );

  const handleStartTest = async () => {
    setLoadingQuestions(true);
    submittedOnceRef.current = false;
    setFullscreenWarning(false);

    try {
      const stream = await startWebcam();
      if (!stream) {
        setLoadingQuestions(false);
        return;
      }

      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen().catch(() => {});
      }

      const data = await fetchAptitudeQuestions(targetRole || 'Python Backend Developer');
      setQuestionSet(data);
      setSecondsLeft(data.duration_seconds || 1200);
      setCurrentIdx(0);
      setAnswers({});
      setMarkedForReview({});
      setTabViolations(0);
      setProctoringLogs([
        {
          event_type: 'session_start',
          timestamp: new Date().toISOString(),
          details: `Started 20-question proctored assessment for ${data.role}`,
        },
      ]);
      setPhase('active');
    } catch (err) {
      stopWebcam();
      const msg = err?.response?.data?.detail || 'Unable to load assessment questions.';
      if (onToast) onToast(msg, true);
    } finally {
      setLoadingQuestions(false);
    }
  };

  // 20-minute countdown timer
  useEffect(() => {
    if (phase !== 'active') return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finalizeSubmission('timeout');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, finalizeSubmission]);

  // Anti-cheat listeners: visibilityState + fullscreen enforcement
  useEffect(() => {
    if (phase !== 'active') return undefined;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setTabViolations((prev) => {
          const next = prev + 1;
          setProctoringLogs((logs) => [
            ...logs,
            {
              event_type: 'tab_switch',
              timestamp: new Date().toISOString(),
              details: `Warning: Tab switch detected! [${next}/${MAX_TAB_VIOLATIONS}]`,
            },
          ]);
          if (onToast) {
            onToast(`Warning: Tab switch detected! [${next}/${MAX_TAB_VIOLATIONS}]`, true);
          }
          if (next >= MAX_TAB_VIOLATIONS) {
            setTimeout(() => finalizeSubmission('violation'), 400);
          }
          return next;
        });
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setFullscreenWarning(true);
        setProctoringLogs((logs) => [
          ...logs,
          {
            event_type: 'fullscreen_exit',
            timestamp: new Date().toISOString(),
            details: 'Candidate exited fullscreen mode during active test',
          },
        ]);
        if (onToast) {
          onToast('Proctoring Warning: Fullscreen exited! Re-enter fullscreen immediately.', true);
        }
      } else {
        setFullscreenWarning(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [phase, onToast, finalizeSubmission]);

  const sections = useMemo(() => {
    if (!questionSet?.questions) return [];
    return Array.from(new Set(questionSet.questions.map((q) => q.section)));
  }, [questionSet]);

  const activeQuestion = questionSet?.questions?.[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const reviewCount = Object.values(markedForReview).filter(Boolean).length;
  const totalQuestions = questionSet?.questions?.length || 0;
  const timeProgress = questionSet?.duration_seconds
    ? Math.round((secondsLeft / questionSet.duration_seconds) * 100)
    : 100;

  if (phase === 'preflight') {
    return (
      <div className="linear-panel p-6 sm:p-8 max-w-3xl mx-auto space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-medium">
            <ShieldCheck className="h-3.5 w-3.5" />
            Proctored Round-1 Placement Exam Simulator
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-100">
            20-Question Online Aptitude &amp; Technical Assessment
          </h2>
          <p className="text-sm text-slate-400">
            4 core placement sections (Quantitative, Logical Reasoning, Verbal Comprehension, Core CS) under WebRTC camera proctoring.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="linear-subpanel p-3 space-y-1">
            <span className="text-[11px] font-mono text-indigo-400">20 MCQS</span>
            <p className="text-xs font-semibold text-slate-100">20-Min Timer</p>
            <p className="text-[11px] text-slate-400">4 sections &times; 5 questions</p>
          </div>
          <div className="linear-subpanel p-3 space-y-1">
            <span className="text-[11px] font-mono text-emerald-400">WEBRTC PIP</span>
            <p className="text-xs font-semibold text-slate-100">Live Webcam</p>
            <p className="text-[11px] text-slate-400">Floating proctor feed</p>
          </div>
          <div className="linear-subpanel p-3 space-y-1">
            <span className="text-[11px] font-mono text-amber-400">TAB LOCK</span>
            <p className="text-xs font-semibold text-slate-100">3-Strike Auto-Submit</p>
            <p className="text-[11px] text-slate-400">Monitors tab switches</p>
          </div>
          <div className="linear-subpanel p-3 space-y-1">
            <span className="text-[11px] font-mono text-purple-400">PALETTE</span>
            <p className="text-xs font-semibold text-slate-100">Mark for Review</p>
            <p className="text-[11px] text-slate-400">Full exam navigation</p>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-300">
            Core Domain Track
          </label>
          <div className="flex flex-wrap gap-2">
            {['Python Backend Developer', 'Full Stack Engineer', 'Data Scientist'].map((roleOpt) => (
              <button
                key={roleOpt}
                type="button"
                onClick={() => onRoleChange && onRoleChange(roleOpt)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                  targetRole === roleOpt
                    ? 'bg-indigo-600/25 border-indigo-500/60 text-indigo-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                )}
              >
                {roleOpt}
              </button>
            ))}
          </div>
        </div>

        {camError && (
          <div className="flex items-start gap-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-300">
            <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>{camError}</span>
          </div>
        )}

        <div className="rounded-lg bg-slate-950/90 border border-slate-800 p-4 space-y-1.5 text-xs text-slate-400">
          <p className="font-semibold text-slate-100 flex items-center gap-1.5">
            <Maximize2 className="h-3.5 w-3.5 text-indigo-400" />
            Strict Fullscreen &amp; Anti-Cheat Agreement
          </p>
          <p>
            Starting the exam activates your WebRTC camera and switches your browser to fullscreen. Reaching 3 tab switches or timer expiry triggers automatic submission.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {result && (
            <button
              type="button"
              onClick={() => setPhase('submitted')}
              className="linear-btn-secondary text-xs"
            >
              View Last Scorecard ({result.score}%)
            </button>
          )}
          <button
            type="button"
            disabled={loadingQuestions || isStarting}
            onClick={handleStartTest}
            className="linear-btn-primary ml-auto py-3 px-5"
          >
            {loadingQuestions || isStarting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Initializing Proctor &amp; 20 MCQs...
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                Enable Camera, Enter Fullscreen &amp; Start Exam
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'submitted' && result) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="linear-panel p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-400" />
                <h2 className="text-xl font-bold text-slate-100">
                  Round-1 Section-Wise Score Analytics
                </h2>
              </div>
              <p className="text-xs text-slate-400">
                Track: {result.target_role} &bull; Completed {new Date(result.created_at).toLocaleString()}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-3xl font-mono font-bold text-indigo-300">{result.score}%</p>
              <p className="text-xs text-slate-400">
                {result.correct_count}/{result.total_questions} Correct
              </p>
            </div>
          </div>

          <div
            className={cn(
              'rounded-lg border p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs',
              result.tab_violations === 0
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
            )}
          >
            <span className="flex items-center gap-2 font-medium">
              {result.tab_violations === 0 ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-400" />
              )}
              Proctoring Integrity: {result.proctoring_status}
            </span>
            <span className="font-mono">
              Tab Switch Violations: {result.tab_violations}/{MAX_TAB_VIOLATIONS}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {result.section_breakdown.map((sec) => (
              <div key={sec.section} className="linear-subpanel p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">{sec.section}</span>
                  <span className="text-xs font-mono text-indigo-300">{sec.accuracy}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all',
                      sec.accuracy >= 70
                        ? 'bg-emerald-500'
                        : sec.accuracy >= 45
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                    )}
                    style={{ width: `${sec.accuracy}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  {sec.correct} of {sec.total} questions accurate
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPhase('preflight')}
              className="linear-btn-secondary text-xs"
            >
              Retake Assessment
            </button>
            {onOpenReportModal && (
              <button type="button" onClick={onOpenReportModal} className="linear-btn-primary text-xs">
                Open 360° Placement Report Card
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-12">
      <WebcamProctorOverlay
        videoRef={videoRef}
        cameraActive={cameraActive}
        error={camError}
        tabSwitches={tabViolations}
        maxViolations={MAX_TAB_VIOLATIONS}
        floating
      />

      {fullscreenWarning && (
        <div className="rounded-xl bg-amber-950/70 border border-amber-500/40 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-200 pr-0 sm:pr-64">
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Fullscreen mode exited! Return to fullscreen to stay compliant with proctoring rules.
          </span>
          <button
            type="button"
            onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
            className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-100 font-semibold"
          >
            Re-enter Fullscreen
          </button>
        </div>
      )}

      {/* Timer & Progress Bar */}
      <div className="linear-panel p-4 space-y-3 pr-0 sm:pr-64">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-400">
                {questionSet?.company_style}
              </span>
              {questionSet?.ai_mode && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-900 border border-slate-800 text-slate-300">
                  engine: {questionSet.ai_mode}
                </span>
              )}
            </div>
            <h2 className="text-sm sm:text-base font-semibold text-slate-100">
              {questionSet?.role} — Round 1 Exam
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-sm font-semibold',
                secondsLeft <= 120
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 animate-pulse'
                  : 'bg-slate-950 border-slate-800 text-slate-100'
              )}
            >
              <Clock className="h-4 w-4 text-indigo-400" />
              {formatTimer(secondsLeft)}
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => finalizeSubmission('manual')}
              className="linear-btn-primary text-xs py-2 px-4"
            >
              {submitting ? 'Submitting...' : `Submit Exam (${answeredCount}/${totalQuestions})`}
            </button>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
          <div
            className={cn(
              'h-full transition-all duration-500',
              secondsLeft <= 120 ? 'bg-rose-500' : 'bg-indigo-500'
            )}
            style={{ width: `${timeProgress}%` }}
          />
        </div>
      </div>

      {/* Question Card + 4-Section Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 linear-panel p-6 space-y-5">
          {activeQuestion && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
                    {activeQuestion.section}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-slate-900 border border-slate-800 text-slate-400">
                    {activeQuestion.difficulty}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setMarkedForReview((prev) => ({
                        ...prev,
                        [activeQuestion.id]: !prev[activeQuestion.id],
                      }))
                    }
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors',
                      markedForReview[activeQuestion.id]
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    )}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {markedForReview[activeQuestion.id] ? 'Marked for Review' : 'Mark for Review'}
                  </button>
                  <span className="text-xs font-mono text-slate-400">
                    Q {currentIdx + 1}/{totalQuestions}
                  </span>
                </div>
              </div>

              <p className="text-base font-medium text-slate-100 leading-relaxed">
                {activeQuestion.prompt}
              </p>

              <div className="space-y-2.5">
                {activeQuestion.options.map((opt, optIdx) => {
                  const isSelected = answers[activeQuestion.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [activeQuestion.id]: optIdx,
                        }))
                      }
                      className={cn(
                        'w-full text-left p-3.5 rounded-lg border text-sm transition-all flex items-start gap-3',
                        isSelected
                          ? 'bg-indigo-600/20 border-indigo-500 text-slate-100'
                          : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900'
                      )}
                    >
                      <span
                        className={cn(
                          'h-5 w-5 rounded-full border flex items-center justify-center text-xs font-mono flex-shrink-0 mt-0.5',
                          isSelected
                            ? 'bg-indigo-500 border-indigo-400 text-white'
                            : 'border-slate-700 text-slate-400'
                        )}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="linear-btn-secondary text-xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={currentIdx >= totalQuestions - 1}
                  onClick={() => setCurrentIdx((i) => Math.min(totalQuestions - 1, i + 1))}
                  className="linear-btn-primary text-xs"
                >
                  Next Question
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* 4-Section Interactive Palette */}
        <div className="lg:col-span-4 linear-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">Question Palette</h3>
            <span className="text-[11px] font-mono text-amber-300">{reviewCount} marked</span>
          </div>

          <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
            {sections.map((secName) => {
              const secQuestions = questionSet.questions
                .map((q, globalIdx) => ({ ...q, globalIdx }))
                .filter((q) => q.section === secName);

              return (
                <div key={secName} className="space-y-2">
                  <span className="text-[11px] font-medium text-slate-400 block">{secName}</span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {secQuestions.map((q) => {
                      const isAnswered = answers[q.id] !== undefined;
                      const isMarked = Boolean(markedForReview[q.id]);
                      const isCurrent = q.globalIdx === currentIdx;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIdx(q.globalIdx)}
                          className={cn(
                            'h-8 rounded-lg text-xs font-mono font-semibold border transition-all',
                            isCurrent
                              ? 'bg-indigo-600 border-indigo-400 text-white'
                              : isMarked
                                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                                : isAnswered
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                          )}
                        >
                          {q.globalIdx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-800 grid grid-cols-2 gap-2 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-emerald-500/40 border border-emerald-500" />
              Answered
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-amber-500/40 border border-amber-500" />
              Mark for Review
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-indigo-600" />
              Current
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-slate-900 border border-slate-700" />
              Unanswered
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
