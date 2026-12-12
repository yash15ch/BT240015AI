import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  FilePlus2,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import useSpeech from '../hooks/useSpeech';
import {
  clearCopilotHistory,
  fetchCareerGuidance,
  fetchCopilotHistory,
  fetchSkillProgress,
  sendCopilotMessage,
  updateSkillProgress,
} from '../services/api';
import { cn } from '../utils/cn';
import {
  getCompanyPortalUrl,
  resolvePlanTaskAction,
} from '../utils/resourceLinks';

const QUICK_PROMPTS = [
  'What should I add to my resume?',
  '14-day plan for Razorpay & Swiggy',
  'Top skill to learn next?',
  'Ask me a project interview question',
];

const STATUS_OPTIONS = [
  { id: 'not_started', label: 'Todo' },
  { id: 'in_progress', label: 'Learning' },
  { id: 'mastered', label: 'Done' },
];

function renderCleanLines(text = '') {
  return text.split('\n').map((line, lineIdx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={lineIdx} className="h-1.5" />;

    // Render **bold** segments cleanly without raw asterisks
    const parts = trimmed.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={lineIdx} className="leading-relaxed">
        {parts.map((part, pIdx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={pIdx} className="font-semibold text-slate-100">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={pIdx}>{part}</span>
          )
        )}
      </p>
    );
  });
}

export default function CareerGuidanceView({
  targetRole,
  activeScan,
  onToast,
  onNavigate,
  onOpenDashboardTab,
  onOpenTopicGuide,
}) {
  const [subTab, setSubTab] = useState('copilot'); // copilot | guidance | skills
  const [planStep, setPlanStep] = useState(1); // 1 | 2 | 3
  const [selectedWeekIdx, setSelectedWeekIdx] = useState(0);
  const [checkedItems, setCheckedItems] = useState({});
  const [skillFilter, setSkillFilter] = useState('all'); // all | not_started | in_progress | mastered

  const [guidance, setGuidance] = useState(null);
  const [guidanceLoading, setGuidanceLoading] = useState(false);

  const [skills, setSkills] = useState([]);
  const [skillsLoading, setSkillsLoading] = useState(false);
  const [updatingSkillId, setUpdatingSkillId] = useState(null);

  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const chatEndRef = useRef(null);
  const {
    sttSupported,
    isListening,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeech();

  useEffect(() => {
    const combined = `${transcript} ${interimTranscript}`.trim();
    if (combined) setChatInput(combined);
  }, [transcript, interimTranscript]);

  const loadSkillsAndChat = useCallback(async () => {
    setSkillsLoading(true);
    try {
      const [skillRows, chatRows] = await Promise.all([
        fetchSkillProgress(targetRole),
        fetchCopilotHistory().catch(() => []),
      ]);
      setSkills(skillRows || []);
      setMessages(chatRows || []);
    } catch {
      if (onToast) onToast('Could not load skill tracker or CoPilot history.', true);
    } finally {
      setSkillsLoading(false);
    }
  }, [onToast, targetRole]);

  const handleGenerateGuidance = useCallback(async () => {
    setGuidanceLoading(true);
    try {
      const data = await fetchCareerGuidance({
        role: targetRole,
        scanId: activeScan?.id || null,
      });
      setGuidance(data);
      const updatedSkills = await fetchSkillProgress(targetRole).catch(() => null);
      if (updatedSkills) setSkills(updatedSkills);
    } catch (err) {
      const msg = err?.response?.data?.detail || 'Failed to generate guidance plan.';
      if (onToast) onToast(msg, true);
    } finally {
      setGuidanceLoading(false);
    }
  }, [activeScan?.id, onToast, targetRole]);

  useEffect(() => {
    loadSkillsAndChat();
    handleGenerateGuidance();
  }, [loadSkillsAndChat, handleGenerateGuidance]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sendingChat]);

  const handleSkillStatusChange = async (skillId, newStatus) => {
    setUpdatingSkillId(skillId);
    try {
      const updated = await updateSkillProgress(skillId, newStatus);
      setSkills((prev) => prev.map((item) => (item.id === skillId ? updated : item)));
    } catch {
      if (onToast) onToast('Failed to update skill status.', true);
    } finally {
      setUpdatingSkillId(null);
    }
  };

  const handleSendChat = async (customPrompt = null) => {
    const text = (customPrompt ?? chatInput).trim();
    if (text.length < 2 || sendingChat) return;

    if (isListening) stopListening();
    if (!customPrompt) {
      setChatInput('');
      resetTranscript();
    }

    setSendingChat(true);
    try {
      const resp = await sendCopilotMessage({
        role: targetRole,
        message: text,
        scanId: activeScan?.id || null,
      });
      setMessages((prev) => [...prev, resp.user_message, resp.assistant_message]);
    } catch (err) {
      const msg = err?.response?.data?.detail || 'AI CoPilot could not respond.';
      if (onToast) onToast(msg, true);
    } finally {
      setSendingChat(false);
    }
  };

  const handleClearChat = async () => {
    try {
      await clearCopilotHistory();
      setMessages([]);
      if (onToast) onToast('Chat cleared.');
    } catch {
      if (onToast) onToast('Could not clear chat.', true);
    }
  };

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      if (onToast) onToast('Copied to clipboard');
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      if (onToast) onToast('Clipboard blocked by browser.', true);
    }
  };

  const progressStorageKey = `ccp_plan_checks_${targetRole}_${activeScan?.id || 'default'}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(progressStorageKey);
      setCheckedItems(saved ? JSON.parse(saved) : {});
    } catch {
      setCheckedItems({});
    }
    setPlanStep(1);
    setSelectedWeekIdx(0);
  }, [progressStorageKey]);

  const toggleCheckedItem = (key) => {
    setCheckedItems((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(progressStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  };

  const companyPortalMap = useMemo(() => {
    const map = {};
    (activeScan?.company_matches || []).forEach((m) => {
      if (m.company && m.official_careers_url) {
        map[m.company.toLowerCase()] = m.official_careers_url;
      }
    });
    return map;
  }, [activeScan?.company_matches]);

  const masteredCount = useMemo(
    () => skills.filter((s) => s.status === 'mastered').length,
    [skills]
  );
  const skillReadinessPct = skills.length ? Math.round((masteredCount / skills.length) * 100) : 0;

  const filteredSkills = useMemo(() => {
    if (skillFilter === 'all') return skills;
    return skills.filter((s) => s.status === skillFilter);
  }, [skills, skillFilter]);

  return (
    <div className="space-y-5">
      {/* Compact Header & Tab Switcher */}
      <div className="linear-panel px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
            <Bot className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold text-slate-100">AI Career CoPilot</h1>
              {guidance?.ai_mode && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-950 border border-slate-800 text-slate-400">
                  {guidance.ai_mode}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              {targetRole}
              {activeScan ? ` • ${activeScan.ats_score}% ATS` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 rounded-lg bg-slate-950 border border-emerald-900/60 self-start md:self-center">
          <button
            type="button"
            onClick={() => setSubTab('copilot')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
              subTab === 'copilot'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-emerald-950/40 text-emerald-100/80 hover:text-white hover:bg-emerald-900/50'
            )}
          >
            <Bot className="h-3.5 w-3.5" />
            Chat
          </button>
          <button
            type="button"
            onClick={() => setSubTab('guidance')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
              subTab === 'guidance'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-emerald-950/40 text-emerald-100/80 hover:text-white hover:bg-emerald-900/50'
            )}
          >
            <Compass className="h-3.5 w-3.5" />
            Career Plan
          </button>
          <button
            type="button"
            onClick={() => setSubTab('skills')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
              subTab === 'skills'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-emerald-950/40 text-emerald-100/80 hover:text-white hover:bg-emerald-900/50'
            )}
          >
            <Target className="h-3.5 w-3.5" />
            Skills ({masteredCount}/{skills.length})
          </button>
        </div>
      </div>

      {/* TAB 1: Minimal Chat */}
      {subTab === 'copilot' && (
        <div className="linear-panel p-5 flex flex-col h-[540px]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>
                Grounded in your resume{activeScan ? ` (${activeScan.filename})` : ''}, gaps &amp; test scores
              </span>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-300 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 space-y-3">
                <div className="h-10 w-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-200">Ask CareerCoPilot</p>
                  <p className="text-xs text-slate-400 max-w-sm">
                    Get resume additions, company prep order, or project interview questions tailored to you.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.sender_role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={cn('flex gap-2.5', isUser ? 'justify-end' : 'justify-start')}
                  >
                    {!isUser && (
                      <div className="h-7 w-7 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 flex-shrink-0 mt-0.5">
                        <Bot className="h-3.5 w-3.5" />
                      </div>
                    )}
                    <div
                      className={cn(
                        'max-w-[82%] rounded-xl px-3.5 py-2.5 text-xs space-y-1',
                        isUser
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-950/85 border border-slate-800 text-slate-300'
                      )}
                    >
                      {isUser ? <p>{msg.content}</p> : renderCleanLines(msg.content)}
                    </div>
                    {isUser && (
                      <div className="h-7 w-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 flex-shrink-0 mt-0.5">
                        <UserIcon className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sendingChat && (
              <div className="flex items-center gap-2 text-xs text-indigo-300">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Thinking...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Prompt Pills */}
          <div className="flex flex-wrap gap-1.5 py-2.5 border-t border-slate-800/70">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sendingChat}
                onClick={() => handleSendChat(q)}
                className="px-2.5 py-1 rounded-full text-[11px] bg-slate-950 border border-slate-800 text-slate-300 hover:border-indigo-500/50 hover:text-indigo-200 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChat();
            }}
            className="flex items-center gap-2 pt-1"
          >
            {sttSupported && (
              <button
                type="button"
                onClick={() => (isListening ? stopListening() : startListening())}
                className={cn(
                  'p-2.5 rounded-lg border transition-colors',
                  isListening
                    ? 'bg-rose-600 border-rose-400 text-white animate-pulse'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                )}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            )}
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask anything about your resume, skills, or target companies..."
              className="linear-input flex-1"
            />
            <button
              type="submit"
              disabled={sendingChat || chatInput.trim().length < 2}
              className="linear-btn-primary py-2.5 px-4"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: Step-by-Step Career & Resume Upgrade Plan */}
      {subTab === 'guidance' && (
        <div className="space-y-4">
          <div className="linear-panel p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-300">
              {guidance?.readiness_summary || 'Loading personalized placement plan...'}
            </p>
            <button
              type="button"
              disabled={guidanceLoading}
              onClick={handleGenerateGuidance}
              className="linear-btn-secondary text-xs py-1.5 px-3"
            >
              <RefreshCw className={cn('h-3.5 w-3.5 text-indigo-400', guidanceLoading && 'animate-spin')} />
              Refresh Plan
            </button>
          </div>

          {guidanceLoading && !guidance ? (
            <div className="linear-panel py-12 flex items-center justify-center gap-2 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
              Building your step-by-step plan...
            </div>
          ) : (
            guidance && (
              <div className="linear-panel p-5 space-y-5">
                {/* Interactive 3-Step Stepper */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    {
                      step: 1,
                      title: 'Step 1: Upgrade Resume',
                      subtitle: `${guidance.resume_additions.length} edits`,
                      icon: FilePlus2,
                    },
                    {
                      step: 2,
                      title: 'Step 2: Company Targets',
                      subtitle: `${guidance.company_plans.length} companies`,
                      icon: Briefcase,
                    },
                    {
                      step: 3,
                      title: 'Step 3: 4-Week Roadmap',
                      subtitle: `${guidance.weekly_plan.length} weeks`,
                      icon: Calendar,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = planStep === item.step;
                    const completed = planStep > item.step;
                    return (
                      <button
                        key={item.step}
                        type="button"
                        onClick={() => setPlanStep(item.step)}
                        className={cn(
                          'flex items-center gap-3 p-3 rounded-lg border text-left transition-all',
                          active
                            ? 'bg-indigo-600/15 border-indigo-500/60 text-slate-100'
                            : completed
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200 hover:border-emerald-500/50'
                              : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        )}
                      >
                        <div
                          className={cn(
                            'h-7 w-7 rounded-md flex items-center justify-center text-xs font-mono font-semibold flex-shrink-0',
                            active
                              ? 'bg-indigo-600 text-white'
                              : completed
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-900 border border-slate-800 text-slate-400'
                          )}
                        >
                          {completed ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{item.title}</p>
                          <p className="text-[11px] opacity-75">{item.subtitle}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Step 1: Resume Upgrades */}
                {planStep === 1 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-400">
                        Apply these fixes to your resume first, then move to Step 2.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {guidance.resume_additions.map((item, idx) => {
                        const checkKey = `resume-${idx}`;
                        const done = Boolean(checkedItems[checkKey]);
                        return (
                          <div
                            key={idx}
                            className={cn(
                              'linear-subpanel p-3.5 space-y-2.5 transition-colors',
                              done && 'border-emerald-500/40 bg-emerald-500/5'
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => toggleCheckedItem(checkKey)}
                                className="inline-flex items-center gap-2 text-left"
                              >
                                <span
                                  className={cn(
                                    'h-4 w-4 rounded border flex items-center justify-center transition-colors',
                                    done
                                      ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                      : 'bg-slate-950 border-slate-700'
                                  )}
                                >
                                  {done && <Check className="h-3 w-3" />}
                                </span>
                                <span
                                  className={cn(
                                    'text-xs font-semibold',
                                    done ? 'text-emerald-300 line-through' : 'text-indigo-300'
                                  )}
                                >
                                  {item.section}
                                </span>
                              </button>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-amber-300">
                                {item.priority}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300">{item.recommendation}</p>
                            <div className="rounded bg-slate-900/90 border border-slate-800 p-2.5 flex items-start justify-between gap-2">
                              <p className="text-[11px] text-slate-200 leading-relaxed">{item.example_addition}</p>
                              <button
                                type="button"
                                onClick={() => handleCopy(item.example_addition, `add-${idx}`)}
                                className="text-emerald-300 hover:text-emerald-200 flex-shrink-0"
                                title="Copy example"
                              >
                                {copiedId === `add-${idx}` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Step 2: Clickable Company Targets */}
                {planStep === 2 && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-400">
                      Click any required skill tag to open its official guide, or jump directly to the company portal.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {guidance.company_plans.map((plan) => {
                        const portalUrl =
                          companyPortalMap[plan.company.toLowerCase()] || getCompanyPortalUrl(plan.company);
                        return (
                          <div key={plan.company} className="linear-subpanel p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <span className="text-xs font-semibold text-slate-100">{plan.company}</span>
                                <span className="ml-2 text-[10px] text-slate-500">{plan.archetype}</span>
                              </div>
                              {portalUrl && (
                                <a
                                  href={portalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/25 transition-colors"
                                >
                                  Portal <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {plan.key_requirements.map((req) => (
                                <button
                                  key={req}
                                  type="button"
                                  onClick={() =>
                                    onOpenTopicGuide?.({
                                      topic: req,
                                      category: 'company_requirement',
                                      context: `${plan.company} requirement for ${targetRole}`,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] bg-slate-900 border border-slate-800 text-emerald-200 hover:border-emerald-500/60 hover:bg-emerald-500/10 hover:text-white transition-colors"
                                  title={`Generate ${req} guide via API`}
                                >
                                  {req}
                                  <Sparkles className="h-2.5 w-2.5 text-emerald-400" />
                                </button>
                              ))}
                            </div>
                            <ul className="space-y-1 text-[11px] text-slate-400">
                              {plan.gap_actions.slice(0, 2).map((act, aIdx) => (
                                <li key={aIdx}>&bull; {act}</li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Step 3: Week-by-Week Interactive Checklist */}
                {planStep === 3 && guidance.weekly_plan.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-1.5">
                      {guidance.weekly_plan.map((wk, wIdx) => (
                        <button
                          key={wk.week}
                          type="button"
                          onClick={() => setSelectedWeekIdx(wIdx)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                            selectedWeekIdx === wIdx
                              ? 'bg-indigo-600 border-indigo-500 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          )}
                        >
                          {wk.week}
                        </button>
                      ))}
                    </div>

                    {(() => {
                      const activeWeek = guidance.weekly_plan[selectedWeekIdx] || guidance.weekly_plan[0];
                      return (
                        <div className="linear-subpanel p-4 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-mono text-indigo-400 font-semibold">
                                {activeWeek.week}
                              </span>
                              <h3 className="text-sm font-semibold text-slate-100">{activeWeek.focus}</h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSubTab('skills')}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25 transition-colors"
                            >
                              <Target className="h-3.5 w-3.5" />
                              Open Skill Tracker
                            </button>
                          </div>

                          <div className="space-y-2">
                            {activeWeek.deliverables.map((task, dIdx) => {
                              const taskKey = `week-${selectedWeekIdx}-${dIdx}`;
                              const done = Boolean(checkedItems[taskKey]);
                              const action = resolvePlanTaskAction(task);
                              return (
                                <div
                                  key={dIdx}
                                  className={cn(
                                    'flex items-center justify-between gap-3 p-2.5 rounded-lg border transition-colors',
                                    done
                                      ? 'bg-emerald-500/10 border-emerald-500/30'
                                      : 'bg-slate-950/70 border-slate-800'
                                  )}
                                >
                                  <button
                                    type="button"
                                    onClick={() => toggleCheckedItem(taskKey)}
                                    className="flex items-center gap-2.5 text-left flex-1"
                                  >
                                    <span
                                      className={cn(
                                        'h-4 w-4 rounded border flex items-center justify-center flex-shrink-0',
                                        done
                                          ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                          : 'bg-slate-950 border-slate-700'
                                      )}
                                    >
                                      {done && <Check className="h-3 w-3" />}
                                    </span>
                                    <span
                                      className={cn(
                                        'text-xs',
                                        done ? 'text-emerald-200 line-through' : 'text-slate-200'
                                      )}
                                    >
                                      {task}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (action.type === 'tab') {
                                        setSubTab(action.tab);
                                      } else if (action.type === 'dashboardTab' && onOpenDashboardTab) {
                                        onOpenDashboardTab(action.tab);
                                      } else if (action.type === 'route' && onNavigate) {
                                        onNavigate(action.path);
                                      } else {
                                        onOpenTopicGuide?.({
                                          topic: task,
                                          category: 'roadmap_task',
                                          context: `${activeWeek.week}: ${activeWeek.focus}`,
                                        });
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25 flex-shrink-0 transition-colors"
                                  >
                                    {action.type === 'api' && <Sparkles className="h-3 w-3" />}
                                    {action.label}
                                    {action.type !== 'api' && <ArrowRight className="h-3 w-3" />}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Stepper Footer Navigation */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
                  <button
                    type="button"
                    disabled={planStep === 1}
                    onClick={() => setPlanStep((s) => Math.max(1, s - 1))}
                    className="linear-btn-secondary text-xs py-1.5 px-3 disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Previous Step
                  </button>

                  {planStep < 3 ? (
                    <button
                      type="button"
                      onClick={() => setPlanStep((s) => Math.min(3, s + 1))}
                      className="linear-btn-primary text-xs py-1.5 px-3.5"
                    >
                      Next Step
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSubTab('skills')}
                      className="linear-btn-primary text-xs py-1.5 px-3.5"
                    >
                      Go to Skill Tracker
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* TAB 3: Simple & Clickable Skill Development Tracker */}
      {subTab === 'skills' && (
        <div className="linear-panel p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Skill Development Tracker
              </h2>
              <p className="text-xs text-slate-400">
                Click any skill row to open its official guide directly ({masteredCount}/{skills.length} done).
              </p>
            </div>
            <span className="text-lg font-mono font-bold text-emerald-300 self-start sm:self-center">
              {skillReadinessPct}%
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${skillReadinessPct}%` }}
            />
          </div>

          {/* Simple Status Filters */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: `All (${skills.length})` },
              { id: 'not_started', label: 'Todo' },
              { id: 'in_progress', label: 'Learning' },
              { id: 'mastered', label: 'Done' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSkillFilter(f.id)}
                className={cn(
                  'px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors',
                  skillFilter === f.id
                    ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {skillsLoading ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
              Loading skills...
            </div>
          ) : filteredSkills.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No skills in this filter yet.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="linear-subpanel p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-emerald-500/50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onOpenTopicGuide?.({
                        topic: skill.skill_name,
                        category: 'skill',
                        context: skill.practice_task,
                      })
                    }
                    className="flex-1 min-w-0 group text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <BookOpen className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0" />
                      <span className="text-xs font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors">
                        {skill.skill_name}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-amber-300">
                        {skill.priority}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300/90 group-hover:text-emerald-200">
                        <Sparkles className="h-3 w-3" />
                        Open AI Guide
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 line-clamp-1 group-hover:text-slate-300">
                      {skill.practice_task}
                    </p>
                  </button>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {STATUS_OPTIONS.map((opt) => {
                        const active = skill.status === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={updatingSkillId === skill.id}
                            onClick={() => handleSkillStatusChange(skill.id, opt.id)}
                            className={cn(
                              'px-2.5 py-1 rounded text-[11px] font-medium border transition-colors',
                              active
                                ? opt.id === 'mastered'
                                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                                  : opt.id === 'in_progress'
                                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                                    : 'bg-slate-800 border-slate-600 text-slate-100'
                                : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
