import React, { useEffect, useMemo, useState } from 'react';
import {
  DeviceState,
  NetworkState,
  StpSummary,
  findPeerEndpoint,
  getInterfaceStatus,
  isConsolePort,
} from '@netgit/engine';
import { getCatalogDevice, inferCatalogIdFromDevice } from '../devices/deviceCatalog';
import { resolveDeviceAssetUrls } from '../devices/assetResolver';

export interface PortSocketLayout {
  name: string;
  shortLabel: string;
  dx: number;
  dy: number;
  isConsole: boolean;
  isWireless?: boolean;
}

export function getPhysicalPorts(device: DeviceState): string[] {
  return Object.keys(device.interfaces).filter(
    (name) => !name.startsWith('Vlan') && !name.startsWith('Loopback') && !name.includes('.')
  );
}

export function hasConnectedConsolePort(state: NetworkState, device: DeviceState): boolean {
  return getPhysicalPorts(device).some(
    (name) => isConsolePort(name) && Boolean(findPeerEndpoint(state, device.id, name))
  );
}

export function getPortSocketLayouts(
  device: DeviceState,
  showConsolePorts = false
): PortSocketLayout[] {
  const rawPorts = getPhysicalPorts(device);
  const visiblePorts = showConsolePorts
    ? rawPorts
    : rawPorts.filter((p) => !isConsolePort(p));
  const ports = visiblePorts.length > 0 ? visiblePorts : rawPorts;

  const short = (n: string) =>
    n
      .replace(/^Gi/, 'G')
      .replace(/^Fa/, 'F')
      .replace(/^Eth/, 'E')
      .replace(/^Se/, 'S')
      .replace(/^Wlan/, 'WL')
      .replace(/^Con0$/, 'CON')
      .replace(/^RS232$/, '232');

  const count = ports.length;
  const maxSpan = 88;
  const spacing = count <= 1 ? 0 : Math.min(22, Math.floor(maxSpan / (count - 1)));
  const startX = -((count - 1) * spacing) / 2;

  return ports.map((name, idx) => ({
    name,
    shortLabel: short(name),
    dx: Math.round(startX + idx * spacing),
    dy: 20,
    isConsole: isConsolePort(name),
    isWireless: name.startsWith('Wlan'),
  }));
}

export function getPortAbsolutePos(
  device: DeviceState,
  ifaceName: string,
  showConsolePorts = false
): { x: number; y: number } {
  const baseName = ifaceName.includes('.') ? ifaceName.split('.')[0] : ifaceName;
  const includeConsole = showConsolePorts || isConsolePort(baseName);
  const layouts = getPortSocketLayouts(device, includeConsole);
  const found = layouts.find((l) => l.name === baseName);
  if (!found) return { x: device.x, y: device.y };
  return { x: device.x + found.dx, y: device.y + found.dy };
}

export function getPortLedColor(
  state: NetworkState,
  stp: StpSummary,
  device: DeviceState,
  portName: string
): { led: string; statusKind: 'up' | 'blocked' | 'down' | 'unplugged' | 'console' } {
  const iface = device.interfaces[portName];
  if (!iface) return { led: '#71717A', statusKind: 'unplugged' };

  const peer = findPeerEndpoint(state, device.id, portName);
  if (isConsolePort(portName)) {
    return peer
      ? { led: '#38BDF8', statusKind: 'console' }
      : { led: '#71717A', statusKind: 'unplugged' };
  }

  if (!iface.adminUp) {
    return { led: '#EF4444', statusKind: 'down' };
  }

  if (!peer) {
    return { led: '#71717A', statusKind: 'unplugged' };
  }

  const st = getInterfaceStatus(state, device.id, portName);
  if (!st.lineUp) {
    return { led: '#EF4444', statusKind: 'down' };
  }

  const stpState = stp.portStates[`${device.id}:${portName}`];
  if (stpState?.state === 'BLK') {
    return { led: '#F59E0B', statusKind: 'blocked' };
  }

  return { led: '#10B981', statusKind: 'up' };
}

function getDeviceNodeDotColor(state: NetworkState, stp: StpSummary, device: DeviceState): string {
  const dataPorts = getPhysicalPorts(device).filter((p) => !isConsolePort(p));
  let upCount = 0;
  let downFaultCount = 0;
  let blockedCount = 0;
  let linkedCount = 0;

  for (const p of dataPorts) {
    const { statusKind } = getPortLedColor(state, stp, device, p);
    const peer = findPeerEndpoint(state, device.id, p);
    if (peer) linkedCount++;
    if (statusKind === 'up') upCount++;
    else if (statusKind === 'down') downFaultCount++;
    else if (statusKind === 'blocked') blockedCount++;
  }

  if (downFaultCount > 0) return '#EF4444';
  if (upCount > 0 && blockedCount === 0 && upCount === linkedCount) return '#10B981';
  if (upCount > 0 || blockedCount > 0) return '#F59E0B';
  return '#EF4444';
}

interface HardwareChassisProps {
  device: DeviceState;
  state: NetworkState;
  stp: StpSummary;
  selected: boolean;
  selectedPort?: string;
  snapTargetPort?: string;
  cableSource?: { deviceId: string; port: string } | null;
  cableMode: boolean;
  showConsolePorts?: boolean;
  compareMismatch?: boolean;
  onDevicePointerDown: (e: React.PointerEvent<SVGGElement>) => void;
  onDeviceClick: (e: React.MouseEvent<SVGGElement>) => void;
  onPortPointerDown: (e: React.PointerEvent<SVGGElement>, portName: string) => void;
  onPortPointerUp: (e: React.PointerEvent<SVGGElement>, portName: string) => void;
  onPortClick: (e: React.MouseEvent<SVGGElement>, portName: string) => void;
  onPortHover: (portName: string | null) => void;
}

export const HardwareChassis: React.FC<HardwareChassisProps> = ({
  device,
  state,
  stp,
  selected,
  selectedPort,
  snapTargetPort,
  cableSource,
  cableMode,
  showConsolePorts = false,
  compareMismatch,
  onDevicePointerDown,
  onDeviceClick,
  onPortPointerDown,
  onPortPointerUp,
  onPortClick,
  onPortHover,
}) => {
  const effectiveShowConsole = showConsolePorts || hasConnectedConsolePort(state, device);
  const layouts = getPortSocketLayouts(device, effectiveShowConsole);
  const primaryIp = Object.values(device.interfaces).find((i) => i.ipAddress)?.ipAddress;
  const isStpRoot =
    stp.rootBridgeId === device.id && (device.type === 'l2switch' || device.type === 'l3switch');
  const nodeStatusColor = getDeviceNodeDotColor(state, stp, device);

  const catalogId = useMemo(() => inferCatalogIdFromDevice(device), [device]);
  const spec = useMemo(() => getCatalogDevice(catalogId), [catalogId]);
  const assetUrls = useMemo(() => resolveDeviceAssetUrls(catalogId), [catalogId]);
  const [imgFallbackIdx, setImgFallbackIdx] = useState(0);

  useEffect(() => {
    setImgFallbackIdx(0);
  }, [catalogId]);

  const accent = spec?.accentColor ?? 'var(--ng-accent)';
  const strokeFrame = selected ? 'var(--ng-accent)' : 'var(--ng-border)';

  const renderPortSocket = (layout: PortSocketLayout) => {
    const { led, statusKind } = getPortLedColor(state, stp, device, layout.name);
    const isPortSelected = selected && selectedPort === layout.name;
    const isSnapped = snapTargetPort === layout.name;
    const isCableStart =
      cableSource?.deviceId === device.id && cableSource?.port === layout.name;

    return (
      <g
        key={layout.name}
        transform={`translate(${layout.dx}, ${layout.dy})`}
        className="cursor-pointer"
        onPointerDown={(e) => {
          e.stopPropagation();
          onPortPointerDown(e, layout.name);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          onPortPointerUp(e, layout.name);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onPortClick(e, layout.name);
        }}
        onMouseEnter={() => onPortHover(layout.name)}
        onMouseLeave={() => onPortHover(null)}
      >
        <rect x="-10" y="-12" width="20" height="24" fill="transparent" />

        {isSnapped && (
          <circle
            cx="0"
            cy="0"
            r="10.5"
            fill="none"
            stroke="#10B981"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
        )}

        <circle
          cx="0"
          cy="-8.5"
          r="2"
          fill={led}
          className={statusKind === 'up' ? 'animate-pulse' : ''}
        />

        <rect
          x="-6"
          y="-5"
          width="12"
          height="10"
          rx="1.8"
          fill="var(--ng-node-inner)"
          stroke={
            isCableStart
              ? '#10B981'
              : isPortSelected
                ? 'var(--ng-accent)'
                : cableMode
                  ? 'var(--ng-accent-hover)'
                  : layout.isConsole
                    ? '#38BDF8'
                    : layout.isWireless
                      ? 'var(--ng-accent)'
                      : 'var(--ng-border)'
          }
          strokeWidth={isCableStart || isPortSelected ? 1.5 : 1}
        />

        {layout.isConsole ? (
          <circle cx="0" cy="0" r="2" fill="#38BDF8" fillOpacity="0.7" />
        ) : layout.isWireless ? (
          <path
            d="M-3 1.2a4.2 4.2 0 0 1 6 0M-1.5 2.7a2 2 0 0 1 3 0"
            stroke="var(--ng-accent)"
            strokeWidth="1"
            fill="none"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M-3 2.3v-2M-1 2.3v-2M1 2.3v-2M3 2.3v-2"
            stroke="#B48E48"
            strokeWidth="0.85"
            strokeOpacity="0.9"
          />
        )}

        <text
          y="10.5"
          textAnchor="middle"
          fill={isPortSelected || isCableStart ? 'var(--ng-text)' : 'var(--ng-muted)'}
          fontSize="5.4"
          fontFamily="JetBrains Mono, monospace"
        >
          {layout.shortLabel}
        </text>
      </g>
    );
  };

  return (
    <g
      transform={`translate(${device.x}, ${device.y})`}
      className="cursor-grab active:cursor-grabbing"
      onPointerDown={onDevicePointerDown}
      onClick={onDeviceClick}
    >
      {selected && (
        <rect
          x="-62"
          y="-41"
          width="124"
          height="78"
          rx="10"
          fill="none"
          stroke="var(--ng-accent)"
          strokeOpacity="0.6"
          strokeWidth="1.9"
        />
      )}

      {compareMismatch && (
        <rect
          x="-66"
          y="-45"
          width="132"
          height="86"
          rx="12"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.6"
          strokeDasharray="4 3"
        />
      )}

      {/* Uniform High-Contrast Hardware Frame */}
      <rect
        x="-56"
        y="-36"
        width="112"
        height="68"
        rx="7"
        fill="var(--ng-node-fill)"
        stroke={strokeFrame}
        strokeWidth={selected ? 1.8 : 1.15}
      />
      <rect x="-56" y="-36" width="3.5" height="68" rx="1.5" fill={accent} />

      {/* Self-Hosted 3D Device SVG Artwork (centered with badge clearance) */}
      {imgFallbackIdx < assetUrls.length ? (
        <image
          href={assetUrls[imgFallbackIdx]}
          x="-27"
          y="-32"
          width="54"
          height="39"
          preserveAspectRatio="xMidYMid meet"
          onError={() => setImgFallbackIdx((prev) => prev + 1)}
        />
      ) : (
        <g transform="translate(0, -14)">
          <rect
            x="-24"
            y="-14"
            width="48"
            height="28"
            rx="4"
            fill="var(--ng-node-inner)"
            stroke={accent}
            strokeWidth="1.3"
          />
          <text
            y="3"
            textAnchor="middle"
            fill="var(--ng-text)"
            fontSize="8"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            {spec?.shortCode ?? 'DEV'}
          </text>
        </g>
      )}

      {/* Top-right Role / STP Root Pill (clear of artwork & edge accent) */}
      <g transform="translate(51, -30)">
        <text
          x="0"
          y="4"
          textAnchor="end"
          fill={isStpRoot ? 'var(--ng-accent)' : 'var(--ng-muted)'}
          fontSize="5"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          {isStpRoot ? 'ROOT' : spec?.shortCode ?? 'DEV'}
        </text>
      </g>

      {/* Recessed Bottom RJ-45 / SFP / WLAN Port Strip */}
      <rect
        x="-50"
        y="9"
        width="100"
        height="21"
        rx="3"
        fill="var(--ng-node-inner)"
        stroke="var(--ng-border)"
        strokeWidth="0.8"
      />
      {layouts.map(renderPortSocket)}

      {/* Hostname & Vendor/IP Caption Pill (clean clearance below frame/ports) */}
      <g transform="translate(0, 44)">
        <rect
          x="-54"
          y="-7.5"
          width="108"
          height="16.5"
          rx="4"
          fill="var(--ng-surface)"
          stroke={selected ? 'var(--ng-accent)' : 'var(--ng-border)'}
          strokeWidth="1"
        />
        <circle cx="-44" cy="0.7" r="2.6" fill={nodeStatusColor} />
        <text
          x="3"
          y="3.5"
          textAnchor="middle"
          fill="var(--ng-text)"
          fontSize="9"
          fontWeight="600"
          fontFamily="Inter, sans-serif"
        >
          {device.name.length > 13 ? `${device.name.slice(0, 12)}…` : device.name}
        </text>
        {primaryIp && (
          <text
            y="18.5"
            textAnchor="middle"
            fill="var(--ng-muted)"
            fontSize="8"
            fontFamily="JetBrains Mono, monospace"
          >
            {primaryIp}
          </text>
        )}
      </g>
    </g>
  );
};
