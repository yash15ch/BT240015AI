import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  Bot,
  Camera,
  CameraOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import useSpeech from '../hooks/useSpeech';
import useWebcam from '../hooks/useWebcam';
import { evaluateInterviewAnswer, generateInterviewQuestions } from '../services/api';
import { cn } from '../utils/cn';

export default function MockInterviewRoom({
  targetRole,
  activeScan,
  onRoleChange,
  onToast,
  onSessionUpdated,
  onOpenReportModal,
}) {
  const {
    videoRef,
    cameraActive,
    micActive,
    isStarting,
    error: camError,
    audioLevel,
    waveformBars,
    startWebcam,
    stopWebcam,
    toggleCamera,
    toggleMic,
  } = useWebcam({ withAudio: true });

  const {
    sttSupported,
    ttsSupported,
    isListening,
    transcript,
    interimTranscript,
    speechError,
    isSpeaking,
    setTranscript,
    startListening,
    stopListening,
    resetTranscript,
    speak,
    stopSpeaking,
  } = useSpeech();

  const [started, setStarted] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [personalizedFor, setPersonalizedFor] = useState('');
  const [aiMode, setAiMode] = useState('');
  const [questions, setQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [sessionId, setSessionId] = useState(null);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluations, setEvaluations] = useState({});
  const [showCumulativeReport, setShowCumulativeReport] = useState(false);

  const currentQuestion = questions[currentIdx];
  const currentEvaluation = currentQuestion ? evaluations[currentQuestion.id] : null;
  const evaluatedList = Object.values(evaluations);

  useEffect(() => {
    return () => {
      stopWebcam();
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking, stopWebcam]);

  const handleStartRoom = async () => {
    setLoadingQuestions(true);
    try {
      await startWebcam();
      const data = await generateInterviewQuestions({
        role: targetRole || 'Python Backend Developer',
        scanId: activeScan?.id || null,
      });
      setQuestions(data.questions || []);
      setPersonalizedFor(data.personalized_for || targetRole);
      setAiMode(data.ai_mode || '');
      setCurrentIdx(0);
      setSessionId(null);
      setEvaluations({});
      setShowCumulativeReport(false);
      resetTranscript();
      setStarted(true);
      if (data.questions?.[0]?.question) {
        speak(data.questions[0].question);
      }
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Could not start 10-question mock interview.';
      if (onToast) onToast(msg, true);
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleSelectQuestion = (idx) => {
    if (idx < 0 || idx >= questions.length) return;
    stopListening();
    stopSpeaking();
    setCurrentIdx(idx);
    const nextQ = questions[idx];
    const prevEval = nextQ ? evaluations[nextQ.id] : null;
    setTranscript(prevEval ? prevEval.transcript : '');
    if (nextQ?.question && !prevEval) {
      speak(nextQ.question);
    }
  };

  const handleToggleRecording = () => {
    if (isListening) {
      stopListening();
    } else {
      stopSpeaking();
      startListening();
    }
  };

  const handleSubmitResponse = async () => {
    const combinedTranscript = `${transcript} ${interimTranscript}`.trim();
    if (!combinedTranscript || combinedTranscript.length < 5) {
      if (onToast) {
        onToast('Please record or type an answer before submitting.', true);
      }
      return;
    }

    stopListening();
    setEvaluating(true);
    try {
      const result = await evaluateInterviewAnswer({
        role: targetRole || 'Python Backend Developer',
        question_id: currentQuestion.id,
        category: `${currentQuestion.phase} • ${currentQuestion.category}`,
        question: currentQuestion.question,
        expected_keywords: currentQuestion.expected_keywords || [],
        transcript: combinedTranscript,
        session_id: sessionId,
      });
      setSessionId(result.session_id);
      setEvaluations((prev) => ({
        ...prev,
        [currentQuestion.id]: result,
      }));
      if (onSessionUpdated) {
        onSessionUpdated();
      }
      if (onToast) {
        onToast(`Evaluated Q${currentIdx + 1}/${questions.length}!`);
      }
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Failed to evaluate interview response.';
      if (onToast) onToast(msg, true);
    } finally {
      setEvaluating(false);
    }
  };

  const avgTechnical = evaluatedList.length
    ? Math.round(
        evaluatedList.reduce((acc, item) => acc + item.technical_accuracy, 0) / evaluatedList.length
      )
    : 0;
  const avgClarity = evaluatedList.length
    ? Math.round(
        evaluatedList.reduce((acc, item) => acc + item.communication_clarity, 0) /
          evaluatedList.length
      )
    : 0;
  const avgKeywordMatch = evaluatedList.length
    ? Math.round(
        evaluatedList.reduce((acc, item) => acc + item.keyword_match_pct, 0) / evaluatedList.length
      )
    : 0;
  const avgOverall = evaluatedList.length
    ? Math.round(
        evaluatedList.reduce((acc, item) => acc + item.overall_question_score, 0) /
          evaluatedList.length
      )
    : 0;

  if (!started) {
    return (
      <div className="linear-panel p-6 sm:p-8 max-w-3xl mx-auto space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-medium">
            <Bot className="h-3.5 w-3.5" />
            Deep Resume-Tailored 10-Question AI Video Interview
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-100">
            Live Video Mock Interview Room
          </h2>
          <p className="text-sm text-slate-400">
            Dynamically probes your resume projects, tech stack, missing skill gaps, live outage scenarios, and STAR behavioral answers.
          </p>
        </div>

        <div className="linear-subpanel p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-indigo-400 flex-shrink-0" />
            <div>
              <p className="text-xs font-semibold text-slate-200">
                {activeScan
                  ? `Tailoring 10 questions to: ${activeScan.filename}`
                  : 'Using latest saved resume scan (or role blueprint if none uploaded yet)'}
              </p>
              <p className="text-[11px] text-slate-400">
                Q1-2 Projects &bull; Q3-4 Stack &bull; Q5-6 Skill Gaps &bull; Q7-8 Scenarios &bull; Q9-10 STAR HR
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-300">Target Interview Track</label>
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

        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={loadingQuestions || isStarting}
            onClick={handleStartRoom}
            className="linear-btn-primary py-3 px-5"
          >
            {loadingQuestions || isStarting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating 10 Resume-Specific Questions...
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                Start 10-Question Video Interview
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  if (showCumulativeReport) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="linear-panel p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-400" />
                <h2 className="text-xl font-bold text-slate-100">
                  Comprehensive Mock Interview Scorecard
                </h2>
              </div>
              <p className="text-xs text-slate-400">
                Profile: {personalizedFor} &bull; {evaluatedList.length} of {questions.length} Questions Scored
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-3xl font-mono font-bold text-emerald-300">{avgOverall}%</p>
              <p className="text-xs text-slate-400">Composite Interview Score</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="linear-subpanel p-4 space-y-1">
              <span className="text-xs text-slate-400">Technical Accuracy</span>
              <p className="text-2xl font-mono font-bold text-indigo-300">{avgTechnical}%</p>
            </div>
            <div className="linear-subpanel p-4 space-y-1">
              <span className="text-xs text-slate-400">Communication Clarity</span>
              <p className="text-2xl font-mono font-bold text-emerald-300">{avgClarity}%</p>
            </div>
            <div className="linear-subpanel p-4 space-y-1">
              <span className="text-xs text-slate-400">Keyword Match %</span>
              <p className="text-2xl font-mono font-bold text-amber-300">{avgKeywordMatch}%</p>
            </div>
          </div>

          <div className="space-y-3">
            {evaluatedList.map((item, idx) => (
              <div key={item.question_id} className="linear-subpanel p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono text-indigo-400">
                    {idx + 1}. {item.category}
                  </span>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                      Acc: {item.technical_accuracy}%
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                      Clarity: {item.communication_clarity}%
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                      KW: {item.keyword_match_pct}%
                    </span>
                  </div>
                </div>
                <p className="text-sm font-medium text-slate-100">{item.question}</p>
                <p className="text-xs text-slate-400 leading-relaxed">{item.feedback_summary}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCumulativeReport(false)}
              className="linear-btn-secondary text-xs"
            >
              Return to 10-Question Room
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
    <div className="space-y-5">
      {/* 10-Question Sequence Stepper */}
      <div className="linear-panel p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>
              Tailored for <span className="text-indigo-300 font-medium">{personalizedFor}</span> &bull;{' '}
              <span className="font-mono text-slate-300">
                Question {currentIdx + 1} of {questions.length}
              </span>
            </span>
            {aiMode && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-900 border border-slate-800 text-slate-300">
                engine: {aiMode}
              </span>
            )}
          </div>

          {evaluatedList.length > 0 && (
            <button
              type="button"
              onClick={() => {
                stopWebcam();
                stopListening();
                stopSpeaking();
                setShowCumulativeReport(true);
              }}
              className="linear-btn-primary text-xs py-1.5 px-3"
            >
              View Scorecard ({evaluatedList.length}/{questions.length})
            </button>
          )}
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
          {questions.map((q, idx) => {
            const isDone = Boolean(evaluations[q.id]);
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleSelectQuestion(idx)}
                className={cn(
                  'py-1.5 px-2 rounded-lg text-xs font-mono font-semibold border flex items-center justify-center gap-1 transition-all',
                  isCurrent
                    ? 'bg-indigo-600 border-indigo-400 text-white'
                    : isDone
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                )}
              >
                Q{idx + 1}
                {isDone && <CheckCircle2 className="h-3 w-3" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Split-Screen Video Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Candidate Webcam + Audio Waveform */}
        <div className="lg:col-span-5 linear-panel p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'px-2 py-0.5 rounded-full text-[11px] font-medium border flex items-center gap-1',
                cameraActive
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              )}
            >
              <span
                className={cn('h-1.5 w-1.5 rounded-full', cameraActive ? 'bg-emerald-400' : 'bg-slate-500')}
              />
              {cameraActive ? 'Camera Active' : 'Camera Off'}
            </span>

            <span
              className={cn(
                'px-2 py-0.5 rounded-full text-[11px] font-medium border flex items-center gap-1',
                isListening
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                  : micActive
                    ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
              )}
            >
              <Radio className={cn('h-3 w-3', isListening && 'animate-pulse text-rose-400')} />
              {isListening ? 'Recording Response' : micActive ? 'Microphone Listening' : 'Mic Muted'}
            </span>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
            {camError ? (
              <div className="p-5 text-center space-y-2">
                <CameraOff className="h-7 w-7 text-amber-400 mx-auto" />
                <p className="text-xs text-slate-300 leading-relaxed">{camError}</p>
                <button
                  type="button"
                  onClick={startWebcam}
                  className="linear-btn-secondary text-xs py-1.5 px-3"
                >
                  Retry Camera
                </button>
              </div>
            ) : (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className={cn('w-full h-full object-cover scale-x-[-1]', !cameraActive && 'opacity-20')}
              />
            )}
          </div>

          <div className="linear-subpanel p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Live Audio Waveform</span>
              <span className="font-mono text-indigo-300">{micActive ? `${audioLevel}%` : 'Muted'}</span>
            </div>
            <div className="h-10 flex items-end justify-between gap-1 px-1">
              {waveformBars.map((height, bIdx) => (
                <div
                  key={bIdx}
                  className={cn(
                    'flex-1 rounded-full transition-all duration-75',
                    isListening ? 'bg-rose-400' : micActive ? 'bg-indigo-400/80' : 'bg-slate-800'
                  )}
                  style={{ height: `${micActive ? height : 10}%` }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleCamera}
              className="linear-btn-secondary flex-1 text-xs py-2"
            >
              {cameraActive ? (
                <Camera className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <CameraOff className="h-3.5 w-3.5 text-rose-400" />
              )}
              {cameraActive ? 'Disable Cam' : 'Enable Cam'}
            </button>
            <button
              type="button"
              onClick={toggleMic}
              className="linear-btn-secondary flex-1 text-xs py-2"
            >
              {micActive ? (
                <Mic className="h-3.5 w-3.5 text-indigo-400" />
              ) : (
                <MicOff className="h-3.5 w-3.5 text-rose-400" />
              )}
              {micActive ? 'Mute Mic' : 'Unmute Mic'}
            </button>
          </div>
        </div>

        {/* Right: AI Interviewer + Transcript + Navigation + Evaluation */}
        <div className="lg:col-span-7 space-y-4">
          {currentQuestion && (
            <div className="linear-panel p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'h-11 w-11 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300',
                      isSpeaking && 'ring-2 ring-indigo-400/60 animate-pulse'
                    )}
                  >
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
                        {currentQuestion.phase}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-900 border border-slate-800 text-slate-300">
                        {currentQuestion.company}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {currentQuestion.category} &bull; {currentQuestion.context_hint}
                    </p>
                  </div>
                </div>

                {ttsSupported && (
                  <button
                    type="button"
                    onClick={() => (isSpeaking ? stopSpeaking() : speak(currentQuestion.question))}
                    className="linear-btn-secondary text-xs py-1.5 px-3"
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                        Stop Voice
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-indigo-400" />
                        Read Aloud
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="linear-subpanel p-4">
                <p className="text-base font-medium text-slate-100 leading-relaxed">
                  {currentQuestion.question}
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-medium text-slate-300">
                    Voice Transcript (editable fallback)
                  </label>
                  <div className="flex items-center gap-2">
                    {sttSupported && (
                      <button
                        type="button"
                        onClick={handleToggleRecording}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
                          isListening
                            ? 'bg-rose-600 border-rose-400 text-white animate-pulse'
                            : 'bg-indigo-600/20 border-indigo-500/40 text-indigo-200 hover:bg-indigo-600/30'
                        )}
                      >
                        {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        {isListening ? 'Stop Recording' : 'Record Voice Answer'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={resetTranscript}
                      className="linear-btn-secondary text-xs py-1.5 px-2.5"
                      title="Clear transcript"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {speechError && (
                  <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-xs text-amber-200">
                    <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                    <span>{speechError}</span>
                  </div>
                )}

                <textarea
                  rows={4}
                  value={transcript + (interimTranscript ? ` ${interimTranscript}` : '')}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Click 'Record Voice Answer' to speak aloud, or type your answer here..."
                  className="linear-input resize-y text-sm leading-relaxed"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentIdx === 0}
                      onClick={() => handleSelectQuestion(currentIdx - 1)}
                      className="linear-btn-secondary text-xs py-2 px-3"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={currentIdx >= questions.length - 1}
                      onClick={() => handleSelectQuestion(currentIdx + 1)}
                      className="linear-btn-secondary text-xs py-2 px-3"
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={evaluating}
                    onClick={handleSubmitResponse}
                    className="linear-btn-primary text-xs py-2 px-4"
                  >
                    {evaluating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Evaluating Answer...
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        Submit Answer
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {currentEvaluation && (
            <div className="linear-panel p-5 space-y-4 border-indigo-500/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-100">AI Answer Evaluation</h3>
                <span className="text-[11px] font-mono text-slate-400">
                  engine: {currentEvaluation.ai_mode}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="linear-subpanel p-3 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Technical Accuracy</span>
                  <span className="text-base font-mono font-bold text-indigo-300">
                    {currentEvaluation.technical_accuracy}%
                  </span>
                </div>
                <div className="linear-subpanel p-3 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Clarity</span>
                  <span className="text-base font-mono font-bold text-emerald-300">
                    {currentEvaluation.communication_clarity}%
                  </span>
                </div>
                <div className="linear-subpanel p-3 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Keyword Match</span>
                  <span className="text-base font-mono font-bold text-amber-300">
                    {currentEvaluation.keyword_match_pct}%
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="linear-subpanel p-3 space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                    Matched Keywords
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {currentEvaluation.matched_keywords.length > 0 ? (
                      currentEvaluation.matched_keywords.map((kw) => (
                        <span
                          key={kw}
                          className="px-2 py-0.5 rounded text-[11px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
                        >
                          {kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500">None detected</span>
                    )}
                  </div>
                </div>

                <div className="linear-subpanel p-3 space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                    Missing Keywords
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {currentEvaluation.missing_core_keywords.length > 0 ? (
                      currentEvaluation.missing_core_keywords.map((kw) => (
                        <span
                          key={kw}
                          className="px-2 py-0.5 rounded text-[11px] bg-amber-500/10 border border-amber-500/30 text-amber-300"
                        >
                          {kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-emerald-400">All expected terms covered!</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="linear-subpanel p-3 space-y-1">
                  <span className="font-semibold text-slate-200">Interviewer Feedback</span>
                  <p className="text-slate-400 leading-relaxed">{currentEvaluation.feedback_summary}</p>
                </div>
                <div className="linear-subpanel p-3 space-y-1 border-indigo-500/20">
                  <span className="font-semibold text-indigo-300">Ideal Conceptual Answer Hint</span>
                  <p className="text-slate-300 leading-relaxed">
                    {currentEvaluation.suggested_ideal_answer}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
