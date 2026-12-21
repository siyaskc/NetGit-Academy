import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  HardDrive,
  Monitor,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { NetGitLogo } from './NetGitLogo';

interface DownloadModalProps {
  open: boolean;
  onClose: () => void;
  labCount: number;
  moduleCount: number;
  onExportOfflinePack: () => Promise<string>;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({
  open,
  onClose,
  labCount,
  moduleCount,
  onExportOfflinePack,
}) => {
  const [packSha, setPackSha] = useState<string | null>(null);
  if (!open) return null;

  const handleDownloadPack = async () => {
    const sha = await onExportOfflinePack();
    setPackSha(sha);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl rounded-xl bg-[#14141B] border border-white/[0.12] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <NetGitLogo className="w-6 h-6" />
            <div>
              <h2 className="text-sm font-semibold text-[#F4F4F5]">
                Download NetGit Academy Desktop
              </h2>
              <p className="text-[11px] text-[#A1A1AA]">
                Identical `#0E0E12` interface packaged for Windows &amp; Linux with {labCount} offline labs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.05]"
            aria-label="Close download modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg p-4 bg-[#0E0E12] border border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
                  <Monitor className="w-4 h-4 text-[#8B5CF6]" />
                  <span>Windows Desktop (x64)</span>
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] text-[#A1A1AA]">
                  NSIS / Portable
                </span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                Standalone Electron + embedded offline runtime (`desktop/electron-builder.yml`) sharing the exact Web UI and `@netgit/engine`.
              </p>
              <a
                href="https://github.com/siyaskc/NetGit-Academy/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#7C3AED] hover:bg-[#8B5CF6] text-white transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Windows Release (.exe)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="rounded-lg p-4 bg-[#0E0E12] border border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
                  <Terminal className="w-4 h-4 text-[#10B981]" />
                  <span>Linux Desktop (x86_64)</span>
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.05] text-[#A1A1AA]">
                  AppImage / tar.gz
                </span>
              </div>
              <p className="text-[11px] text-[#A1A1AA] leading-relaxed">
                Portable Linux AppImage or PyInstaller single-binary localhost launcher (`desktop/launcher.py`) requiring zero cloud login.
              </p>
              <a
                href="https://github.com/siyaskc/NetGit-Academy/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border border-white/[0.12] bg-white/[0.04] hover:border-[#10B981] text-[#F4F4F5] transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Linux Release (.AppImage)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Offline Lab Pack */}
          <div className="rounded-lg p-4 bg-[#1A1A23] border border-[#8B5CF6]/30 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
                <HardDrive className="w-4 h-4 text-[#8B5CF6]" />
                <span>Offline Lab Pack Archive ({moduleCount} Modules · {labCount} Labs)</span>
              </div>
              <button
                type="button"
                onClick={handleDownloadPack}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#10B981] hover:bg-[#10B981]/90 text-[#0E0E12] shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Offline Pack</span>
              </button>
            </div>
            <p className="text-[11px] text-[#A1A1AA]">
              Generates a self-contained JSON bundle of all {labCount} labs + {moduleCount} lessons with a WebCrypto SHA-256 digest for air-gapped classroom distribution.
            </p>
            {packSha && (
              <div className="px-2.5 py-1.5 rounded bg-[#0E0E12] border border-white/[0.08] font-mono text-[10px] text-[#10B981] break-all flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>SHA-256: {packSha}</span>
              </div>
            )}
          </div>

          {/* SHA-256 Verification Instructions */}
          <div className="rounded-lg p-3.5 bg-[#0E0E12] border border-white/[0.08] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F5]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
              <span>SHA-256 Release Checksum Verification</span>
            </div>
            <div className="space-y-1 font-mono text-[11px] text-[#A1A1AA] bg-[#14141B] p-2.5 rounded border border-white/[0.06]">
              <div>
                <span className="text-[#8B5CF6]"># Windows PowerShell:</span> Get-FileHash NetGit-Academy-Setup-x64.exe -Algorithm SHA256
              </div>
              <div>
                <span className="text-[#10B981]"># Linux / macOS:</span> sha256sum -c desktop/SHA256SUMS.txt
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#A1A1AA] pt-1">
              <a
                href="https://net-git.pages.dev/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#8B5CF6] hover:underline"
              >
                <span>Parent Ecosystem: NetGit Desktop</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <span>•</span>
              <a
                href="https://github.com/siyaskc/NetGit"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#F4F4F5]"
              >
                <span>github.com/siyaskc/NetGit</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
