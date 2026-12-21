import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Cable,
  Eye,
  EyeOff,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Send,
  SkipForward,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CableType,
  DeviceState,
  DeviceType,
  NetworkState,
  PduSimulationTrace,
  computeStpSummary,
  findPeerEndpoint,
  getInterfaceStatus,
  isConsolePort,
  isLinkUp,
  tracePduSimulation,
} from '@netgit/engine';
import {
  getPortAbsolutePos,
  getPortLedColor,
  getPortSocketLayouts,
  HardwareChassis,
} from './HardwareChassis';

interface TopologyCanvasProps {
  state: NetworkState;
  selectedDeviceId: string;
  selectedPortName?: string;
  simMode: 'realtime' | 'simulation';
  onSimModeChange: (mode: 'realtime' | 'simulation') => void;
  sandboxMode: boolean;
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

const PALETTE_ITEMS: Array<{ type: DeviceType; label: string; short: string }> = [
  { type: 'router', label: 'Router', short: 'RTR' },
  { type: 'l2switch', label: 'L2 Switch', short: 'L2-SW' },
  { type: 'l3switch', label: 'L3 Switch', short: 'L3-SW' },
  { type: 'firewall', label: 'Firewall', short: 'FW' },
  { type: 'pc', label: 'PC', short: 'PC' },
  { type: 'laptop', label: 'Laptop', short: 'LAP' },
  { type: 'server', label: 'Server', short: 'SRV' },
  { type: 'ap', label: 'AP', short: 'AP' },
];

export const TopologyCanvas: React.FC<TopologyCanvasProps> = ({
  state,
  selectedDeviceId,
  selectedPortName,
  simMode,
  onSimModeChange,
  sandboxMode,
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
  const [showPalette, setShowPalette] = useState(false);

  // Realtime vs Live Simulation (Packet Trace) State
  const [pduFrom, setPduFrom] = useState<string>('');
  const [pduTo, setPduTo] = useState<string>('');
  const [pduProto, setPduProto] = useState<'icmp' | 'tcp' | 'udp'>('icmp');
  const [pduTrace, setPduTrace] = useState<PduSimulationTrace | null>(null);
  const [pduStepIdx, setPduStepIdx] = useState<number>(0);
  const [pduPlaying, setPduPlaying] = useState<boolean>(false);
  const [pduProgress, setPduProgress] = useState<number>(0);
  const [liveLoop, setLiveLoop] = useState<boolean>(false);

  const stp = useMemo(() => computeStpSummary(state), [state]);
  const devices = Object.values(state.devices);

  // Release stale cable/selection references if devices or links were deleted
  useEffect(() => {
    if (cableStart && !state.devices[cableStart.deviceId]) setCableStart(null);
    if (dragCable && !state.devices[dragCable.fromDevice]) setDragCable(null);
    if (hoveredPort && !state.devices[hoveredPort.deviceId]) setHoveredPort(null);
    if (hoveredLinkId && !state.links.some((l) => l.id === hoveredLinkId)) setHoveredLinkId(null);
  }, [state.devices, state.links, cableStart, dragCable, hoveredPort, hoveredLinkId]);

  // Sync default PDU From/To when topology changes
  useEffect(() => {
    const ids = Object.keys(state.devices);
    if (ids.length === 0) return;
    if (!state.devices[pduFrom]) setPduFrom(ids[0]);
    if (!state.devices[pduTo] || pduTo === pduFrom) {
      setPduTo(ids[ids.length - 1] ?? ids[0]);
    }
    setPduTrace(null);
    setPduPlaying(false);
    setLiveLoop(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [Object.keys(state.devices).join(',')]);

  // Animate PDU travel along current hop
  useEffect(() => {
    if (!pduTrace || pduTrace.hops.length === 0) return;
    setPduProgress(0);
    const start = performance.now();
    let rafId = 0;
    const duration = 550;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setPduProgress(t);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [pduTrace, pduStepIdx]);

  // Auto-advance when Playing (or restart loop if liveLoop enabled)
  useEffect(() => {
    if (!pduPlaying || !pduTrace) return;
    if (pduStepIdx >= pduTrace.hops.length - 1) {
      if (liveLoop && pduFrom && pduTo) {
        const timer = setTimeout(() => {
          const portOpt =
            pduProto === 'tcp'
              ? { protocol: 'tcp' as const, destPort: 80 }
              : pduProto === 'udp'
                ? { protocol: 'udp' as const, destPort: 53 }
                : { protocol: 'icmp' as const };
          const refreshed = tracePduSimulation(state, pduFrom, pduTo, portOpt);
          setPduTrace(refreshed);
          setPduStepIdx(0);
          setPduPlaying(refreshed.hops.length > 0);
        }, 1200);
        return () => clearTimeout(timer);
      }
      setPduPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setPduStepIdx((i) => Math.min(pduTrace.hops.length - 1, i + 1));
    }, 900);
    return () => clearTimeout(timer);
  }, [pduPlaying, pduStepIdx, pduTrace, liveLoop, pduFrom, pduTo, pduProto, state]);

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

  const chosenCableType = cableChoice === 'auto' ? undefined : cableChoice;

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

  const handleStartTrace = () => {
    if (!pduFrom || !pduTo) return;
    const opts =
      pduProto === 'tcp'
        ? { protocol: 'tcp' as const, destPort: 80 }
        : pduProto === 'udp'
          ? { protocol: 'udp' as const, destPort: 53 }
          : { protocol: 'icmp' as const };
    const trace = tracePduSimulation(state, pduFrom, pduTo, opts);
    setPduTrace(trace);
    setPduStepIdx(0);
    setPduPlaying(trace.hops.length > 0);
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

  const paletteVisible = sandboxMode || showPalette;

  return (
    <section className="glass-surface rounded-xl overflow-hidden flex flex-col shrink-0">
      {/* Hardware Topology Header Bar */}
      <div className="px-3 py-2 border-b border-white/[0.08] bg-[#14141B] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex rounded-md border border-white/[0.1] bg-[#0E0E12] p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => {
                onSimModeChange('realtime');
                setPduPlaying(false);
                setLiveLoop(false);
              }}
              className={`px-2.5 py-0.5 rounded transition-colors ${
                simMode === 'realtime'
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
              }`}
            >
              Realtime
            </button>
            <button
              type="button"
              onClick={() => onSimModeChange('simulation')}
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded transition-colors ${
                simMode === 'simulation'
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
              }`}
            >
              <Activity className="w-3 h-3" />
              <span>Simulation (Trace)</span>
            </button>
          </div>

          <div className="hidden xl:flex items-center gap-2 text-[10px] font-mono text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
              Up
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
              STP Blk
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
              Down
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
              Console
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <select
            value={cableChoice}
            onChange={(e) => setCableChoice(e.target.value as 'auto' | CableType)}
            className="px-2 py-1 rounded-md text-[11px] font-mono bg-[#0E0E12] border border-white/[0.1] text-[#F4F4F5]"
            title="Cable media type"
          >
            <option value="auto">Auto Cable</option>
            <option value="patch">Cat6 Patch</option>
            <option value="crossover">Crossover</option>
            <option value="fiber">Fiber SFP</option>
            <option value="console">Console</option>
            <option value="wireless">Wireless</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setToolMode((m) => (m === 'cable' ? 'select' : 'cable'));
              setCableStart(null);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
              toolMode === 'cable'
                ? 'bg-[#7C3AED] border-[#8B5CF6] text-white'
                : 'bg-white/[0.03] border-white/[0.08] text-[#F4F4F5] hover:border-[#8B5CF6]/50'
            }`}
          >
            <Cable className="w-3.5 h-3.5" />
            <span>
              {toolMode === 'cable'
                ? cableStart
                  ? `${cableStart.deviceId}:${cableStart.port} -> Target`
                  : 'Pick Port A'
                : 'Plug Cable'}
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
                ? 'bg-[#EF4444]/20 border-[#EF4444] text-[#EF4444]'
                : 'bg-white/[0.03] border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5]'
            }`}
            title="Click any cable or connected socket to unplug"
          >
            <Scissors className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Unplug</span>
          </button>

          {!sandboxMode && (
            <button
              type="button"
              onClick={() => setShowPalette((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                showPalette
                  ? 'bg-[#7C3AED]/20 border-[#8B5CF6] text-[#F4F4F5]'
                  : 'bg-white/[0.03] border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5]'
              }`}
              title="Toggle drag-and-drop hardware palette"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Devices</span>
            </button>
          )}

          {sandboxMode && selectedDeviceId && state.devices[selectedDeviceId] && (
            <>
              <button
                type="button"
                onClick={() => onDeleteDevice(selectedDeviceId)}
                className="p-1 rounded-md border border-white/[0.08] bg-white/[0.03] text-[#EF4444] hover:bg-[#EF4444]/15"
                title="Remove selected device"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClearSandbox}
                className="px-2 py-1 rounded-md text-[11px] text-[#A1A1AA] hover:text-[#F4F4F5] border border-white/[0.08]"
              >
                Clear
              </button>
            </>
          )}

          <div className="inline-flex items-center rounded-md border border-white/[0.08] bg-[#0E0E12] overflow-hidden">
            <button
              type="button"
              onClick={() => {
                const next = Math.max(0.75, Number((zoom - 0.15).toFixed(2)));
                setZoom(next);
                setPan((p) => clampPan(p.x, p.y, next));
              }}
              title="Zoom Out"
              className="px-1.5 py-1 text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.05]"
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
              className="px-1.5 py-1 text-[10px] font-mono text-[#A1A1AA] hover:text-[#F4F4F5] border-x border-white/[0.08]"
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
              className="px-1.5 py-1 text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.05]"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCableLabels((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-[#A1A1AA] hover:text-[#F4F4F5] bg-white/[0.03] border border-white/[0.08]"
            title={showCableLabels ? 'Hide cable badges' : 'Show cable badges'}
          >
            {showCableLabels ? (
              <Eye className="w-3.5 h-3.5 text-[#8B5CF6]" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Packet Tracer Drag-and-Drop Hardware Palette */}
      {paletteVisible && (
        <div className="px-3 py-1.5 border-b border-white/[0.08] bg-[#1A1A23] flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#A1A1AA] mr-1">
            Hardware Palette (Drag or Click):
          </span>
          {PALETTE_ITEMS.map((item) => (
            <button
              key={item.type}
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/netgit-device', item.type);
              }}
              onClick={() => onAddDevice(item.type)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0E0E12] hover:bg-[#7C3AED]/20 border border-white/[0.08] hover:border-[#8B5CF6] text-[11px] text-[#F4F4F5] cursor-grab active:cursor-grabbing shrink-0"
            >
              <span className="font-mono text-[10px] text-[#8B5CF6]">{item.short}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Simulation (Packet Trace) Control Bar */}
      {simMode === 'simulation' && (
        <div className="px-3 py-1.5 border-b border-white/[0.08] bg-[#1A1A23] flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#8B5CF6]">
              PDU Trace
            </span>
            <select
              value={pduFrom}
              onChange={(e) => setPduFrom(e.target.value)}
              className="px-2 py-0.5 rounded bg-[#0E0E12] border border-white/[0.12] font-mono text-[#F4F4F5]"
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  Src: {d.name}
                </option>
              ))}
            </select>
            <span className="text-[#A1A1AA]">→</span>
            <select
              value={pduTo}
              onChange={(e) => setPduTo(e.target.value)}
              className="px-2 py-0.5 rounded bg-[#0E0E12] border border-white/[0.12] font-mono text-[#F4F4F5]"
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  Dst: {d.name}
                </option>
              ))}
            </select>
            <select
              value={pduProto}
              onChange={(e) => setPduProto(e.target.value as 'icmp' | 'tcp' | 'udp')}
              className="px-2 py-0.5 rounded bg-[#0E0E12] border border-white/[0.12] font-mono text-[#F4F4F5]"
            >
              <option value="icmp">ICMP Ping</option>
              <option value="tcp">TCP:80 HTTP</option>
              <option value="udp">UDP:53 DNS</option>
            </select>
            <button
              type="button"
              onClick={handleStartTrace}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#7C3AED] hover:bg-[#8B5CF6] text-white font-semibold"
            >
              <Send className="w-3 h-3" />
              <span>Send PDU</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !liveLoop;
                setLiveLoop(next);
                if (next && !pduTrace) {
                  handleStartTrace();
                } else if (next && pduTrace && pduTrace.hops.length > 0) {
                  setPduPlaying(true);
                }
              }}
              title="Continuously pulse live packet traces across the topology"
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-mono transition-colors ${
                liveLoop
                  ? 'bg-[#10B981]/20 border-[#10B981] text-[#10B981]'
                  : 'bg-[#0E0E12] border-white/[0.12] text-[#A1A1AA] hover:text-[#F4F4F5]'
              }`}
            >
              <Activity className="w-3 h-3" />
              <span>Live Stream</span>
            </button>
          </div>

          {pduTrace && (
            <div className="flex items-center gap-1.5 font-mono">
              <button
                type="button"
                onClick={() => setPduPlaying((p) => !p)}
                className="p-1 rounded bg-[#0E0E12] border border-white/[0.1] text-[#F4F4F5] hover:border-[#8B5CF6]"
                title={pduPlaying ? 'Pause' : 'Auto-play'}
              >
                {pduPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPduPlaying(false);
                  setPduStepIdx((i) => Math.min(pduTrace.hops.length - 1, i + 1));
                }}
                disabled={pduStepIdx >= pduTrace.hops.length - 1}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0E0E12] border border-white/[0.1] text-[#F4F4F5] disabled:opacity-40"
              >
                <span>Step</span>
                <SkipForward className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPduPlaying(false);
                  setPduStepIdx(0);
                }}
                className="p-1 rounded bg-[#0E0E12] border border-white/[0.1] text-[#A1A1AA] hover:text-[#F4F4F5]"
                title="Reset trace to hop 1"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
              <span className={pduTrace.success ? 'text-[#10B981]' : 'text-[#EF4444]'}>
                {pduTrace.hops.length > 0
                  ? `Hop ${pduStepIdx + 1}/${pduTrace.hops.length}`
                  : pduTrace.failureReason ?? 'No hops'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Hardware Topology SVG Canvas */}
      <div
        className={`relative w-full bg-[#0E0E12] select-none ${
          simMode === 'simulation' && pduTrace
            ? 'h-[235px] sm:h-[260px] lg:h-[280px]'
            : 'h-[270px] sm:h-[300px] lg:h-[325px]'
        }`}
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
              <circle cx="1.5" cy="1.5" r="0.9" fill="rgba(255,255,255,0.055)" />
            </pattern>
          </defs>

          <rect id="ng-canvas-bg" x="-400" y="-300" width="1700" height="990" fill="url(#ng-rack-grid)" />

          {/* Cables */}
          {state.links.map((link) => {
            const fromDev = state.devices[link.fromDevice];
            const toDev = state.devices[link.toDevice];
            if (!fromDev || !toDev) return null;

            const p1 = getPortAbsolutePos(fromDev, link.fromInterface);
            const p2 = getPortAbsolutePos(toDev, link.toInterface);
            const ctype = link.cableType ?? 'patch';
            const isConsole = ctype === 'console' || isConsolePort(link.fromInterface) || isConsolePort(link.toInterface);
            const isWireless = ctype === 'wireless' || link.fromInterface.startsWith('Wlan') || link.toInterface.startsWith('Wlan');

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
                  : isWireless
                    ? '#8B5CF6'
                    : ctype === 'fiber'
                      ? '#38BDF8'
                      : '#10B981';

            const dash = isConsole
              ? '4 3'
              : isWireless
                ? '2 4'
                : !up
                  ? '5 4'
                  : ctype === 'crossover'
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
                <path
                  d={pathD}
                  stroke={isActivePduLink ? '#8B5CF6' : strokeColor}
                  strokeWidth={isActivePduLink ? 3.2 : hovered ? 3 : 2.1}
                  strokeOpacity={up || isConsole ? 0.9 : 0.72}
                  strokeDasharray={dash}
                  fill="none"
                  strokeLinecap="round"
                />

                {(showCableLabels || hovered) && (
                  <g transform={`translate(${labelX}, ${labelY})`} className="pointer-events-none">
                    <rect
                      x="-32"
                      y="-7.5"
                      width="64"
                      height="14"
                      rx="3"
                      fill="#14141B"
                      fillOpacity={hovered ? 0.96 : 0.88}
                      stroke={hovered ? strokeColor : 'rgba(255,255,255,0.12)'}
                      strokeWidth="0.7"
                    />
                    <text
                      textAnchor="middle"
                      y="2.5"
                      fill={hovered ? '#F4F4F5' : '#A1A1AA'}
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
          {dragCable && state.devices[dragCable.fromDevice] && (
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
                  stroke={isCon ? '#38BDF8' : '#8B5CF6'}
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                  fill="none"
                  className="pointer-events-none"
                />
              );
            })()
          )}

          {/* Hardware Device Chassis */}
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
                fill={activeHop.status === 'drop' ? '#EF4444' : activeHop.direction === 'forward' ? '#7C3AED' : '#10B981'}
                stroke="#F4F4F5"
                strokeWidth="1.2"
              />
              <path d="M-9 -6L0 1L9 -6" stroke="#F4F4F5" strokeWidth="1.1" fill="none" />
            </g>
          )}

          {devices.length === 0 && (
            <text x="450" y="195" textAnchor="middle" fill="#A1A1AA" fontSize="12" fontFamily="Inter, sans-serif">
              Drop hardware from the palette above to build your topology.
            </text>
          )}
        </svg>

        {/* Port Hover Inspector */}
        {inspectedPortData && (
          <div className="pointer-events-none absolute bottom-2.5 left-3 px-3 py-2 rounded-lg bg-[#14141B]/95 border border-white/[0.12] text-[11px] font-mono space-y-0.5 shadow-lg max-w-sm">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: inspectedPortData.led.led }} />
              <span className="text-[#F4F4F5] font-semibold">
                {inspectedPortData.d.name} · {inspectedPortData.iface.name}
              </span>
              <span className="text-[#A1A1AA]">({inspectedPortData.iface.speed ?? '1000Mbps'})</span>
            </div>
            <div className="text-[#A1A1AA]">
              State: <span className="text-[#F4F4F5]">{inspectedPortData.st.statusText}/{inspectedPortData.st.protocolText}</span>
              {inspectedPortData.stpPort ? ` · STP ${inspectedPortData.stpPort.role}/${inspectedPortData.stpPort.state}` : ''}
            </div>
            {inspectedPortData.iface.ipAddress && (
              <div className="text-[#10B981]">
                IP: {inspectedPortData.iface.ipAddress} ({inspectedPortData.iface.subnetMask})
              </div>
            )}
            <div className="text-[#A1A1AA]">
              Peer:{' '}
              <span className="text-[#F4F4F5]">
                {inspectedPortData.peer
                  ? `${state.devices[inspectedPortData.peer.deviceId]?.name}:${inspectedPortData.peer.interfaceName}`
                  : 'Unplugged'}
              </span>
            </div>
          </div>
        )}

        {!inspectedPortData && hoveredLink && state.devices[hoveredLink.fromDevice] && state.devices[hoveredLink.toDevice] && (
          <div className="pointer-events-none absolute bottom-2.5 left-3 px-3 py-1.5 rounded-lg bg-[#14141B]/95 border border-white/[0.12] text-[11px] font-mono flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                hoveredLink.cableType === 'console'
                  ? 'bg-[#38BDF8]'
                  : isLinkUp(state, hoveredLink)
                    ? 'bg-[#10B981]'
                    : 'bg-[#EF4444]'
              }`}
            />
            <span className="text-[#F4F4F5]">
              {state.devices[hoveredLink.fromDevice].name}:{hoveredLink.fromInterface} ↔{' '}
              {state.devices[hoveredLink.toDevice].name}:{hoveredLink.toInterface}
            </span>
            <span className="text-[#A1A1AA]">[{hoveredLink.cableType ?? 'patch'}]</span>
          </div>
        )}
      </div>

      {/* Docked Live Simulation PDU Inspection Strip (zero overlap with chassis SVG) */}
      {simMode === 'simulation' && pduTrace && (
        <div className="px-3 py-2 border-t border-white/[0.08] bg-[#14141B] text-[11px] font-mono flex flex-col gap-1">
          {activeHop ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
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
                  <span className="font-semibold text-[#F4F4F5] shrink-0">
                    PDU #{activeHop.step} ({activeHop.direction === 'forward' ? 'Echo Request' : 'Echo Reply'})
                  </span>
                  <span className="text-[#A1A1AA] truncate">
                    {activeHop.fromDeviceName}:{activeHop.fromInterface} → {activeHop.toDeviceName}:
                    {activeHop.toInterface}
                  </span>
                </div>
                <div className={activeHop.status === 'ok' ? 'text-[#10B981] text-[10px]' : 'text-[#EF4444] text-[10px]'}>
                  {activeHop.dropReason ?? activeHop.l3Summary}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-[#A1A1AA]">
                <span>
                  MAC: <span className="text-[#F4F4F5]">{activeHop.srcMac} → {activeHop.dstMac}</span>
                </span>
                <span>
                  IP: <span className="text-[#8B5CF6]">{activeHop.srcIp} → {activeHop.dstIp}</span>
                </span>
                <span>
                  TTL: <span className="text-[#F4F4F5]">{activeHop.ttl}</span>
                </span>
                <span>
                  VLAN: <span className="text-[#38BDF8]">{activeHop.vlanId ?? 'Routed'}</span>
                </span>
                <span className="truncate">L2: {activeHop.l2Summary}</span>
              </div>
            </>
          ) : (
            <div className="text-[#EF4444]">
              {pduTrace.failureReason ?? 'Trace failed before first hop.'}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
