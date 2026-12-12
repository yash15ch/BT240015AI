import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Loader2,
  MessageSquareCode,
  PenLine,
  Send,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import useSpeech from '../hooks/useSpeech';
import { evaluateInterviewAnswer } from '../services/api';
import { cn } from '../utils/cn';

export default function MockInterviewSection({
  questions = [],
  targetRole = 'Python Backend Developer',
  onLaunchVideoInterview,
  onToast,
  onEvaluated,
}) {
  const { ttsSupported, isSpeaking, speak, stopSpeaking } = useSpeech();

  const [expandedHints, setExpandedHints] = useState({});
  const [practiceOpen, setPracticeOpen] = useState({});
  const [draftAnswers, setDraftAnswers] = useState({});
  const [evaluatingIdx, setEvaluatingIdx] = useState(null);
  const [evaluations, setEvaluations] = useState({});
  const [sessionId, setSessionId] = useState(null);

  const toggleHint = (idx) => {
    setExpandedHints((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const togglePractice = (idx) => {
    setPracticeOpen((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleEvaluate = async (item, idx) => {
    const answerText = (draftAnswers[idx] || '').trim();
    if (answerText.length < 5) {
      if (onToast) onToast('Please write a short answer before submitting for AI feedback.', true);
      return;
    }

    setEvaluatingIdx(idx);
    try {
      const keywords = item.conceptual_hint
        ? item.conceptual_hint
            .replace(/[^a-zA-Z0-9\s-]/g, ' ')
            .split(/\s+/)
            .filter((w) => w.length >= 5)
            .slice(0, 6)
        : [];

      const result = await evaluateInterviewAnswer({
        role: targetRole,
        question_id: `quick-prep-${idx + 1}`,
        category: `${item.company} • ${item.category}`,
        question: item.question,
        transcript: answerText,
        expected_keywords: keywords,
        session_id: sessionId,
      });
      setSessionId(result.session_id);
      setEvaluations((prev) => ({ ...prev, [idx]: result }));
      if (onEvaluated) onEvaluated();
      if (onToast) onToast(`AI evaluated Q${idx + 1} (${result.overall_question_score}%)`);
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Could not evaluate answer right now.';
      if (onToast) onToast(msg, true);
    } finally {
      setEvaluatingIdx(null);
    }
  };

  return (
    <div className="linear-panel p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
            <MessageSquareCode className="h-5 w-5 text-indigo-400" />
            Technical Mock Interview Hub (Quick Prep)
          </h2>
          <p className="text-sm text-slate-400">
            Practice company-specific questions inline with Gemini AI feedback, or launch the full 10-Q Video Room.
          </p>
        </div>

        {onLaunchVideoInterview && (
          <button
            type="button"
            onClick={onLaunchVideoInterview}
            className="linear-btn-primary text-xs py-2 px-3.5 self-start sm:self-center whitespace-nowrap"
          >
            <Video className="h-3.5 w-3.5" />
            Launch 10-Q Video Room
          </button>
        )}
      </div>

      <div className="space-y-3">
        {questions.map((item, idx) => {
          const isHintOpen = Boolean(expandedHints[idx]);
          const isPracticeOpen = Boolean(practiceOpen[idx]);
          const evalResult = evaluations[idx];
          const isEvaluating = evaluatingIdx === idx;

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

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => toggleHint(idx)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {isHintOpen ? 'Hide Hint' : 'Reveal Hint'}
                  {isHintOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => togglePractice(idx)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                >
                  <PenLine className="h-3.5 w-3.5" />
                  {isPracticeOpen ? 'Close Practice' : 'Practice & Get AI Feedback'}
                </button>

                {ttsSupported && (
                  <button
                    type="button"
                    onClick={() => (isSpeaking ? stopSpeaking() : speak(item.question))}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {isSpeaking ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5" />}
                    {isSpeaking ? 'Stop Audio' : 'Read Aloud'}
                  </button>
                )}
              </div>

              {isHintOpen && (
                <div className="rounded-lg bg-indigo-950/30 border border-indigo-500/20 p-3 text-xs text-slate-300 leading-relaxed">
                  {item.conceptual_hint}
                </div>
              )}

              {isPracticeOpen && (
                <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-3.5 space-y-3">
                  <textarea
                    rows={3}
                    value={draftAnswers[idx] || ''}
                    onChange={(e) =>
                      setDraftAnswers((prev) => ({ ...prev, [idx]: e.target.value }))
                    }
                    placeholder="Write your technical approach (trade-offs, complexity, tools)..."
                    className="linear-input text-xs resize-y"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={isEvaluating}
                      onClick={() => handleEvaluate(item, idx)}
                      className="linear-btn-primary text-xs py-1.5 px-3"
                    >
                      {isEvaluating ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Evaluating with Gemini...
                        </>
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5" />
                          Evaluate My Answer
                        </>
                      )}
                    </button>
                  </div>

                  {evalResult && (
                    <div className="rounded-lg bg-slate-950/80 border border-indigo-500/30 p-3 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-2 font-mono">
                          <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                            Accuracy: {evalResult.technical_accuracy}%
                          </span>
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                            Clarity: {evalResult.communication_clarity}%
                          </span>
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                            Keywords: {evalResult.keyword_match_pct}%
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-500">
                          engine: {evalResult.ai_mode}
                        </span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{evalResult.feedback_summary}</p>
                      <p className="text-indigo-300/90 leading-relaxed">
                        <span className="font-semibold">Ideal Answer Hint:</span>{' '}
                        {evalResult.suggested_ideal_answer}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
