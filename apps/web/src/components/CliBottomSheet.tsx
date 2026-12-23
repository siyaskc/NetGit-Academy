import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eraser,
  ExternalLink,
  Maximize2,
  Minimize2,
  Terminal as TerminalIcon,
  X,
} from 'lucide-react';
import { NetworkState, getCliPrompt, isInterfaceUp } from '@netgit/engine';
import { TerminalPanel } from './TerminalPanel';

interface CliBottomSheetProps {
  state: NetworkState;
  selectedDeviceId: string;
  open: boolean;
  poppedOut: boolean;
  height: number;
  draftCommand: string | null;
  onToggleOpen: () => void;
  onSetPoppedOut: (val: boolean) => void;
  onChangeHeight: (nextHeight: number) => void;
  onConsumeDraftCommand: () => void;
  onSelectDevice: (deviceId: string) => void;
  onRunCommand: (deviceId: string, command: string) => void;
  onApplyPcSettings: (
    deviceId: string,
    settings: {
      ipAddress: string;
      subnetMask: string;
      defaultGateway?: string;
      dnsServer?: string;
    }
  ) => void;
  onAppendInfoLines: (deviceId: string, lines: string[]) => void;
}

export const CliBottomSheet: React.FC<CliBottomSheetProps> = ({
  state,
  selectedDeviceId,
  open,
  poppedOut,
  height,
  draftCommand,
  onToggleOpen,
  onSetPoppedOut,
  onChangeHeight,
  onConsumeDraftCommand,
  onSelectDevice,
  onRunCommand,
  onApplyPcSettings,
  onAppendInfoLines,
}) => {
  const [resizing, setResizing] = useState(false);

  const devices = Object.values(state.devices);
  const device = state.devices[selectedDeviceId] ?? devices[0];
  const prompt = device ? getCliPrompt(device) : 'CLI>';

  useEffect(() => {
    if (!resizing) return;
    const handleMove = (e: MouseEvent) => {
      const targetHeight = window.innerHeight - e.clientY - 36;
      onChangeHeight(Math.max(180, Math.min(480, targetHeight)));
    };
    const handleUp = () => setResizing(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [resizing, onChangeHeight]);

  if (!device) return null;

  const terminalNode = (
    <TerminalPanel
      state={state}
      selectedDeviceId={device.id}
      draftCommand={draftCommand}
      onConsumeDraftCommand={onConsumeDraftCommand}
      onSelectDevice={onSelectDevice}
      onRunCommand={onRunCommand}
      onApplyPcSettings={onApplyPcSettings}
      onAppendInfoLines={onAppendInfoLines}
    />
  );

  // Floating Pop-Out CLI Sheet Window
  if (poppedOut) {
    return (
      <>
        <div className="rounded-xl border border-[var(--ng-border)] bg-[var(--ng-surface)] px-3 py-2 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 text-[var(--ng-text-muted)]">
            <TerminalIcon className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
            <span>
              CLI popped out ({device.name} ·{' '}
              <code className="text-[var(--ng-accent)]">{prompt}</code>)
            </span>
          </div>
          <button
            type="button"
            onClick={() => onSetPoppedOut(false)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] hover:border-[var(--ng-accent)] text-[var(--ng-text)]"
          >
            <Minimize2 className="w-3 h-3" />
            <span>Dock Back</span>
          </button>
        </div>

        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] p-4 sm:p-8 flex items-center justify-center">
          <div className="w-full max-w-4xl h-[78vh] rounded-xl bg-[var(--ng-surface)] border border-[var(--ng-border)] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ng-text)]">
                <TerminalIcon className="w-4 h-4 text-[var(--ng-accent)]" />
                <span>CLI Console — {device.name}</span>
                <span className="font-mono text-[11px] text-[var(--ng-accent)]">{prompt}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onRunCommand(device.id, 'show ip interface brief')}
                  className="px-2 py-1 rounded text-[11px] font-mono bg-[var(--ng-surface-elevated)] hover:border-[var(--ng-accent)] border border-[var(--ng-border)] text-[var(--ng-text)]"
                >
                  Show
                </button>
                <button
                  type="button"
                  onClick={() => onRunCommand(device.id, 'clear')}
                  className="px-2 py-1 rounded text-[11px] bg-[var(--ng-surface-elevated)] hover:border-[var(--ng-accent)] border border-[var(--ng-border)] text-[var(--ng-text)]"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => onSetPoppedOut(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] bg-[var(--ng-accent-soft)] border border-[var(--ng-accent)] text-[var(--ng-text)]"
                >
                  <Minimize2 className="w-3 h-3" />
                  <span>Dock</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSetPoppedOut(false)}
                  className="p-1 rounded text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]"
                  aria-label="Close popped-out terminal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">{terminalNode}</div>
          </div>
        </div>
      </>
    );
  }

  return (
    <section
      className="rounded-xl border border-[var(--ng-border)] bg-[var(--ng-surface)] overflow-hidden flex flex-col shrink-0"
      style={open ? { height: `${height}px` } : undefined}
    >
      {/* Drag Resize Handle (visible when bottom sheet expanded) */}
      {open && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize CLI bottom sheet"
          onMouseDown={(e) => {
            e.preventDefault();
            setResizing(true);
          }}
          className="h-1.5 w-full cursor-ns-resize bg-[var(--ng-surface-elevated)] hover:bg-[var(--ng-accent-soft)] transition-colors flex items-center justify-center shrink-0"
          title="Drag to resize CLI terminal height"
        >
          <span className="w-10 h-0.5 rounded-full bg-[var(--ng-border)]" />
        </div>
      )}

      {/* Compact Sheet Bar with Quick Presets: Show / Clear / Pop out */}
      <div className="px-3 py-1.5 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0 overflow-x-auto">
          <button
            type="button"
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ng-text)] hover:text-[var(--ng-accent)] transition-colors shrink-0"
          >
            <TerminalIcon className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
            <span>CLI Sheet</span>
            {open ? (
              <ChevronDown className="w-3.5 h-3.5 text-[var(--ng-text-muted)]" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 text-[var(--ng-text-muted)]" />
            )}
          </button>

          <span className="text-[var(--ng-border)]">|</span>

          <div className="flex items-center gap-1 overflow-x-auto">
            {devices.slice(0, 6).map((d) => {
              const active = d.id === device.id;
              const up = Object.keys(d.interfaces).some((iface) =>
                isInterfaceUp(state, d.id, iface)
              );
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    onSelectDevice(d.id);
                    if (!open) onToggleOpen();
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono border transition-colors shrink-0 ${
                    active
                      ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)]'
                      : 'bg-[var(--ng-surface-elevated)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      up ? 'bg-[#10B981]' : 'bg-[#EF4444]'
                    }`}
                  />
                  <span>{d.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Presets: Show, Clear, Pop out */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!open) {
                onToggleOpen();
              } else {
                onRunCommand(device.id, 'show ip interface brief');
              }
            }}
            title={open ? 'Run show ip interface brief' : 'Expand CLI sheet'}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-[var(--ng-surface-elevated)] hover:border-[var(--ng-accent)] border border-[var(--ng-border)] text-[var(--ng-text)]"
          >
            {open ? (
              <span className="font-mono text-[#10B981]">Show</span>
            ) : (
              <>
                <Maximize2 className="w-3 h-3 text-[var(--ng-accent)]" />
                <span>Show</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onRunCommand(device.id, 'clear')}
            title="Clear active device terminal"
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-[var(--ng-surface-elevated)] hover:border-[var(--ng-accent)] border border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]"
          >
            <Eraser className="w-3 h-3" />
            <span>Clear</span>
          </button>

          <button
            type="button"
            onClick={() => onSetPoppedOut(true)}
            title="Pop out CLI terminal window"
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-[var(--ng-surface-elevated)] hover:bg-[var(--ng-accent-soft)] border border-[var(--ng-border)] hover:border-[var(--ng-accent)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]"
          >
            <ExternalLink className="w-3 h-3 text-[var(--ng-accent)]" />
            <span>Pop out</span>
          </button>
        </div>
      </div>

      {open && <div className="flex-1 min-h-0 overflow-hidden">{terminalNode}</div>}
    </section>
  );
};
