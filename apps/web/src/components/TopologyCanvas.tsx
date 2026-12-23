import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Cable,
  Eye,
  EyeOff,
  GitCompare,
  Plus,
  RotateCcw,
  Scissors,
  Send,
  Trash2,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CableType,
  DeviceState,
  DeviceType,
  LabDefinition,
  LabLiveProgress,
  NetworkState,
  PduSimulationTrace,
  computeStpSummary,
  findPeerEndpoint,
  getInterfaceStatus,
  isConsolePort,
  isLinkUp,
} from '@netgit/engine';
import {
  getPortAbsolutePos,
  getPortLedColor,
  getPortSocketLayouts,
  HardwareChassis,
} from './HardwareChassis';

interface TopologyCanvasProps {
  lab?: LabDefinition;
  progress?: LabLiveProgress;
  state: NetworkState;
  selectedDeviceId: string;
  selectedPortName?: string;
  simMode: 'realtime' | 'simulation';
  sandboxMode: boolean;
  pduFrom: string;
  pduTo: string;
  pduProto: 'icmp' | 'tcp' | 'udp';
  pduTrace: PduSimulationTrace | null;
  pduStepIdx: number;
  onStartTrace: () => void;
  onOpenPacketsTab: () => void;
  onInspectPath: () => void;
  onSimulateLinkFlap: () => void;
  onResetFault: () => void;
  onSelectDevice: (deviceId: string, portName?: string) => void;
  onMoveDevice: (deviceId: string, x: number, y: number) => void;
  onConnectPorts: (
    fromDevice: string,
    fromInterface: string,
    toDevice: string,
    toInterface: string,
    cableType?: CableType
  ) => void;
  onDisconnectLink: (linkId: string) => void;
  onAddDevice: (type: DeviceType, x?: number, y?: number) => void;
  onDeleteDevice: (deviceId: string) => void;
  onClearSandbox: () => void;
}

const DEVICE_PICKER_ITEMS: Array<{ type: DeviceType; label: string; short: string }> = [
  { type: 'pc', label: 'PC', short: 'PC' },
  { type: 'laptop', label: 'Laptop', short: 'LAP' },
  { type: 'l2switch', label: 'Switch', short: 'SW' },
  { type: 'router', label: 'Router', short: 'RTR' },
  { type: 'firewall', label: 'Firewall', short: 'FW' },
  { type: 'hub', label: 'Hub', short: 'HUB' },
  { type: 'l3switch', label: 'L3 Switch', short: 'L3' },
  { type: 'server', label: 'Server', short: 'SRV' },
  { type: 'ap', label: 'AP', short: 'AP' },
];

const CABLE_PICKER_ITEMS: Array<{ id: 'auto' | CableType; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'ethernet', label: 'Ethernet' },
  { id: 'trunk', label: 'Trunk' },
  { id: 'serial', label: 'Serial' },
  { id: 'console', label: 'Console' },
];

export const TopologyCanvas: React.FC<TopologyCanvasProps> = ({
  lab,
  progress,
  state,
  selectedDeviceId,
  selectedPortName,
  simMode,
  sandboxMode,
  pduFrom,
  pduTo,
  pduProto,
  pduTrace,
  pduStepIdx,
  onStartTrace,
  onOpenPacketsTab,
  onInspectPath,
  onSimulateLinkFlap,
  onResetFault,
  onSelectDevice,
  onMoveDevice,
  onConnectPorts,
  onDisconnectLink,
  onAddDevice,
  onDeleteDevice,
  onClearSandbox,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [draggingDeviceId, setDraggingDeviceId] = useState<string | null>(null);
  const [dragMoved, setDragMoved] = useState(false);

  const [toolMode, setToolMode] = useState<'select' | 'cable' | 'unplug'>('select');
  const [cableChoice, setCableChoice] = useState<'auto' | CableType>('auto');
  const [cableStart, setCableStart] = useState<{ deviceId: string; port: string } | null>(null);
  const [dragCable, setDragCable] = useState<{
    fromDevice: string;
    fromPort: string;
    x: number;
    y: number;
  } | null>(null);
  const [snapTarget, setSnapTarget] = useState<{
    deviceId: string;
    port: string;
    x: number;
    y: number;
  } | null>(null);

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [panDrag, setPanDrag] = useState<{
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const [hoveredLinkId, setHoveredLinkId] = useState<string | null>(null);
  const [hoveredPort, setHoveredPort] = useState<{ deviceId: string; port: string } | null>(null);
  const [showCableLabels, setShowCableLabels] = useState(true);
  const [showPickerTray, setShowPickerTray] = useState(false);
  const [compareExpected, setCompareExpected] = useState(false);
  const [pduProgress, setPduProgress] = useState<number>(0);

  const stp = useMemo(() => computeStpSummary(state), [state]);
  const devices = Object.values(state.devices);

  useEffect(() => {
    if (cableStart && !state.devices[cableStart.deviceId]) setCableStart(null);
    if (dragCable && !state.devices[dragCable.fromDevice]) setDragCable(null);
    if (hoveredPort && !state.devices[hoveredPort.deviceId]) setHoveredPort(null);
    if (hoveredLinkId && !state.links.some((l) => l.id === hoveredLinkId)) setHoveredLinkId(null);
  }, [state.devices, state.links, cableStart, dragCable, hoveredPort, hoveredLinkId]);

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setCompareExpected(false);
  }, [lab?.id]);

  useEffect(() => {
    if (!pduTrace || pduTrace.hops.length === 0) return;
    setPduProgress(0);
    const start = performance.now();
    let rafId = 0;
    const duration = 550;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setPduProgress(t);
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [pduTrace, pduStepIdx]);

  // Compute expected missing links for Compare Expected overlay without revealing CLI commands
  const missingExpectedLinks = useMemo(() => {
    if (!compareExpected || !lab || sandboxMode) return [];
    const expected: Array<{ fromDevice: string; fromInterface?: string; toDevice: string; toInterface?: string }> = [];
    for (const l of lab.topology.links) {
      expected.push({
        fromDevice: l.from[0],
        fromInterface: l.from[1],
        toDevice: l.to[0],
        toInterface: l.to[1],
      });
    }
    for (const chk of lab.checks) {
      if (chk.type === 'link_exists') {
        expected.push({
          fromDevice: chk.fromDevice,
          fromInterface: chk.fromInterface,
          toDevice: chk.toDevice,
          toInterface: chk.toInterface,
        });
      }
    }
    return expected.filter(
      (exp) =>
        !state.links.some(
          (l) =>
            (l.fromDevice === exp.fromDevice && l.toDevice === exp.toDevice) ||
            (l.fromDevice === exp.toDevice && l.toDevice === exp.fromDevice)
        )
    );
  }, [compareExpected, lab, sandboxMode, state.links]);

  const compareMismatchDevices = useMemo(() => {
    const set = new Set<string>();
    if (!compareExpected) return set;
    for (const m of missingExpectedLinks) {
      set.add(m.fromDevice);
      set.add(m.toDevice);
    }
    return set;
  }, [compareExpected, missingExpectedLinks]);

  const vbW = 900 / zoom;
  const vbH = 390 / zoom;
  const clampPan = (px: number, py: number, z: number) => {
    const maxPanX = Math.max(90, (900 - 900 / z) / 2 + 120);
    const maxPanY = Math.max(50, (390 - 390 / z) / 2 + 70);
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, px)),
      y: Math.max(-maxPanY, Math.min(maxPanY, py)),
    };
  };
  const vbX = pan.x + (900 - vbW) / 2;
  const vbY = pan.y + (390 - vbH) / 2;

  const toSvgCoords = (clientX: number, clientY: number, clampToCanvas = true) => {
    const svg = svgRef.current;
    if (!svg) return { x: 450, y: 195 };
    const rect = svg.getBoundingClientRect();
    const relX = (clientX - rect.left) / Math.max(rect.width, 1);
    const relY = (clientY - rect.top) / Math.max(rect.height, 1);
    const rawX = vbX + relX * vbW;
    const rawY = vbY + relY * vbH;
    if (!clampToCanvas) return { x: rawX, y: rawY };
    return {
      x: Math.max(72, Math.min(828, Math.round(rawX))),
      y: Math.max(42, Math.min(334, Math.round(rawY))),
    };
  };

  const findSnapPort = (
    svgX: number,
    svgY: number,
    excludeDevId?: string,
    maxDist = 24
  ): { deviceId: string; port: string; x: number; y: number } | null => {
    let best: { deviceId: string; port: string; x: number; y: number } | null = null;
    let bestDist = maxDist;
    for (const dev of devices) {
      if (excludeDevId && dev.id === excludeDevId) continue;
      for (const l of getPortSocketLayouts(dev)) {
        const px = dev.x + l.dx;
        const py = dev.y + l.dy;
        const d = Math.hypot(px - svgX, py - svgY);
        if (d <= bestDist) {
          bestDist = d;
          best = { deviceId: dev.id, port: l.name, x: px, y: py };
        }
      }
    }
    return best;
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragCable) {
      const pt = toSvgCoords(e.clientX, e.clientY, false);
      const snapped = findSnapPort(pt.x, pt.y, dragCable.fromDevice, 24);
      setSnapTarget(snapped);
      setDragCable((prev) =>
        prev
          ? {
              ...prev,
              x: snapped ? snapped.x : Math.max(20, Math.min(880, pt.x)),
              y: snapped ? snapped.y : Math.max(15, Math.min(375, pt.y)),
            }
          : null
      );
      return;
    }
    if (draggingDeviceId) {
      setDragMoved(true);
      const { x, y } = toSvgCoords(e.clientX, e.clientY, true);
      onMoveDevice(draggingDeviceId, x, y);
      return;
    }
    if (panDrag) {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const dxSvg = ((e.clientX - panDrag.startClientX) / Math.max(rect.width, 1)) * vbW;
      const dySvg = ((e.clientY - panDrag.startClientY) / Math.max(rect.height, 1)) * vbH;
      setPan(clampPan(panDrag.origX - dxSvg, panDrag.origY - dySvg, zoom));
      return;
    }
    if (toolMode === 'cable' || toolMode === 'unplug') {
      const pt = toSvgCoords(e.clientX, e.clientY, false);
      setSnapTarget(findSnapPort(pt.x, pt.y, cableStart?.deviceId, 20));
    } else if (snapTarget) {
      setSnapTarget(null);
    }
  };

  const chosenCableType = cableChoice === 'auto' ? undefined : cableChoice;

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragCable) {
      const pt = toSvgCoords(e.clientX, e.clientY, false);
      const snapped = findSnapPort(pt.x, pt.y, dragCable.fromDevice, 24);
      if (snapped) {
        onConnectPorts(
          dragCable.fromDevice,
          dragCable.fromPort,
          snapped.deviceId,
          snapped.port,
          chosenCableType
        );
        setCableStart(null);
      }
      setDragCable(null);
      setSnapTarget(null);
    }
    setDraggingDeviceId(null);
    setPanDrag(null);
  };

  const handlePortPointerDown = (
    e: React.PointerEvent<SVGGElement>,
    deviceId: string,
    portName: string
  ) => {
    if (toolMode === 'unplug') return;
    const dev = state.devices[deviceId];
    if (!dev) return;
    const pos = getPortAbsolutePos(dev, portName);
    const existing = findPeerEndpoint(state, deviceId, portName);
    if (!existing || toolMode === 'cable') {
      const pt = toSvgCoords(e.clientX, e.clientY, false);
      setDragCable({
        fromDevice: deviceId,
        fromPort: portName,
        x: pt.x ?? pos.x,
        y: pt.y ?? pos.y,
      });
    }
  };

  const handlePortPointerUp = (
    _e: React.PointerEvent<SVGGElement>,
    deviceId: string,
    portName: string
  ) => {
    if (dragCable && dragCable.fromDevice !== deviceId) {
      onConnectPorts(dragCable.fromDevice, dragCable.fromPort, deviceId, portName, chosenCableType);
      setDragCable(null);
      setCableStart(null);
      setSnapTarget(null);
    } else {
      setDragCable(null);
      setSnapTarget(null);
    }
  };

  const handlePortClick = (deviceId: string, portName: string) => {
    if (toolMode === 'unplug') {
      const peer = findPeerEndpoint(state, deviceId, portName);
      if (peer) onDisconnectLink(peer.link.id);
      return;
    }

    if (toolMode === 'cable') {
      if (!cableStart) {
        setCableStart({ deviceId, port: portName });
      } else if (cableStart.deviceId !== deviceId) {
        onConnectPorts(
          cableStart.deviceId,
          cableStart.port,
          deviceId,
          portName,
          chosenCableType
        );
        setCableStart(null);
      } else {
        setCableStart({ deviceId, port: portName });
      }
      return;
    }

    onSelectDevice(deviceId, portName);
  };

  const activeHop = pduTrace?.hops[pduStepIdx] ?? null;

  const pduDotPos = useMemo(() => {
    if (!activeHop) return null;
    const fromDev = state.devices[activeHop.fromDeviceId];
    const toDev = state.devices[activeHop.toDeviceId];
    if (!fromDev) return null;
    const p1 = getPortAbsolutePos(fromDev, activeHop.fromInterface);
    if (!toDev || activeHop.toInterface === 'DROP') {
      return p1;
    }
    const p2 = getPortAbsolutePos(toDev, activeHop.toInterface);
    const t = pduProgress;
    return {
      x: p1.x + (p2.x - p1.x) * t,
      y: p1.y + (p2.y - p1.y) * t,
    };
  }, [activeHop, pduProgress, state.devices]);

  const hoveredLink = hoveredLinkId ? state.links.find((l) => l.id === hoveredLinkId) : null;
  const inspectedPortData = hoveredPort
    ? (() => {
        const d = state.devices[hoveredPort.deviceId];
        const iface = d?.interfaces[hoveredPort.port];
        if (!d || !iface) return null;
        const st = getInterfaceStatus(state, d.id, iface.name);
        const led = getPortLedColor(state, stp, d, iface.name);
        const peer = findPeerEndpoint(state, d.id, iface.name);
        const stpPort = stp.portStates[`${d.id}:${iface.name}`];
        return { d, iface, st, led, peer, stpPort };
      })()
    : null;

  const trayOpen = sandboxMode || showPickerTray;

  return (
    <section className="flex-1 min-h-0 glass-surface rounded-xl overflow-hidden flex flex-col">
      {/* Slim Canvas Toolbar + Live Topology Comparison + Option Chips */}
      <div className="px-3 py-2 border-b border-[var(--ng-border)] bg-[var(--ng-surface)] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setShowPickerTray((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
              trayOpen
                ? 'bg-[var(--ng-accent)]/15 border-[var(--ng-accent)] text-[var(--ng-text)]'
                : 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
            title="Toggle Packet Tracer Device & Cable Picker Tray"
          >
            <Plus className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
            <span>Devices &amp; Cables</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setToolMode((m) => (m === 'cable' ? 'select' : 'cable'));
              setCableStart(null);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
              toolMode === 'cable'
                ? 'bg-[var(--ng-accent)] border-[var(--ng-accent)] text-white'
                : 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-text)] hover:border-[var(--ng-accent)]'
            }`}
          >
            <Cable className="w-3.5 h-3.5" />
            <span>
              {toolMode === 'cable'
                ? cableStart
                  ? `${cableStart.deviceId}:${cableStart.port} -> Target`
                  : `Wire (${cableChoice})`
                : 'Wire Cable'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setToolMode((m) => (m === 'unplug' ? 'select' : 'unplug'));
              setCableStart(null);
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
              toolMode === 'unplug'
                ? 'bg-[#EF4444]/15 border-[#EF4444] text-[#EF4444]'
                : 'bg-[var(--ng-soft-bg)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
            }`}
            title="Click any cable or socket to unplug"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Unplug</span>
          </button>

          {progress && !sandboxMode && (
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-mono border ${
                progress.connectedCables >= progress.expectedCables &&
                progress.placedDevices >= progress.expectedDevices
                  ? 'bg-[#10B981]/10 border-[#10B981]/35 text-[#10B981]'
                  : 'bg-[#F59E0B]/10 border-[#F59E0B]/35 text-[#F59E0B]'
              }`}
              title="Placed devices & connected cables compared against expected lab topology"
            >
              <span>
                Dev {progress.placedDevices}/{progress.expectedDevices} · Links{' '}
                {progress.connectedCables}/{progress.expectedCables}
              </span>
            </span>
          )}

          {selectedDeviceId && state.devices[selectedDeviceId] && (sandboxMode || showPickerTray) && (
            <button
              type="button"
              onClick={() => onDeleteDevice(selectedDeviceId)}
              className="p-1 rounded-md border border-[var(--ng-border)] bg-[var(--ng-soft-bg)] text-[#EF4444] hover:bg-[#EF4444]/15"
              title="Remove selected device"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          {sandboxMode && (
            <button
              type="button"
              onClick={onClearSandbox}
              className="px-2 py-1 rounded-md text-[11px] text-[var(--ng-muted)] hover:text-[var(--ng-text)] border border-[var(--ng-border)]"
            >
              Clear
            </button>
          )}
        </div>

        {/* Option Chips + Zoom Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {!sandboxMode && (
            <div className="hidden sm:flex items-center gap-1">
              <button
                type="button"
                onClick={onInspectPath}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium border border-[var(--ng-border)] bg-[var(--ng-elevated)] text-[var(--ng-text)] hover:border-[var(--ng-accent)] transition-colors"
                title="Highlight active packet path & trace headers"
              >
                <Activity className="w-3 h-3 text-[#10B981]" />
                <span>Inspect Path</span>
              </button>

              <button
                type="button"
                onClick={onSimulateLinkFlap}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium border border-[var(--ng-border)] bg-[var(--ng-elevated)] text-[var(--ng-text)] hover:border-[#F59E0B] transition-colors"
                title="Flap an active port to test failover & link LED alerts"
              >
                <Zap className="w-3 h-3 text-[#F59E0B]" />
                <span>Simulate Link Flap</span>
              </button>

              <button
                type="button"
                onClick={() => setCompareExpected((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium border transition-colors ${
                  compareExpected
                    ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#F59E0B]'
                    : 'border-[var(--ng-border)] bg-[var(--ng-elevated)] text-[var(--ng-text)] hover:border-[var(--ng-accent)]'
                }`}
                title="Overlay missing expected links gently without giving away CLI commands"
              >
                <GitCompare className="w-3 h-3" />
                <span>Compare Expected</span>
              </button>

              <button
                type="button"
                onClick={onResetFault}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium border border-[var(--ng-border)] bg-[var(--ng-elevated)] text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:border-[var(--ng-accent)] transition-colors"
                title="Reset or re-roll fault scenario"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Fault</span>
              </button>
            </div>
          )}

          <div className="inline-flex items-center rounded-md border border-[var(--ng-border)] bg-[var(--ng-bg)] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                const next = Math.max(0.75, Number((zoom - 0.15).toFixed(2)));
                setZoom(next);
                setPan((p) => clampPan(p.x, p.y, next));
              }}
              title="Zoom Out"
              className="px-1.5 py-1 text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              title="Reset zoom & pan (100%)"
              className="px-1.5 py-1 text-[10px] font-mono text-[var(--ng-muted)] hover:text-[var(--ng-text)] border-x border-[var(--ng-border)]"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => {
                const next = Math.min(2.0, Number((zoom + 0.15).toFixed(2)));
                setZoom(next);
                setPan((p) => clampPan(p.x, p.y, next));
              }}
              title="Zoom In"
              className="px-1.5 py-1 text-[var(--ng-muted)] hover:text-[var(--ng-text)] hover:bg-[var(--ng-soft-hover)]"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCableLabels((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-[var(--ng-muted)] hover:text-[var(--ng-text)] bg-[var(--ng-soft-bg)] border border-[var(--ng-border)]"
            title={showCableLabels ? 'Hide cable badges' : 'Show cable badges'}
          >
            {showCableLabels ? (
              <Eye className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Packet Tracer Device & Cable Picker Tray */}
      {trayOpen && (
        <div className="px-3 py-2 border-b border-[var(--ng-border)] bg-[var(--ng-elevated)] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--ng-muted)] mr-1">
              Devices:
            </span>
            {DEVICE_PICKER_ITEMS.map((item) => (
              <button
                key={item.type}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/netgit-device', item.type);
                }}
                onClick={() => onAddDevice(item.type)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--ng-surface)] hover:border-[var(--ng-accent)] border border-[var(--ng-border)] text-[11px] text-[var(--ng-text)] cursor-grab active:cursor-grabbing shrink-0 transition-colors"
              >
                <span className="font-mono text-[10px] text-[var(--ng-accent)]">{item.short}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--ng-muted)] mr-1">
              Cable:
            </span>
            {CABLE_PICKER_ITEMS.map((cb) => (
              <button
                key={cb.id}
                type="button"
                onClick={() => {
                  setCableChoice(cb.id);
                  setToolMode('cable');
                }}
                className={`px-2 py-1 rounded text-[10px] font-mono border transition-colors ${
                  cableChoice === cb.id
                    ? 'bg-[var(--ng-accent)] text-white border-[var(--ng-accent)]'
                    : 'bg-[var(--ng-surface)] border-[var(--ng-border)] text-[var(--ng-muted)] hover:text-[var(--ng-text)]'
                }`}
              >
                {cb.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Unobstructed Airy Hardware SVG Stage */}
      <div
        className="relative flex-1 min-h-[260px] w-full bg-[var(--ng-bg)] select-none"
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey || e.altKey) {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.1 : -0.1;
            const next = Math.max(0.75, Math.min(2.0, Number((zoom + delta).toFixed(2))));
            setZoom(next);
            setPan((p) => clampPan(p.x, p.y, next));
          }
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const dtype = e.dataTransfer.getData('application/netgit-device') as DeviceType;
          if (dtype) {
            const pt = toSvgCoords(e.clientX, e.clientY, true);
            onAddDevice(dtype, pt.x, pt.y);
          }
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
          preserveAspectRatio="xMidYMid meet"
          className={`w-full h-full touch-none ${panDrag ? 'cursor-grabbing' : 'cursor-default'}`}
          onPointerDown={(e) => {
            if (e.target === svgRef.current || (e.target as SVGElement).id === 'ng-canvas-bg') {
              setPanDrag({
                startClientX: e.clientX,
                startClientY: e.clientY,
                origX: pan.x,
                origY: pan.y,
              });
            }
          }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <defs>
            <pattern id="ng-rack-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="0.95" fill="var(--ng-grid-dot)" />
            </pattern>
          </defs>

          <rect id="ng-canvas-bg" x="-400" y="-300" width="1700" height="990" fill="url(#ng-rack-grid)" />

          {/* Compare Expected Ghost Dashed Links */}
          {compareExpected &&
            missingExpectedLinks.map((exp, idx) => {
              const d1 = state.devices[exp.fromDevice];
              const d2 = state.devices[exp.toDevice];
              if (!d1 || !d2) return null;
              const p1 = exp.fromInterface
                ? getPortAbsolutePos(d1, exp.fromInterface)
                : { x: d1.x, y: d1.y };
              const p2 = exp.toInterface
                ? getPortAbsolutePos(d2, exp.toInterface)
                : { x: d2.x, y: d2.y };
              return (
                <g key={`ghost-${idx}`} className="pointer-events-none">
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#F59E0B"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    strokeOpacity="0.65"
                  />
                  <rect
                    x={(p1.x + p2.x) / 2 - 42}
                    y={(p1.y + p2.y) / 2 - 9}
                    width="84"
                    height="15"
                    rx="4"
                    fill="var(--ng-surface)"
                    stroke="#F59E0B"
                    strokeWidth="0.8"
                  />
                  <text
                    x={(p1.x + p2.x) / 2}
                    y={(p1.y + p2.y) / 2 + 1.5}
                    textAnchor="middle"
                    fill="#F59E0B"
                    fontSize="7"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    Missing Link
                  </text>
                </g>
              );
            })}

          {/* Physical Cables */}
          {state.links.map((link) => {
            const fromDev = state.devices[link.fromDevice];
            const toDev = state.devices[link.toDevice];
            if (!fromDev || !toDev) return null;

            const p1 = getPortAbsolutePos(fromDev, link.fromInterface);
            const p2 = getPortAbsolutePos(toDev, link.toInterface);
            const ctype = link.cableType ?? 'patch';
            const isConsole =
              ctype === 'console' || isConsolePort(link.fromInterface) || isConsolePort(link.toInterface);
            const isWireless =
              ctype === 'wireless' ||
              link.fromInterface.startsWith('Wlan') ||
              link.toInterface.startsWith('Wlan');

            const up = isLinkUp(state, link);
            const fromStp = stp.portStates[`${link.fromDevice}:${link.fromInterface}`];
            const toStp = stp.portStates[`${link.toDevice}:${link.toInterface}`];
            const stpBlocked = fromStp?.state === 'BLK' || toStp?.state === 'BLK';
            const hovered = hoveredLinkId === link.id;
            const isActivePduLink = activeHop?.linkId === link.id;

            const strokeColor = isConsole
              ? '#38BDF8'
              : !up
                ? '#EF4444'
                : stpBlocked
                  ? '#F59E0B'
                  : isWireless || ctype === 'trunk'
                    ? 'var(--ng-accent)'
                    : ctype === 'fiber' || ctype === 'serial'
                      ? '#38BDF8'
                      : '#10B981';

            const dash = isConsole
              ? '4 3'
              : isWireless
                ? '2 4'
                : !up
                  ? '5 4'
                  : ctype === 'crossover' || ctype === 'serial'
                    ? '9 3'
                    : undefined;

            const pairKey = [link.fromDevice, link.toDevice].sort().join('--');
            const siblings = state.links.filter(
              (l) => [l.fromDevice, l.toDevice].sort().join('--') === pairKey
            );
            const siblingIdx = siblings.findIndex((s) => s.id === link.id);

            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;
            const isHorizontal = Math.abs(p1.y - p2.y) < 40;

            let pathD: string;
            let labelX: number;
            let labelY: number;

            if (isHorizontal) {
              const archHeight = 64 + siblingIdx * 38;
              const yCtrl = Math.min(p1.y, p2.y) - archHeight;
              pathD = `M ${p1.x} ${p1.y} C ${p1.x} ${yCtrl}, ${p2.x} ${yCtrl}, ${p2.x} ${p2.y}`;
              labelX = midX;
              labelY = 0.125 * p1.y + 0.75 * yCtrl + 0.125 * p2.y;
            } else {
              const sagX = siblings.length > 1 ? (siblingIdx % 2 === 0 ? -48 : 48) : 18;
              const cx = midX + sagX;
              const cy = midY;
              pathD = `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`;
              labelX = (p1.x + 2 * cx + p2.x) / 4;
              labelY = (p1.y + 2 * cy + p2.y) / 4;
            }

            return (
              <g
                key={link.id}
                className={toolMode === 'unplug' ? 'cursor-pointer' : ''}
                onMouseEnter={() => setHoveredLinkId(link.id)}
                onMouseLeave={() => setHoveredLinkId(null)}
                onClick={() => {
                  if (toolMode === 'unplug') onDisconnectLink(link.id);
                }}
              >
                <path d={pathD} stroke="transparent" strokeWidth="14" fill="none" />
                {(hovered || isActivePduLink) && (
                  <path
                    d={pathD}
                    stroke="var(--ng-cable-halo)"
                    strokeWidth="7.5"
                    fill="none"
                    strokeLinecap="round"
                  />
                )}
                <path
                  d={pathD}
                  stroke={isActivePduLink ? 'var(--ng-accent)' : strokeColor}
                  strokeWidth={isActivePduLink ? 3.2 : hovered ? 3 : 2.1}
                  strokeOpacity={up || isConsole ? 0.92 : 0.78}
                  strokeDasharray={dash}
                  fill="none"
                  strokeLinecap="round"
                />

                {(showCableLabels || hovered) && (
                  <g transform={`translate(${labelX}, ${labelY})`} className="pointer-events-none">
                    <rect
                      x="-34"
                      y="-7.5"
                      width="68"
                      height="14"
                      rx="3"
                      fill="var(--ng-surface)"
                      fillOpacity="0.95"
                      stroke={hovered ? strokeColor : 'var(--ng-border)'}
                      strokeWidth="0.8"
                    />
                    <text
                      textAnchor="middle"
                      y="2.5"
                      fill={hovered ? 'var(--ng-text)' : 'var(--ng-muted)'}
                      fontSize="7"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {link.fromInterface} ↔ {link.toInterface}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Drag-to-Plug Preview Cable */}
          {dragCable &&
            state.devices[dragCable.fromDevice] &&
            (() => {
              const startPos = getPortAbsolutePos(
                state.devices[dragCable.fromDevice],
                dragCable.fromPort
              );
              const isCon = isConsolePort(dragCable.fromPort);
              return (
                <path
                  d={`M ${startPos.x} ${startPos.y} Q ${(startPos.x + dragCable.x) / 2} ${
                    Math.min(startPos.y, dragCable.y) - 45
                  } ${dragCable.x} ${dragCable.y}`}
                  stroke={isCon ? '#38BDF8' : 'var(--ng-accent)'}
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                  fill="none"
                  className="pointer-events-none"
                />
              );
            })()}

          {/* Real Hardware Vector Nodes */}
          {devices.map((dev: DeviceState) => (
            <HardwareChassis
              key={dev.id}
              device={dev}
              state={state}
              stp={stp}
              selected={dev.id === selectedDeviceId}
              selectedPort={dev.id === selectedDeviceId ? selectedPortName : undefined}
              snapTargetPort={snapTarget?.deviceId === dev.id ? snapTarget.port : undefined}
              cableSource={cableStart}
              cableMode={toolMode === 'cable'}
              compareMismatch={compareMismatchDevices.has(dev.id)}
              onDevicePointerDown={(e) => {
                e.stopPropagation();
                setDragMoved(false);
                setDraggingDeviceId(dev.id);
              }}
              onDeviceClick={(e) => {
                e.stopPropagation();
                if (dragMoved) {
                  setDragMoved(false);
                  return;
                }
                if (toolMode === 'select') {
                  onSelectDevice(dev.id);
                }
              }}
              onPortPointerDown={(e, portName) => handlePortPointerDown(e, dev.id, portName)}
              onPortPointerUp={(e, portName) => handlePortPointerUp(e, dev.id, portName)}
              onPortClick={(_e, portName) => handlePortClick(dev.id, portName)}
              onPortHover={(portName) =>
                setHoveredPort(portName ? { deviceId: dev.id, port: portName } : null)
              }
            />
          ))}

          {/* Animated Simulation PDU Envelope */}
          {simMode === 'simulation' && activeHop && pduDotPos && (
            <g transform={`translate(${pduDotPos.x}, ${pduDotPos.y})`} className="pointer-events-none">
              <rect
                x="-11"
                y="-8"
                width="22"
                height="16"
                rx="3"
                fill={
                  activeHop.status === 'drop'
                    ? '#EF4444'
                    : activeHop.direction === 'forward'
                      ? '#7C3AED'
                      : '#10B981'
                }
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
              <path d="M-9 -6L0 1L9 -6" stroke="#FFFFFF" strokeWidth="1.1" fill="none" />
            </g>
          )}

          {devices.length === 0 && (
            <text
              x="450"
              y="195"
              textAnchor="middle"
              fill="var(--ng-muted)"
              fontSize="12"
              fontFamily="Inter, sans-serif"
            >
              Open Devices &amp; Cables above to drop hardware onto the canvas.
            </text>
          )}
        </svg>

        {/* Port Hover Inspector */}
        {inspectedPortData && (
          <div className="pointer-events-none absolute bottom-2.5 left-3 px-3 py-2 rounded-lg bg-[var(--ng-surface)] border border-[var(--ng-border)] text-[11px] font-mono space-y-0.5 shadow-lg max-w-sm">
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: inspectedPortData.led.led }}
              />
              <span className="text-[var(--ng-text)] font-semibold">
                {inspectedPortData.d.name} · {inspectedPortData.iface.name}
              </span>
              <span className="text-[var(--ng-muted)]">
                ({inspectedPortData.iface.speed ?? '1000Mbps'})
              </span>
            </div>
            <div className="text-[var(--ng-muted)]">
              State:{' '}
              <span className="text-[var(--ng-text)]">
                {inspectedPortData.st.statusText}/{inspectedPortData.st.protocolText}
              </span>
              {inspectedPortData.stpPort
                ? ` · STP ${inspectedPortData.stpPort.role}/${inspectedPortData.stpPort.state}`
                : ''}
            </div>
            {inspectedPortData.iface.ipAddress && (
              <div className="text-[#10B981]">
                IP: {inspectedPortData.iface.ipAddress} ({inspectedPortData.iface.subnetMask})
              </div>
            )}
            <div className="text-[var(--ng-muted)]">
              Peer:{' '}
              <span className="text-[var(--ng-text)]">
                {inspectedPortData.peer
                  ? `${state.devices[inspectedPortData.peer.deviceId]?.name}:${inspectedPortData.peer.interfaceName}`
                  : 'Unplugged'}
              </span>
            </div>
          </div>
        )}

        {!inspectedPortData &&
          hoveredLink &&
          state.devices[hoveredLink.fromDevice] &&
          state.devices[hoveredLink.toDevice] && (
            <div className="pointer-events-none absolute bottom-2.5 left-3 px-3 py-1.5 rounded-lg bg-[var(--ng-surface)] border border-[var(--ng-border)] text-[11px] font-mono flex items-center gap-2 shadow-lg">
              <span
                className={`w-2 h-2 rounded-full ${
                  hoveredLink.cableType === 'console'
                    ? 'bg-[#38BDF8]'
                    : isLinkUp(state, hoveredLink)
                      ? 'bg-[#10B981]'
                      : 'bg-[#EF4444]'
                }`}
              />
              <span className="text-[var(--ng-text)]">
                {state.devices[hoveredLink.fromDevice].name}:{hoveredLink.fromInterface} ↔{' '}
                {state.devices[hoveredLink.toDevice].name}:{hoveredLink.toInterface}
              </span>
              <span className="text-[var(--ng-muted)]">[{hoveredLink.cableType ?? 'patch'}]</span>
            </div>
          )}

        {/* Subtle Live Sim Quick Capsule on Canvas */}
        {simMode === 'simulation' && (
          <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--ng-surface)] border border-[#10B981]/45 text-[11px] shadow-lg">
            <Activity className="w-3.5 h-3.5 text-[#10B981]" />
            <span className="font-mono text-[var(--ng-text)]">
              {state.devices[pduFrom]?.name ?? pduFrom} → {state.devices[pduTo]?.name ?? pduTo} (
              {pduProto.toUpperCase()})
            </span>
            <button
              type="button"
              onClick={onStartTrace}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white font-semibold"
            >
              <Send className="w-3 h-3" />
              <span>Send</span>
            </button>
            <button
              type="button"
              onClick={onOpenPacketsTab}
              className="px-2 py-0.5 rounded border border-[var(--ng-border)] bg-[var(--ng-soft-bg)] hover:border-[#10B981] text-[var(--ng-muted)] hover:text-[var(--ng-text)]"
            >
              {activeHop
                ? activeHop.status === 'ok'
                  ? `Hop ${pduStepIdx + 1}/${pduTrace?.hops.length}`
                  : activeHop.dropCategory ?? 'Drop'
                : 'Packets'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
