import React from 'react';
import { DeviceState, NetworkState, StpSummary } from '@netgit/engine';
import {
  findPeerEndpoint,
  getInterfaceStatus,
  isConsolePort,
} from '@netgit/engine';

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

export function getPortSocketLayouts(device: DeviceState): PortSocketLayout[] {
  const ports = getPhysicalPorts(device);
  const short = (n: string) =>
    n
      .replace(/^Gi/, 'G')
      .replace(/^Fa/, 'F')
      .replace(/^Eth/, 'E')
      .replace(/^Se/, 'S')
      .replace(/^Wlan/, 'WL')
      .replace(/^Con0$/, 'CON')
      .replace(/^RS232$/, '232');

  if (device.type === 'pc') {
    return ports.map((name, idx) => ({
      name,
      shortLabel: short(name),
      dx: ports.length === 1 ? 0 : idx === 0 ? -16 : 16,
      dy: 20,
      isConsole: isConsolePort(name),
      isWireless: name.startsWith('Wlan'),
    }));
  }

  if (device.type === 'laptop') {
    return ports.map((name, idx) => ({
      name,
      shortLabel: short(name),
      dx: (idx - (ports.length - 1) / 2) * 24,
      dy: 20,
      isConsole: isConsolePort(name),
      isWireless: name.startsWith('Wlan'),
    }));
  }

  if (device.type === 'ap') {
    return ports.map((name, idx) => ({
      name,
      shortLabel: short(name),
      dx: idx === 0 ? -16 : 16,
      dy: 12,
      isConsole: isConsolePort(name),
      isWireless: name.startsWith('Wlan'),
    }));
  }

  if (device.type === 'server') {
    return ports.map((name, idx) => ({
      name,
      shortLabel: short(name),
      dx: 30 + idx * 18 - (ports.length - 1) * 9,
      dy: 8,
      isConsole: isConsolePort(name),
    }));
  }

  if (device.type === 'router') {
    const ethPorts = ports.filter((p) => !isConsolePort(p));
    const conPorts = ports.filter((p) => isConsolePort(p));
    const allOrdered = [...conPorts, ...ethPorts];
    const spacing = Math.min(20, Math.floor(84 / Math.max(allOrdered.length - 1, 1)));
    const startX = -((allOrdered.length - 1) * spacing) / 2;
    return allOrdered.map((name, idx) => ({
      name,
      shortLabel: short(name),
      dx: startX + idx * spacing,
      dy: 22,
      isConsole: isConsolePort(name),
    }));
  }

  if (device.type === 'hub') {
    const spacing = Math.min(22, Math.floor(72 / Math.max(ports.length - 1, 1)));
    const startX = -((ports.length - 1) * spacing) / 2;
    return ports.map((name, idx) => ({
      name,
      shortLabel: short(name),
      dx: startX + idx * spacing,
      dy: 12,
      isConsole: isConsolePort(name),
    }));
  }

  const ethPorts = ports.filter((p) => !isConsolePort(p));
  const conPorts = ports.filter((p) => isConsolePort(p));
  const layouts: PortSocketLayout[] = [];

  if (conPorts.length > 0) {
    layouts.push({
      name: conPorts[0],
      shortLabel: 'CON',
      dx: -24,
      dy: 7,
      isConsole: true,
    });
  }

  const count = ethPorts.length;
  const startX = count <= 3 ? 0 : -4;
  const step = count <= 3 ? 20 : Math.min(16, Math.floor(58 / Math.max(count - 1, 1)));

  ethPorts.forEach((name, idx) => {
    layouts.push({
      name,
      shortLabel: short(name),
      dx: startX + idx * step,
      dy: 7,
      isConsole: false,
    });
  });

  return layouts;
}

export function getPortAbsolutePos(
  device: DeviceState,
  ifaceName: string
): { x: number; y: number } {
  const baseName = ifaceName.includes('.') ? ifaceName.split('.')[0] : ifaceName;
  const layouts = getPortSocketLayouts(device);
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
  compareMismatch,
  onDevicePointerDown,
  onDeviceClick,
  onPortPointerDown,
  onPortPointerUp,
  onPortClick,
  onPortHover,
}) => {
  const layouts = getPortSocketLayouts(device);
  const primaryIp = Object.values(device.interfaces).find((i) => i.ipAddress)?.ipAddress;
  const isStpRoot =
    stp.rootBridgeId === device.id && (device.type === 'l2switch' || device.type === 'l3switch');
  const nodeStatusColor = getDeviceNodeDotColor(state, stp, device);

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
        <rect x="-9" y="-12" width="18" height="24" fill="transparent" />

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
          cy="-9"
          r="2"
          fill={led}
          className={statusKind === 'up' ? 'animate-pulse' : ''}
        />

        <rect
          x="-6"
          y="-5.5"
          width="12"
          height="10.5"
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
          <circle cx="0" cy="-0.2" r="2.1" fill="#38BDF8" fillOpacity="0.6" />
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
            d="M-3 2.5v-2M-1 2.5v-2M1 2.5v-2M3 2.5v-2"
            stroke="#B48E48"
            strokeWidth="0.8"
            strokeOpacity="0.85"
          />
        )}

        <text
          y="11"
          textAnchor="middle"
          fill={isPortSelected || isCableStart ? 'var(--ng-text)' : 'var(--ng-muted)'}
          fontSize="5.5"
          fontFamily="JetBrains Mono, monospace"
        >
          {layout.shortLabel}
        </text>
      </g>
    );
  };

  const strokeFrame = selected ? 'var(--ng-accent)' : 'var(--ng-border)';

  const renderHardwareVector = () => {
    // PC: crisp desktop monitor + stand + base + NIC sockets
    if (device.type === 'pc') {
      return (
        <g>
          <rect
            x="-44"
            y="-30"
            width="88"
            height="62"
            rx="6"
            fill="var(--ng-node-fill)"
            stroke={strokeFrame}
            strokeWidth={selected ? 1.8 : 1.1}
          />
          {/* Desktop Monitor Frame */}
          <rect
            x="-26"
            y="-23"
            width="52"
            height="28"
            rx="3"
            fill="var(--ng-node-inner)"
            stroke="var(--ng-accent)"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <path
            d="M-18 -15h20M-18 -10h30M-18 -5h14"
            stroke="var(--ng-accent)"
            strokeOpacity="0.6"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Monitor Stand & Base */}
          <path
            d="M-4 5v4M4 5v4M-12 9h24"
            stroke="var(--ng-muted)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="20" cy="-18" r="1.6" fill="#10B981" />
          {layouts.map(renderPortSocket)}
        </g>
      );
    }

    // Laptop: crisp clamshell lid + tilted keyboard deck
    if (device.type === 'laptop') {
      return (
        <g>
          <rect
            x="-46"
            y="-30"
            width="92"
            height="62"
            rx="6"
            fill="var(--ng-node-fill)"
            stroke={strokeFrame}
            strokeWidth={selected ? 1.8 : 1.1}
          />
          <rect
            x="-26"
            y="-23"
            width="52"
            height="23"
            rx="2.5"
            fill="var(--ng-node-inner)"
            stroke="var(--ng-accent)"
            strokeOpacity="0.6"
            strokeWidth="1.2"
          />
          <path
            d="M-18 -16h24M-18 -11h32"
            stroke="#38BDF8"
            strokeOpacity="0.7"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <polygon
            points="-26,1 26,1 32,8 -32,8"
            fill="var(--ng-node-inner)"
            stroke="var(--ng-border)"
            strokeWidth="1"
          />
          {layouts.map(renderPortSocket)}
        </g>
      );
    }

    // Router: classic cylindrical/circular router node with 4-way routing arrows
    if (device.type === 'router') {
      return (
        <g>
          <rect
            x="-54"
            y="-29"
            width="108"
            height="63"
            rx="8"
            fill="var(--ng-node-fill)"
            stroke={strokeFrame}
            strokeWidth={selected ? 1.8 : 1.1}
          />
          {/* Router Circular Disc + 4-Way Routing Arrows */}
          <circle
            cx="0"
            cy="-9"
            r="15"
            fill="var(--ng-node-inner)"
            stroke="var(--ng-accent)"
            strokeWidth="1.5"
          />
          <path
            d="M-7 -9h14M0 -16v14M-7 -9l3 -2.5M-7 -9l3 2.5M7 -9l-3 -2.5M7 -9l-3 2.5M0 -16l-2.5 3M0 -16l2.5 3M0 -2l-2.5 -3M0 -2l2.5 -3"
            stroke="var(--ng-accent-hover)"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="-40"
            y="-15"
            fill="var(--ng-muted)"
            fontSize="6"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            RTR
          </text>
          {layouts.map(renderPortSocket)}
        </g>
      );
    }

    // Hub: multi-port repeater chassis with shared straight bus bar
    if (device.type === 'hub') {
      return (
        <g>
          <rect
            x="-56"
            y="-24"
            width="112"
            height="48"
            rx="5"
            fill="var(--ng-node-fill)"
            stroke={strokeFrame}
            strokeWidth={selected ? 1.8 : 1.1}
          />
          <rect x="-56" y="-24" width="3.5" height="48" rx="1.5" fill="#F59E0B" />
          <path
            d="M-36 -11h72"
            stroke="#F59E0B"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {[-28, -10, 10, 28].map((nx) => (
            <circle key={nx} cx={nx} cy="-11" r="2.2" fill="#F59E0B" />
          ))}
          <text
            x="-46"
            y="-9"
            fill="var(--ng-text)"
            fontSize="6.2"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
          >
            HUB
          </text>
          {layouts.map(renderPortSocket)}
        </g>
      );
    }

    // Access Point: wireless dual-antenna unit
    if (device.type === 'ap') {
      return (
        <g>
          <path
            d="M-26 -20v-8M26 -20v-8"
            stroke="var(--ng-accent)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="-26" cy="-29" r="2" fill="var(--ng-accent)" />
          <circle cx="26" cy="-29" r="2" fill="var(--ng-accent)" />
          <rect
            x="-46"
            y="-20"
            width="92"
            height="46"
            rx="6"
            fill="var(--ng-node-fill)"
            stroke={strokeFrame}
            strokeWidth={selected ? 1.8 : 1.1}
          />
          <text
            x="0"
            y="-7"
            textAnchor="middle"
            fill="var(--ng-text)"
            fontSize="6.5"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            WAP-AC
          </text>
          {layouts.map(renderPortSocket)}
        </g>
      );
    }

    // Server: 2U rack tower
    if (device.type === 'server') {
      return (
        <g>
          <rect
            x="-58"
            y="-24"
            width="116"
            height="48"
            rx="4"
            fill="var(--ng-node-fill)"
            stroke={strokeFrame}
            strokeWidth={selected ? 1.8 : 1.1}
          />
          {[-48, -28, -8].map((bx, i) => (
            <g key={i} transform={`translate(${bx}, -4)`}>
              <rect
                x="0"
                y="-12"
                width="16"
                height="26"
                rx="1.5"
                fill="var(--ng-node-inner)"
                stroke="var(--ng-border)"
                strokeWidth="0.9"
              />
              <path d="M3 -7h10M3 -3h10M3 1h10" stroke="var(--ng-muted)" strokeWidth="1" />
              <circle cx="12" cy="9" r="1.3" fill="#10B981" />
            </g>
          ))}
          <text
            x="30"
            y="-12"
            textAnchor="middle"
            fill="var(--ng-muted)"
            fontSize="6.5"
            fontFamily="JetBrains Mono, monospace"
          >
            SRV
          </text>
          {layouts.map(renderPortSocket)}
        </g>
      );
    }

    // Switch (l2switch / l3switch) OR Firewall
    const isFirewall = device.type === 'firewall';
    const roleTag = device.type === 'l2switch' ? 'L2-SW' : device.type === 'l3switch' ? 'L3-SW' : 'FW';
    const accentStrip = isFirewall
      ? '#F59E0B'
      : device.type === 'l3switch'
        ? '#10B981'
        : '#38BDF8';

    return (
      <g>
        <rect
          x="-60"
          y="-24"
          width="120"
          height="48"
          rx="4"
          fill="var(--ng-node-fill)"
          stroke={strokeFrame}
          strokeWidth={selected ? 1.8 : 1.1}
        />
        <rect x="-60" y="-24" width="3.5" height="48" rx="1.5" fill={accentStrip} />

        {/* Icon Box on left: Brick wall / shield for Firewall OR opposing switch arrows */}
        {isFirewall ? (
          <g transform="translate(-41, -7)">
            <rect
              x="-11"
              y="-10"
              width="22"
              height="16"
              rx="2"
              fill="var(--ng-node-inner)"
              stroke="#F59E0B"
              strokeOpacity="0.7"
              strokeWidth="1"
            />
            <path
              d="M-10 -4h20M-10 1h20M-3 -10v6M4 -4v5M-4 1v5"
              stroke="#F59E0B"
              strokeOpacity="0.75"
              strokeWidth="0.9"
            />
          </g>
        ) : (
          <g transform="translate(-41, -7)">
            <rect
              x="-11"
              y="-10"
              width="22"
              height="16"
              rx="2"
              fill="var(--ng-node-inner)"
              stroke={accentStrip}
              strokeOpacity="0.65"
              strokeWidth="1"
            />
            {/* Opposing horizontal port arrows */}
            <path
              d="M-7 -5h13M6 -5l-2.5 -2M6 -5l-2.5 2M7 1h-13M-6 1l2.5 -2M-6 1l2.5 2"
              stroke={accentStrip}
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}

        <text
          x="-41"
          y="10"
          textAnchor="middle"
          fill="var(--ng-text)"
          fontSize="6"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          {roleTag}
        </text>
        {isStpRoot && (
          <text
            x="-41"
            y="18"
            textAnchor="middle"
            fill="var(--ng-accent)"
            fontSize="5"
            fontFamily="JetBrains Mono, monospace"
          >
            ROOT
          </text>
        )}

        {/* Recessed Socket Bay */}
        <rect
          x="-24"
          y="-13"
          width="79"
          height="32"
          rx="2.5"
          fill="var(--ng-node-inner)"
          stroke="var(--ng-border)"
          strokeWidth="0.8"
        />

        {layouts.map(renderPortSocket)}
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
          x={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? -52 : -66}
          y={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? -35 : -30}
          width={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? 104 : 132}
          height={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? 70 : 60}
          rx="9"
          fill="none"
          stroke="var(--ng-accent)"
          strokeOpacity="0.6"
          strokeWidth="1.8"
        />
      )}

      {compareMismatch && (
        <rect
          x={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? -56 : -70}
          y={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? -39 : -34}
          width={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? 112 : 140}
          height={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? 78 : 68}
          rx="11"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.6"
          strokeDasharray="4 3"
        />
      )}

      {renderHardwareVector()}

      {/* Hostname Pill with Live Status Dot */}
      <g transform={`translate(0, ${device.type === 'pc' || device.type === 'laptop' || device.type === 'router' ? 43 : 36})`}>
        <rect
          x="-50"
          y="-7"
          width="100"
          height="16"
          rx="4"
          fill="var(--ng-surface)"
          stroke={selected ? 'var(--ng-accent)' : 'var(--ng-border)'}
          strokeWidth="1"
        />
        <circle cx="-39" cy="1" r="2.6" fill={nodeStatusColor} />
        <text
          x="3"
          y="3.8"
          textAnchor="middle"
          fill="var(--ng-text)"
          fontSize="9.2"
          fontWeight="600"
          fontFamily="Inter, sans-serif"
        >
          {device.name}
        </text>
        {primaryIp && (
          <text
            y="18"
            textAnchor="middle"
            fill="var(--ng-muted)"
            fontSize="8.2"
            fontFamily="JetBrains Mono, monospace"
          >
            {primaryIp}
          </text>
        )}
      </g>
    </g>
  );
};
