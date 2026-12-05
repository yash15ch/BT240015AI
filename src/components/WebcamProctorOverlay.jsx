import React from 'react';
import { AlertTriangle, CameraOff, ShieldAlert, Video } from 'lucide-react';
import { cn } from '../utils/cn';

export default function WebcamProctorOverlay({
  videoRef,
  cameraActive,
  error,
  tabSwitches = 0,
  maxViolations = 3,
  floating = true,
}) {
  return (
    <div
      className={cn(
        'rounded-xl border bg-slate-950/95 backdrop-blur-md shadow-2xl overflow-hidden',
        tabSwitches > 0 ? 'border-amber-500/50' : 'border-slate-700/80',
        floating ? 'fixed top-20 right-5 z-40 w-56 sm:w-64' : 'w-full'
      )}
    >
      <div className="px-3 py-2 border-b border-slate-800/90 flex items-center justify-between gap-2 bg-slate-900/80">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              cameraActive ? 'bg-rose-500 animate-pulse' : 'bg-slate-600'
            )}
          />
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-200">
            {cameraActive ? 'Proctor Live' : 'Cam Offline'}
          </span>
        </div>

        <span
          className={cn(
            'px-1.5 py-0.5 rounded text-[10px] font-mono border',
            tabSwitches >= maxViolations
              ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
              : tabSwitches > 0
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
          )}
        >
          Flags {tabSwitches}/{maxViolations}
        </span>
      </div>

      <div className="relative aspect-video bg-slate-900 flex items-center justify-center">
        {error ? (
          <div className="p-3 text-center space-y-1.5">
            <CameraOff className="h-5 w-5 text-rose-400 mx-auto" />
            <p className="text-[11px] text-rose-300 leading-snug">{error}</p>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={cn(
                'w-full h-full object-cover scale-x-[-1]',
                !cameraActive && 'opacity-20'
              )}
            />

            {/* Face-alignment bounding corner frame */}
            <div className="pointer-events-none absolute inset-4 flex items-center justify-center">
              <div className="relative w-24 h-24 sm:w-28 sm:h-28">
                <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-indigo-400/80 rounded-tl" />
                <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-indigo-400/80 rounded-tr" />
                <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-indigo-400/80 rounded-bl" />
                <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-indigo-400/80 rounded-br" />
              </div>
            </div>

            <div className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-slate-950/75 border border-slate-800 flex items-center gap-1 text-[10px] text-slate-300">
              <Video className="h-2.5 w-2.5 text-emerald-400" />
              Face Lock
            </div>
          </>
        )}
      </div>

      {tabSwitches > 0 && (
        <div className="px-3 py-1.5 bg-amber-950/60 border-t border-amber-500/30 flex items-center gap-1.5 text-[11px] text-amber-200">
          {tabSwitches >= maxViolations ? (
            <ShieldAlert className="h-3.5 w-3.5 text-rose-400 flex-shrink-0" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400 flex-shrink-0" />
          )}
          <span>Tab switch violation recorded</span>
        </div>
      )}
    </div>
  );
}
