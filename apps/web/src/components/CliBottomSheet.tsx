import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Columns,
  ExternalLink,
  Maximize2,
  Minimize2,
  PanelBottom,
  Shield,
  Terminal as TerminalIcon,
  X,
} from 'lucide-react';
import { DeviceState, NetworkState, getCliPrompt, getModeBadge, isInterfaceUp } from '@netgit/engine';
import { TerminalPanel } from './TerminalPanel';

export type ConsoleLayoutMode = 'docked' | 'split' | 'floating';

interface CliBottomSheetProps {
  state: NetworkState;
  selectedDeviceId: string;
  open: boolean;
  layoutMode: ConsoleLayoutMode;
  heightPx: number;
  widthPx: number;
  maximized: boolean;
  draftCommand: string | null;
  focusSignal?: number;
  quickCommands?: string[];
  cliVerifiedNotice?: string | null;
  onToggleOpen: () => void;
  onClose: () => void;
  onChangeLayoutMode: (mode: ConsoleLayoutMode) => void;
  onToggleMaximized: () => void;
  onChangeHeight: (nextPx: number) => void;
  onChangeWidth: (nextPx: number) => void;
  onConsumeDraftCommand: () => void;
  onSelectDevice: (deviceId: string) => void;
  onOpenFirewallSummary?: (deviceId: string) => void;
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
  layoutMode,
  heightPx,
  widthPx,
  maximized,
  draftCommand,
  focusSignal,
  quickCommands = [],
  cliVerifiedNotice,
  onToggleOpen,
  onClose,
  onChangeLayoutMode,
  onToggleMaximized,
  onChangeHeight,
  onChangeWidth,
  onConsumeDraftCommand,
  onSelectDevice,
  onOpenFirewallSummary,
  onRunCommand,
  onApplyPcSettings,
  onAppendInfoLines,
}) => {
  const [resizingVertical, setResizingVertical] = useState(false);
  const [resizingSplitWidth, setResizingSplitWidth] = useState(false);
  const [floatPos, setFloatPos] = useState<{ x: number; y: number }>({ x: 84, y: 74 });
  const [floatSize, setFloatSize] = useState<{ w: number; h: number }>({ w: 680, h: 420 });
  const [floatDrag, setFloatDrag] = useState<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const [floatResize, setFloatResize] = useState<{
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const activeTabRef = useRef<HTMLButtonElement>(null);

  const devices = Object.values(state.devices);
  const device = state.devices[selectedDeviceId] ?? devices[0];

  // Docked vertical height resize
  useEffect(() => {
    if (!resizingVertical) return;
    const handleMove = (e: MouseEvent) => {
      const targetHeight = window.innerHeight - e.clientY - 36;
      const maxH = Math.max(220, Math.round(window.innerHeight * 0.78));
      onChangeHeight(Math.max(170, Math.min(maxH, targetHeight)));
    };
    const handleUp = () => setResizingVertical(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [resizingVertical, onChangeHeight]);

  // Split side-by-side width resize
  useEffect(() => {
    if (!resizingSplitWidth) return;
    const handleMove = (e: MouseEvent) => {
      const targetW = window.innerWidth - e.clientX;
      const maxW = Math.max(380, Math.round(window.innerWidth * 0.65));
      onChangeWidth(Math.max(320, Math.min(maxW, targetW)));
    };
    const handleUp = () => setResizingSplitWidth(false);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [resizingSplitWidth, onChangeWidth]);

  // Floating pop-out drag & resize
  useEffect(() => {
    if (!floatDrag && !floatResize) return;
    const handleMove = (e: MouseEvent) => {
      if (floatDrag) {
        const nextX = Math.max(12, Math.min(window.innerWidth - 260, floatDrag.origX + (e.clientX - floatDrag.startX)));
        const nextY = Math.max(48, Math.min(window.innerHeight - 160, floatDrag.origY + (e.clientY - floatDrag.startY)));
        setFloatPos({ x: nextX, y: nextY });
      } else if (floatResize) {
        const nextW = Math.max(420, Math.min(window.innerWidth - floatPos.x - 16, floatResize.origW + (e.clientX - floatResize.startX)));
        const nextH = Math.max(260, Math.min(window.innerHeight - floatPos.y - 16, floatResize.origH + (e.clientY - floatResize.startY)));
        setFloatSize({ w: nextW, h: nextH });
      }
    };
    const handleUp = () => {
      setFloatDrag(null);
      setFloatResize(null);
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [floatDrag, floatResize, floatPos.x, floatPos.y]);

  useEffect(() => {
    activeTabRef.current?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [device?.id]);

  if (!device) return null;

  const isFirewall =
    device.type === 'firewall' ||
    Boolean(device.catalogId?.startsWith('firewall')) ||
    device.catalogId === 'waf';

  const headerBar = (
    <div
      onMouseDown={
        open && layoutMode === 'floating'
          ? (e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              e.preventDefault();
              setFloatDrag({
                startX: e.clientX,
                startY: e.clientY,
                origX: floatPos.x,
                origY: floatPos.y,
              });
            }
          : undefined
      }
      className={`h-9 px-3 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] flex items-center justify-between gap-2 shrink-0 ${
        open && layoutMode === 'floating' ? 'cursor-move select-none' : ''
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <button
          type="button"
          onClick={onToggleOpen}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ng-text)] hover:text-[var(--ng-accent)] shrink-0"
        >
          <TerminalIcon className="w-3.5 h-3.5 text-[var(--ng-accent)]" strokeWidth={1.75} />
          <span>Console</span>
          {layoutMode !== 'floating' &&
            (open ? (
              <ChevronDown className="w-3.5 h-3.5 text-[var(--ng-muted)]" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 text-[var(--ng-muted)]" />
            ))}
        </button>

        <span className="text-[var(--ng-border)] select-none shrink-0">|</span>

        <div className="flex items-center gap-1 min-w-0 overflow-x-auto">
          {devices.map((d) => {
            const active = d.id === device.id;
            const up = Object.keys(d.interfaces).some((iface) => isInterfaceUp(state, d.id, iface));
            return (
              <button
                key={d.id}
                ref={active ? activeTabRef : undefined}
                type="button"
                onClick={() => {
                  onSelectDevice(d.id);
                  if (!open) onToggleOpen();
                }}
                title={`${d.name} · ${getModeBadge(d.cliMode)} (${getCliPrompt(d)})`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono transition-colors shrink-0 ${
                  active && open
                    ? 'bg-[var(--ng-elevated)] text-[var(--ng-text)] font-medium border border-[var(--ng-border)]'
                    : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)] border border-transparent'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${up ? 'bg-[#059669]' : 'bg-[#DC2626]'}`} />
                <span>{getTerminalTabLabel(d)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {cliVerifiedNotice && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-[#047857] bg-[#047857]/10 border border-[#047857]/25">
            <CheckCircle2 className="w-3 h-3" />
            <span>{cliVerifiedNotice}</span>
          </span>
        )}

        {open && isFirewall && onOpenFirewallSummary && (
          <button
            type="button"
            onClick={() => onOpenFirewallSummary(device.id)}
            title="Inspect Firewall Policy & Status Summary"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border border-[var(--ng-border)] bg-[var(--ng-soft-bg)] hover:bg-[var(--ng-soft-hover)] text-[var(--ng-text)]"
          >
            <Shield className="w-3 h-3 text-[var(--ng-accent)]" />
            <span>Policy</span>
          </button>
        )}

        {open ? (
          <>
            <div
              role="group"
              aria-label="Console Window Mode"
              className="inline-flex items-center rounded border border-[var(--ng-border)] bg-[var(--ng-bg)] p-0.5"
            >
              <button
                type="button"
                onClick={() => onChangeLayoutMode('docked')}
                title="Dock console at bottom"
                aria-label="Dock Bottom"
                className={`p-1 rounded transition-colors ${
                  layoutMode === 'docked'
                    ? 'bg-[var(--ng-accent)] text-white'
                    : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                <PanelBottom className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onChangeLayoutMode('split')}
                title="Side-by-side split pane"
                aria-label="Side Split Pane"
                className={`p-1 rounded transition-colors ${
                  layoutMode === 'split'
                    ? 'bg-[var(--ng-accent)] text-white'
                    : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                <Columns className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onChangeLayoutMode('floating')}
                title="Pop-out resizable window"
                aria-label="Pop-out Floating Window"
                className={`p-1 rounded transition-colors ${
                  layoutMode === 'floating'
                    ? 'bg-[var(--ng-accent)] text-white'
                    : 'text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>

            {layoutMode === 'docked' && (
              <button
                type="button"
                onClick={onToggleMaximized}
                title={maximized ? 'Restore height' : 'Expand terminal'}
                aria-label={maximized ? 'Restore height' : 'Expand terminal'}
                className="p-1 rounded text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              >
                {maximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              title="Minimize Console"
              aria-label="Minimize Console"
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
  );

  const terminalBody = (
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
  );

  // Floating Pop-Out Resizable Window (keeps bottom mini tab strip optional or hides nicely)
  if (open && layoutMode === 'floating') {
    return (
      <aside
        aria-label="Pop-out Console Window"
        className="fixed z-40 rounded-lg border border-[var(--ng-border)] bg-[var(--ng-surface)] shadow-2xl flex flex-col overflow-hidden"
        style={{
          left: `${floatPos.x}px`,
          top: `${floatPos.y}px`,
          width: `${floatSize.w}px`,
          height: `${floatSize.h}px`,
        }}
      >
        {headerBar}
        {terminalBody}
        {/* Bottom-right resize grip */}
        <div
          role="separator"
          aria-label="Resize Floating Console"
          onMouseDown={(e) => {
            e.preventDefault();
            setFloatResize({
              startX: e.clientX,
              startY: e.clientY,
              origW: floatSize.w,
              origH: floatSize.h,
            });
          }}
          className="absolute bottom-0 right-0 w-3.5 h-3.5 cursor-nwse-resize"
          title="Drag corner to resize console"
        >
          <span className="block w-2 h-2 border-r-2 border-b-2 border-[var(--ng-muted)]/60 m-1" />
        </div>
      </aside>
    );
  }

  // Side-by-Side Split Pane
  if (open && layoutMode === 'split') {
    return (
      <aside
        aria-label="Side Split Console"
        className="relative h-full border-l border-[var(--ng-border)] bg-[var(--ng-surface)] overflow-hidden flex flex-col shrink-0"
        style={{ width: `${widthPx}px`, minWidth: '320px' }}
      >
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize Split Console"
          onMouseDown={(e) => {
            e.preventDefault();
            setResizingSplitWidth(true);
          }}
          className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-[var(--ng-accent-soft)] z-10"
          title="Drag to resize split console width"
        />
        {headerBar}
        {terminalBody}
      </aside>
    );
  }

  // Docked Bottom Drawer (collapsed or open)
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
      {open && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize Terminal"
          onMouseDown={(e) => {
            e.preventDefault();
            setResizingVertical(true);
          }}
          className="h-1.5 w-full cursor-ns-resize hover:bg-[var(--ng-accent-soft)] transition-colors flex items-center justify-center shrink-0 border-b border-[var(--ng-border)]/50"
          title="Drag to resize terminal"
        >
          <span className="w-8 h-0.5 rounded-full bg-[var(--ng-border)]" />
        </div>
      )}
      {headerBar}
      {open && terminalBody}
    </section>
  );
};
