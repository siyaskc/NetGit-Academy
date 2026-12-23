import React from 'react';
import {
  Activity,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  SkipForward,
} from 'lucide-react';
import { DeviceState, NetworkState, PduSimulationTrace } from '@netgit/engine';

interface PacketsPanelProps {
  state: NetworkState;
  simMode: 'realtime' | 'simulation';
  onSimModeChange: (mode: 'realtime' | 'simulation') => void;
  pduFrom: string;
  pduTo: string;
  pduProto: 'icmp' | 'tcp' | 'udp';
  onChangeFrom: (devId: string) => void;
  onChangeTo: (devId: string) => void;
  onChangeProto: (proto: 'icmp' | 'tcp' | 'udp') => void;
  pduTrace: PduSimulationTrace | null;
  pduStepIdx: number;
  pduPlaying: boolean;
  liveLoop: boolean;
  onStartTrace: () => void;
  onTogglePlaying: () => void;
  onStepForward: () => void;
  onResetTrace: () => void;
  onToggleLiveLoop: () => void;
  onSelectHop: (idx: number) => void;
}

export const PacketsPanel: React.FC<PacketsPanelProps> = ({
  state,
  simMode,
  onSimModeChange,
  pduFrom,
  pduTo,
  pduProto,
  onChangeFrom,
  onChangeTo,
  onChangeProto,
  pduTrace,
  pduStepIdx,
  pduPlaying,
  liveLoop,
  onStartTrace,
  onTogglePlaying,
  onStepForward,
  onResetTrace,
  onToggleLiveLoop,
  onSelectHop,
}) => {
  const devices: DeviceState[] = Object.values(state.devices);
  const activeHop =
    pduTrace && pduTrace.hops.length > 0
      ? pduTrace.hops[Math.min(pduStepIdx, pduTrace.hops.length - 1)]
      : null;

  return (
    <div className="p-4 sm:p-5 space-y-4 overflow-y-auto h-full">
      {/* Live Simulation Controller */}
      <div className="rounded-xl p-4 bg-[var(--ng-surface)] border border-[var(--ng-border)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ng-text)]">
            <Activity className="w-3.5 h-3.5 text-[#10B981]" />
            <span>PDU Packet Inspector</span>
          </div>

          <button
            type="button"
            onClick={() =>
              onSimModeChange(simMode === 'simulation' ? 'realtime' : 'simulation')
            }
            className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${
              simMode === 'simulation'
                ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
                : 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
          >
            {simMode === 'simulation' ? 'Sim Active' : 'Realtime'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <label className="space-y-1">
            <span className="block text-[10px] text-[var(--ng-muted)]">Source</span>
            <select
              value={pduFrom}
              onChange={(e) => onChangeFrom(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-[var(--ng-input-bg)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="block text-[10px] text-[var(--ng-muted)]">Destination</span>
            <select
              value={pduTo}
              onChange={(e) => onChangeTo(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-[var(--ng-input-bg)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <select
            value={pduProto}
            onChange={(e) => onChangeProto(e.target.value as 'icmp' | 'tcp' | 'udp')}
            className="px-2 py-1.5 rounded bg-[var(--ng-input-bg)] border border-[var(--ng-border)] font-mono text-[var(--ng-text)]"
          >
            <option value="icmp">ICMP Ping</option>
            <option value="tcp">TCP:80 HTTP</option>
            <option value="udp">UDP:53 DNS</option>
          </select>

          <button
            type="button"
            onClick={() => {
              if (simMode !== 'simulation') onSimModeChange('simulation');
              onStartTrace();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white font-semibold flex-1 justify-center"
          >
            <Send className="w-3 h-3" />
            <span>Send PDU</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (simMode !== 'simulation') onSimModeChange('simulation');
              onToggleLiveLoop();
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-[10px] font-mono transition-colors ${
              liveLoop
                ? 'bg-[#10B981]/15 border-[#10B981] text-[#10B981]'
                : 'bg-[var(--ng-input-bg)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
            title="Continuously pulse live packet traces across links"
          >
            <Activity className="w-3 h-3" />
            <span>Live</span>
          </button>
        </div>

        {pduTrace && pduTrace.hops.length > 0 && (
          <div className="flex items-center justify-between pt-1.5 border-t border-[var(--ng-border)] font-mono text-[11px]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlaying}
                className="p-1.5 rounded bg-[var(--ng-input-bg)] border border-[var(--ng-border)] text-[var(--ng-text)] hover:border-[var(--ng-accent)]"
                title={pduPlaying ? 'Pause' : 'Auto-play'}
              >
                {pduPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={onStepForward}
                disabled={pduStepIdx >= pduTrace.hops.length - 1}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--ng-input-bg)] border border-[var(--ng-border)] text-[var(--ng-text)] disabled:opacity-40"
              >
                <span>Step</span>
                <SkipForward className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onResetTrace}
                className="p-1.5 rounded bg-[var(--ng-input-bg)] border border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]"
                title="Reset trace"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
            <span className={pduTrace.success ? 'text-[#10B981]' : 'text-[#EF4444]'}>
              Hop {pduStepIdx + 1}/{pduTrace.hops.length}
            </span>
          </div>
        )}
      </div>

      {/* Active Hop Details */}
      {!pduTrace ? (
        <div className="rounded-xl p-5 border border-dashed border-[var(--ng-border)] text-center space-y-1.5">
          <div className="text-xs font-medium text-[var(--ng-text)]">Ready to Trace</div>
          <p className="text-[11px] text-[var(--ng-muted)] leading-relaxed">
            Pick Source &amp; Destination nodes above and click <strong className="text-[var(--ng-text)]">Send PDU</strong> to animate frames hop-by-hop and inspect MAC/IP headers or exact drop reasons.
          </p>
        </div>
      ) : activeHop ? (
        <>
          <div
            className={`rounded-xl p-4 border space-y-2.5 ${
              activeHop.status === 'ok'
                ? 'bg-[#10B981]/[0.06] border-[#10B981]/35'
                : 'bg-[#EF4444]/[0.07] border-[#EF4444]/35'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                  activeHop.status === 'ok'
                    ? 'bg-[#10B981]/15 text-[#10B981]'
                    : 'bg-[#EF4444]/15 text-[#EF4444]'
                }`}
              >
                {activeHop.status === 'ok'
                  ? 'FORWARDED'
                  : activeHop.dropCategory
                    ? `DROP: ${activeHop.dropCategory}`
                    : 'DROPPED'}
              </span>
              <span className="text-[11px] font-mono text-[var(--ng-muted)]">
                PDU #{activeHop.step} ({activeHop.direction === 'forward' ? 'Request' : 'Reply'})
              </span>
            </div>

            <div className="text-xs font-mono text-[var(--ng-text)]">
              {activeHop.fromDeviceName}:{activeHop.fromInterface} → {activeHop.toDeviceName}:
              {activeHop.toInterface}
            </div>

            <div className="grid grid-cols-1 gap-1.5 pt-2 border-t border-[var(--ng-border)] font-mono text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--ng-muted)]">MAC:</span>
                <span className="text-[var(--ng-text)]">
                  {activeHop.srcMac} → {activeHop.dstMac}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--ng-muted)]">IP:</span>
                <span className="text-[var(--ng-accent)]">
                  {activeHop.srcIp} → {activeHop.dstIp}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[var(--ng-muted)]">TTL / VLAN:</span>
                <span className="text-[#38BDF8]">
                  TTL {activeHop.ttl} · {activeHop.vlanId ? `VLAN ${activeHop.vlanId}` : 'Routed'}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--ng-border)] text-[11px] space-y-1">
              <div className="text-[var(--ng-muted)] font-mono">L2: {activeHop.l2Summary}</div>
              <div className={activeHop.status === 'ok' ? 'text-[#10B981]' : 'text-[#EF4444]'}>
                {activeHop.dropReason ?? activeHop.l3Summary}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[var(--ng-text)]">Hop Timeline</div>
            <div className="space-y-1.5">
              {pduTrace.hops.map((hop, idx) => {
                const selected = idx === pduStepIdx;
                return (
                  <button
                    key={`${hop.step}-${idx}`}
                    type="button"
                    onClick={() => onSelectHop(idx)}
                    className={`w-full text-left px-3 py-2 rounded-lg border font-mono text-[11px] transition-colors ${
                      selected
                        ? 'bg-[var(--ng-accent)]/15 border-[var(--ng-accent)] text-[var(--ng-text)]'
                        : 'bg-[var(--ng-surface)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        #{hop.step} {hop.fromDeviceName}:{hop.fromInterface} → {hop.toDeviceName}
                      </span>
                      <span className={hop.status === 'ok' ? 'text-[#10B981]' : 'text-[#EF4444]'}>
                        {hop.status === 'ok' ? 'OK' : hop.dropCategory ?? 'DROP'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-xl p-4 bg-[#EF4444]/[0.07] border border-[#EF4444]/35 flex items-start gap-2.5 text-xs text-[#EF4444]">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{pduTrace.failureReason ?? 'Trace failed before first hop.'}</span>
        </div>
      )}
    </div>
  );
};
