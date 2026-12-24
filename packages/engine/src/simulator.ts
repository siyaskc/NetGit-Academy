import {
  AclList,
  AclRule,
  CableType,
  DeviceState,
  DeviceType,
  DropCategory,
  FirewallPolicy,
  InterfaceConfig,
  LabDefinition,
  LabDeviceInitialConfig,
  Link,
  NetworkState,
  OspfNeighborEntry,
  PduSimulationTrace,
  PduTraceHop,
  RouteEntry,
  StpPortRole,
  StpPortState,
  StpSummary,
  TerminalLine,
} from './types';
import {
  compareIps,
  intToIp,
  ipInNetwork,
  ipToInt,
  isValidIp,
  isValidMask,
  maskToCidr,
  matchesWildcard,
  networkAddress,
} from './ip';

let lineCounter = 1;
export function makeTerminalLine(text: string, kind: TerminalLine['kind'] = 'output'): TerminalLine {
  return { id: `tl-${lineCounter++}`, text, kind };
}

export function isConsolePort(name: string): boolean {
  const n = name.toLowerCase();
  return n === 'con0' || n === 'rs232';
}

export function getDeviceMac(deviceId: string, ifaceName: string): string {
  const seed = `${deviceId}:${ifaceName}`;
  let h = 0x56a1;
  for (let i = 0; i < seed.length; i++) {
    h = ((h * 33) ^ seed.charCodeAt(i)) >>> 0;
  }
  const b3 = ((h >>> 8) & 0xff).toString(16).padStart(2, '0');
  const b4 = (h & 0xff).toString(16).padStart(2, '0');
  const b5 = (((h >>> 16) ^ seed.length) & 0xff).toString(16).padStart(2, '0');
  const b6 = ((h >>> 24) & 0xff).toString(16).padStart(2, '0');
  return `0050.${b3}${b4}.${b5}${b6}`;
}

export function normalizeInterfaceName(raw: string): string {
  const s = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (!s) return raw;
  if (s === 'con' || s === 'con0' || s === 'console' || s === 'console0') return 'Con0';
  if (s === 'rs232' || s === 'com1') return 'RS232';
  if (s.startsWith('po') || s.startsWith('port-channel')) {
    return 'Port-channel' + s.replace(/^port-channel|^po/, '');
  }
  if (s.startsWith('gi')) return 'Gi' + s.replace(/^gigabitethernet|^gi/, '');
  if (s.startsWith('g') && /^g\d/.test(s)) return 'Gi' + s.slice(1);
  if (s.startsWith('fa')) return 'Fa' + s.replace(/^fastethernet|^fa/, '');
  if (s.startsWith('f') && /^f\d/.test(s)) return 'Fa' + s.slice(1);
  if (s.startsWith('wl')) return 'Wlan' + s.replace(/^wlan|^wl/, '');
  if (s.startsWith('eth')) return 'Eth' + s.replace(/^ethernet|^eth/, '');
  if (s.startsWith('e') && /^e\d/.test(s)) return 'Eth' + s.slice(1);
  if (s.startsWith('vl')) return 'Vlan' + s.replace(/^vlan|^vl/, '');
  if (s.startsWith('lo')) return 'Loopback' + s.replace(/^loopback|^lo/, '');
  if (s.startsWith('se')) return 'Se' + s.replace(/^serial|^se/, '');
  return raw.trim();
}

export function inferInterfaceSpeed(name: string): string {
  if (isConsolePort(name)) return '9600bps';
  if (name.startsWith('Fa')) return '100Mbps';
  if (name.startsWith('Gi') || name.startsWith('Eth') || name.startsWith('Port-channel')) {
    return '1000Mbps';
  }
  return '1000Mbps';
}

export function createDefaultInterfaces(type: DeviceType): Record<string, InterfaceConfig> {
  if (type === 'router' || type === 'firewall') {
    return {
      'Gi0/0': { name: 'Gi0/0', adminUp: false, switchportMode: 'routed', speed: '1000Mbps', duplex: 'full' },
      'Gi0/1': { name: 'Gi0/1', adminUp: false, switchportMode: 'routed', speed: '1000Mbps', duplex: 'full' },
      'Gi0/2': { name: 'Gi0/2', adminUp: false, switchportMode: 'routed', speed: '1000Mbps', duplex: 'full' },
      Con0: { name: 'Con0', adminUp: true, switchportMode: 'routed', speed: '9600bps', duplex: 'full' },
    };
  }
  if (type === 'l2switch') {
    return {
      'Fa0/1': { name: 'Fa0/1', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '100Mbps', duplex: 'full' },
      'Fa0/2': { name: 'Fa0/2', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '100Mbps', duplex: 'full' },
      'Fa0/3': { name: 'Fa0/3', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '100Mbps', duplex: 'full' },
      'Fa0/4': { name: 'Fa0/4', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '100Mbps', duplex: 'full' },
      'Fa0/24': { name: 'Fa0/24', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '1000Mbps', duplex: 'full' },
      Con0: { name: 'Con0', adminUp: true, switchportMode: 'routed', speed: '9600bps', duplex: 'full' },
      Vlan1: { name: 'Vlan1', adminUp: false, switchportMode: 'routed' },
    };
  }
  if (type === 'l3switch') {
    return {
      'Gi0/1': { name: 'Gi0/1', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '1000Mbps', duplex: 'full' },
      'Gi0/2': { name: 'Gi0/2', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '1000Mbps', duplex: 'full' },
      'Gi0/3': { name: 'Gi0/3', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '1000Mbps', duplex: 'full' },
      'Gi0/4': { name: 'Gi0/4', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '1000Mbps', duplex: 'full' },
      'Gi0/24': { name: 'Gi0/24', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '1000Mbps', duplex: 'full' },
      Con0: { name: 'Con0', adminUp: true, switchportMode: 'routed', speed: '9600bps', duplex: 'full' },
      Vlan1: { name: 'Vlan1', adminUp: false, switchportMode: 'routed' },
    };
  }
  if (type === 'pc') {
    return {
      Eth0: { name: 'Eth0', adminUp: true, switchportMode: 'routed', speed: '1000Mbps', duplex: 'full' },
      RS232: { name: 'RS232', adminUp: true, switchportMode: 'routed', speed: '9600bps', duplex: 'full' },
    };
  }
  if (type === 'laptop') {
    return {
      Eth0: { name: 'Eth0', adminUp: true, switchportMode: 'routed', speed: '1000Mbps', duplex: 'full' },
      Wlan0: { name: 'Wlan0', adminUp: true, switchportMode: 'routed', speed: '300Mbps', duplex: 'full' },
      RS232: { name: 'RS232', adminUp: true, switchportMode: 'routed', speed: '9600bps', duplex: 'full' },
    };
  }
  if (type === 'ap') {
    return {
      'Gi0/0': { name: 'Gi0/0', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '1000Mbps', duplex: 'full' },
      Wlan0: { name: 'Wlan0', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '300Mbps', duplex: 'full' },
    };
  }
  if (type === 'hub') {
    return {
      Eth0: { name: 'Eth0', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '100Mbps', duplex: 'half' },
      Eth1: { name: 'Eth1', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '100Mbps', duplex: 'half' },
      Eth2: { name: 'Eth2', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '100Mbps', duplex: 'half' },
      Eth3: { name: 'Eth3', adminUp: true, switchportMode: 'access', accessVlan: 1, speed: '100Mbps', duplex: 'half' },
    };
  }
  return {
    Eth0: { name: 'Eth0', adminUp: true, switchportMode: 'routed', speed: '1000Mbps', duplex: 'full' },
  };
}

export function createDeviceState(
  id: string,
  name: string,
  type: DeviceType,
  x: number,
  y: number,
  explicitOrOpts?:
    | string[]
    | { explicitInterfaces?: string[]; catalogId?: string; vendorVariant?: string }
): DeviceState {
  const explicitInterfaces = Array.isArray(explicitOrOpts)
    ? explicitOrOpts
    : explicitOrOpts?.explicitInterfaces;
  const catalogId = Array.isArray(explicitOrOpts) ? undefined : explicitOrOpts?.catalogId;
  const vendorVariant = Array.isArray(explicitOrOpts) ? undefined : explicitOrOpts?.vendorVariant;

  const interfaces = createDefaultInterfaces(type);
  if (explicitInterfaces && explicitInterfaces.length > 0) {
    for (const rawName of explicitInterfaces) {
      const ifaceName = normalizeInterfaceName(rawName);
      if (!interfaces[ifaceName]) {
        const isSwitch = type === 'l2switch' || type === 'l3switch';
        const isSviOrLoopback = ifaceName.startsWith('Vlan') || ifaceName.startsWith('Loopback');
        interfaces[ifaceName] = {
          name: ifaceName,
          adminUp: isSwitch && !isSviOrLoopback,
          switchportMode: isSwitch && !isSviOrLoopback ? 'access' : 'routed',
          accessVlan: isSwitch && !isSviOrLoopback ? 1 : undefined,
        };
      }
    }
  }

  return {
    id,
    name,
    type,
    catalogId,
    vendorVariant,
    x,
    y,
    interfaces,
    ipRouting: type === 'router' || type === 'firewall',
    vlans: { 1: { id: 1, name: 'default' } },
    staticRoutes: [],
    acls: {},
    firewallPolicies: [],
    natStatic: [],
    natOverload: [],
    dhcpPools: {},
    dhcpExcluded: [],
    stpPriority: 32768,
    sshUsers: [],
    startupConfigSaved: false,
    cliMode:
      type === 'pc' || type === 'laptop' || type === 'server' || type === 'firewall'
        ? 'privileged'
        : 'user',
    commandHistory: [],
    terminalLines: [
      makeTerminalLine(
        `${name} (${deviceTypeLabel(type)}) console ready. Type '?' for commands.`,
        'system'
      ),
    ],
  };
}

export function deviceTypeLabel(type: DeviceType): string {
  switch (type) {
    case 'router':
      return 'Router';
    case 'l2switch':
      return 'L2 Switch';
    case 'l3switch':
      return 'L3 Switch';
    case 'firewall':
      return 'Firewall';
    case 'pc':
      return 'PC';
    case 'laptop':
      return 'Laptop';
    case 'server':
      return 'Server';
    case 'ap':
      return 'Access Point';
    case 'hub':
      return 'Hub';
  }
}

export function cloneNetworkState(state: NetworkState): NetworkState {
  return JSON.parse(JSON.stringify(state)) as NetworkState;
}

function applyInitialDeviceConfig(device: DeviceState, cfg: LabDeviceInitialConfig) {
  if (cfg.hostname) device.name = cfg.hostname;
  if (cfg.defaultGateway !== undefined) device.defaultGateway = cfg.defaultGateway;
  if (cfg.dnsServer !== undefined) device.dnsServer = cfg.dnsServer;
  if (cfg.ipRouting !== undefined) device.ipRouting = cfg.ipRouting;
  if (cfg.stpPriority !== undefined) device.stpPriority = cfg.stpPriority;
  if (cfg.domainName !== undefined) device.domainName = cfg.domainName;
  if (cfg.sshEnabled !== undefined) device.sshEnabled = cfg.sshEnabled;
  if (cfg.sshUsers) device.sshUsers = cfg.sshUsers.map((u) => ({ ...u }));
  if (cfg.vtyTransportInput !== undefined) device.vtyTransportInput = cfg.vtyTransportInput;
  if (cfg.startupConfigSaved !== undefined) device.startupConfigSaved = cfg.startupConfigSaved;

  if (cfg.vlans) {
    for (const v of cfg.vlans) {
      device.vlans[v.id] = { id: v.id, name: v.name };
    }
  }

  if (cfg.interfaces) {
    for (const [rawIface, icfg] of Object.entries(cfg.interfaces)) {
      const ifaceName = normalizeInterfaceName(rawIface);
      const isSwitch = device.type === 'l2switch' || device.type === 'l3switch';
      const existing = device.interfaces[ifaceName] ?? {
        name: ifaceName,
        adminUp: isSwitch && !ifaceName.startsWith('Vlan'),
        switchportMode: isSwitch && !ifaceName.startsWith('Vlan') ? 'access' : 'routed',
        accessVlan: isSwitch && !ifaceName.startsWith('Vlan') ? 1 : undefined,
      };
      device.interfaces[ifaceName] = {
        ...existing,
        ...icfg,
        name: ifaceName,
      };
      if (icfg.accessVlan && !device.vlans[icfg.accessVlan]) {
        device.vlans[icfg.accessVlan] = {
          id: icfg.accessVlan,
          name: `VLAN${String(icfg.accessVlan).padStart(4, '0')}`,
        };
      }
    }
  }

  if (cfg.staticRoutes) {
    device.staticRoutes = cfg.staticRoutes.map((r) => ({ ...r }));
  }

  if (cfg.ospf) {
    device.ospf = {
      processId: cfg.ospf.processId,
      routerId: cfg.ospf.routerId,
      networks: cfg.ospf.networks.map((n) => ({ ...n })),
      passiveInterfaces: [...(cfg.ospf.passiveInterfaces ?? [])],
    };
  }

  if (cfg.acls) {
    const clonedAcls: Record<string, AclList> = {};
    for (const [id, list] of Object.entries(cfg.acls)) {
      clonedAcls[id] = {
        id: list.id,
        type: list.type,
        rules: list.rules.map((r) => ({ ...r })),
      };
    }
    device.acls = clonedAcls;
  }

  if (cfg.firewallPolicies) {
    device.firewallPolicies = cfg.firewallPolicies.map((p) => ({ ...p }));
  }

  if (cfg.natStatic) {
    device.natStatic = cfg.natStatic.map((n) => ({ ...n }));
  }
  if (cfg.natOverload) {
    device.natOverload = cfg.natOverload.map((n) => ({ ...n }));
  }
  if (cfg.dhcpPools) {
    device.dhcpPools = JSON.parse(JSON.stringify(cfg.dhcpPools));
  }
  if (cfg.dhcpExcluded) {
    device.dhcpExcluded = cfg.dhcpExcluded.map((e) => ({ ...e }));
  }
}

export function buildNetworkStateFromLab(lab: LabDefinition): NetworkState {
  const devices: Record<string, DeviceState> = {};

  for (const d of lab.topology.devices) {
    devices[d.id] = createDeviceState(d.id, d.name, d.type, d.x, d.y, {
      explicitInterfaces: d.interfaces,
      catalogId: d.catalogId,
      vendorVariant: d.vendorVariant,
    });
  }

  const links: Link[] = lab.topology.links.map((l, idx) => {
    const fromIface = normalizeInterfaceName(l.from[1]);
    const toIface = normalizeInterfaceName(l.to[1]);

    // Ensure both referenced interfaces exist
    const ensureIface = (devId: string, ifaceName: string) => {
      const dev = devices[devId];
      if (!dev) return;
      if (!dev.interfaces[ifaceName]) {
        const isSwitch = dev.type === 'l2switch' || dev.type === 'l3switch';
        dev.interfaces[ifaceName] = {
          name: ifaceName,
          adminUp: isSwitch,
          switchportMode: isSwitch ? 'access' : 'routed',
          accessVlan: isSwitch ? 1 : undefined,
        };
      }
    };
    ensureIface(l.from[0], fromIface);
    ensureIface(l.to[0], toIface);

    return {
      id: l.id ?? `link-${idx + 1}`,
      fromDevice: l.from[0],
      fromInterface: fromIface,
      toDevice: l.to[0],
      toInterface: toIface,
      cableType: l.cableType ?? (isConsolePort(fromIface) || isConsolePort(toIface) ? 'console' : 'patch'),
    };
  });

  if (lab.initialConfig) {
    for (const [devId, cfg] of Object.entries(lab.initialConfig)) {
      if (devices[devId]) {
        applyInitialDeviceConfig(devices[devId], cfg);
      }
    }
  }

  return { devices, links };
}

export function findPeerEndpoint(
  state: NetworkState,
  deviceId: string,
  ifaceName: string
): { deviceId: string; interfaceName: string; link: Link } | null {
  const norm = normalizeInterfaceName(ifaceName);
  const parentName = norm.includes('.') ? norm.split('.')[0] : norm;
  for (const link of state.links) {
    if (link.fromDevice === deviceId && link.fromInterface === parentName) {
      return { deviceId: link.toDevice, interfaceName: link.toInterface, link };
    }
    if (link.toDevice === deviceId && link.toInterface === parentName) {
      return { deviceId: link.fromDevice, interfaceName: link.fromInterface, link };
    }
  }
  return null;
}

export function getInterfaceStatus(
  state: NetworkState,
  deviceId: string,
  ifaceName: string
): { adminUp: boolean; lineUp: boolean; statusText: string; protocolText: string } {
  const dev = state.devices[deviceId];
  if (!dev) return { adminUp: false, lineUp: false, statusText: 'down', protocolText: 'down' };
  const iface = dev.interfaces[ifaceName];
  if (!iface) return { adminUp: false, lineUp: false, statusText: 'down', protocolText: 'down' };

  const adminUp = iface.adminUp;
  if (!adminUp) {
    return { adminUp: false, lineUp: false, statusText: 'administratively down', protocolText: 'down' };
  }

  if (ifaceName.startsWith('Loopback')) {
    return { adminUp: true, lineUp: true, statusText: 'up', protocolText: 'up' };
  }

  if (ifaceName.startsWith('Vlan')) {
    const vlanId = Number(ifaceName.slice(4));
    if (!dev.vlans[vlanId]) {
      return { adminUp: true, lineUp: false, statusText: 'down', protocolText: 'down' };
    }
    const hasUpPortInVlan = Object.values(dev.interfaces).some((p) => {
      if (p.name === ifaceName || p.name.startsWith('Vlan') || !p.adminUp) return false;
      const peer = findPeerEndpoint(state, deviceId, p.name);
      if (!peer) return false;
      const peerIface = state.devices[peer.deviceId]?.interfaces[peer.interfaceName];
      if (!peerIface?.adminUp) return false;
      if (p.switchportMode === 'trunk') {
        return !p.trunkAllowedVlans || p.trunkAllowedVlans.includes(vlanId);
      }
      return (p.accessVlan ?? 1) === vlanId;
    });
    return {
      adminUp: true,
      lineUp: hasUpPortInVlan,
      statusText: hasUpPortInVlan ? 'up' : 'down',
      protocolText: hasUpPortInVlan ? 'up' : 'down',
    };
  }

  const peer = findPeerEndpoint(state, deviceId, ifaceName);
  if (!peer) {
    return { adminUp: true, lineUp: false, statusText: 'notconnect', protocolText: 'down' };
  }
  const peerIface = state.devices[peer.deviceId]?.interfaces[peer.interfaceName];
  const lineUp = Boolean(peerIface?.adminUp);
  return {
    adminUp: true,
    lineUp,
    statusText: lineUp ? 'up' : 'down',
    protocolText: lineUp ? 'up' : 'down',
  };
}

export function isInterfaceUp(state: NetworkState, deviceId: string, ifaceName: string): boolean {
  const st = getInterfaceStatus(state, deviceId, ifaceName);
  return st.adminUp && st.lineUp;
}

export function isLinkUp(state: NetworkState, link: Link): boolean {
  return (
    isInterfaceUp(state, link.fromDevice, link.fromInterface) &&
    isInterfaceUp(state, link.toDevice, link.toInterface)
  );
}

export function computeStpSummary(state: NetworkState): StpSummary {
  const switches = Object.values(state.devices).filter(
    (d) => d.type === 'l2switch' || d.type === 'l3switch'
  );
  const portStates: Record<string, { role: StpPortRole; state: StpPortState }> = {};
  if (switches.length === 0) {
    return { rootBridgeId: '', portStates };
  }

  // Root Bridge: lowest (stpPriority, id)
  const sorted = [...switches].sort((a, b) => {
    if (a.stpPriority !== b.stpPriority) return a.stpPriority - b.stpPriority;
    return a.id.localeCompare(b.id);
  });
  const rootBridgeId = sorted[0].id;

  // Build inter-switch active Ethernet links (or logical EtherChannel bundles)
  interface Edge {
    id: string;
    aDev: string;
    aIface: string;
    bDev: string;
    bIface: string;
    bundleKey?: string;
  }

  const edges: Edge[] = [];
  for (const link of state.links) {
    if (link.cableType === 'console' || isConsolePort(link.fromInterface) || isConsolePort(link.toInterface)) {
      continue;
    }
    const dA = state.devices[link.fromDevice];
    const dB = state.devices[link.toDevice];
    if (!dA || !dB) continue;
    const isSwA = dA.type === 'l2switch' || dA.type === 'l3switch';
    const isSwB = dB.type === 'l2switch' || dB.type === 'l3switch';
    if (!isSwA || !isSwB) continue;
    if (!isLinkUp(state, link)) continue;

    const iA = dA.interfaces[link.fromInterface];
    const iB = dB.interfaces[link.toInterface];
    if (!iA || !iB || iA.switchportMode === 'routed' || iB.switchportMode === 'routed') continue;

    const sameGroup =
      iA.channelGroup && iB.channelGroup && iA.channelGroup === iB.channelGroup;
    const pairSorted = [dA.id, dB.id].sort().join('--');
    const bundleKey = sameGroup ? `${pairSorted}:po${iA.channelGroup}` : undefined;

    edges.push({
      id: link.id,
      aDev: dA.id,
      aIface: iA.name,
      bDev: dB.id,
      bIface: iB.name,
      bundleKey,
    });
  }

  // BFS Spanning Tree from Root Bridge (keeps first path per switch & blocks parallel/loop edges)
  const visitedSwitches = new Set<string>([rootBridgeId]);
  const treeEdgeIds = new Set<string>();
  const treeBundleKeys = new Set<string>();
  const queue: string[] = [rootBridgeId];

  // Deterministic order: sort edges by peer port name
  const sortedEdges = [...edges].sort((x, y) =>
    `${x.aDev}:${x.aIface}`.localeCompare(`${y.aDev}:${y.aIface}`)
  );

  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const e of sortedEdges) {
      let neighbor: string | null = null;
      let currIface = '';
      let nbrIface = '';
      if (e.aDev === curr) {
        neighbor = e.bDev;
        currIface = e.aIface;
        nbrIface = e.bIface;
      } else if (e.bDev === curr) {
        neighbor = e.aDev;
        currIface = e.bIface;
        nbrIface = e.aIface;
      }
      if (!neighbor) continue;

      if (!visitedSwitches.has(neighbor)) {
        visitedSwitches.add(neighbor);
        treeEdgeIds.add(e.id);
        if (e.bundleKey) treeBundleKeys.add(e.bundleKey);
        portStates[`${curr}:${currIface}`] = { role: 'DESG', state: 'FWD' };
        portStates[`${neighbor}:${nbrIface}`] = { role: 'ROOT', state: 'FWD' };
        queue.push(neighbor);
      } else if (e.bundleKey && treeBundleKeys.has(e.bundleKey)) {
        // Active EtherChannel member shares the logical forwarding state
        treeEdgeIds.add(e.id);
        const aIsRootSide = portStates[`${e.aDev}:${sortedEdges.find((se) => se.bundleKey === e.bundleKey && se.id !== e.id)?.aIface ?? ''}`]?.role === 'DESG';
        portStates[`${e.aDev}:${e.aIface}`] = {
          role: aIsRootSide ? 'DESG' : 'ROOT',
          state: 'FWD',
        };
        portStates[`${e.bDev}:${e.bIface}`] = {
          role: aIsRootSide ? 'ROOT' : 'DESG',
          state: 'FWD',
        };
      }
    }
  }

  // Remaining redundant inter-switch edges -> non-root end blocks as ALT / BLK
  for (const e of sortedEdges) {
    if (treeEdgeIds.has(e.id)) continue;
    const dA = state.devices[e.aDev];
    const dB = state.devices[e.bDev];
    const aWins =
      dA.stpPriority < dB.stpPriority ||
      (dA.stpPriority === dB.stpPriority && dA.id.localeCompare(dB.id) <= 0);
    if (aWins) {
      portStates[`${e.aDev}:${e.aIface}`] = { role: 'DESG', state: 'FWD' };
      portStates[`${e.bDev}:${e.bIface}`] = { role: 'ALT', state: 'BLK' };
    } else {
      portStates[`${e.bDev}:${e.bIface}`] = { role: 'DESG', state: 'FWD' };
      portStates[`${e.aDev}:${e.aIface}`] = { role: 'ALT', state: 'BLK' };
    }
  }

  // All other active switchports (facing hosts/routers) are Designated Forwarding
  for (const sw of switches) {
    for (const iface of Object.values(sw.interfaces)) {
      if (isConsolePort(iface.name) || iface.name.startsWith('Vlan')) continue;
      const key = `${sw.id}:${iface.name}`;
      if (!portStates[key] && isInterfaceUp(state, sw.id, iface.name)) {
        portStates[key] = { role: 'DESG', state: 'FWD' };
      }
    }
  }

  return { rootBridgeId, portStates };
}

/**
 * Finds all routed/host/SVI interfaces reachable on the same L2 broadcast domain
 * starting from (startDeviceId, startIfaceName).
 */
export function findL2Peers(
  state: NetworkState,
  startDeviceId: string,
  startIfaceName: string
): Array<{ deviceId: string; interfaceName: string }> {
  const startDev = state.devices[startDeviceId];
  const startIface = startDev?.interfaces[startIfaceName];
  if (
    !startDev ||
    !startIface ||
    isConsolePort(startIfaceName) ||
    !isInterfaceUp(state, startDeviceId, startIfaceName)
  ) {
    return [];
  }

  const stp = computeStpSummary(state);
  const results: Array<{ deviceId: string; interfaceName: string }> = [];
  const visited = new Set<string>();
  const queue: Array<{ deviceId: string; interfaceName: string; vlanId: number }> = [];

  const isSwitchLike = (dev: DeviceState, iface: InterfaceConfig) =>
    (dev.type === 'l2switch' ||
      dev.type === 'l3switch' ||
      dev.type === 'ap' ||
      dev.type === 'hub') &&
    iface.switchportMode !== 'routed' &&
    !iface.name.startsWith('Vlan') &&
    !isConsolePort(iface.name);

  if (startIfaceName.startsWith('Vlan')) {
    const vid = Number(startIfaceName.slice(4));
    // Flood from SVI into all switchports carrying vid on this switch
    for (const p of Object.values(startDev.interfaces)) {
      if (p.name === startIfaceName || !isSwitchLike(startDev, p)) continue;
      if (!isInterfaceUp(state, startDeviceId, p.name)) continue;
      if (stp.portStates[`${startDeviceId}:${p.name}`]?.state === 'BLK') continue;
      const carriesVlan =
        p.switchportMode === 'trunk'
          ? !p.trunkAllowedVlans || p.trunkAllowedVlans.includes(vid)
          : (p.accessVlan ?? 1) === vid;
      if (carriesVlan) {
        const peer = findPeerEndpoint(state, startDeviceId, p.name);
        if (peer && peer.link.cableType !== 'console') {
          queue.push({ deviceId: peer.deviceId, interfaceName: peer.interfaceName, vlanId: vid });
        }
      }
    }
  } else {
    const peer = findPeerEndpoint(state, startDeviceId, startIfaceName);
    if (!peer || peer.link.cableType === 'console') return [];
    const initialVlan = startIface.encapsulationDot1q ?? 1;
    queue.push({ deviceId: peer.deviceId, interfaceName: peer.interfaceName, vlanId: initialVlan });
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const key = `${curr.deviceId}:${curr.interfaceName}:${curr.vlanId}`;
    if (visited.has(key)) continue;
    visited.add(key);

    const dev = state.devices[curr.deviceId];
    if (!dev) continue;

    // Check matching subinterface on a router/firewall trunk if vlanId !== 1
    let targetIface = dev.interfaces[curr.interfaceName];
    if (!targetIface) continue;

    if (
      !isSwitchLike(dev, targetIface) &&
      curr.vlanId !== 1 &&
      !targetIface.encapsulationDot1q
    ) {
      // Look for subinterface with encapsulationDot1q === curr.vlanId
      const sub = Object.values(dev.interfaces).find(
        (i) =>
          i.name.startsWith(curr.interfaceName + '.') &&
          i.encapsulationDot1q === curr.vlanId &&
          isInterfaceUp(state, curr.deviceId, i.name)
      );
      if (sub) {
        if (curr.deviceId !== startDeviceId || sub.name !== startIfaceName) {
          results.push({ deviceId: curr.deviceId, interfaceName: sub.name });
        }
        continue;
      }
    }

    if (!isInterfaceUp(state, curr.deviceId, curr.interfaceName)) continue;
    if (stp.portStates[`${curr.deviceId}:${curr.interfaceName}`]?.state === 'BLK') continue;

    if (isSwitchLike(dev, targetIface)) {
      let activeVlan = curr.vlanId;
      if (targetIface.switchportMode === 'access') {
        activeVlan = targetIface.accessVlan ?? 1;
        if (!dev.vlans[activeVlan]) continue;
      } else if (targetIface.switchportMode === 'trunk') {
        if (!dev.vlans[activeVlan]) continue;
        if (targetIface.trunkAllowedVlans && !targetIface.trunkAllowedVlans.includes(activeVlan)) {
          continue;
        }
      }

      // Check SVI on this switch for activeVlan
      const svi = dev.interfaces[`Vlan${activeVlan}`];
      if (
        svi &&
        svi.ipAddress &&
        isInterfaceUp(state, curr.deviceId, svi.name) &&
        (curr.deviceId !== startDeviceId || svi.name !== startIfaceName)
      ) {
        results.push({ deviceId: curr.deviceId, interfaceName: svi.name });
      }

      // Bridge to all other active non-blocked ports on this switch in activeVlan
      for (const p of Object.values(dev.interfaces)) {
        if (p.name === curr.interfaceName || p.name.startsWith('Vlan')) continue;
        if (!isSwitchLike(dev, p) || !isInterfaceUp(state, curr.deviceId, p.name)) continue;
        if (stp.portStates[`${curr.deviceId}:${p.name}`]?.state === 'BLK') continue;
        const allows =
          p.switchportMode === 'trunk'
            ? !p.trunkAllowedVlans || p.trunkAllowedVlans.includes(activeVlan)
            : (p.accessVlan ?? 1) === activeVlan;
        if (!allows) continue;

        const nextPeer = findPeerEndpoint(state, curr.deviceId, p.name);
        if (nextPeer && nextPeer.link.cableType !== 'console') {
          queue.push({
            deviceId: nextPeer.deviceId,
            interfaceName: nextPeer.interfaceName,
            vlanId: p.switchportMode === 'trunk' ? activeVlan : 1,
          });
        }
      }
    } else {
      // Routed / PC / Server interface
      if (targetIface.encapsulationDot1q && targetIface.encapsulationDot1q !== curr.vlanId) {
        continue;
      }
      if (curr.deviceId !== startDeviceId || targetIface.name !== startIfaceName) {
        results.push({ deviceId: curr.deviceId, interfaceName: targetIface.name });
      }
    }
  }

  // Deduplicate
  const dedup = new Map<string, { deviceId: string; interfaceName: string }>();
  for (const r of results) {
    dedup.set(`${r.deviceId}:${r.interfaceName}`, r);
  }
  return Array.from(dedup.values());
}

export function getOspfRouterId(state: NetworkState, deviceId: string): string {
  const dev = state.devices[deviceId];
  if (!dev) return '0.0.0.0';
  if (dev.ospf?.routerId && isValidIp(dev.ospf.routerId)) return dev.ospf.routerId;
  const loopbacks = Object.values(dev.interfaces)
    .filter((i) => i.name.startsWith('Loopback') && i.ipAddress && isInterfaceUp(state, deviceId, i.name))
    .map((i) => i.ipAddress!)
    .sort(compareIps);
  if (loopbacks.length > 0) return loopbacks[loopbacks.length - 1];

  const activeIps = Object.values(dev.interfaces)
    .filter((i) => i.ipAddress && isInterfaceUp(state, deviceId, i.name))
    .map((i) => i.ipAddress!)
    .sort(compareIps);
  return activeIps.length > 0 ? activeIps[activeIps.length - 1] : '0.0.0.0';
}

function getOspfAreaForInterface(dev: DeviceState, iface: InterfaceConfig): number | null {
  if (!dev.ospf || !iface.ipAddress || !iface.subnetMask) return null;
  for (const net of dev.ospf.networks) {
    if (matchesWildcard(iface.ipAddress, net.network, net.wildcard)) {
      return net.area;
    }
  }
  return null;
}

export function computeOspfNeighbors(state: NetworkState, deviceId: string): OspfNeighborEntry[] {
  const dev = state.devices[deviceId];
  if (!dev || !dev.ipRouting || !dev.ospf) return [];

  const neighbors: OspfNeighborEntry[] = [];
  for (const iface of Object.values(dev.interfaces)) {
    if (!iface.ipAddress || !iface.subnetMask || !isInterfaceUp(state, deviceId, iface.name)) continue;
    if (dev.ospf.passiveInterfaces.includes(iface.name)) continue;
    const area = getOspfAreaForInterface(dev, iface);
    if (area === null) continue;

    const l2Peers = findL2Peers(state, deviceId, iface.name);
    for (const p of l2Peers) {
      const peerDev = state.devices[p.deviceId];
      const peerIface = peerDev?.interfaces[p.interfaceName];
      if (!peerDev || !peerIface || !peerDev.ipRouting || !peerDev.ospf) continue;
      if (!peerIface.ipAddress || !peerIface.subnetMask) continue;
      if (peerDev.ospf.passiveInterfaces.includes(peerIface.name)) continue;

      const peerArea = getOspfAreaForInterface(peerDev, peerIface);
      if (peerArea !== area) continue;

      // Both must agree on subnet & mask
      if (
        iface.subnetMask !== peerIface.subnetMask ||
        !ipInNetwork(peerIface.ipAddress, iface.ipAddress, iface.subnetMask)
      ) {
        continue;
      }

      neighbors.push({
        neighborId: getOspfRouterId(state, peerDev.id),
        neighborDeviceId: peerDev.id,
        priority: 1,
        state: 'FULL/DR',
        interfaceName: iface.name,
        neighborIp: peerIface.ipAddress,
        area,
      });
    }
  }
  return neighbors;
}

function computeOspfRoutes(state: NetworkState, rootDeviceId: string): RouteEntry[] {
  const root = state.devices[rootDeviceId];
  if (!root || !root.ipRouting || !root.ospf) return [];

  // BFS / Dijkstra across OSPF neighbors to find shortest path to each remote OSPF-advertised subnet
  const distances = new Map<string, { cost: number; firstHopIp?: string; exitInterface?: string }>();
  distances.set(rootDeviceId, { cost: 0 });
  const queue: Array<{ devId: string; cost: number; firstHopIp?: string; exitInterface?: string }> = [
    { devId: rootDeviceId, cost: 0 },
  ];

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const curr = queue.shift()!;
    const best = distances.get(curr.devId);
    if (best && curr.cost > best.cost) continue;

    const nbrs = computeOspfNeighbors(state, curr.devId);
    for (const nbr of nbrs) {
      const nextCost = curr.cost + 10;
      const firstHopIp = curr.firstHopIp ?? nbr.neighborIp;
      const exitInterface = curr.exitInterface ?? nbr.interfaceName;
      const existing = distances.get(nbr.neighborDeviceId);
      if (!existing || nextCost < existing.cost) {
        distances.set(nbr.neighborDeviceId, {
          cost: nextCost,
          firstHopIp,
          exitInterface,
        });
        queue.push({
          devId: nbr.neighborDeviceId,
          cost: nextCost,
          firstHopIp,
          exitInterface,
        });
      }
    }
  }

  // Collect OSPF routes from reachable routers
  const bestRoutes = new Map<string, RouteEntry>();
  for (const [remoteId, pathInfo] of distances.entries()) {
    if (remoteId === rootDeviceId) continue;
    const remoteDev = state.devices[remoteId];
    if (!remoteDev?.ospf) continue;

    for (const iface of Object.values(remoteDev.interfaces)) {
      if (!iface.ipAddress || !iface.subnetMask || !isInterfaceUp(state, remoteId, iface.name)) {
        continue;
      }
      const area = getOspfAreaForInterface(remoteDev, iface);
      if (area === null) continue;

      const isLoopback = iface.name.startsWith('Loopback');
      const net = isLoopback ? iface.ipAddress : networkAddress(iface.ipAddress, iface.subnetMask);
      const mask = isLoopback ? '255.255.255.255' : iface.subnetMask;
      const cidr = maskToCidr(mask);
      const key = `${net}/${cidr}`;
      const metric = pathInfo.cost + 10;

      const existing = bestRoutes.get(key);
      if (!existing || metric < existing.metric) {
        bestRoutes.set(key, {
          protocol: 'O',
          prefix: net,
          mask,
          cidr,
          nextHop: pathInfo.firstHopIp,
          exitInterface: pathInfo.exitInterface,
          adminDistance: 110,
          metric,
        });
      }
    }
  }

  return Array.from(bestRoutes.values());
}

export function getRoutingTable(state: NetworkState, deviceId: string): RouteEntry[] {
  const dev = state.devices[deviceId];
  if (!dev) return [];

  const routes: RouteEntry[] = [];
  const coveredPrefixes = new Set<string>();

  // Connected & Local routes
  for (const iface of Object.values(dev.interfaces)) {
    if (!iface.ipAddress || !iface.subnetMask || !isInterfaceUp(state, deviceId, iface.name)) {
      continue;
    }
    const net = networkAddress(iface.ipAddress, iface.subnetMask);
    const cidr = maskToCidr(iface.subnetMask);
    const key = `${net}/${cidr}`;
    coveredPrefixes.add(key);

    routes.push({
      protocol: 'C',
      prefix: net,
      mask: iface.subnetMask,
      cidr,
      exitInterface: iface.name,
      adminDistance: 0,
      metric: 0,
    });
    if (dev.ipRouting && cidr < 32) {
      routes.push({
        protocol: 'L',
        prefix: iface.ipAddress,
        mask: '255.255.255.255',
        cidr: 32,
        exitInterface: iface.name,
        adminDistance: 0,
        metric: 0,
      });
    }
  }

  // Host / L2 Switch default gateway
  if (!dev.ipRouting && dev.defaultGateway && isValidIp(dev.defaultGateway)) {
    // Only active if an up/up interface is in the same subnet as defaultGateway
    const activeIface = Object.values(dev.interfaces).find(
      (i) =>
        i.ipAddress &&
        i.subnetMask &&
        isInterfaceUp(state, deviceId, i.name) &&
        ipInNetwork(dev.defaultGateway!, i.ipAddress, i.subnetMask)
    );
    if (activeIface) {
      routes.push({
        protocol: 'S',
        prefix: '0.0.0.0',
        mask: '0.0.0.0',
        cidr: 0,
        nextHop: dev.defaultGateway,
        exitInterface: activeIface.name,
        adminDistance: 1,
        metric: 0,
      });
    }
  }

  if (dev.ipRouting) {
    // Static routes
    for (const sr of dev.staticRoutes) {
      let exitInterface = sr.exitInterface;
      let active = false;

      if (exitInterface && isInterfaceUp(state, deviceId, exitInterface)) {
        active = true;
      } else if (sr.nextHop) {
        // Resolve nextHop against connected routes
        const conn = routes.find(
          (r) => r.protocol === 'C' && ipInNetwork(sr.nextHop!, r.prefix, r.mask)
        );
        if (conn) {
          exitInterface = conn.exitInterface;
          active = true;
        }
      }

      if (active) {
        const net = networkAddress(sr.prefix, sr.mask);
        const cidr = maskToCidr(sr.mask);
        const key = `${net}/${cidr}`;
        if (!coveredPrefixes.has(key)) {
          coveredPrefixes.add(key);
          routes.push({
            protocol: 'S',
            prefix: net,
            mask: sr.mask,
            cidr,
            nextHop: sr.nextHop,
            exitInterface,
            adminDistance: 1,
            metric: 0,
          });
        }
      }
    }

    // OSPF learned routes
    const ospfRoutes = computeOspfRoutes(state, deviceId);
    for (const oroute of ospfRoutes) {
      const key = `${oroute.prefix}/${oroute.cidr}`;
      if (!coveredPrefixes.has(key)) {
        coveredPrefixes.add(key);
        routes.push(oroute);
      }
    }
  }

  routes.sort((a, b) => {
    const ipDiff = ipToInt(a.prefix) - ipToInt(b.prefix);
    if (ipDiff !== 0) return ipDiff;
    return b.cidr - a.cidr;
  });

  return routes;
}

export function lookupRoute(routes: RouteEntry[], destIp: string): RouteEntry | null {
  if (!isValidIp(destIp)) return null;
  let best: RouteEntry | null = null;
  for (const r of routes) {
    if (r.protocol === 'L') continue;
    if (ipInNetwork(destIp, r.prefix, r.mask)) {
      if (
        !best ||
        r.cidr > best.cidr ||
        (r.cidr === best.cidr && r.adminDistance < best.adminDistance)
      ) {
        best = r;
      }
    }
  }
  return best;
}

export function normalizeFirewallInterfaceRef(raw: string, dev?: DeviceState): string {
  const clean = raw.trim();
  const lower = clean.toLowerCase();
  if (lower === 'any' || lower === 'all') return 'any';
  const portMatch = /^port(\d+)$/.exec(lower);
  if (portMatch) {
    const idx = Math.max(0, Number(portMatch[1]) - 1);
    const candidate = `Gi0/${idx}`;
    if (!dev || dev.interfaces[candidate]) return candidate;
    const keys = Object.keys(dev.interfaces).filter((k) => !isConsolePort(k));
    if (keys[idx]) return keys[idx];
    return candidate;
  }
  const normalized = normalizeInterfaceName(clean);
  if (dev && !dev.interfaces[normalized]) {
    // Allow matching named zone alias on firewall interfaces
    const zoneMatch = Object.values(dev.interfaces).find(
      (i) => i.zone?.toLowerCase() === lower
    );
    if (zoneMatch) return zoneMatch.name;
    // Keep zone name lowercase if referencing logical zone
    return lower;
  }
  return normalized;
}

function matchFirewallAddress(spec: string, ip: string): boolean {
  const s = spec.trim().toLowerCase();
  if (!s || s === 'all' || s === 'any' || s === '0.0.0.0/0') return true;
  if (s.includes('/')) {
    const [net, cidrStr] = s.split('/');
    const cidr = Number(cidrStr);
    if (isValidIp(net) && Number.isInteger(cidr) && cidr >= 0 && cidr <= 32) {
      const maskInt = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
      const mask = intToIp(maskInt);
      return ipInNetwork(ip, net, mask);
    }
  }
  if (isValidIp(s)) return s === ip;
  return false;
}

function matchFirewallInterface(
  policyRef: string,
  ifaceName: string | undefined,
  dev: DeviceState
): boolean {
  const ref = policyRef.trim().toLowerCase();
  if (!ref || ref === 'any' || ref === 'all') return true;
  if (!ifaceName) return false;
  if (ref === ifaceName.toLowerCase()) return true;
  const resolved = normalizeFirewallInterfaceRef(ref, dev).toLowerCase();
  if (resolved === ifaceName.toLowerCase()) return true;
  const iface = dev.interfaces[ifaceName];
  if (iface?.zone && iface.zone.toLowerCase() === ref) return true;
  if (iface?.natRole && iface.natRole.toLowerCase() === ref) return true;
  return false;
}

function matchFirewallService(
  service: string | undefined,
  protocol: 'icmp' | 'tcp' | 'udp',
  destPort?: number
): boolean {
  const s = (service ?? 'ALL').trim().toUpperCase();
  if (!s || s === 'ALL' || s === 'ANY') return true;
  if (s === 'PING' || s === 'ICMP' || s === 'ALL_ICMP') return protocol === 'icmp';
  if (s === 'HTTP') return protocol === 'tcp' && (!destPort || destPort === 80);
  if (s === 'HTTPS') return protocol === 'tcp' && (!destPort || destPort === 443);
  if (s === 'SSH') return protocol === 'tcp' && (!destPort || destPort === 22);
  if (s === 'DNS') return (protocol === 'udp' || protocol === 'tcp') && (!destPort || destPort === 53);
  return true;
}

export function evaluateFirewallPolicy(
  dev: DeviceState,
  inIfaceName: string | undefined,
  outIfaceName: string,
  srcIp: string,
  dstIp: string,
  protocol: 'icmp' | 'tcp' | 'udp' = 'icmp',
  destPort?: number
): { permitted: boolean; matchedPolicy?: FirewallPolicy; reason?: string } {
  const policies = dev.firewallPolicies ?? [];
  if (policies.length === 0) return { permitted: true };

  for (const policy of policies) {
    if (policy.enabled === false) continue;
    const inOk = matchFirewallInterface(policy.srcintf, inIfaceName, dev);
    const outOk = matchFirewallInterface(policy.dstintf, outIfaceName, dev);
    if (!inOk || !outOk) continue;
    if (!matchFirewallAddress(policy.srcaddr, srcIp)) continue;
    if (!matchFirewallAddress(policy.dstaddr, dstIp)) continue;
    if (!matchFirewallService(policy.service, protocol, destPort)) continue;

    if (policy.action === 'accept') {
      return { permitted: true, matchedPolicy: policy };
    }
    return {
      permitted: false,
      matchedPolicy: policy,
      reason: `Blocked by Firewall Policy #${policy.id}${policy.name ? ` (${policy.name})` : ''} on ${dev.name}`,
    };
  }

  return {
    permitted: false,
    reason: `Blocked by Firewall Policy (implicit deny) on ${dev.name}`,
  };
}

export interface ArpTableEntry {
  ip: string;
  mac: string;
  interfaceName: string;
  peerDeviceName: string;
}

export function computeArpTable(state: NetworkState, deviceId: string): ArpTableEntry[] {
  const dev = state.devices[deviceId];
  if (!dev) return [];
  const entries: ArpTableEntry[] = [];
  const seen = new Set<string>();

  for (const iface of Object.values(dev.interfaces)) {
    if (isConsolePort(iface.name) || !isInterfaceUp(state, dev.id, iface.name)) continue;
    const peers = findL2Peers(state, dev.id, iface.name);
    for (const p of peers) {
      const peerDev = state.devices[p.deviceId];
      const peerIface = peerDev?.interfaces[p.interfaceName];
      if (!peerDev || !peerIface?.ipAddress) continue;
      if (iface.ipAddress && iface.subnetMask && !ipInNetwork(peerIface.ipAddress, iface.ipAddress, iface.subnetMask)) {
        continue;
      }
      const key = `${peerIface.ipAddress}:${iface.name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({
        ip: peerIface.ipAddress,
        mac: getDeviceMac(peerDev.id, peerIface.name),
        interfaceName: iface.name,
        peerDeviceName: peerDev.name,
      });
    }
  }
  return entries;
}

export interface MacTableEntry {
  vlan: number;
  mac: string;
  port: string;
  peerName: string;
}

export function computeMacAddressTable(state: NetworkState, deviceId: string): MacTableEntry[] {
  const sw = state.devices[deviceId];
  if (!sw) return [];
  const entries: MacTableEntry[] = [];
  const stp = computeStpSummary(state);

  for (const iface of Object.values(sw.interfaces)) {
    if (isConsolePort(iface.name) || iface.name.startsWith('Vlan') || iface.name.startsWith('Loopback')) {
      continue;
    }
    if (!isInterfaceUp(state, sw.id, iface.name)) continue;
    if (stp.portStates[`${sw.id}:${iface.name}`]?.state === 'BLK') continue;

    const peer = findPeerEndpoint(state, sw.id, iface.name);
    if (!peer) continue;
    const peerDev = state.devices[peer.deviceId];
    if (!peerDev) continue;
    const vlan =
      iface.switchportMode === 'trunk' ? iface.nativeVlan ?? 1 : iface.accessVlan ?? 1;
    entries.push({
      vlan,
      mac: getDeviceMac(peerDev.id, peer.interfaceName),
      port: iface.name,
      peerName: peerDev.name,
    });
  }
  return entries;
}

export function evaluateAcl(
  dev: DeviceState,
  aclId: string | undefined,
  srcIp: string,
  destIp = 'any',
  protocol: 'icmp' | 'tcp' | 'udp' | 'ip' = 'icmp',
  destPort?: number
): { permitted: boolean; matchedRule?: AclRule; implicitDeny?: boolean } {
  if (!aclId) return { permitted: true };
  const list = dev.acls[aclId];
  if (!list) return { permitted: true };

  for (const rule of list.rules) {
    const srcMatch =
      rule.source === 'any' || matchesWildcard(srcIp, rule.source, rule.wildcard ?? '0.0.0.0');
    if (!srcMatch) continue;

    if (list.type === 'extended') {
      const ruleProto = rule.protocol ?? 'ip';
      if (ruleProto !== 'ip' && ruleProto !== protocol) continue;

      if (rule.destination && rule.destination !== 'any' && destIp !== 'any') {
        const dstMatch = matchesWildcard(destIp, rule.destination, rule.destWildcard ?? '0.0.0.0');
        if (!dstMatch) continue;
      }

      if (rule.destPort !== undefined && destPort !== rule.destPort) continue;
    }

    return { permitted: rule.action === 'permit', matchedRule: rule };
  }
  return { permitted: false, implicitDeny: true };
}

export interface TraceHop {
  deviceId: string;
  deviceName: string;
  incomingInterface?: string;
  outgoingInterface?: string;
  hopIp: string;
}

export interface PacketTraceResult {
  reached: boolean;
  reason?: string;
  hops: TraceHop[];
  targetDeviceId?: string;
  finalSrcIp: string;
  targetIp: string;
}

export function resolveDevicePrimaryIp(
  state: NetworkState,
  target: string
): { ip: string; deviceId: string } | { error: string } {
  if (isValidIp(target)) {
    return { ip: target, deviceId: '' };
  }
  const dev =
    state.devices[target] ??
    Object.values(state.devices).find((d) => d.name.toLowerCase() === target.toLowerCase());
  if (!dev) {
    return { error: `Unknown target '${target}'` };
  }
  const activeIface = Object.values(dev.interfaces).find(
    (i) => i.ipAddress && isInterfaceUp(state, dev.id, i.name)
  );
  if (!activeIface?.ipAddress) {
    return { error: `${dev.name} has no active interface with an IP address` };
  }
  return { ip: activeIface.ipAddress, deviceId: dev.id };
}

export function simulatePacketForward(
  state: NetworkState,
  fromDeviceId: string,
  destIp: string,
  forcedSrcIp?: string,
  opts?: { protocol?: 'icmp' | 'tcp' | 'udp'; destPort?: number; bypassFirewallPolicies?: boolean }
): PacketTraceResult {
  const startDev = state.devices[fromDeviceId];
  if (!startDev) {
    return {
      reached: false,
      reason: `Device '${fromDeviceId}' not found`,
      hops: [],
      finalSrcIp: forcedSrcIp ?? '0.0.0.0',
      targetIp: destIp,
    };
  }
  if (!isValidIp(destIp)) {
    return {
      reached: false,
      reason: `Invalid destination IP '${destIp}'`,
      hops: [],
      finalSrcIp: forcedSrcIp ?? '0.0.0.0',
      targetIp: destIp,
    };
  }

  let currentDevId = fromDeviceId;
  let resolvedSrcIp = forcedSrcIp;
  if (!resolvedSrcIp) {
    const table0 = getRoutingTable(state, currentDevId);
    const r0 = lookupRoute(table0, destIp);
    const preferredIface = r0?.exitInterface ? startDev.interfaces[r0.exitInterface] : undefined;
    if (preferredIface?.ipAddress && isInterfaceUp(state, currentDevId, preferredIface.name)) {
      resolvedSrcIp = preferredIface.ipAddress;
    } else {
      const anyUp = Object.values(startDev.interfaces).find(
        (i) => i.ipAddress && isInterfaceUp(state, currentDevId, i.name)
      );
      resolvedSrcIp = anyUp?.ipAddress;
    }
  }

  if (!resolvedSrcIp) {
    return {
      reached: false,
      reason: `${startDev.name} has no up/up interface with an IP address`,
      hops: [],
      finalSrcIp: '0.0.0.0',
      targetIp: destIp,
    };
  }

  let currentSrcIp: string = resolvedSrcIp;

  const hops: TraceHop[] = [];
  const visitedDevices = new Set<string>();
  let incomingIfaceName: string | undefined;

  for (let ttl = 0; ttl < 16; ttl++) {
    const dev = state.devices[currentDevId];
    if (!dev) break;

    // Reverse Static 1:1 NAT translation persists across downstream hops
    const inboundStatic = dev.natStatic.find((n) => n.globalIp === destIp);
    if (inboundStatic) {
      destIp = inboundStatic.localIp;
    }
    const effectiveDestIp = destIp;

    // Check if effectiveDestIp is owned by an active interface on this device
    const ownIface = Object.values(dev.interfaces).find(
      (i) => i.ipAddress === effectiveDestIp && isInterfaceUp(state, dev.id, i.name)
    );
    if (ownIface) {
      return {
        reached: true,
        hops,
        targetDeviceId: dev.id,
        finalSrcIp: currentSrcIp,
        targetIp: effectiveDestIp,
      };
    }

    if (visitedDevices.has(currentDevId)) {
      return {
        reached: false,
        reason: `Routing loop detected at ${dev.name}`,
        hops,
        finalSrcIp: currentSrcIp,
        targetIp: effectiveDestIp,
      };
    }
    visitedDevices.add(currentDevId);

    const table = getRoutingTable(state, dev.id);
    const route = lookupRoute(table, effectiveDestIp);
    if (!route || !route.exitInterface) {
      const reason =
        !dev.ipRouting && !dev.defaultGateway
          ? `${dev.name} has no route to ${effectiveDestIp} (check IP/subnet or default gateway)`
          : `${dev.name} has no route to ${effectiveDestIp}`;
      return {
        reached: false,
        reason,
        hops,
        finalSrcIp: currentSrcIp,
        targetIp: effectiveDestIp,
      };
    }

    const outIface = dev.interfaces[route.exitInterface];
    if (!outIface || !outIface.ipAddress || !outIface.subnetMask) {
      return {
        reached: false,
        reason: `${dev.name} exit interface ${route.exitInterface} is unavailable`,
        hops,
        finalSrcIp: currentSrcIp,
        targetIp: effectiveDestIp,
      };
    }

    // Check stateful Firewall Policy table when forwarding transit packets through firewall
    let fwMatchedPolicy: FirewallPolicy | undefined;
    if (!opts?.bypassFirewallPolicies && dev.type === 'firewall' && dev.firewallPolicies.length > 0 && ttl > 0) {
      const fwRes = evaluateFirewallPolicy(
        dev,
        incomingIfaceName,
        outIface.name,
        currentSrcIp,
        effectiveDestIp,
        opts?.protocol ?? 'icmp',
        opts?.destPort
      );
      if (!fwRes.permitted) {
        return {
          reached: false,
          reason: fwRes.reason ?? `Blocked by Firewall Policy on ${dev.name}`,
          hops,
          finalSrcIp: currentSrcIp,
          targetIp: effectiveDestIp,
        };
      }
      fwMatchedPolicy = fwRes.matchedPolicy;
    }

    // Check outbound ACL on exit interface
    const outAcl = evaluateAcl(
      dev,
      outIface.aclOut,
      currentSrcIp,
      effectiveDestIp,
      opts?.protocol ?? 'icmp',
      opts?.destPort
    );
    if (!outAcl.permitted) {
      return {
        reached: false,
        reason: `Blocked by outbound ACL ${outIface.aclOut} on ${dev.name} ${outIface.name}`,
        hops,
        finalSrcIp: currentSrcIp,
        targetIp: effectiveDestIp,
      };
    }

    // Apply NAT if configured on outbound outside interface or enabled on firewall policy
    let packetSrcIp: string = currentSrcIp;
    if (fwMatchedPolicy?.nat && outIface.ipAddress) {
      packetSrcIp = outIface.ipAddress;
    } else if (outIface.natRole === 'outside') {
      const staticMatch = dev.natStatic.find((n) => n.localIp === packetSrcIp);
      if (staticMatch) {
        packetSrcIp = staticMatch.globalIp;
      } else {
        const overloadMatch = dev.natOverload.find(
          (n) =>
            n.interfaceName === outIface.name &&
            evaluateAcl(dev, n.aclId, packetSrcIp).permitted
        );
        if (overloadMatch && outIface.ipAddress) {
          packetSrcIp = outIface.ipAddress;
        }
      }
    }

    const nextHopIp = route.nextHop ?? effectiveDestIp;
    if (!ipInNetwork(nextHopIp, outIface.ipAddress, outIface.subnetMask)) {
      return {
        reached: false,
        reason: `${dev.name} ${outIface.name} (${outIface.ipAddress}/${maskToCidr(
          outIface.subnetMask
        )}) cannot reach next-hop ${nextHopIp} (subnet mismatch)`,
        hops,
        finalSrcIp: packetSrcIp,
        targetIp: destIp,
      };
    }

    // Deliver over L2 domain
    const l2Peers = findL2Peers(state, dev.id, outIface.name);
    const matchingPeer = l2Peers.find((p) => {
      const peerIface = state.devices[p.deviceId]?.interfaces[p.interfaceName];
      return peerIface?.ipAddress === nextHopIp;
    });

    if (!matchingPeer) {
      return {
        reached: false,
        reason: `ARP failed from ${dev.name} ${outIface.name} for ${nextHopIp} (check link, VLANs, or target IP)`,
        hops,
        finalSrcIp: packetSrcIp,
        targetIp: destIp,
      };
    }

    const peerDev = state.devices[matchingPeer.deviceId];
    const peerIface = peerDev.interfaces[matchingPeer.interfaceName];

    // Check peer's subnet mask considers sender on-link
    if (
      !peerIface.subnetMask ||
      !ipInNetwork(outIface.ipAddress, peerIface.ipAddress!, peerIface.subnetMask)
    ) {
      return {
        reached: false,
        reason: `Subnet mask mismatch between ${dev.name} ${outIface.name} and ${peerDev.name} ${peerIface.name}`,
        hops,
        finalSrcIp: packetSrcIp,
        targetIp: destIp,
      };
    }

    // Check inbound ACL on peer interface
    const inAcl = evaluateAcl(
      peerDev,
      peerIface.aclIn,
      packetSrcIp,
      effectiveDestIp,
      opts?.protocol ?? 'icmp',
      opts?.destPort
    );
    if (!inAcl.permitted) {
      return {
        reached: false,
        reason: `Blocked by inbound ACL ${peerIface.aclIn} on ${peerDev.name} ${peerIface.name}`,
        hops,
        finalSrcIp: packetSrcIp,
        targetIp: effectiveDestIp,
      };
    }

    hops.push({
      deviceId: peerDev.id,
      deviceName: peerDev.name,
      incomingInterface: peerIface.name,
      outgoingInterface: outIface.name,
      hopIp: peerIface.ipAddress!,
    });

    currentDevId = peerDev.id;
    currentSrcIp = packetSrcIp;
    incomingIfaceName = peerIface.name;

    // If next device is non-routing host/L2 switch and its own IP wasn't effectiveDestIp, cannot transit
    if (!peerDev.ipRouting && peerIface.ipAddress !== effectiveDestIp) {
      return {
        reached: false,
        reason: `${peerDev.name} does not have IP routing enabled`,
        hops,
        finalSrcIp: currentSrcIp,
        targetIp: effectiveDestIp,
      };
    }
  }

  return {
    reached: false,
    reason: 'TTL exceeded in transit',
    hops,
    finalSrcIp: currentSrcIp,
    targetIp: destIp,
  };
}

export interface ReachabilityResult {
  reachable: boolean;
  reason?: string;
  targetIp: string;
  hops: TraceHop[];
}

export function simulateReachability(
  state: NetworkState,
  fromDeviceId: string,
  toTarget: string,
  opts?: { protocol?: 'icmp' | 'tcp' | 'udp'; destPort?: number }
): ReachabilityResult {
  const resolved = resolveDevicePrimaryIp(state, toTarget);
  if ('error' in resolved) {
    return { reachable: false, reason: resolved.error, targetIp: toTarget, hops: [] };
  }

  const forward = simulatePacketForward(state, fromDeviceId, resolved.ip, undefined, opts);
  if (!forward.reached || !forward.targetDeviceId) {
    return {
      reachable: false,
      reason: forward.reason ?? `Cannot reach ${resolved.ip}`,
      targetIp: resolved.ip,
      hops: forward.hops,
    };
  }

  // Verify return path from target back to source IP (stateful firewalls allow established return replies)
  const reverse = simulatePacketForward(
    state,
    forward.targetDeviceId,
    forward.finalSrcIp,
    resolved.ip,
    { ...(opts?.protocol === 'tcp' ? { protocol: 'tcp' } : opts), bypassFirewallPolicies: true }
  );
  if (!reverse.reached) {
    return {
      reachable: false,
      reason: `Return path failed (${resolved.ip} -> ${forward.finalSrcIp}): ${reverse.reason}`,
      targetIp: resolved.ip,
      hops: forward.hops,
    };
  }

  return {
    reachable: true,
    targetIp: resolved.ip,
    hops: forward.hops,
  };
}

export function calculateBroadcast(ip: string, mask: string): string {
  const net = ipToInt(ip) & ipToInt(mask);
  const inv = ~ipToInt(mask);
  return intToIp((net | inv) >>> 0);
}

export function isUsableHostIp(ip: string, mask: string): boolean {
  if (!isValidIp(ip) || !isValidMask(mask)) return false;
  const cidr = maskToCidr(mask);
  if (cidr >= 31) return true;
  const net = networkAddress(ip, mask);
  const bcast = calculateBroadcast(ip, mask);
  return ip !== net && ip !== bcast;
}

// ============================================================================
// Visual Hardware Panel Mutators (stay synchronized with CLI terminal logs)
// ============================================================================

export function connectCable(
  prevState: NetworkState,
  fromDevice: string,
  fromInterface: string,
  toDevice: string,
  toInterface: string,
  cableType?: CableType
): NetworkState {
  if (fromDevice === toDevice) return prevState;
  const next = cloneNetworkState(prevState);
  const fIface = normalizeInterfaceName(fromInterface);
  const tIface = normalizeInterfaceName(toInterface);
  const fDev = next.devices[fromDevice];
  const tDev = next.devices[toDevice];
  if (!fDev || !tDev || !fDev.interfaces[fIface] || !tDev.interfaces[tIface]) return prevState;

  // Prevent cross-media mismatches (console <-> Ethernet or wireless <-> wired)
  if (isConsolePort(fIface) !== isConsolePort(tIface)) {
    fDev.terminalLines.push(
      makeTerminalLine(
        `[Cable Error] Cannot connect console port directly to data port (${fIface} <-> ${tIface}).`,
        'error'
      )
    );
    return next;
  }
  if (fIface.startsWith('Wlan') !== tIface.startsWith('Wlan')) {
    fDev.terminalLines.push(
      makeTerminalLine(
        `[Cable Error] Wireless interface Wlan0 can only associate with another Wlan0 port.`,
        'error'
      )
    );
    return next;
  }

  const inferredType: CableType =
    cableType ??
    (isConsolePort(fIface) || isConsolePort(tIface)
      ? 'console'
      : fIface.startsWith('Wlan') || tIface.startsWith('Wlan')
        ? 'wireless'
        : 'patch');

  // Avoid creating duplicate overlapping cables between the exact same endpoints
  const duplicate = next.links.find(
    (l) =>
      ((l.fromDevice === fromDevice &&
        l.fromInterface === fIface &&
        l.toDevice === toDevice &&
        l.toInterface === tIface) ||
        (l.fromDevice === toDevice &&
          l.fromInterface === tIface &&
          l.toDevice === fromDevice &&
          l.toInterface === fIface)) &&
      (l.cableType ?? 'patch') === inferredType
  );
  if (duplicate) return prevState;

  // Unplug existing cables on either endpoint first (prevents overlapping links per port)
  next.links = next.links.filter(
    (l) =>
      !(
        (l.fromDevice === fromDevice && l.fromInterface === fIface) ||
        (l.toDevice === fromDevice && l.toInterface === fIface) ||
        (l.fromDevice === toDevice && l.fromInterface === tIface) ||
        (l.toDevice === toDevice && l.toInterface === tIface)
      )
  );

  next.links.push({
    id: `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fromDevice,
    fromInterface: fIface,
    toDevice,
    toInterface: tIface,
    cableType: inferredType,
  });

  fDev.terminalLines.push(
    makeTerminalLine(
      `[Cable Connected] ${inferredType} cable: ${fDev.name} ${fIface} <-> ${tDev.name} ${tIface}`,
      'info'
    )
  );
  tDev.terminalLines.push(
    makeTerminalLine(
      `[Cable Connected] ${inferredType} cable: ${tDev.name} ${tIface} <-> ${fDev.name} ${fIface}`,
      'info'
    )
  );
  return next;
}

export function disconnectCable(prevState: NetworkState, linkId: string): NetworkState {
  const target = prevState.links.find((l) => l.id === linkId);
  if (!target) return prevState;
  const next = cloneNetworkState(prevState);
  next.links = next.links.filter((l) => l.id !== linkId);
  const fDev = next.devices[target.fromDevice];
  const tDev = next.devices[target.toDevice];
  fDev?.terminalLines.push(
    makeTerminalLine(
      `[Cable Unplugged] ${fDev.name} ${target.fromInterface} -> status notconnect`,
      'info'
    )
  );
  tDev?.terminalLines.push(
    makeTerminalLine(
      `[Cable Unplugged] ${tDev.name} ${target.toInterface} -> status notconnect`,
      'info'
    )
  );
  return next;
}

export function removeDevice(prevState: NetworkState, deviceId: string): NetworkState {
  if (!prevState.devices[deviceId]) return prevState;
  const next = cloneNetworkState(prevState);
  const removedName = next.devices[deviceId].name;
  const attachedLinks = next.links.filter(
    (l) => l.fromDevice === deviceId || l.toDevice === deviceId
  );
  next.links = next.links.filter(
    (l) => l.fromDevice !== deviceId && l.toDevice !== deviceId
  );
  delete next.devices[deviceId];
  for (const l of attachedLinks) {
    const peerId = l.fromDevice === deviceId ? l.toDevice : l.fromDevice;
    const peerIface = l.fromDevice === deviceId ? l.toInterface : l.fromInterface;
    next.devices[peerId]?.terminalLines.push(
      makeTerminalLine(
        `[Device Removed] ${removedName} deleted; ${peerIface} status -> notconnect`,
        'info'
      )
    );
  }
  return next;
}

export function setInterfaceAdmin(
  prevState: NetworkState,
  deviceId: string,
  ifaceName: string,
  adminUp: boolean
): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  const norm = normalizeInterfaceName(ifaceName);
  const iface = dev?.interfaces[norm];
  if (!dev || !iface) return prevState;
  iface.adminUp = adminUp;
  dev.terminalLines.push(
    makeTerminalLine(
      `[GUI -> CLI] interface ${norm} -> ${adminUp ? 'no shutdown' : 'shutdown'}`,
      adminUp ? 'success' : 'info'
    )
  );
  return next;
}

export function setInterfaceIpConfig(
  prevState: NetworkState,
  deviceId: string,
  ifaceName: string,
  ipAddress: string,
  subnetMask: string
): NetworkState {
  if (!isValidIp(ipAddress) || !isValidMask(subnetMask)) return prevState;
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  const norm = normalizeInterfaceName(ifaceName);
  const iface = dev?.interfaces[norm];
  if (!dev || !iface) return prevState;
  iface.ipAddress = ipAddress.trim();
  iface.subnetMask = subnetMask.trim();
  iface.dhcpClient = false;
  if ((dev.type === 'l2switch' || dev.type === 'l3switch') && !norm.startsWith('Vlan')) {
    iface.switchportMode = 'routed';
  }
  dev.terminalLines.push(
    makeTerminalLine(
      `[GUI -> CLI] interface ${norm} -> ip address ${iface.ipAddress} ${iface.subnetMask}`,
      'success'
    )
  );
  return next;
}

export function setSwitchportConfig(
  prevState: NetworkState,
  deviceId: string,
  ifaceName: string,
  opts: {
    mode: 'access' | 'trunk';
    accessVlan?: number;
    trunkAllowedVlans?: number[];
    portfast?: boolean;
  }
): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  const norm = normalizeInterfaceName(ifaceName);
  const iface = dev?.interfaces[norm];
  if (!dev || !iface) return prevState;
  iface.switchportMode = opts.mode;
  if (opts.mode === 'access' && opts.accessVlan !== undefined) {
    iface.accessVlan = opts.accessVlan;
    if (!dev.vlans[opts.accessVlan]) {
      dev.vlans[opts.accessVlan] = {
        id: opts.accessVlan,
        name: `VLAN${String(opts.accessVlan).padStart(4, '0')}`,
      };
    }
  }
  if (opts.mode === 'trunk') {
    iface.trunkAllowedVlans = opts.trunkAllowedVlans;
  }
  if (opts.portfast !== undefined) {
    iface.portfast = opts.portfast;
  }
  dev.terminalLines.push(
    makeTerminalLine(
      `[GUI -> CLI] interface ${norm} -> switchport mode ${opts.mode}${
        opts.mode === 'access' && opts.accessVlan ? ` (VLAN ${opts.accessVlan})` : ''
      }`,
      'success'
    )
  );
  return next;
}

export function upsertVlan(
  prevState: NetworkState,
  deviceId: string,
  vlanId: number,
  name: string
): NetworkState {
  if (!Number.isInteger(vlanId) || vlanId < 1 || vlanId > 4094) return prevState;
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  if (!dev) return prevState;
  dev.vlans[vlanId] = { id: vlanId, name: name.trim() || `VLAN${vlanId}` };
  dev.terminalLines.push(
    makeTerminalLine(`[GUI -> CLI] vlan ${vlanId} -> name ${dev.vlans[vlanId].name}`, 'success')
  );
  return next;
}

export function saveDeviceStartupConfig(prevState: NetworkState, deviceId: string): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  if (!dev) return prevState;
  dev.startupConfigSaved = true;
  dev.terminalLines.push(
    makeTerminalLine('[GUI -> CLI] copy running-config startup-config -> [OK]', 'success')
  );
  return next;
}

export function addAclRuleVisual(
  prevState: NetworkState,
  deviceId: string,
  aclId: string,
  type: 'standard' | 'extended',
  rule: AclRule
): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  if (!dev) return prevState;
  if (!dev.acls[aclId]) {
    dev.acls[aclId] = { id: aclId, type, rules: [] };
  }
  dev.acls[aclId].rules.push({ ...rule });
  dev.terminalLines.push(
    makeTerminalLine(
      `[GUI -> CLI] access-list ${aclId} ${rule.action} ${rule.protocol ? `${rule.protocol} ` : ''}${rule.source}${rule.destination ? ` -> ${rule.destination}` : ''}`,
      'success'
    )
  );
  return next;
}

export function removeAclRuleVisual(
  prevState: NetworkState,
  deviceId: string,
  aclId: string,
  ruleIndex: number
): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  const acl = dev?.acls[aclId];
  if (!dev || !acl) return prevState;
  acl.rules.splice(ruleIndex, 1);
  if (acl.rules.length === 0) delete dev.acls[aclId];
  dev.terminalLines.push(
    makeTerminalLine(`[GUI -> CLI] removed rule #${ruleIndex + 1} from ACL ${aclId}`, 'info')
  );
  return next;
}

export function bindInterfaceAclVisual(
  prevState: NetworkState,
  deviceId: string,
  ifaceName: string,
  direction: 'in' | 'out',
  aclId?: string
): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  const norm = normalizeInterfaceName(ifaceName);
  const iface = dev?.interfaces[norm];
  if (!dev || !iface) return prevState;
  if (direction === 'in') iface.aclIn = aclId || undefined;
  else iface.aclOut = aclId || undefined;
  dev.terminalLines.push(
    makeTerminalLine(
      `[GUI -> CLI] interface ${norm} -> ${aclId ? `ip access-group ${aclId} ${direction}` : `no ip access-group ${direction}`}`,
      'info'
    )
  );
  return next;
}

export function addOspfNetworkVisual(
  prevState: NetworkState,
  deviceId: string,
  processId: number,
  network: string,
  wildcard: string,
  area: number,
  routerId?: string
): NetworkState {
  if (!isValidIp(network) || !isValidIp(wildcard) || !Number.isInteger(area) || area < 0) {
    return prevState;
  }
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  if (!dev) return prevState;
  if (!dev.ospf) {
    dev.ospf = { processId: processId || 1, networks: [], passiveInterfaces: [] };
  }
  if (routerId && isValidIp(routerId)) {
    dev.ospf.routerId = routerId;
  }
  const exists = dev.ospf.networks.some(
    (n) => n.network === network && n.wildcard === wildcard && n.area === area
  );
  if (!exists) {
    dev.ospf.networks.push({ network, wildcard, area });
  }
  dev.terminalLines.push(
    makeTerminalLine(
      `[GUI -> CLI] router ospf ${dev.ospf.processId} -> network ${network} ${wildcard} area ${area}`,
      'success'
    )
  );
  return next;
}

export function removeOspfNetworkVisual(
  prevState: NetworkState,
  deviceId: string,
  index: number
): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  if (!dev?.ospf) return prevState;
  const removed = dev.ospf.networks.splice(index, 1)[0];
  if (removed) {
    dev.terminalLines.push(
      makeTerminalLine(
        `[GUI -> CLI] router ospf ${dev.ospf.processId} -> no network ${removed.network} ${removed.wildcard} area ${removed.area}`,
        'info'
      )
    );
  }
  return next;
}

export function upsertFirewallPolicyVisual(
  prevState: NetworkState,
  deviceId: string,
  policy: FirewallPolicy
): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  if (!dev) return prevState;
  const idx = dev.firewallPolicies.findIndex((p) => p.id === policy.id);
  if (idx >= 0) {
    dev.firewallPolicies[idx] = { ...policy };
  } else {
    dev.firewallPolicies.push({ ...policy });
    dev.firewallPolicies.sort((a, b) => a.id - b.id);
  }
  dev.terminalLines.push(
    makeTerminalLine(
      `[GUI -> CLI] config firewall policy -> edit ${policy.id} (${policy.srcintf} -> ${policy.dstintf} ${policy.action})`,
      'success'
    )
  );
  return next;
}

export function removeFirewallPolicyVisual(
  prevState: NetworkState,
  deviceId: string,
  policyId: number
): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  if (!dev) return prevState;
  dev.firewallPolicies = dev.firewallPolicies.filter((p) => p.id !== policyId);
  dev.terminalLines.push(
    makeTerminalLine(`[GUI -> CLI] config firewall policy -> delete ${policyId}`, 'info')
  );
  return next;
}

export function toggleFirewallPolicyVisual(
  prevState: NetworkState,
  deviceId: string,
  policyId: number
): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  const pol = dev?.firewallPolicies.find((p) => p.id === policyId);
  if (!dev || !pol) return prevState;
  pol.action = pol.action === 'accept' ? 'deny' : 'accept';
  dev.terminalLines.push(
    makeTerminalLine(
      `[GUI -> CLI] firewall policy #${policyId} set action ${pol.action}`,
      pol.action === 'accept' ? 'success' : 'error'
    )
  );
  return next;
}

/**
 * Ensures any dragged or added device never overlaps an adjacent hardware node cutout/label.
 */
export function resolveNonOverlappingPosition(
  devices: Record<string, DeviceState>,
  movingId: string,
  targetX: number,
  targetY: number,
  bounds = { minX: 72, maxX: 828, minY: 56, maxY: 344 }
): { x: number; y: number } {
  let x = Math.max(bounds.minX, Math.min(bounds.maxX, Math.round(targetX)));
  let y = Math.max(bounds.minY, Math.min(bounds.maxY, Math.round(targetY)));

  const minDx = 114;
  const minDy = 104;
  const others = Object.values(devices).filter((d) => d.id !== movingId);

  for (let pass = 0; pass < 4; pass++) {
    let adjusted = false;
    for (const o of others) {
      const dx = x - o.x;
      const dy = y - o.y;
      if (Math.abs(dx) < minDx && Math.abs(dy) < minDy) {
        const pushX = (minDx - Math.abs(dx) + 4) * (dx >= 0 ? 1 : -1);
        const pushY = (minDy - Math.abs(dy) + 4) * (dy >= 0 ? 1 : -1);
        if (Math.abs(pushX) <= Math.abs(pushY)) {
          x = Math.max(bounds.minX, Math.min(bounds.maxX, Math.round(x + pushX)));
        } else {
          y = Math.max(bounds.minY, Math.min(bounds.maxY, Math.round(y + pushY)));
        }
        adjusted = true;
      }
    }
    if (!adjusted) break;
  }

  return { x, y };
}

export function setPortSecurityVisual(
  prevState: NetworkState,
  deviceId: string,
  ifaceName: string,
  enabled: boolean,
  maxMac = 1,
  violation: 'shutdown' | 'restrict' = 'shutdown'
): NetworkState {
  const next = cloneNetworkState(prevState);
  const dev = next.devices[deviceId];
  const norm = normalizeInterfaceName(ifaceName);
  const iface = dev?.interfaces[norm];
  if (!dev || !iface) return prevState;
  iface.portSecurity = enabled ? { enabled: true, maxMac, violation } : undefined;
  dev.terminalLines.push(
    makeTerminalLine(
      `[GUI -> CLI] interface ${norm} -> ${enabled ? `switchport port-security (max ${maxMac}, ${violation})` : 'no switchport port-security'}`,
      enabled ? 'success' : 'info'
    )
  );
  return next;
}

// ============================================================================
// Hop-by-Hop Packet Trace Engine (Packet Tracer Simulation Mode)
// ============================================================================

interface PhysicalHopStep {
  linkId: string;
  cableType: CableType;
  fromDeviceId: string;
  fromInterface: string;
  toDeviceId: string;
  toInterface: string;
  vlanId: number;
}

function findL2PeersWithTrail(
  state: NetworkState,
  startDeviceId: string,
  startIfaceName: string
): Array<{ deviceId: string; interfaceName: string; trail: PhysicalHopStep[] }> {
  const startDev = state.devices[startDeviceId];
  const startIface = startDev?.interfaces[startIfaceName];
  if (
    !startDev ||
    !startIface ||
    isConsolePort(startIfaceName) ||
    !isInterfaceUp(state, startDeviceId, startIfaceName)
  ) {
    return [];
  }

  const stp = computeStpSummary(state);
  const results: Array<{ deviceId: string; interfaceName: string; trail: PhysicalHopStep[] }> = [];
  const visited = new Set<string>();
  const queue: Array<{
    deviceId: string;
    interfaceName: string;
    vlanId: number;
    trail: PhysicalHopStep[];
  }> = [];

  const isSwitchLike = (dev: DeviceState, iface: InterfaceConfig) =>
    (dev.type === 'l2switch' ||
      dev.type === 'l3switch' ||
      dev.type === 'ap' ||
      dev.type === 'hub') &&
    iface.switchportMode !== 'routed' &&
    !iface.name.startsWith('Vlan') &&
    !isConsolePort(iface.name);

  if (startIfaceName.startsWith('Vlan')) {
    const vid = Number(startIfaceName.slice(4));
    for (const p of Object.values(startDev.interfaces)) {
      if (p.name === startIfaceName || !isSwitchLike(startDev, p)) continue;
      if (!isInterfaceUp(state, startDeviceId, p.name)) continue;
      if (stp.portStates[`${startDeviceId}:${p.name}`]?.state === 'BLK') continue;
      const carries =
        p.switchportMode === 'trunk'
          ? !p.trunkAllowedVlans || p.trunkAllowedVlans.includes(vid)
          : (p.accessVlan ?? 1) === vid;
      if (!carries) continue;
      const peer = findPeerEndpoint(state, startDeviceId, p.name);
      if (peer && peer.link.cableType !== 'console') {
        queue.push({
          deviceId: peer.deviceId,
          interfaceName: peer.interfaceName,
          vlanId: vid,
          trail: [
            {
              linkId: peer.link.id,
              cableType: peer.link.cableType ?? 'patch',
              fromDeviceId: startDeviceId,
              fromInterface: p.name,
              toDeviceId: peer.deviceId,
              toInterface: peer.interfaceName,
              vlanId: vid,
            },
          ],
        });
      }
    }
  } else {
    const peer = findPeerEndpoint(state, startDeviceId, startIfaceName);
    if (!peer || peer.link.cableType === 'console') return [];
    const initialVlan = startIface.encapsulationDot1q ?? 1;
    queue.push({
      deviceId: peer.deviceId,
      interfaceName: peer.interfaceName,
      vlanId: initialVlan,
      trail: [
        {
          linkId: peer.link.id,
          cableType: peer.link.cableType ?? 'patch',
          fromDeviceId: startDeviceId,
          fromInterface: startIfaceName,
          toDeviceId: peer.deviceId,
          toInterface: peer.interfaceName,
          vlanId: initialVlan,
        },
      ],
    });
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const key = `${curr.deviceId}:${curr.interfaceName}:${curr.vlanId}`;
    if (visited.has(key)) continue;
    visited.add(key);

    const dev = state.devices[curr.deviceId];
    const targetIface = dev?.interfaces[curr.interfaceName];
    if (!dev || !targetIface) continue;

    if (!isSwitchLike(dev, targetIface) && curr.vlanId !== 1 && !targetIface.encapsulationDot1q) {
      const sub = Object.values(dev.interfaces).find(
        (i) =>
          i.name.startsWith(curr.interfaceName + '.') &&
          i.encapsulationDot1q === curr.vlanId &&
          isInterfaceUp(state, curr.deviceId, i.name)
      );
      if (sub) {
        if (curr.deviceId !== startDeviceId || sub.name !== startIfaceName) {
          results.push({ deviceId: curr.deviceId, interfaceName: sub.name, trail: curr.trail });
        }
        continue;
      }
    }

    if (!isInterfaceUp(state, curr.deviceId, curr.interfaceName)) continue;
    if (stp.portStates[`${curr.deviceId}:${curr.interfaceName}`]?.state === 'BLK') continue;

    if (isSwitchLike(dev, targetIface)) {
      let activeVlan = curr.vlanId;
      if (targetIface.switchportMode === 'access') {
        activeVlan = targetIface.accessVlan ?? 1;
        if (!dev.vlans[activeVlan]) continue;
      } else if (targetIface.switchportMode === 'trunk') {
        if (!dev.vlans[activeVlan]) continue;
        if (targetIface.trunkAllowedVlans && !targetIface.trunkAllowedVlans.includes(activeVlan)) {
          continue;
        }
      }

      const svi = dev.interfaces[`Vlan${activeVlan}`];
      if (
        svi &&
        svi.ipAddress &&
        isInterfaceUp(state, curr.deviceId, svi.name) &&
        (curr.deviceId !== startDeviceId || svi.name !== startIfaceName)
      ) {
        results.push({ deviceId: curr.deviceId, interfaceName: svi.name, trail: curr.trail });
      }

      for (const p of Object.values(dev.interfaces)) {
        if (p.name === curr.interfaceName || p.name.startsWith('Vlan')) continue;
        if (!isSwitchLike(dev, p) || !isInterfaceUp(state, curr.deviceId, p.name)) continue;
        if (stp.portStates[`${curr.deviceId}:${p.name}`]?.state === 'BLK') continue;
        const allows =
          p.switchportMode === 'trunk'
            ? !p.trunkAllowedVlans || p.trunkAllowedVlans.includes(activeVlan)
            : (p.accessVlan ?? 1) === activeVlan;
        if (!allows) continue;

        const nextPeer = findPeerEndpoint(state, curr.deviceId, p.name);
        if (nextPeer && nextPeer.link.cableType !== 'console') {
          queue.push({
            deviceId: nextPeer.deviceId,
            interfaceName: nextPeer.interfaceName,
            vlanId: p.switchportMode === 'trunk' ? activeVlan : 1,
            trail: [
              ...curr.trail,
              {
                linkId: nextPeer.link.id,
                cableType: nextPeer.link.cableType ?? 'patch',
                fromDeviceId: curr.deviceId,
                fromInterface: p.name,
                toDeviceId: nextPeer.deviceId,
                toInterface: nextPeer.interfaceName,
                vlanId: activeVlan,
              },
            ],
          });
        }
      }
    } else {
      if (targetIface.encapsulationDot1q && targetIface.encapsulationDot1q !== curr.vlanId) continue;
      if (curr.deviceId !== startDeviceId || targetIface.name !== startIfaceName) {
        results.push({ deviceId: curr.deviceId, interfaceName: targetIface.name, trail: curr.trail });
      }
    }
  }

  return results;
}

function diagnoseL2Drop(
  state: NetworkState,
  stp: StpSummary,
  fromDevId: string,
  outIfaceName: string,
  nextHopIp: string
): { category: DropCategory; reason: string; peerDevId?: string; peerIfaceName?: string; link?: Link } {
  const dev = state.devices[fromDevId];
  const outIface = dev?.interfaces[outIfaceName];
  if (!dev || !outIface) {
    return { category: 'ARP failure', reason: `Interface ${outIfaceName} unavailable` };
  }
  if (!outIface.adminUp) {
    return {
      category: 'Admin down',
      reason: `${dev.name} ${outIfaceName} is administratively down (shutdown)`,
    };
  }
  const peer = findPeerEndpoint(state, fromDevId, outIfaceName);
  if (!peer && !outIfaceName.startsWith('Vlan')) {
    return {
      category: 'Cable unplugged',
      reason: `${dev.name} ${outIfaceName} has no cable connected (notconnect)`,
    };
  }
  if (peer) {
    const peerDev = state.devices[peer.deviceId];
    const peerIface = peerDev?.interfaces[peer.interfaceName];
    if (peerDev && peerIface && !peerIface.adminUp) {
      return {
        category: 'Admin down',
        reason: `Peer port ${peerDev.name} ${peerIface.name} is administratively down`,
        peerDevId: peer.deviceId,
        peerIfaceName: peer.interfaceName,
        link: peer.link,
      };
    }
    if (stp.portStates[`${peer.deviceId}:${peer.interfaceName}`]?.state === 'BLK') {
      return {
        category: 'STP blocking',
        reason: `STP blocking frames on ${peerDev?.name ?? peer.deviceId} ${peer.interfaceName}`,
        peerDevId: peer.deviceId,
        peerIfaceName: peer.interfaceName,
        link: peer.link,
      };
    }
    if (peerIface?.switchportMode === 'trunk') {
      return {
        category: 'Trunk VLAN mismatch',
        reason: `Trunk VLAN mismatch or missing allowed VLAN on ${peerDev?.name ?? peer.deviceId} ${peer.interfaceName}`,
        peerDevId: peer.deviceId,
        peerIfaceName: peer.interfaceName,
        link: peer.link,
      };
    }
  }
  return {
    category: 'ARP failure',
    reason: `ARP/L2 delivery failed from ${dev.name} ${outIfaceName} for ${nextHopIp}`,
    peerDevId: peer?.deviceId,
    peerIfaceName: peer?.interfaceName,
    link: peer?.link,
  };
}

export function tracePduSimulation(
  state: NetworkState,
  fromDeviceId: string,
  toTarget: string,
  opts?: { protocol?: 'icmp' | 'tcp' | 'udp'; destPort?: number }
): PduSimulationTrace {
  const protocol = opts?.protocol ?? 'icmp';
  const resolved = resolveDevicePrimaryIp(state, toTarget);
  if ('error' in resolved) {
    return {
      fromDeviceId,
      toTarget,
      targetIp: toTarget,
      protocol,
      destPort: opts?.destPort,
      success: false,
      failureReason: resolved.error,
      hops: [],
    };
  }

  const stp = computeStpSummary(state);
  const hops: PduTraceHop[] = [];
  let stepNum = 1;

  const traceDirection = (
    startId: string,
    destIp: string,
    direction: 'forward' | 'return',
    forcedSrcIp?: string
  ): { reached: boolean; targetDeviceId?: string; finalSrcIp: string; reason?: string } => {
    const startDev = state.devices[startId];
    if (!startDev) return { reached: false, finalSrcIp: forcedSrcIp ?? '0.0.0.0', reason: 'Unknown source' };

    let resolvedSrc = forcedSrcIp;
    if (!resolvedSrc) {
      const t0 = getRoutingTable(state, startId);
      const r0 = lookupRoute(t0, destIp);
      const pref = r0?.exitInterface ? startDev.interfaces[r0.exitInterface] : undefined;
      resolvedSrc =
        pref?.ipAddress && isInterfaceUp(state, startId, pref.name)
          ? pref.ipAddress
          : Object.values(startDev.interfaces).find(
              (i) => i.ipAddress && isInterfaceUp(state, startId, i.name)
            )?.ipAddress;
    }

    if (!resolvedSrc) {
      return {
        reached: false,
        finalSrcIp: '0.0.0.0',
        reason: `${startDev.name} has no active IP interface`,
      };
    }

    let currentDevId = startId;
    let currentSrcIp: string = resolvedSrc;
    const visited = new Set<string>();
    let incomingIfaceName: string | undefined;

    for (let ttlUsed = 0; ttlUsed < 16; ttlUsed++) {
      const currentTtl = Math.max(1, 64 - ttlUsed);
      const dev = state.devices[currentDevId];
      if (!dev) break;

      const revStatic = dev.natStatic.find((n) => n.globalIp === destIp);
      if (revStatic) {
        destIp = revStatic.localIp;
      }
      const effectiveDestIp = destIp;

      const own = Object.values(dev.interfaces).find(
        (i) => i.ipAddress === effectiveDestIp && isInterfaceUp(state, dev.id, i.name)
      );
      if (own) {
        return { reached: true, targetDeviceId: dev.id, finalSrcIp: currentSrcIp };
      }

      if (visited.has(currentDevId)) {
        const anyLink = state.links.find((l) => l.fromDevice === dev.id || l.toDevice === dev.id);
        const dropIface = anyLink ? (anyLink.fromDevice === dev.id ? anyLink.fromInterface : anyLink.toInterface) : 'RIB';
        hops.push({
          step: stepNum++,
          direction,
          fromDeviceId: dev.id,
          fromDeviceName: dev.name,
          fromInterface: dropIface,
          toDeviceId: dev.id,
          toDeviceName: dev.name,
          toInterface: 'DROP',
          srcMac: getDeviceMac(dev.id, dropIface),
          dstMac: '0000.0000.0000',
          srcIp: currentSrcIp,
          dstIp: effectiveDestIp,
          ttl: currentTtl,
          l2Summary: 'Forwarding loop detected',
          l3Summary: `Routing loop at ${dev.name}`,
          status: 'drop',
          dropCategory: 'Loop detected',
          dropReason: `Routing loop at ${dev.name}`,
        });
        return { reached: false, finalSrcIp: currentSrcIp, reason: `Routing loop at ${dev.name}` };
      }
      visited.add(currentDevId);

      const table = getRoutingTable(state, dev.id);
      const route = lookupRoute(table, effectiveDestIp);
      if (!route || !route.exitInterface) {
        const reason = `${dev.name} has no route to ${effectiveDestIp}`;
        const anyLink = state.links.find((l) => l.fromDevice === dev.id || l.toDevice === dev.id);
        const dropIface = anyLink ? (anyLink.fromDevice === dev.id ? anyLink.fromInterface : anyLink.toInterface) : 'RIB';
        hops.push({
          step: stepNum++,
          direction,
          fromDeviceId: dev.id,
          fromDeviceName: dev.name,
          fromInterface: dropIface,
          toDeviceId: dev.id,
          toDeviceName: dev.name,
          toInterface: 'DROP',
          srcMac: getDeviceMac(dev.id, dropIface),
          dstMac: '0000.0000.0000',
          srcIp: currentSrcIp,
          dstIp: effectiveDestIp,
          ttl: currentTtl,
          l2Summary: 'Lookup skipped (no egress route)',
          l3Summary: reason,
          status: 'drop',
          dropCategory: 'Missing route',
          dropReason: reason,
        });
        return { reached: false, finalSrcIp: currentSrcIp, reason };
      }

      const outIface = dev.interfaces[route.exitInterface];
      if (!outIface?.ipAddress || !outIface.subnetMask) {
        return { reached: false, finalSrcIp: currentSrcIp, reason: `${dev.name} ${route.exitInterface} down` };
      }

      let fwMatchedPolicy: FirewallPolicy | undefined;
      if (
        direction === 'forward' &&
        dev.type === 'firewall' &&
        dev.firewallPolicies.length > 0 &&
        ttlUsed > 0
      ) {
        const fwRes = evaluateFirewallPolicy(
          dev,
          incomingIfaceName,
          outIface.name,
          currentSrcIp,
          effectiveDestIp,
          protocol,
          opts?.destPort
        );
        if (!fwRes.permitted) {
          const reason = fwRes.reason ?? `Blocked by Firewall Policy on ${dev.name}`;
          hops.push({
            step: stepNum++,
            direction,
            fromDeviceId: dev.id,
            fromDeviceName: dev.name,
            fromInterface: outIface.name,
            toDeviceId: dev.id,
            toDeviceName: dev.name,
            toInterface: 'DROP',
            srcMac: getDeviceMac(dev.id, outIface.name),
            dstMac: '0000.0000.0000',
            srcIp: currentSrcIp,
            dstIp: effectiveDestIp,
            ttl: currentTtl,
            l2Summary: 'Firewall policy inspection',
            l3Summary: reason,
            status: 'drop',
            dropCategory: 'ACL deny',
            dropReason: reason,
          });
          return { reached: false, finalSrcIp: currentSrcIp, reason };
        }
        fwMatchedPolicy = fwRes.matchedPolicy;
      }

      const outAcl = evaluateAcl(dev, outIface.aclOut, currentSrcIp, effectiveDestIp, protocol, opts?.destPort);
      if (!outAcl.permitted) {
        const reason = `Blocked by outbound ACL ${outIface.aclOut} on ${dev.name} ${outIface.name}`;
        hops.push({
          step: stepNum++,
          direction,
          fromDeviceId: dev.id,
          fromDeviceName: dev.name,
          fromInterface: outIface.name,
          toDeviceId: dev.id,
          toDeviceName: dev.name,
          toInterface: 'DROP',
          srcMac: getDeviceMac(dev.id, outIface.name),
          dstMac: '0000.0000.0000',
          srcIp: currentSrcIp,
          dstIp: effectiveDestIp,
          ttl: currentTtl,
          l2Summary: 'Egress denied before encapsulation',
          l3Summary: reason,
          status: 'drop',
          dropCategory: 'ACL deny',
          dropReason: reason,
        });
        return { reached: false, finalSrcIp: currentSrcIp, reason };
      }

      let packetSrcIp: string = currentSrcIp;
      let natNote = revStatic ? ` · Un-NAT -> ${effectiveDestIp}` : '';
      if (fwMatchedPolicy?.nat && outIface.ipAddress) {
        packetSrcIp = outIface.ipAddress;
        natNote = ` · FW NAT -> ${packetSrcIp}`;
      } else if (outIface.natRole === 'outside') {
        const staticMatch = dev.natStatic.find((n) => n.localIp === packetSrcIp);
        if (staticMatch) {
          packetSrcIp = staticMatch.globalIp;
          natNote = ` · NAT -> ${packetSrcIp}`;
        } else {
          const overloadMatch = dev.natOverload.find(
            (n) => n.interfaceName === outIface.name && evaluateAcl(dev, n.aclId, packetSrcIp).permitted
          );
          if (overloadMatch && outIface.ipAddress) {
            packetSrcIp = outIface.ipAddress;
            natNote = ` · PAT -> ${packetSrcIp}`;
          }
        }
      }

      const nextHopIp = route.nextHop ?? effectiveDestIp;
      const trailMatches = findL2PeersWithTrail(state, dev.id, outIface.name);
      const matched = trailMatches.find(
        (m) => state.devices[m.deviceId]?.interfaces[m.interfaceName]?.ipAddress === nextHopIp
      );

      if (!matched) {
        const diag = diagnoseL2Drop(state, stp, dev.id, outIface.name, nextHopIp);
        hops.push({
          step: stepNum++,
          direction,
          fromDeviceId: dev.id,
          fromDeviceName: dev.name,
          fromInterface: outIface.name,
          toDeviceId: diag.peerDevId ?? dev.id,
          toDeviceName: state.devices[diag.peerDevId ?? dev.id]?.name ?? dev.name,
          toInterface: diag.peerIfaceName ?? 'DROP',
          linkId: diag.link?.id,
          cableType: diag.link?.cableType,
          srcMac: getDeviceMac(dev.id, outIface.name),
          dstMac: 'ffff.ffff.ffff',
          srcIp: packetSrcIp,
          dstIp: effectiveDestIp,
          ttl: currentTtl,
          l2Summary: `${diag.category} · ARP ${nextHopIp}`,
          l3Summary: `${route.protocol} route matched -> ${diag.category}`,
          status: 'drop',
          dropCategory: diag.category,
          dropReason: diag.reason,
        });
        return { reached: false, finalSrcIp: packetSrcIp, reason: diag.reason };
      }

      const peerDev = state.devices[matched.deviceId];
      const peerIface = peerDev.interfaces[matched.interfaceName];
      const inAcl = evaluateAcl(peerDev, peerIface.aclIn, packetSrcIp, effectiveDestIp, protocol, opts?.destPort);

      // Emit each physical hop along the L2 trail with MAC/IP/TTL/VLAN metadata
      matched.trail.forEach((seg, segIdx) => {
        const isLastSeg = segIdx === matched.trail.length - 1;
        const dropHere = isLastSeg && !inAcl.permitted;
        hops.push({
          step: stepNum++,
          direction,
          fromDeviceId: seg.fromDeviceId,
          fromDeviceName: state.devices[seg.fromDeviceId]?.name ?? seg.fromDeviceId,
          fromInterface: seg.fromInterface,
          toDeviceId: seg.toDeviceId,
          toDeviceName: state.devices[seg.toDeviceId]?.name ?? seg.toDeviceId,
          toInterface: seg.toInterface,
          linkId: seg.linkId,
          cableType: seg.cableType,
          srcMac: getDeviceMac(dev.id, outIface.name),
          dstMac: getDeviceMac(peerDev.id, peerIface.name),
          srcIp: packetSrcIp,
          dstIp: effectiveDestIp,
          ttl: currentTtl,
          vlanId: seg.vlanId,
          l2Summary:
            seg.cableType === 'wireless'
              ? `802.11 Wireless · VLAN ${seg.vlanId}`
              : `Ethernet ${seg.cableType} · VLAN ${seg.vlanId}`,
          l3Summary: dropHere
            ? `Dropped by inbound ACL ${peerIface.aclIn} on ${peerDev.name} ${peerIface.name}`
            : `Route ${route.protocol} (${route.prefix}/${route.cidr}) -> ${nextHopIp}${natNote}`,
          status: dropHere ? 'drop' : 'ok',
          dropCategory: dropHere ? 'ACL deny' : undefined,
          dropReason: dropHere
            ? `Blocked by inbound ACL ${peerIface.aclIn} on ${peerDev.name} ${peerIface.name}`
            : undefined,
        });
      });

      if (!inAcl.permitted) {
        return {
          reached: false,
          finalSrcIp: packetSrcIp,
          reason: `Blocked by inbound ACL ${peerIface.aclIn} on ${peerDev.name} ${peerIface.name}`,
        };
      }

      currentDevId = peerDev.id;
      currentSrcIp = packetSrcIp;
      incomingIfaceName = peerIface.name;

      if (!peerDev.ipRouting && peerIface.ipAddress !== effectiveDestIp) {
        const reason = `${peerDev.name} does not have IP routing enabled`;
        return { reached: false, finalSrcIp: currentSrcIp, reason };
      }
    }

    return { reached: false, finalSrcIp: currentSrcIp, reason: 'TTL exceeded' };
  };

  const fwd = traceDirection(fromDeviceId, resolved.ip, 'forward');
  if (!fwd.reached || !fwd.targetDeviceId) {
    return {
      fromDeviceId,
      toTarget,
      targetIp: resolved.ip,
      protocol,
      destPort: opts?.destPort,
      success: false,
      failureReason: fwd.reason,
      hops,
    };
  }

  const rev = traceDirection(fwd.targetDeviceId, fwd.finalSrcIp, 'return', resolved.ip);
  return {
    fromDeviceId,
    toTarget,
    targetIp: resolved.ip,
    protocol,
    destPort: opts?.destPort,
    success: rev.reached,
    failureReason: rev.reached ? undefined : `Return path failed: ${rev.reason}`,
    hops,
  };
}
