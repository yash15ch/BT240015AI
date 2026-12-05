import React, { useRef, useState } from 'react';
import { AlertCircle, FileText, FileUp, Loader2, UploadCloud } from 'lucide-react';
import { cn } from '../utils/cn';

const QUICK_ROLES = [
  'Python Backend Developer',
  'Full Stack Engineer',
  'Data Scientist',
  'Frontend Engineer',
  'DevOps / SRE',
];

export default function ResumeUploader({
  targetRole,
  onRoleChange,
  onAnalyze,
  analyzing,
  hasActiveScan,
  onCollapse,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  const validateAndSelectFile = (file) => {
    setUploadError('');
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx')) {
      setUploadError('Unsupported format. Please upload a .pdf or .docx resume.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File exceeds the 10 MB maximum size limit.');
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    validateAndSelectFile(e.dataTransfer?.files?.[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploadError('');
    if (!selectedFile) {
      setUploadError('Please attach a .pdf or .docx resume first.');
      return;
    }
    if (!targetRole.trim()) {
      setUploadError('Please enter or select a target role.');
      return;
    }
    const ok = await onAnalyze(selectedFile, targetRole.trim(), setUploadError);
    if (ok) {
      setSelectedFile(null);
    }
  };

  return (
    <section className="linear-panel p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Resume Ingestion &amp; Role Calibration
          </h2>
          <p className="text-sm text-slate-400">
            Upload a multi-page <code className="font-mono text-indigo-300">.pdf</code> or{' '}
            <code className="font-mono text-indigo-300">.docx</code> resume to power ATS scoring, official job matching, and tailored mock interviews.
          </p>
        </div>
        {hasActiveScan && (
          <button
            type="button"
            onClick={onCollapse}
            className="text-xs text-slate-400 hover:text-slate-200 self-start sm:self-center"
          >
            Collapse Uploader
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'h-full min-h-[180px] rounded-xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all',
              isDragging
                ? 'border-indigo-400 bg-indigo-500/10'
                : selectedFile
                  ? 'border-emerald-500/50 bg-emerald-500/5'
                  : 'border-slate-800 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-900/50'
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => validateAndSelectFile(e.target.files?.[0])}
            />

            {selectedFile ? (
              <div className="space-y-2">
                <div className="mx-auto h-11 w-11 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <FileText className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-slate-100">{selectedFile.name}</p>
                <p className="text-xs text-slate-400 font-mono">
                  {(selectedFile.size / 1024).toFixed(1)} KB &bull; Click or drop to replace
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="mx-auto h-11 w-11 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-indigo-400">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-slate-200">
                  Drag &amp; drop your resume here, or <span className="text-indigo-400">browse</span>
                </p>
                <p className="text-xs text-slate-500">Supports .PDF and .DOCX up to 10 MB</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-300">
              Target Placement Role
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => onRoleChange(e.target.value)}
              placeholder="e.g., Python Backend Developer"
              className="linear-input"
            />

            <div className="space-y-1.5">
              <span className="text-[11px] uppercase tracking-wider text-slate-500">
                Quick-Select Roles
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => onRoleChange(role)}
                    className={cn(
                      'px-2.5 py-1 rounded-md text-xs border transition-colors',
                      targetRole === role
                        ? 'bg-indigo-600/25 border-indigo-500/50 text-indigo-200'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    )}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {uploadError && (
            <div className="flex items-start gap-2 rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          <button type="submit" disabled={analyzing} className="linear-btn-primary w-full py-3">
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running ATS &amp; Placement Analysis...
              </>
            ) : (
              <>
                <FileUp className="h-4 w-4" />
                Analyze Resume &amp; Predict Placement
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
