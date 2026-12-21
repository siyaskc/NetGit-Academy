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
      .replace(/^Wlan/, 'WL')
      .replace(/^Con0$/, 'CON')
      .replace(/^RS232$/, '232');

  if (device.type === 'pc') {
    return ports.map((name, idx) => ({
      name,
      shortLabel: short(name),
      dx: ports.length === 1 ? 0 : idx === 0 ? -16 : 16,
      dy: 17,
      isConsole: isConsolePort(name),
      isWireless: name.startsWith('Wlan'),
    }));
  }

  if (device.type === 'laptop') {
    return ports.map((name, idx) => ({
      name,
      shortLabel: short(name),
      dx: (idx - (ports.length - 1) / 2) * 24,
      dy: 17,
      isConsole: isConsolePort(name),
      isWireless: name.startsWith('Wlan'),
    }));
  }

  if (device.type === 'ap') {
    return ports.map((name, idx) => ({
      name,
      shortLabel: short(name),
      dx: idx === 0 ? -16 : 16,
      dy: 10,
      isConsole: isConsolePort(name),
      isWireless: name.startsWith('Wlan'),
    }));
  }

  if (device.type === 'server') {
    return ports.map((name, idx) => ({
      name,
      shortLabel: short(name),
      dx: 30 + idx * 18 - (ports.length - 1) * 9,
      dy: 6,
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
      dy: 4,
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
      dy: 4,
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
  if (!iface) return { led: '#272732', statusKind: 'unplugged' };

  const peer = findPeerEndpoint(state, device.id, portName);
  if (isConsolePort(portName)) {
    return peer
      ? { led: '#38BDF8', statusKind: 'console' }
      : { led: '#272732', statusKind: 'unplugged' };
  }

  if (!iface.adminUp) {
    return { led: '#EF4444', statusKind: 'down' };
  }

  if (!peer) {
    return { led: '#272732', statusKind: 'unplugged' };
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

interface HardwareChassisProps {
  device: DeviceState;
  state: NetworkState;
  stp: StpSummary;
  selected: boolean;
  selectedPort?: string;
  snapTargetPort?: string;
  cableSource?: { deviceId: string; port: string } | null;
  cableMode: boolean;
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
          cy="-9.5"
          r="2"
          fill={led}
          className={statusKind === 'up' ? 'animate-pulse' : ''}
        />

        <rect
          x="-6"
          y="-5.5"
          width="12"
          height="11"
          rx="1.8"
          fill={layout.isConsole ? '#13222E' : layout.isWireless ? '#19142B' : '#0B0B10'}
          stroke={
            isCableStart
              ? '#10B981'
              : isPortSelected
                ? '#8B5CF6'
                : cableMode
                  ? 'rgba(139,92,246,0.55)'
                  : layout.isConsole
                    ? '#38BDF8'
                    : layout.isWireless
                      ? '#8B5CF6'
                      : 'rgba(255,255,255,0.22)'
          }
          strokeWidth={isCableStart || isPortSelected ? 1.4 : 0.9}
        />

        {layout.isConsole ? (
          <circle cx="0" cy="0" r="2.2" fill="#38BDF8" fillOpacity="0.45" />
        ) : layout.isWireless ? (
          <path
            d="M-3 1.5a4.2 4.2 0 0 1 6 0M-1.5 3a2 2 0 0 1 3 0"
            stroke="#8B5CF6"
            strokeWidth="1"
            fill="none"
            strokeLinecap="round"
          />
        ) : (
          <>
            <rect x="-3" y="-5.5" width="6" height="2" fill="#09090D" />
            <path
              d="M-3.2 3.2v-2M-1.1 3.2v-2M1.1 3.2v-2M3.2 3.2v-2"
              stroke="#B48E48"
              strokeWidth="0.7"
              strokeOpacity="0.75"
            />
          </>
        )}

        <text
          y="12"
          textAnchor="middle"
          fill={isPortSelected || isCableStart ? '#F4F4F5' : '#A1A1AA'}
          fontSize="5.8"
          fontFamily="JetBrains Mono, monospace"
        >
          {layout.shortLabel}
        </text>
      </g>
    );
  };

  const renderChassis = () => {
    if (device.type === 'pc') {
      return (
        <g>
          <rect
            x="-46"
            y="-28"
            width="92"
            height="56"
            rx="5"
            fill="#16161F"
            stroke={selected ? '#8B5CF6' : 'rgba(255,255,255,0.14)'}
            strokeWidth={selected ? 1.6 : 1}
          />
          <rect
            x="-40"
            y="-22"
            width="80"
            height="26"
            rx="2.5"
            fill="#0B0C11"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.8"
          />
          <path
            d="M-33 -15h24M-33 -10h42M-33 -5h18"
            stroke="#8B5CF6"
            strokeOpacity="0.55"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="33" cy="-16" r="1.6" fill="#10B981" />
          <text x="-35" y="14" fill="#A1A1AA" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
            PC
          </text>
          {layouts.map(renderPortSocket)}
        </g>
      );
    }

    if (device.type === 'laptop') {
      return (
        <g>
          {/* Slim Laptop Lid + Screen */}
          <rect
            x="-48"
            y="-28"
            width="96"
            height="56"
            rx="5"
            fill="#16161F"
            stroke={selected ? '#8B5CF6' : 'rgba(255,255,255,0.14)'}
            strokeWidth={selected ? 1.6 : 1}
          />
          <rect
            x="-42"
            y="-23"
            width="84"
            height="22"
            rx="2"
            fill="#0B0C11"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.8"
          />
          <path
            d="M-34 -16h28M-34 -11h46M-34 -6h20"
            stroke="#38BDF8"
            strokeOpacity="0.5"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          {/* Hinge Line */}
          <line x1="-44" y1="2" x2="44" y2="2" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          <circle cx="35" cy="-18" r="1.5" fill="#10B981" />
          <text x="-40" y="14" fill="#A1A1AA" fontSize="5.8" fontFamily="JetBrains Mono, monospace">
            LAP
          </text>
          {layouts.map(renderPortSocket)}
        </g>
      );
    }

    if (device.type === 'ap') {
      return (
        <g>
          {/* Enterprise Dual-Radio Access Point */}
          <path
            d="M-28 -20v-8M28 -20v-8"
            stroke="#8B5CF6"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="-28" cy="-29" r="2" fill="#8B5CF6" />
          <circle cx="28" cy="-29" r="2" fill="#8B5CF6" />
          <rect
            x="-46"
            y="-20"
            width="92"
            height="44"
            rx="6"
            fill="#16161F"
            stroke={selected ? '#8B5CF6' : 'rgba(255,255,255,0.14)'}
            strokeWidth={selected ? 1.6 : 1}
          />
          <text
            x="0"
            y="-8"
            textAnchor="middle"
            fill="#F4F4F5"
            fontSize="6.5"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
          >
            WAP-AC
          </text>
          <circle cx="-34" cy="-10" r="1.6" fill="#10B981" />
          <circle cx="34" cy="-10" r="1.6" fill="#8B5CF6" className="animate-pulse" />
          {layouts.map(renderPortSocket)}
        </g>
      );
    }

    if (device.type === 'server') {
      return (
        <g>
          <rect x="-64" y="-22" width="6" height="44" rx="1.5" fill="#20202C" stroke="rgba(255,255,255,0.14)" strokeWidth="0.8" />
          <rect x="58" y="-22" width="6" height="44" rx="1.5" fill="#20202C" stroke="rgba(255,255,255,0.14)" strokeWidth="0.8" />
          <circle cx="-61" cy="-15" r="1.3" fill="#0E0E12" />
          <circle cx="-61" cy="15" r="1.3" fill="#0E0E12" />
          <circle cx="61" cy="-15" r="1.3" fill="#0E0E12" />
          <circle cx="61" cy="15" r="1.3" fill="#0E0E12" />

          <rect
            x="-58"
            y="-24"
            width="116"
            height="48"
            rx="3.5"
            fill="#16161F"
            stroke={selected ? '#8B5CF6' : 'rgba(255,255,255,0.14)'}
            strokeWidth={selected ? 1.6 : 1}
          />
          {[-48, -28, -8].map((bx, i) => (
            <g key={i} transform={`translate(${bx}, -4)`}>
              <rect x="0" y="-12" width="16" height="26" rx="1.5" fill="#0E0E14" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
              <path d="M3 -7h10M3 -3h10M3 1h10" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
              <circle cx="12" cy="9" r="1.2" fill="#10B981" />
            </g>
          ))}
          <text x="28" y="-12" textAnchor="middle" fill="#A1A1AA" fontSize="6.5" fontFamily="JetBrains Mono, monospace">
            SRV-2U
          </text>
          {layouts.map(renderPortSocket)}
        </g>
      );
    }

    const roleTag =
      device.type === 'router'
        ? 'RTR'
        : device.type === 'l2switch'
          ? 'L2-SW'
          : device.type === 'l3switch'
            ? 'L3-SW'
            : 'FW';

    const accentStrip =
      device.type === 'router'
        ? '#7C3AED'
        : device.type === 'firewall'
          ? '#F59E0B'
          : device.type === 'l3switch'
            ? '#10B981'
            : '#38BDF8';

    return (
      <g>
        <rect x="-66" y="-19" width="6" height="38" rx="1.5" fill="#20202C" stroke="rgba(255,255,255,0.14)" strokeWidth="0.8" />
        <rect x="60" y="-19" width="6" height="38" rx="1.5" fill="#20202C" stroke="rgba(255,255,255,0.14)" strokeWidth="0.8" />
        <circle cx="-63" cy="-12" r="1.2" fill="#0E0E12" />
        <circle cx="-63" cy="12" r="1.2" fill="#0E0E12" />
        <circle cx="63" cy="-12" r="1.2" fill="#0E0E12" />
        <circle cx="63" cy="12" r="1.2" fill="#0E0E12" />

        <rect
          x="-60"
          y="-22"
          width="120"
          height="44"
          rx="3.5"
          fill="#16161F"
          stroke={selected ? '#8B5CF6' : 'rgba(255,255,255,0.14)'}
          strokeWidth={selected ? 1.6 : 1}
        />

        <rect x="-60" y="-22" width="3" height="44" rx="1.5" fill={accentStrip} fillOpacity="0.85" />

        <rect
          x="-32"
          y="-15"
          width="88"
          height="32"
          rx="2.5"
          fill="#0E0E13"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="0.8"
        />

        <text x="-46" y="-9" textAnchor="middle" fill="#F4F4F5" fontSize="6.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
          {roleTag}
        </text>
        <circle cx="-53" cy="0" r="1.6" fill="#10B981" />
        <text x="-49" y="2.2" fill="#A1A1AA" fontSize="5.2" fontFamily="JetBrains Mono, monospace">
          PWR
        </text>
        <circle cx="-53" cy="9" r="1.6" fill={isStpRoot ? '#8B5CF6' : '#10B981'} />
        <text x="-49" y="11.2" fill="#A1A1AA" fontSize="5.2" fontFamily="JetBrains Mono, monospace">
          {isStpRoot ? 'ROOT' : 'SYS'}
        </text>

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
          x={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? -52 : -69}
          y={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? -32 : -26}
          width={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? 104 : 138}
          height={device.type === 'pc' || device.type === 'laptop' || device.type === 'ap' ? 64 : 52}
          rx="7"
          fill="none"
          stroke="#7C3AED"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
      )}

      {renderChassis()}

      <g transform={`translate(0, ${device.type === 'pc' || device.type === 'laptop' ? 38 : 34})`}>
        <rect
          x="-46"
          y="-7"
          width="92"
          height="16"
          rx="3"
          fill="#14141B"
          stroke={selected ? '#8B5CF6' : 'rgba(255,255,255,0.1)'}
          strokeWidth="0.9"
        />
        <text textAnchor="middle" y="3.5" fill="#F4F4F5" fontSize="9.5" fontWeight="600" fontFamily="Inter, sans-serif">
          {device.name}
        </text>
        {primaryIp && (
          <text y="18" textAnchor="middle" fill="#A1A1AA" fontSize="8.2" fontFamily="JetBrains Mono, monospace">
            {primaryIp}
          </text>
        )}
      </g>
    </g>
  );
};
