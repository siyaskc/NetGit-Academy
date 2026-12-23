import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  Terminal as TerminalIcon,
  X,
} from 'lucide-react';
import { DeviceState, NetworkState, getCliPrompt, isInterfaceUp } from '@netgit/engine';
import { TerminalPanel } from './TerminalPanel';

interface CliBottomSheetProps {
  state: NetworkState;
  selectedDeviceId: string;
  open: boolean;
  heightPx: number;
  maximized: boolean;
  draftCommand: string | null;
  focusSignal?: number;
  quickCommands?: string[];
  cliVerifiedNotice?: string | null;
  onToggleOpen: () => void;
  onClose: () => void;
  onToggleMaximized: () => void;
  onChangeHeight: (nextPx: number) => void;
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

export function getTerminalTabLabel(device: DeviceState): string {
  return device.name;
}

export const CliBottomSheet: React.FC<CliBottomSheetProps> = ({
  state,
  selectedDeviceId,
  open,
  heightPx,
  maximized,
  draftCommand,
  focusSignal,
  quickCommands = [],
  cliVerifiedNotice,
  onToggleOpen,
  onClose,
  onToggleMaximized,
  onChangeHeight,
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

  useEffect(() => {
    if (!resizing) return;
    const handleMove = (e: MouseEvent) => {
      const targetHeight = window.innerHeight - e.clientY - 36;
      const maxH = Math.max(220, Math.round(window.innerHeight * 0.78));
      onChangeHeight(Math.max(170, Math.min(maxH, targetHeight)));
    };
    const handleUp = () => setResizing(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [resizing, onChangeHeight]);

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [device?.id]);

  if (!device) return null;

  return (
    <section
      aria-label="Terminal Drawer"
      className="border-t border-[var(--ng-border)] bg-[var(--ng-surface)] overflow-hidden flex flex-col shrink-0"
      style={
        open
          ? { height: maximized ? '65%' : `${heightPx}px`, minHeight: '180px' }
          : undefined
      }
    >
      {/* Single Clean Drag Handle */}
      {open && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize Terminal"
          onMouseDown={(e) => {
            e.preventDefault();
            setResizing(true);
          }}
          className="h-1.5 w-full cursor-ns-resize hover:bg-[var(--ng-accent-soft)] transition-colors flex items-center justify-center shrink-0 border-b border-[var(--ng-border)]/50"
          title="Drag to resize terminal"
        >
          <span className="w-8 h-0.5 rounded-full bg-[var(--ng-border)]" />
        </div>
      )}

      {/* Calm Single-Row Terminal Header */}
      <div className="h-9 px-3 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ng-text)] hover:text-[var(--ng-accent)] shrink-0"
          >
            <TerminalIcon className="w-3.5 h-3.5 text-[var(--ng-muted)]" strokeWidth={1.75} />
            <span>Terminal</span>
            {open ? (
              <ChevronDown className="w-3.5 h-3.5 text-[var(--ng-muted)]" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 text-[var(--ng-muted)]" />
            )}
          </button>

          <span className="text-[var(--ng-border)] select-none shrink-0">|</span>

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
                  title={`${d.name} (${getCliPrompt(d)})`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono transition-colors shrink-0 ${
                    active && open
                      ? 'bg-[var(--ng-elevated)] text-[var(--ng-text)] font-medium border border-[var(--ng-border)]'
                      : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)] border border-transparent'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${up ? 'bg-[#059669]' : 'bg-[#DC2626]'}`}
                  />
                  <span>{getTerminalTabLabel(d)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {cliVerifiedNotice && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-[#047857] bg-[#047857]/10 border border-[#047857]/25">
              <CheckCircle2 className="w-3 h-3" />
              <span>{cliVerifiedNotice}</span>
            </span>
          )}

          {open ? (
            <>
              <button
                type="button"
                onClick={onToggleMaximized}
                title={maximized ? 'Restore height' : 'Expand terminal'}
                aria-label={maximized ? 'Restore height' : 'Expand terminal'}
                className="p-1 rounded text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                {maximized ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                title="Hide Terminal"
                aria-label="Hide Terminal"
                className="p-1 rounded text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onToggleOpen}
              className="px-2 py-0.5 rounded text-[11px] font-medium text-[var(--ng-muted)] hover:text-[var(--ng-text)] border border-[var(--ng-border)] bg-[var(--ng-soft-bg)]"
            >
              Open
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="flex-1 min-h-0 overflow-hidden">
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
        </div>
      )}
    </section>
  );
};
