import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Download,
  ExternalLink,
  FileText,
  History,
  Layers,
  Loader2,
  MessageSquareCode,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Video,
  Wand2,
} from 'lucide-react';
import AptitudeTestModal from './components/AptitudeTestModal';
import AssessmentHistoryPanel from './components/AssessmentHistoryPanel';
import AssessmentReportModal from './components/AssessmentReportModal';
import AtsScoreGauge from './components/AtsScoreGauge';
import CareerGuidanceView from './components/CareerGuidanceView';
import CompanyFitCards from './components/CompanyFitCards';
import MockInterviewRoom from './components/MockInterviewRoom';
import MockInterviewSection from './components/MockInterviewSection';
import Navbar from './components/Navbar';
import PlacementRoadmap from './components/PlacementRoadmap';
import ResumeUploader from './components/ResumeUploader';
import TopicGuideModal from './components/TopicGuideModal';
import {
  analyzeResume,
  deleteScan,
  exportDossierPdf,
  fetchAptitudeHistory,
  fetchCurrentUser,
  fetchInterviewHistory,
  fetchScanDetail,
  fetchScanHistory,
  getStoredToken,
  loginUser,
  registerUser,
  setStoredToken,
  setUnauthorizedHandler,
} from './services/api';
import { cn } from './utils/cn';

const WORKSPACE_TABS = [
  { id: 'overview', label: 'ATS & Skill Matrix', icon: Layers },
  { id: 'companies', label: 'Official Company Fit', icon: Briefcase },
  { id: 'roadmap', label: 'Placement Roadmap', icon: Compass },
  { id: 'optimizer', label: 'XYZ & Cold Outreach', icon: Wand2 },
  { id: 'interviews', label: 'Quick Prep Qs', icon: MessageSquareCode },
  { id: 'history', label: 'Scan History', icon: History },
];

function resolveRoute(path) {
  if (path === '/assessment' || path === '/mock-interview' || path === '/career-copilot') return path;
  return '/';
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authBootstrapping, setAuthBootstrapping] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ fullName: '', email: '', password: '' });
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [targetRole, setTargetRole] = useState('Python Backend Developer');
  const [analyzing, setAnalyzing] = useState(false);
  const [showUploadPanel, setShowUploadPanel] = useState(true);

  const [activeScan, setActiveScan] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [exportingPdf, setExportingPdf] = useState(false);

  const [currentRoute, setCurrentRoute] = useState(() =>
    resolveRoute(typeof window !== 'undefined' ? window.location.pathname : '/')
  );
  const [latestAptitude, setLatestAptitude] = useState(null);
  const [latestInterview, setLatestInterview] = useState(null);
  const [aptitudeHistory, setAptitudeHistory] = useState([]);
  const [interviewHistory, setInterviewHistory] = useState([]);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [topicGuideRequest, setTopicGuideRequest] = useState(null);

  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, isError = false) => {
    setToast({ message, isError, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const navigateTo = useCallback((path) => {
    const normalized = resolveRoute(path);
    setCurrentRoute(normalized);
    if (normalized === '/') {
      setActiveTab('overview');
    }
    if (typeof window !== 'undefined' && window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => setCurrentRoute(resolveRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleLogout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setActiveScan(null);
    setHistoryList([]);
    setLatestAptitude(null);
    setLatestInterview(null);
    setAptitudeHistory([]);
    setInterviewHistory([]);
    setReportModalOpen(false);
    setShowUploadPanel(true);
    setActiveTab('overview');
    navigateTo('/');
  }, [navigateTo]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      handleLogout();
      showToast('Session expired. Please sign in again.', true);
    });
  }, [handleLogout, showToast]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const [items, aptItems, intItems] = await Promise.all([
        fetchScanHistory(),
        fetchAptitudeHistory().catch(() => []),
        fetchInterviewHistory().catch(() => []),
      ]);
      setHistoryList(items);
      setAptitudeHistory(aptItems || []);
      setInterviewHistory(intItems || []);
      setLatestAptitude(aptItems?.[0] || null);
      setLatestInterview(intItems?.[0] || null);
    } catch {
      showToast('Unable to load workspace history.', true);
    } finally {
      setHistoryLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let mounted = true;
    async function restoreSession() {
      const token = getStoredToken();
      if (!token) {
        if (mounted) setAuthBootstrapping(false);
        return;
      }
      try {
        const currentUser = await fetchCurrentUser();
        if (mounted) {
          setUser(currentUser);
          await loadHistory();
        }
      } catch {
        setStoredToken(null);
      } finally {
        if (mounted) setAuthBootstrapping(false);
      }
    }
    restoreSession();
    return () => {
      mounted = false;
    };
  }, [loadHistory]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const data =
        authMode === 'register'
          ? await registerUser(authForm)
          : await loginUser({ email: authForm.email, password: authForm.password });
      setStoredToken(data.access_token);
      setUser(data.user);
      setAuthForm({ fullName: '', email: '', password: '' });
      showToast(`Welcome back, ${data.user.full_name}`);
      await loadHistory();
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setAuthError(typeof detail === 'string' ? detail : 'Authentication failed. Check your credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAnalyzeResume = async (file, role, setUploadError) => {
    setAnalyzing(true);
    try {
      const result = await analyzeResume({ file, targetRole: role });
      setActiveScan(result);
      setShowUploadPanel(false);
      setActiveTab('overview');
      await loadHistory();
      showToast('Resume analysis complete and saved to history.');
      return true;
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setUploadError(typeof detail === 'string' ? detail : 'Resume analysis failed. Please try again.');
      return false;
    } finally {
      setAnalyzing(false);
    }
  };

  const handleOpenScan = async (scanId) => {
    try {
      const detail = await fetchScanDetail(scanId);
      setActiveScan(detail);
      setTargetRole(detail.target_role);
      setShowUploadPanel(false);
      setActiveTab('overview');
    } catch {
      showToast('Could not load saved scan details.', true);
    }
  };

  const handleDeleteScan = async (scanId, e) => {
    e.stopPropagation();
    try {
      await deleteScan(scanId);
      setHistoryList((prev) => prev.filter((item) => item.id !== scanId));
      if (activeScan?.id === scanId) {
        setActiveScan(null);
        setShowUploadPanel(true);
      }
      showToast('Scan removed from history.');
    } catch {
      showToast('Failed to delete scan.', true);
    }
  };

  const handleExportPdf = async () => {
    if (!activeScan) return;
    setExportingPdf(true);
    try {
      const response = await exportDossierPdf(activeScan.id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const safeRole = activeScan.target_role.replace(/[^a-zA-Z0-9_-]+/g, '_');
      link.download = `CareerCoPilot_Dossier_${safeRole}_${activeScan.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('Placement Dossier PDF exported.');
    } catch {
      showToast('Failed to export PDF dossier.', true);
    } finally {
      setExportingPdf(false);
    }
  };

  if (authBootstrapping) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-300">
        <div className="flex items-center gap-3 text-sm font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
          Initializing CareerCoPilot workspace...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col justify-center px-4 py-12">
        <div className="max-w-md w-full mx-auto space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-medium">
              <Sparkles className="h-3.5 w-3.5" />
              Enterprise Placement &amp; Proctoring Suite
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
              CareerCoPilot
            </h1>
            <p className="text-sm text-slate-400">
              AI ATS Resume Analyzer, Proctored Aptitude &amp; Resume-Tailored Video Mock Interview
            </p>
          </div>

          <div className="linear-panel p-6 sm:p-7 space-y-5">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={cn(
                  'py-2 rounded-md text-xs font-semibold transition-all',
                  authMode === 'login' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                )}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={cn(
                  'py-2 rounded-md text-xs font-semibold transition-all',
                  authMode === 'register' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                )}
              >
                Create Account
              </button>
            </div>

            {authError && (
              <div className="flex items-start gap-2 rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-300">Full Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={authForm.fullName}
                    onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })}
                    placeholder="Aarav Sharma"
                    className="linear-input"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Email Address</label>
                <input
                  type="email"
                  required
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                  placeholder="candidate@university.edu"
                  className="linear-input"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="linear-input"
                />
              </div>

              <button type="submit" disabled={authLoading} className="linear-btn-primary w-full">
                {authLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {authMode === 'register' ? 'Creating account...' : 'Authenticating...'}
                  </>
                ) : authMode === 'register' ? (
                  'Create Free Account'
                ) : (
                  'Sign In to Workspace'
                )}
              </button>
            </form>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Bcrypt password hashing &amp; JWT bearer protection
            </div>
          </div>
        </div>
      </div>
    );
  }

  const analysis = activeScan?.analysis;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {toast && (
        <div
          className={cn(
            'fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-lg border text-xs font-medium shadow-xl backdrop-blur-md transition-all',
            toast.isError
              ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
              : 'bg-slate-900/95 border-indigo-500/40 text-slate-100'
          )}
        >
          {toast.isError ? (
            <AlertCircle className="h-4 w-4 text-rose-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <Navbar
        user={user}
        currentRoute={currentRoute}
        isHistoryActive={currentRoute === '/' && activeTab === 'history'}
        onNavigate={navigateTo}
        targetRole={targetRole}
        onRoleChange={setTargetRole}
        onOpenHistory={() => {
          setCurrentRoute('/');
          if (typeof window !== 'undefined' && window.location.pathname !== '/') {
            window.history.pushState({}, '', '/');
          }
          setShowUploadPanel(false);
          setActiveTab('history');
        }}
        historyCount={historyList.length}
        onToggleUploader={() => {
          if (activeTab === 'history') {
            setActiveTab('overview');
            setShowUploadPanel(true);
          } else {
            setShowUploadPanel((prev) => !prev);
          }
        }}
        hasActiveScan={Boolean(activeScan)}
        exportingPdf={exportingPdf}
        onExportPdf={handleExportPdf}
        onOpenReportModal={() => setReportModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {currentRoute === '/assessment' ? (
          <AptitudeTestModal
            targetRole={targetRole}
            onRoleChange={setTargetRole}
            onToast={showToast}
            latestResult={latestAptitude}
            onCompleted={(saved) => setLatestAptitude(saved)}
            onOpenReportModal={() => setReportModalOpen(true)}
          />
        ) : currentRoute === '/mock-interview' ? (
          <MockInterviewRoom
            targetRole={targetRole}
            activeScan={activeScan}
            onRoleChange={setTargetRole}
            onToast={showToast}
            onSessionUpdated={loadHistory}
            onOpenReportModal={() => setReportModalOpen(true)}
          />
        ) : currentRoute === '/career-copilot' ? (
          <CareerGuidanceView
            targetRole={targetRole}
            activeScan={activeScan}
            onToast={showToast}
            onNavigate={navigateTo}
            onOpenDashboardTab={(tab) => {
              navigateTo('/');
              setActiveTab(tab);
            }}
            onOpenTopicGuide={setTopicGuideRequest}
          />
        ) : (
          <>
            {/* Interactive Placement Readiness Pulse Strip */}
            {activeTab !== 'history' && (
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    if (activeScan) {
                      setActiveTab('overview');
                      setShowUploadPanel(false);
                    } else {
                      setShowUploadPanel(true);
                    }
                  }}
                  className="interactive-card p-4 text-left space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-300">
                      01 / ATS Match
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-500" />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xl font-mono font-bold text-slate-100">
                      {activeScan ? `${activeScan.ats_score}%` : 'Upload'}
                    </span>
                    <span className="text-[11px] text-slate-400 truncate">
                      {activeScan ? activeScan.filename : 'PDF / DOCX'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 transition-all duration-500"
                      style={{ width: `${activeScan ? activeScan.ats_score : 12}%` }}
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('/assessment')}
                  className="interactive-card p-4 text-left space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-300">
                      02 / Proctored Exam
                    </span>
                    <ClipboardCheck className="h-3.5 w-3.5 text-emerald-400" />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xl font-mono font-bold text-slate-100">
                      {latestAptitude ? `${latestAptitude.score}%` : 'Start'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {latestAptitude ? '20-Q Complete' : '20 MCQs • WebRTC'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${latestAptitude ? latestAptitude.score : 12}%` }}
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('/mock-interview')}
                  className="interactive-card p-4 text-left space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-amber-300">
                      03 / Video Interview
                    </span>
                    <Video className="h-3.5 w-3.5 text-amber-400" />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xl font-mono font-bold text-slate-100">
                      {latestInterview ? `${latestInterview.overall_score}%` : 'Launch'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {latestInterview ? '10-Q Scored' : '10 Resume Qs'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${latestInterview ? latestInterview.overall_score : 12}%` }}
                    />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('/career-copilot')}
                  className="interactive-card p-4 text-left space-y-2 border-indigo-500/30"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-purple-300">
                      04 / AI CoPilot
                    </span>
                    <Bot className="h-3.5 w-3.5 text-purple-400" />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-base font-semibold text-slate-100">
                      Ask Mentor
                    </span>
                    <span className="text-[11px] text-indigo-300">Guidance &amp; Skills</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                    <div className="h-full w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500 opacity-75" />
                  </div>
                </button>
              </section>
            )}

            {(showUploadPanel || !activeScan) && activeTab !== 'history' && (
              <ResumeUploader
                targetRole={targetRole}
                onRoleChange={setTargetRole}
                onAnalyze={handleAnalyzeResume}
                analyzing={analyzing}
                hasActiveScan={Boolean(activeScan)}
                onCollapse={() => setShowUploadPanel(false)}
              />
            )}

            {(activeScan || activeTab === 'history') && (
              <div className="space-y-5">
                {activeScan && (
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-1">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono text-indigo-400">SCAN #{activeScan.id}</span>
                        <span className="text-slate-600">&bull;</span>
                        <span className="text-sm font-medium text-slate-200">{activeScan.filename}</span>
                        <span className="px-2 py-0.5 rounded-full text-xs bg-slate-900 border border-slate-800 text-slate-300">
                          {activeScan.target_role}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Analyzed on {new Date(activeScan.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigateTo('/mock-interview')}
                        className="linear-btn-primary text-xs py-1.5 px-3"
                      >
                        Launch 10-Q Resume Interview
                      </button>
                      <button
                        type="button"
                        disabled={exportingPdf}
                        onClick={handleExportPdf}
                        className="linear-btn-secondary text-xs py-1.5 px-3"
                      >
                        {exportingPdf ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5 text-indigo-400" />
                        )}
                        Export Placement Dossier (PDF)
                      </button>
                    </div>
                  </div>
                )}

                <nav className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-800/80">
                  {WORKSPACE_TABS.map((tab) => {
                    if (!activeScan && tab.id !== 'history') return null;
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap border transition-all',
                          isActive
                            ? 'bg-emerald-700/95 border-emerald-500/60 text-white shadow-sm'
                            : 'bg-emerald-950/45 border-emerald-900/65 text-emerald-100/85 hover:text-white hover:bg-emerald-900/60 hover:border-emerald-700/60'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </nav>

                {activeTab === 'overview' && analysis && (
                  <div className="space-y-6">
                    <AtsScoreGauge
                      score={analysis.ats_score}
                      summary={analysis.score_summary}
                      aiMode={analysis.ai_mode}
                    />

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="linear-panel p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-emerald-300 flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            Matched Skills from Resume
                          </h3>
                          <span className="text-xs font-mono text-slate-400">
                            {analysis.skill_matrix.detected_skills.length} matched
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {analysis.skill_matrix.detected_skills.map((skill) => (
                            <button
                              key={skill}
                              type="button"
                              onClick={() =>
                                setTopicGuideRequest({
                                  topic: skill,
                                  category: 'matched_skill',
                                  context: 'Deep-dive interview prep for resume skill',
                                })
                              }
                              title={`Generate ${skill} guide via API`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 hover:border-emerald-400/60 transition-all hover:scale-[1.03]"
                            >
                              <span>{skill}</span>
                              <Sparkles className="h-3 w-3 text-emerald-400 opacity-75" />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="linear-panel p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-amber-300 flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-amber-400" />
                            Critical Missing Gaps
                          </h3>
                          <span className="text-xs font-mono text-slate-400">
                            {analysis.skill_matrix.missing_gaps.length} gaps
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {analysis.skill_matrix.missing_gaps.map((gap) => (
                            <button
                              key={gap}
                              type="button"
                              onClick={() =>
                                setTopicGuideRequest({
                                  topic: gap,
                                  category: 'missing_gap',
                                  context: `Close critical skill gap for ${activeScan.target_role}`,
                                })
                              }
                              title={`Generate ${gap} study output via API`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 hover:border-amber-400/60 transition-colors"
                            >
                              <span>{gap}</span>
                              <Sparkles className="h-3 w-3 text-amber-400" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="linear-panel p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-slate-100">Detected Project Highlights</h3>
                        <p className="text-xs text-slate-400">{analysis.candidate_summary}</p>
                        <ul className="space-y-2">
                          {analysis.detected_projects.map((proj, idx) => (
                            <li
                              key={idx}
                              className="linear-subpanel px-3 py-2 text-xs text-slate-200 flex items-start gap-2"
                            >
                              <span className="font-mono text-indigo-400">0{idx + 1}</span>
                              <span>{proj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="linear-panel p-5 space-y-3">
                        <h3 className="text-sm font-semibold text-slate-100">Parsed Resume Text Preview</h3>
                        <pre className="linear-subpanel p-3.5 text-xs font-mono text-slate-400 whitespace-pre-wrap max-h-52 overflow-y-auto leading-relaxed">
                          {activeScan.extracted_text_preview}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'companies' && analysis && (
                  <CompanyFitCards
                    matches={analysis.company_matches}
                    onOpenTopicGuide={setTopicGuideRequest}
                  />
                )}

                {activeTab === 'roadmap' && analysis && (
                  <PlacementRoadmap
                    roadmap={analysis.placement_roadmap}
                    targetRole={activeScan.target_role}
                    onOpenTopicGuide={setTopicGuideRequest}
                    mode="roadmap"
                  />
                )}

                {activeTab === 'optimizer' && analysis && (
                  <PlacementRoadmap
                    roadmap={analysis.placement_roadmap}
                    targetRole={activeScan.target_role}
                    emails={analysis.cold_outreach_emails}
                    xyzOptimizations={analysis.xyz_optimizations}
                    onCopyToast={showToast}
                    mode="toolkit"
                  />
                )}

                {activeTab === 'interviews' && analysis && (
                  <MockInterviewSection
                    questions={analysis.mock_interviews}
                    targetRole={activeScan.target_role}
                    onLaunchVideoInterview={() => navigateTo('/mock-interview')}
                    onToast={showToast}
                    onEvaluated={loadHistory}
                  />
                )}

                {activeTab === 'history' && (
                  <div className="space-y-6">
                    <div className="linear-panel p-6 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="text-lg font-semibold text-slate-100">Saved Resume Scan History</h2>
                          <p className="text-sm text-slate-400">
                            Re-open past placement dossiers or remove outdated scans from your workspace.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowUploadPanel(true);
                            if (activeScan) setActiveTab('overview');
                          }}
                          className="linear-btn-primary text-xs py-2 px-3"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          New Scan
                        </button>
                      </div>

                      {historyLoading ? (
                        <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-400">
                          <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
                          Loading saved scans...
                        </div>
                      ) : historyList.length === 0 ? (
                        <div className="linear-subpanel py-12 text-center space-y-2">
                          <p className="text-sm font-medium text-slate-300">No resume scans saved yet</p>
                          <p className="text-xs text-slate-500">
                            Upload a PDF or DOCX resume to generate your first ATS &amp; placement dossier.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {historyList.map((item) => {
                            const isSelected = activeScan?.id === item.id;
                            return (
                              <div
                                key={item.id}
                                onClick={() => handleOpenScan(item.id)}
                                className={cn(
                                  'linear-subpanel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-colors hover:border-slate-700',
                                  isSelected && 'border-indigo-500/50 bg-indigo-500/5'
                                )}
                              >
                                <div className="flex items-start gap-3">
                                  <div className="h-9 w-9 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-indigo-400 flex-shrink-0">
                                    <FileText className="h-4 w-4" />
                                  </div>
                                  <div className="space-y-0.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-sm font-medium text-slate-100">{item.filename}</span>
                                      <span className="px-2 py-0.5 rounded text-[11px] bg-slate-900 border border-slate-800 text-slate-300">
                                        {item.target_role}
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-500">
                                      {new Date(item.created_at).toLocaleString()} &bull; {item.ai_mode}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3 self-end sm:self-center">
                                  <span
                                    className={cn(
                                      'px-2.5 py-1 rounded-full text-xs font-mono font-semibold border',
                                      item.ats_score >= 78
                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                        : item.ats_score >= 55
                                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                    )}
                                  >
                                    {item.ats_score}% ATS
                                  </span>

                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteScan(item.id, e)}
                                    title="Delete scan"
                                    className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <AssessmentHistoryPanel
                      aptitudeHistory={aptitudeHistory}
                      interviewHistory={interviewHistory}
                      onNavigate={navigateTo}
                    />
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <AssessmentReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        activeScan={activeScan}
        latestAptitude={latestAptitude}
        latestInterview={latestInterview}
      />

      <TopicGuideModal
        request={topicGuideRequest}
        targetRole={targetRole}
        activeScanId={activeScan?.id || null}
        onClose={() => setTopicGuideRequest(null)}
        onToast={showToast}
      />
    </div>
  );
}
