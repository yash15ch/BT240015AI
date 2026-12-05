import React from 'react';
import {
  Award,
  ClipboardCheck,
  Download,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  Sparkles,
  User as UserIcon,
  Video,
} from 'lucide-react';
import { cn } from '../utils/cn';

const ROLE_OPTIONS = [
  'Python Backend Developer',
  'Full Stack Engineer',
  'Data Scientist',
  'Frontend Engineer',
  'DevOps / SRE',
];

export default function Navbar({
  user,
  currentRoute,
  onNavigate,
  targetRole,
  onRoleChange,
  onOpenHistory,
  historyCount,
  onToggleUploader,
  hasActiveScan,
  exportingPdf,
  onExportPdf,
  onOpenReportModal,
  onLogout,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="h-9 w-9 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shadow-glow-indigo">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <span className="font-semibold text-sm sm:text-base tracking-tight text-slate-100 block leading-none">
                CareerCoPilot
              </span>
              <span className="hidden sm:block text-[10px] font-mono text-slate-400 mt-0.5">
                ATS &bull; Proctored Exam &bull; Video AI
              </span>
            </div>
          </button>

          <nav className="hidden lg:flex items-center gap-1 p-1 rounded-lg bg-slate-900/90 border border-slate-800 ml-2">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors',
                currentRoute === '/'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              )}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/assessment')}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors',
                currentRoute === '/assessment'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              )}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Aptitude Test
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/mock-interview')}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors',
                currentRoute === '/mock-interview'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              )}
            >
              <Video className="h-3.5 w-3.5" />
              Mock Interview
            </button>
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
            >
              <History className="h-3.5 w-3.5" />
              History
              <span className="px-1.5 rounded bg-slate-800 font-mono text-[10px] text-slate-300">
                {historyCount}
              </span>
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {/* Global Role Selector */}
          <select
            aria-label="Target Placement Role"
            value={ROLE_OPTIONS.includes(targetRole) ? targetRole : 'custom'}
            onChange={(e) => {
              if (e.target.value !== 'custom') onRoleChange(e.target.value);
            }}
            className="hidden xl:block rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
            {!ROLE_OPTIONS.includes(targetRole) && <option value="custom">{targetRole}</option>}
          </select>

          <button
            type="button"
            onClick={onOpenReportModal}
            className="linear-btn-secondary text-xs py-2 px-2.5"
            title="360° Placement Report Card"
          >
            <Award className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden md:inline">Report</span>
          </button>

          {currentRoute === '/' && (
            <button
              type="button"
              onClick={onToggleUploader}
              className="linear-btn-primary text-xs py-2 px-3"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Scan</span>
            </button>
          )}

          {hasActiveScan && currentRoute === '/' && (
            <button
              type="button"
              disabled={exportingPdf}
              onClick={onExportPdf}
              className="linear-btn-secondary text-xs py-2 px-2.5"
              title="Export Placement Dossier (PDF)"
            >
              {exportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5 text-indigo-400" />
              )}
            </button>
          )}

          <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-slate-800 text-xs text-slate-400">
            <UserIcon className="h-3.5 w-3.5 text-slate-500" />
            <span className="text-slate-200 font-medium max-w-[110px] truncate">
              {user.full_name}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sign Out"
            className="linear-btn-secondary text-xs py-2 px-2.5 text-slate-400 hover:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Bar */}
      <div className="lg:hidden px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className={cn(
            'px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap border',
            currentRoute === '/'
              ? 'bg-indigo-600 border-indigo-500 text-white'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          )}
        >
          Dashboard
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/assessment')}
          className={cn(
            'px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap border',
            currentRoute === '/assessment'
              ? 'bg-indigo-600 border-indigo-500 text-white'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          )}
        >
          Aptitude Test
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/mock-interview')}
          className={cn(
            'px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap border',
            currentRoute === '/mock-interview'
              ? 'bg-indigo-600 border-indigo-500 text-white'
              : 'bg-slate-900 border-slate-800 text-slate-400'
          )}
        >
          Mock Interview
        </button>
        <button
          type="button"
          onClick={onOpenHistory}
          className="px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap border bg-slate-900 border-slate-800 text-slate-400"
        >
          History ({historyCount})
        </button>
      </div>
    </header>
  );
}
