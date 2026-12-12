import React, { useState } from 'react';
import {
  Award,
  Bot,
  ChevronRight,
  ClipboardCheck,
  Download,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import { cn } from '../utils/cn';

const ROLE_OPTIONS = [
  'Python Backend Developer',
  'Full Stack Engineer',
  'Data Scientist',
  'Frontend Engineer',
  'DevOps / SRE',
];

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'CC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Navbar({
  user,
  currentRoute,
  isHistoryActive = false,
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
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      subtitle: 'ATS & Resume Lab',
      icon: LayoutDashboard,
      iconTone: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25',
      active: currentRoute === '/' && !isHistoryActive,
      onClick: () => {
        onNavigate('/');
        setMobileOpen(false);
      },
    },
    {
      id: 'assessment',
      label: 'Aptitude Test',
      subtitle: 'Proctored Round-1',
      badge: '20 Qs',
      icon: ClipboardCheck,
      iconTone: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
      active: currentRoute === '/assessment',
      onClick: () => {
        onNavigate('/assessment');
        setMobileOpen(false);
      },
    },
    {
      id: 'mock-interview',
      label: 'Mock Interview',
      subtitle: 'Live WebRTC Video',
      badge: '10 Qs',
      icon: Video,
      iconTone: 'bg-purple-500/15 text-purple-300 border-purple-500/25',
      active: currentRoute === '/mock-interview',
      onClick: () => {
        onNavigate('/mock-interview');
        setMobileOpen(false);
      },
    },
    {
      id: 'career-copilot',
      label: 'AI CoPilot',
      subtitle: 'Guidance & Skill System',
      badge: 'AI',
      icon: Bot,
      iconTone: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
      active: currentRoute === '/career-copilot',
      onClick: () => {
        onNavigate('/career-copilot');
        setMobileOpen(false);
      },
    },
    {
      id: 'history',
      label: 'History',
      subtitle: 'Scans & Sessions',
      badge: String(historyCount),
      icon: History,
      iconTone: 'bg-sky-500/15 text-sky-300 border-sky-500/25',
      active: isHistoryActive,
      onClick: () => {
        onOpenHistory();
        setMobileOpen(false);
      },
    },
  ];

  const renderSidebarBody = () => (
    <div className="flex flex-col h-full justify-between p-4 gap-5 overflow-y-auto">
      <div className="space-y-5">
        {/* Brand */}
        <button
          type="button"
          onClick={() => {
            onNavigate('/');
            setMobileOpen(false);
          }}
          className="w-full flex items-center gap-3 text-left px-1 group"
        >
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500/30 to-purple-500/20 border border-indigo-400/40 flex items-center justify-center text-indigo-300 shadow-glow-indigo group-hover:scale-105 transition-transform">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="font-bold text-base tracking-tight text-slate-100 block leading-tight">
              CareerCoPilot
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-300/80">
              AI Placement OS
            </span>
          </div>
        </button>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={() => {
            onNavigate('/');
            onToggleUploader();
            setMobileOpen(false);
          }}
          className="w-full inline-flex items-center justify-between gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/50 px-3.5 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors active:scale-[0.99]"
        >
          <span className="inline-flex items-center gap-2">
            <Plus className="h-4 w-4" />
            New Resume Scan
          </span>
          <ChevronRight className="h-3.5 w-3.5 opacity-80" />
        </button>

        {/* Vertical Navigation Stack */}
        <div className="space-y-1.5">
          <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-slate-500 block">
            Workspace Modules
          </span>
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={cn(
                    'w-full group relative flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all duration-150 border',
                    item.active
                      ? 'bg-emerald-700/95 border-emerald-500/60 text-white shadow-sm'
                      : 'bg-emerald-950/55 border-emerald-900/70 text-emerald-100/90 hover:bg-emerald-900/70 hover:border-emerald-600/55 hover:text-white'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        'h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 border transition-colors',
                        item.active
                          ? 'bg-emerald-950/45 border-emerald-400/35 text-emerald-100'
                          : 'bg-emerald-900/50 border-emerald-800/70 text-emerald-300 group-hover:text-emerald-200'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold truncate">{item.label}</span>
                      <span
                        className={cn(
                          'block text-[10px] truncate',
                          item.active ? 'text-emerald-100/80' : 'text-emerald-300/65'
                        )}
                      >
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  {item.badge && (
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded text-[10px] font-mono flex-shrink-0 border',
                        item.active
                          ? 'bg-emerald-950/45 border-emerald-400/35 text-emerald-100'
                          : 'bg-emerald-950/75 border-emerald-800/80 text-emerald-200/85'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Target Role Selector + Quick Tools */}
        <div className="linear-subpanel p-3 space-y-2.5">
          <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
            Target Role Track
          </label>
          <select
            aria-label="Target Placement Role"
            value={ROLE_OPTIONS.includes(targetRole) ? targetRole : 'custom'}
            onChange={(e) => {
              if (e.target.value !== 'custom') onRoleChange(e.target.value);
            }}
            className="w-full rounded-lg bg-slate-900 border border-slate-700/80 px-2.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            {ROLE_OPTIONS.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
            {!ROLE_OPTIONS.includes(targetRole) && <option value="custom">{targetRole}</option>}
          </select>

          <div className="grid grid-cols-1 gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => {
                onOpenReportModal();
                setMobileOpen(false);
              }}
              className="w-full inline-flex items-center gap-2 rounded-lg bg-amber-500/15 border border-amber-500/30 px-3 py-2 text-xs font-medium text-amber-100 hover:bg-amber-500/25 hover:border-amber-400/50 transition-colors"
            >
              <Award className="h-3.5 w-3.5 text-amber-300" />
              360° Report Card
            </button>

            {hasActiveScan && (
              <button
                type="button"
                disabled={exportingPdf}
                onClick={() => {
                  onExportPdf();
                  setMobileOpen(false);
                }}
                className="w-full inline-flex items-center gap-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-500/25 hover:border-emerald-400/50 transition-colors disabled:opacity-50"
              >
                {exportingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-300" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-emerald-300" />
                )}
                Export Dossier (PDF)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* User Footer */}
      <div className="linear-subpanel p-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-full bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-xs font-bold text-indigo-200 flex-shrink-0">
            {getInitials(user.full_name)}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-200 truncate">{user.full_name}</p>
            <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          title="Sign Out"
          className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors flex-shrink-0"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Left Vertical Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:flex-shrink-0 border-r border-slate-800/80 bg-slate-950/90 backdrop-blur-xl sticky top-0 h-screen z-30">
        {renderSidebarBody()}
      </aside>

      {/* Mobile / Tablet Compact Top Bar + Slide Drawer */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-lg">
        <div className="px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-200"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <span className="font-semibold text-sm text-slate-100">CareerCoPilot</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenReportModal}
              className="linear-btn-secondary text-xs py-1.5 px-2.5"
            >
              <Award className="h-3.5 w-3.5 text-amber-400" />
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('/');
                onToggleUploader();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/50 text-xs font-semibold text-white py-1.5 px-2.5 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Scan
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="fixed inset-0 top-14 z-40 bg-slate-950/95 backdrop-blur-xl border-t border-slate-800 overflow-y-auto">
            <div className="max-w-sm mx-auto">{renderSidebarBody()}</div>
          </div>
        )}
      </header>
    </>
  );
}
