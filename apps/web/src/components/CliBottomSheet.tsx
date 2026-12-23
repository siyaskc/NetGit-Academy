import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  EyeOff,
  Minimize2,
  Terminal as TerminalIcon,
  X,
} from 'lucide-react';
import { DeviceState, NetworkState, getCliPrompt, isInterfaceUp } from '@netgit/engine';
import { TerminalPanel } from './TerminalPanel';

export type CliHeightPreset = 'compact' | 'comfort' | 'split' | 'max';

interface CliBottomSheetProps {
  state: NetworkState;
  selectedDeviceId: string;
  open: boolean;
  poppedOut: boolean;
  heightPreset: CliHeightPreset | null;
  customHeightPx: number;
  draftCommand: string | null;
  focusSignal?: number;
  quickCommands?: string[];
  cliVerifiedNotice?: string | null;
  onToggleOpen: () => void;
  onSetPoppedOut: (val: boolean) => void;
  onSelectPreset: (preset: CliHeightPreset) => void;
  onChangeCustomHeight: (nextPx: number) => void;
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

export function getTerminalTabPrompt(device: DeviceState): string {
  if (
    device.type === 'firewall' ||
    device.catalogId?.startsWith('firewall') ||
    device.catalogId === 'waf'
  ) {
    return `${device.name} #`;
  }
  if (device.type === 'pc' || device.type === 'laptop' || device.type === 'server') {
    return `${device.name.toLowerCase()}$`;
  }
  const suffix = device.cliMode === 'user' ? '>' : '#';
  return `${device.name}${suffix}`;
}

export const CliBottomSheet: React.FC<CliBottomSheetProps> = ({
  state,
  selectedDeviceId,
  open,
  poppedOut,
  heightPreset,
  customHeightPx,
  draftCommand,
  focusSignal,
  quickCommands = [],
  cliVerifiedNotice,
  onToggleOpen,
  onSetPoppedOut,
  onSelectPreset,
  onChangeCustomHeight,
  onConsumeDraftCommand,
  onSelectDevice,
  onRunCommand,
  onApplyPcSettings,
  onAppendInfoLines,
}) => {
  const [resizing, setResizing] = useState(false);
  const activeTabRef = useRef<HTMLButtonElement>(null);

  const devices = Object.values(state.devices);
  const device = state.devices[selectedDeviceId] ?? devices[0];
  const prompt = device ? getCliPrompt(device) : 'CLI>';

  useEffect(() => {
    if (!resizing) return;
    const handleMove = (e: MouseEvent) => {
      const targetHeight = window.innerHeight - e.clientY - 40;
      const maxH = Math.max(240, Math.round(window.innerHeight * 0.85));
      onChangeCustomHeight(Math.max(170, Math.min(maxH, targetHeight)));
    };
    const handleUp = () => setResizing(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [resizing, onChangeCustomHeight]);

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [device?.id]);

  useEffect(() => {
    if (!poppedOut) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSetPoppedOut(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [poppedOut, onSetPoppedOut]);

  if (!device) return null;

  const terminalNode = (
    <TerminalPanel
      state={state}
      selectedDeviceId={device.id}
      draftCommand={draftCommand}
      hideDeviceTabs
      focusSignal={focusSignal}
      quickCommands={quickCommands}
      onConsumeDraftCommand={onConsumeDraftCommand}
      onSelectDevice={onSelectDevice}
      onRunCommand={onRunCommand}
      onApplyPcSettings={onApplyPcSettings}
      onAppendInfoLines={onAppendInfoLines}
    />
  );

  // Floating Pop-Out CLI Window (Centered, Escape & Backdrop Close)
  if (poppedOut) {
    return (
      <>
        <div className="rounded-xl border border-[var(--ng-border)] bg-[var(--ng-surface)] px-3 py-2 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-2 text-[var(--ng-text-muted)]">
            <TerminalIcon className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
            <span>
              CLI popped out ({getTerminalTabPrompt(device)} ·{' '}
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

        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] p-4 flex items-center justify-center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onSetPoppedOut(false);
          }}
        >
          <div className="w-full max-w-4xl h-[82vh] max-h-[85vh] rounded-xl bg-[var(--ng-surface)] border border-[var(--ng-border)] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
                <TerminalIcon className="w-4 h-4 text-[var(--ng-accent)] shrink-0" />
                {devices.map((d) => {
                  const active = d.id === device.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onSelectDevice(d.id)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono border shrink-0 transition-colors ${
                        active
                          ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)] font-semibold'
                          : 'bg-[var(--ng-surface-elevated)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                      }`}
                    >
                      {getTerminalTabPrompt(d)}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {cliVerifiedNotice && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981]">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{cliVerifiedNotice}</span>
                  </span>
                )}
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

  const resolvedHeight = !open
    ? undefined
    : heightPreset === 'max'
      ? '85%'
      : heightPreset === 'split'
        ? '50%'
        : heightPreset === 'compact'
          ? '24%'
          : heightPreset === 'comfort'
            ? '36%'
            : `${customHeightPx}px`;

  return (
    <section
      aria-label="Docked CLI Terminal"
      className="rounded-xl border border-[var(--ng-border)] bg-[var(--ng-surface)] overflow-hidden flex flex-col shrink-0 transition-[height] duration-150"
      style={open ? { height: resolvedHeight, minHeight: heightPreset === 'compact' ? '170px' : '195px' } : undefined}
    >
      {/* Drag Resize Handle */}
      {open && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize CLI terminal height"
          onMouseDown={(e) => {
            e.preventDefault();
            setResizing(true);
          }}
          className="h-1.5 w-full cursor-ns-resize bg-[var(--ng-surface-elevated)] hover:bg-[var(--ng-accent-soft)] transition-colors flex items-center justify-center shrink-0"
          title="Drag to resize CLI terminal height"
        >
          <span className="w-12 h-0.5 rounded-full bg-[var(--ng-border)]" />
        </div>
      )}

      {/* Multi-Device Terminal Header Bar: Prompt Tabs, Sync Badge, Compact / Split (50%) / Maximize (85%) / Hide */}
      <div className="px-3 py-1.5 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)] hover:text-[var(--ng-accent)] transition-colors shrink-0"
            title={open ? 'Collapse CLI Terminal' : 'Open CLI Terminal'}
          >
            <TerminalIcon className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
            <span>CLI</span>
            {open ? (
              <ChevronDown className="w-3.5 h-3.5 text-[var(--ng-text-muted)]" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 text-[var(--ng-text-muted)]" />
            )}
          </button>

          <span className="text-[var(--ng-border)] shrink-0">|</span>

          {/* Dedicated Multi-Device Tabs (All Nodes) */}
          <div className="flex items-center gap-1 min-w-0 overflow-x-auto">
            {devices.map((d) => {
              const active = d.id === device.id;
              const up = Object.keys(d.interfaces).some((iface) =>
                isInterfaceUp(state, d.id, iface)
              );
              return (
                <button
                  key={d.id}
                  ref={active ? activeTabRef : undefined}
                  type="button"
                  onClick={() => {
                    onSelectDevice(d.id);
                    if (!open) onToggleOpen();
                  }}
                  title={`Focus ${d.name} (${getCliPrompt(d)})`}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono border transition-colors shrink-0 whitespace-nowrap ${
                    active
                      ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)] font-semibold'
                      : 'bg-[var(--ng-surface-elevated)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${up ? 'bg-[#10B981]' : 'bg-[#EF4444]'}`}
                  />
                  <span>{getTerminalTabPrompt(d)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Verified Indicator + Height Presets: Compact / Split (50%) / Maximize (85%) / Pop out / Hide */}
        <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
          {cliVerifiedNotice && (
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981] mr-1">
              <CheckCircle2 className="w-3 h-3 shrink-0" />
              <span>{cliVerifiedNotice}</span>
            </span>
          )}

          <div className="inline-flex items-center rounded-md border border-[var(--ng-border)] bg-[var(--ng-bg)] p-0.5">
            {(
              [
                { id: 'compact', label: 'Compact', short: 'Compact' },
                { id: 'split', label: 'Split (50%)', short: 'Split 50%' },
                { id: 'max', label: 'Maximize (85%)', short: 'Max 85%' },
              ] as const
            ).map((preset) => {
              const active = open && heightPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset.id)}
                  title={preset.label}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors ${
                    active
                      ? 'bg-[var(--ng-accent)] text-white'
                      : 'text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                  }`}
                >
                  <span className="hidden xl:inline">{preset.label}</span>
                  <span className="xl:hidden">{preset.short}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onSetPoppedOut(true)}
            title="Pop out CLI window"
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium bg-[var(--ng-surface-elevated)] hover:bg-[var(--ng-accent-soft)] border border-[var(--ng-border)] hover:border-[var(--ng-accent)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]"
          >
            <ExternalLink className="w-3 h-3 text-[var(--ng-accent)]" />
            <span className="hidden md:inline">Pop out</span>
          </button>

          <button
            type="button"
            onClick={onToggleOpen}
            title={open ? 'Hide CLI Terminal' : 'Show CLI Terminal'}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium bg-[var(--ng-surface-elevated)] hover:border-[var(--ng-accent)] border border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]"
          >
            {open ? (
              <>
                <EyeOff className="w-3 h-3" />
                <span>Hide</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3 h-3 text-[var(--ng-accent)]" />
                <span>Show</span>
              </>
            )}
          </button>
        </div>
      </div>

      {open && <div className="flex-1 min-h-0 overflow-hidden">{terminalNode}</div>}
    </section>
  );
};
