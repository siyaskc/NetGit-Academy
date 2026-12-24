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
  const spacing = count <= 1 ? 0 : Math.min(21, Math.floor(maxSpan / (count - 1)));
  const startX = -((count - 1) * spacing) / 2;

  return ports.map((name, idx) => ({
    name,
    shortLabel: short(name),
    dx: Math.round(startX + idx * spacing),
    dy: 22,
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
  onDeviceDoubleClick?: (e: React.MouseEvent<SVGGElement>) => void;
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
  onDeviceDoubleClick,
  onPortPointerDown,
  onPortPointerUp,
  onPortClick,
  onPortHover,
}) => {
  const effectiveShowConsole = showConsolePorts || hasConnectedConsolePort(state, device);
  const layouts = getPortSocketLayouts(device, effectiveShowConsole);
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

  const renderPortSocket = (layout: PortSocketLayout) => {
    const { led } = getPortLedColor(state, stp, device, layout.name);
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
        onDoubleClick={(e) => e.stopPropagation()}
        onMouseEnter={() => onPortHover(layout.name)}
        onMouseLeave={() => onPortHover(null)}
      >
        <rect x="-10" y="-11" width="20" height="22" fill="transparent" />

        {isSnapped && (
          <circle
            cx="0"
            cy="0"
            r="9.5"
            fill="none"
            stroke="#10B981"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
        )}

        <circle
          cx="0"
          cy="-7"
          r="2"
          fill={led}
        />

        <rect
          x="-5.2"
          y="-3.8"
          width="10.4"
          height="8.4"
          rx="1.8"
          fill="var(--ng-surface)"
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
          strokeWidth={isCableStart || isPortSelected ? 1.4 : 0.9}
        />

        {layout.isConsole ? (
          <circle cx="0" cy="0.4" r="1.8" fill="#38BDF8" fillOpacity="0.7" />
        ) : layout.isWireless ? (
          <path
            d="M-2.8 1.4a3.8 3.8 0 0 1 5.6 0M-1.3 2.8a1.8 1.8 0 0 1 2.6 0"
            stroke="var(--ng-accent)"
            strokeWidth="1"
            fill="none"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M-2.6 2.5v-1.8M-0.9 2.5v-1.8M0.9 2.5v-1.8M2.6 2.5v-1.8"
            stroke="#B48E48"
            strokeWidth="0.85"
            strokeOpacity="0.9"
          />
        )}

        <text
          y="9.6"
          textAnchor="middle"
          fill={isPortSelected || isCableStart ? 'var(--ng-text)' : 'var(--ng-muted)'}
          fontSize="4.9"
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
      onDoubleClick={onDeviceDoubleClick}
    >
      {/* Single Clean Selection Highlight (No Double Border / Backing Card) */}
      {selected && (
        <rect
          x="-50"
          y="-45"
          width="100"
          height="78"
          rx="10"
          fill="var(--ng-accent-soft)"
          fillOpacity="0.32"
          stroke="var(--ng-accent)"
          strokeWidth="1.4"
        />
      )}

      {compareMismatch && !selected && (
        <rect
          x="-50"
          y="-45"
          width="100"
          height="78"
          rx="10"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.4"
          strokeDasharray="4 3"
        />
      )}

      {/* Subtle Grounded Contact Shadow Under Direct Cutout */}
      <ellipse cx="0" cy="9.5" rx="35" ry="4.2" fill="#0F172A" fillOpacity="0.18" />

      {/* Local DSLR Hardware Cutout Rendered Directly on Canvas */}
      {imgFallbackIdx < assetUrls.length ? (
        <image
          href={assetUrls[imgFallbackIdx]}
          x="-46"
          y="-42"
          width="92"
          height="53"
          preserveAspectRatio="xMidYMid meet"
          filter="url(#ng-hardware-shadow)"
          onError={() => setImgFallbackIdx((prev) => prev + 1)}
        />
      ) : (
        <g transform="translate(0, -15)">
          <rect
            x="-24"
            y="-14"
            width="48"
            height="28"
            rx="4"
            fill="var(--ng-surface)"
            stroke="var(--ng-border)"
            strokeWidth="1.2"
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

      {isStpRoot && (
        <g transform="translate(0, -49)">
          <rect
            x="-15"
            y="-5.5"
            width="30"
            height="11"
            rx="3.5"
            fill="var(--ng-surface)"
            stroke="var(--ng-accent)"
            strokeWidth="0.9"
          />
          <text
            y="2.5"
            textAnchor="middle"
            fill="var(--ng-accent)"
            fontSize="6"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            ROOT
          </text>
        </g>
      )}

      {/* Compact Lightweight Port Jacks Directly Beneath Cutout (No Heavy Strip Bar) */}
      {layouts.map(renderPortSocket)}

      {/* Minimal Node Label (Link Status Indicator + Hostname) */}
      <g transform="translate(0, 42)">
        <rect
          x="-47"
          y="-7.5"
          width="94"
          height="16"
          rx="4"
          fill="var(--ng-surface)"
          stroke={selected ? 'var(--ng-accent)' : 'var(--ng-border)'}
          strokeWidth="1"
        />
        <circle cx="-37.5" cy="0.5" r="2.6" fill={nodeStatusColor} />
        <text
          x="4"
          y="3.5"
          textAnchor="middle"
          fill="var(--ng-text)"
          fontSize="9.2"
          fontWeight="600"
          fontFamily="Inter, sans-serif"
        >
          {device.name.length > 12 ? `${device.name.slice(0, 11)}…` : device.name}
        </text>
      </g>
    </g>
  );
};
