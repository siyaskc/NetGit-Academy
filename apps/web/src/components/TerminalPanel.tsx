import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Eraser,
  Network,
  Play,
  Sliders,
} from 'lucide-react';
import { DeviceState, NetworkState } from '@netgit/engine';
import {
  getCliPrompt,
  getContextualHelp,
  getModeBadge,
  getTabCompletion,
} from '@netgit/engine';
import { isValidIp, isValidMask } from '@netgit/engine';
import { deviceTypeLabel, isInterfaceUp } from '@netgit/engine';

interface TerminalPanelProps {
  state: NetworkState;
  selectedDeviceId: string;
  draftCommand: string | null;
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

export const TerminalPanel: React.FC<TerminalPanelProps> = ({
  state,
  selectedDeviceId,
  draftCommand,
  onConsumeDraftCommand,
  onSelectDevice,
  onRunCommand,
  onApplyPcSettings,
  onAppendInfoLines,
}) => {
  const devices = Object.values(state.devices);
  const device: DeviceState | undefined = state.devices[selectedDeviceId] ?? devices[0];

  const [input, setInput] = useState('');
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [candidates, setCandidates] = useState<string[]>([]);
  const [showPcForm, setShowPcForm] = useState(true);
  const [pcIp, setPcIp] = useState('');
  const [pcMask, setPcMask] = useState('255.255.255.0');
  const [pcGw, setPcGw] = useState('');
  const [pcDns, setPcDns] = useState('');
  const [pcError, setPcError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Sync PC / Laptop Network Settings Form fields when selected device or its config changes
  const ethPlugged =
    !!device &&
    state.links.some(
      (l) =>
        (l.fromDevice === device.id && l.fromInterface === 'Eth0') ||
        (l.toDevice === device.id && l.toInterface === 'Eth0')
    );
  const wlanPlugged =
    !!device &&
    state.links.some(
      (l) =>
        (l.fromDevice === device.id && l.fromInterface === 'Wlan0') ||
        (l.toDevice === device.id && l.toInterface === 'Wlan0')
    );
  const activeNic = device
    ? device.type === 'laptop' &&
      device.interfaces['Wlan0'] &&
      ((!ethPlugged && wlanPlugged) ||
        (!device.interfaces['Eth0']?.ipAddress &&
          Boolean(device.interfaces['Wlan0']?.ipAddress)))
      ? device.interfaces['Wlan0']
      : device.interfaces['Eth0'] ??
        device.interfaces['Wlan0'] ??
        Object.values(device.interfaces)[0]
    : undefined;

  useEffect(() => {
    if (!device) return;
    setPcIp(activeNic?.ipAddress ?? '');
    setPcMask(activeNic?.subnetMask ?? '255.255.255.0');
    setPcGw(device.defaultGateway ?? '');
    setPcDns(device.dnsServer ?? '');
    setPcError(null);
    setHistoryIdx(-1);
    setCandidates([]);
  }, [
    device?.id,
    device?.defaultGateway,
    device?.dnsServer,
    activeNic?.name,
    activeNic?.ipAddress,
    activeNic?.subnetMask,
  ]);

  // Populate draft command when clicked from Guide "Try" chip
  useEffect(() => {
    if (draftCommand) {
      setInput(draftCommand + ' ');
      onConsumeDraftCommand();
      inputRef.current?.focus();
    }
  }, [draftCommand, onConsumeDraftCommand]);

  // Auto-scroll terminal output
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [device?.terminalLines.length, device?.id]);

  if (!device) {
    return (
      <div className="p-4 text-xs text-[var(--ng-text-muted)]">
        No devices available. Add a device in Sandbox Mode to open a terminal.
      </div>
    );
  }

  const prompt = getCliPrompt(device);
  const isEndHost =
    device.type === 'pc' || device.type === 'laptop' || device.type === 'server';

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      setCandidates([]);
      setHistoryIdx(-1);
      onRunCommand(device.id, input);
      setInput('');
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const res = getTabCompletion(device, input);
      setInput(res.completed);
      setCandidates(res.candidates);
      return;
    }

    if (e.key === '?') {
      e.preventDefault();
      const prefix = input.trim();
      const helpLines = getContextualHelp(device, prefix);
      onAppendInfoLines(device.id, [`${prompt} ${input}?`, ...helpLines]);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (device.commandHistory.length === 0) return;
      const nextIdx =
        historyIdx === -1 ? device.commandHistory.length - 1 : Math.max(0, historyIdx - 1);
      setHistoryIdx(nextIdx);
      setInput(device.commandHistory[nextIdx]);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx === -1) return;
      if (historyIdx >= device.commandHistory.length - 1) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const nextIdx = historyIdx + 1;
        setHistoryIdx(nextIdx);
        setInput(device.commandHistory[nextIdx]);
      }
      return;
    }

    if (e.ctrlKey && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      if (device.cliMode !== 'user' && device.cliMode !== 'privileged') {
        onRunCommand(device.id, 'end');
      }
      setInput('');
      return;
    }

    if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
      e.preventDefault();
      setInput('');
      setCandidates([]);
    }
  };

  const handlePcSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidIp(pcIp)) {
      setPcError('Enter a valid IPv4 address (e.g. 192.168.10.10).');
      return;
    }
    if (!isValidMask(pcMask)) {
      setPcError('Enter a valid Subnet Mask (e.g. 255.255.255.0).');
      return;
    }
    if (pcGw.trim() && !isValidIp(pcGw.trim())) {
      setPcError('Default Gateway must be a valid IPv4 address.');
      return;
    }
    if (pcDns.trim() && !isValidIp(pcDns.trim())) {
      setPcError('DNS Server must be a valid IPv4 address.');
      return;
    }
    setPcError(null);
    onApplyPcSettings(device.id, {
      ipAddress: pcIp.trim(),
      subnetMask: pcMask.trim(),
      defaultGateway: pcGw.trim() || undefined,
      dnsServer: pcDns.trim() || undefined,
    });
    inputRef.current?.focus();
  };

  const handleCopyTerminal = async () => {
    const text = device.terminalLines.map((l) => l.text).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard might be restricted; silently ignore
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Device Selector Strip */}
      <div className="px-3 py-2 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {devices.map((d) => {
            const active = d.id === device.id;
            const anyUp = Object.keys(d.interfaces).some((iname) =>
              isInterfaceUp(state, d.id, iname)
            );
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectDevice(d.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors shrink-0 ${
                  active
                    ? 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)] text-[var(--ng-text)]'
                    : 'bg-[var(--ng-surface-elevated)] border-[var(--ng-border)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    anyUp ? 'bg-[#10B981]' : 'bg-[#EF4444]'
                  }`}
                />
                <span>{d.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] text-[var(--ng-accent)]">
            {getModeBadge(device.cliMode)}
          </span>
          <button
            type="button"
            onClick={handleCopyTerminal}
            title="Copy terminal log"
            className="p-1 rounded text-[var(--ng-text-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-surface-elevated)]"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRunCommand(device.id, 'clear')}
            title="Clear terminal screen"
            className="p-1 rounded text-[var(--ng-text-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-surface-elevated)]"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
          {copied && <span className="text-[10px] text-[#10B981]">Copied</span>}
        </div>
      </div>

      {/* Beginner-Friendly PC / Server Network Settings Form */}
      {isEndHost && (
        <div className="border-b border-[var(--ng-border)] bg-[var(--ng-surface)]">
          <button
            type="button"
            onClick={() => setShowPcForm((v) => !v)}
            className="w-full px-3 py-1.5 flex items-center justify-between text-[11px] font-medium text-[var(--ng-text)] hover:bg-[var(--ng-surface-elevated)]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
              <span>
                {deviceTypeLabel(device.type)} Network Settings Form ({device.name} · Translates to
                CLI)
              </span>
            </span>
            {showPcForm ? (
              <ChevronDown className="w-3.5 h-3.5 text-[var(--ng-text-muted)]" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-[var(--ng-text-muted)]" />
            )}
          </button>

          {showPcForm && (
            <form onSubmit={handlePcSubmit} className="px-3 pb-3 pt-1 space-y-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <label className="space-y-1">
                  <span className="block text-[10px] text-[var(--ng-text-muted)]">IPv4 Address</span>
                  <input
                    type="text"
                    value={pcIp}
                    onChange={(e) => setPcIp(e.target.value)}
                    placeholder="192.168.10.10"
                    className="w-full px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] focus:border-[var(--ng-accent)] focus:outline-none text-xs font-mono text-[var(--ng-text)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[10px] text-[var(--ng-text-muted)]">Subnet Mask</span>
                  <input
                    type="text"
                    value={pcMask}
                    onChange={(e) => setPcMask(e.target.value)}
                    placeholder="255.255.255.0"
                    className="w-full px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] focus:border-[var(--ng-accent)] focus:outline-none text-xs font-mono text-[var(--ng-text)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[10px] text-[var(--ng-text-muted)]">Default Gateway</span>
                  <input
                    type="text"
                    value={pcGw}
                    onChange={(e) => setPcGw(e.target.value)}
                    placeholder="192.168.10.1"
                    className="w-full px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] focus:border-[var(--ng-accent)] focus:outline-none text-xs font-mono text-[var(--ng-text)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="block text-[10px] text-[var(--ng-text-muted)]">DNS Server</span>
                  <input
                    type="text"
                    value={pcDns}
                    onChange={(e) => setPcDns(e.target.value)}
                    placeholder="8.8.8.8"
                    className="w-full px-2 py-1 rounded bg-[var(--ng-surface-elevated)] border border-[var(--ng-border)] focus:border-[var(--ng-accent)] focus:outline-none text-xs font-mono text-[var(--ng-text)]"
                  />
                </label>
              </div>

              {pcError && <div className="text-[11px] text-[#EF4444]">{pcError}</div>}

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onRunCommand(device.id, 'ip dhcp')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border border-[var(--ng-border)] bg-[var(--ng-surface-elevated)] hover:border-[var(--ng-accent)] text-[var(--ng-text-muted)] hover:text-[var(--ng-text)]"
                >
                  <Network className="w-3 h-3" />
                  <span>Request DHCP</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1 rounded text-[11px] font-semibold bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white"
                >
                  <Play className="w-3 h-3" />
                  <span>Apply via CLI</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Interactive CLI Output + Prompt */}
      <div
        ref={scrollRef}
        onClick={() => inputRef.current?.focus()}
        className="flex-1 overflow-y-auto bg-[var(--ng-terminal-bg)] p-3 font-mono text-xs leading-relaxed cursor-text space-y-0.5 min-h-[180px]"
      >
        {device.terminalLines.map((line) => {
          const colorClass =
            line.kind === 'error'
              ? 'text-[#EF4444]'
              : line.kind === 'success'
                ? 'text-[#10B981]'
                : line.kind === 'info'
                  ? 'text-[#F59E0B]'
                  : line.kind === 'system'
                    ? 'text-[#8B5CF6]'
                    : line.kind === 'command'
                      ? 'text-[var(--ng-terminal-text)] font-medium'
                      : 'text-[var(--ng-terminal-muted)]';
          return (
            <div key={line.id} className={`whitespace-pre-wrap break-words ${colorClass}`}>
              {line.text || '\u00A0'}
            </div>
          );
        })}

        {candidates.length > 0 && (
          <div className="text-[11px] text-[#8B5CF6] pt-1">
            Matches: {candidates.join('   ')}
          </div>
        )}

        {/* Active Prompt Input */}
        <div className="flex items-center gap-1.5 pt-1">
          <span className="text-[#8B5CF6] font-semibold shrink-0">{prompt}</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (candidates.length > 0) setCandidates([]);
            }}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            placeholder="Type IOS command (Tab = complete, ? = help)..."
            className="flex-1 bg-transparent border-none outline-none text-[var(--ng-terminal-text)] placeholder:text-[var(--ng-terminal-muted)]/60 font-mono text-xs"
          />
        </div>
      </div>

      {/* Subtle Keyboard Shortcut Bar */}
      <div className="px-3 py-1 border-t border-[var(--ng-border)] bg-[var(--ng-surface)] flex items-center justify-between text-[10px] font-mono text-[var(--ng-text-muted)]">
        <span>Tab: Auto-complete · ?: Context Help · ↑/↓: History · Ctrl+Z: End</span>
        <span>{deviceTypeLabel(device.type)}</span>
      </div>
    </div>
  );
};
