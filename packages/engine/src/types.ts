export type DeviceType =
  | 'router'
  | 'l2switch'
  | 'l3switch'
  | 'firewall'
  | 'pc'
  | 'laptop'
  | 'server'
  | 'ap'
  | 'hub';

export type CliMode =
  | 'user'
  | 'privileged'
  | 'global-config'
  | 'interface-config'
  | 'router-ospf'
  | 'std-nacl'
  | 'ext-nacl'
  | 'dhcp-config'
  | 'vlan-config'
  | 'line-config'
  | 'fg-sys-interface'
  | 'fg-if-edit'
  | 'fg-fw-policy'
  | 'fg-policy-edit';

export type TrackId = 'ZERO' | 'CCENT' | 'CCNA' | 'CCNP' | 'SECURITY';

export type CableType =
  | 'patch'
  | 'crossover'
  | 'console'
  | 'fiber'
  | 'wireless'
  | 'ethernet'
  | 'trunk'
  | 'serial';

export interface TerminalLine {
  id: string;
  text: string;
  kind?: 'output' | 'command' | 'error' | 'info' | 'success' | 'system';
}

export interface PortSecurityConfig {
  enabled: boolean;
  maxMac?: number;
  violation?: 'shutdown' | 'restrict';
}

export interface InterfaceConfig {
  name: string;
  ipAddress?: string;
  subnetMask?: string;
  adminUp: boolean;
  description?: string;
  zone?: string;
  allowAccess?: string[];
  speed?: string;
  duplex?: 'full' | 'half';
  switchportMode?: 'access' | 'trunk' | 'routed';
  accessVlan?: number;
  trunkAllowedVlans?: number[];
  nativeVlan?: number;
  encapsulationDot1q?: number;
  natRole?: 'inside' | 'outside';
  aclIn?: string;
  aclOut?: string;
  dhcpClient?: boolean;
  portfast?: boolean;
  channelGroup?: number;
  channelMode?: 'active' | 'on';
  portSecurity?: PortSecurityConfig;
}

export interface StaticRoute {
  prefix: string;
  mask: string;
  nextHop?: string;
  exitInterface?: string;
}

export interface VlanEntry {
  id: number;
  name: string;
}

export interface OspfNetwork {
  network: string;
  wildcard: string;
  area: number;
}

export interface OspfConfig {
  processId: number;
  routerId?: string;
  networks: OspfNetwork[];
  passiveInterfaces: string[];
}

export interface AclRule {
  action: 'permit' | 'deny';
  protocol?: 'ip' | 'icmp' | 'tcp' | 'udp';
  source: string;
  wildcard?: string;
  destination?: string;
  destWildcard?: string;
  destPort?: number;
}

export interface AclList {
  id: string;
  type: 'standard' | 'extended';
  rules: AclRule[];
}

export interface FirewallPolicy {
  id: number;
  name?: string;
  srcintf: string;
  dstintf: string;
  srcaddr: string;
  dstaddr: string;
  action: 'accept' | 'deny';
  service?: string;
  nat?: boolean;
  enabled?: boolean;
}

export interface NatStaticRule {
  localIp: string;
  globalIp: string;
}

export interface NatOverloadRule {
  aclId: string;
  interfaceName: string;
}

export interface DhcpPool {
  name: string;
  network?: string;
  mask?: string;
  defaultRouter?: string;
  dnsServer?: string;
  leases: Record<string, string>;
}

export interface DeviceState {
  id: string;
  name: string;
  type: DeviceType;
  catalogId?: string;
  vendorVariant?: string;
  x: number;
  y: number;
  interfaces: Record<string, InterfaceConfig>;
  defaultGateway?: string;
  dnsServer?: string;
  ipRouting: boolean;
  vlans: Record<number, VlanEntry>;
  staticRoutes: StaticRoute[];
  ospf?: OspfConfig;
  acls: Record<string, AclList>;
  firewallPolicies: FirewallPolicy[];
  natStatic: NatStaticRule[];
  natOverload: NatOverloadRule[];
  dhcpPools: Record<string, DhcpPool>;
  dhcpExcluded: Array<{ low: string; high?: string }>;
  stpPriority: number;
  domainName?: string;
  sshEnabled?: boolean;
  sshUsers: Array<{ username: string }>;
  vtyTransportInput?: 'ssh' | 'telnet' | 'all';
  startupConfigSaved?: boolean;
  applianceProfileId?: string;
  cliMode: CliMode;
  selectedInterface?: string;
  selectedOspfProcess?: number;
  selectedAclId?: string;
  selectedDhcpPool?: string;
  selectedVlanId?: number;
  selectedFgInterface?: string;
  selectedFgPolicyId?: number;
  commandHistory: string[];
  terminalLines: TerminalLine[];
}

export interface Link {
  id: string;
  fromDevice: string;
  fromInterface: string;
  toDevice: string;
  toInterface: string;
  cableType?: CableType;
}

export interface NetworkState {
  devices: Record<string, DeviceState>;
  links: Link[];
}

export interface RouteEntry {
  protocol: 'C' | 'L' | 'S' | 'O';
  prefix: string;
  mask: string;
  cidr: number;
  nextHop?: string;
  exitInterface?: string;
  adminDistance: number;
  metric: number;
}

export type StpPortRole = 'ROOT' | 'DESG' | 'ALT';
export type StpPortState = 'FWD' | 'BLK';

export interface StpSummary {
  rootBridgeId: string;
  portStates: Record<string, { role: StpPortRole; state: StpPortState }>;
}

export interface OspfNeighborEntry {
  neighborId: string;
  neighborDeviceId: string;
  priority: number;
  state: 'FULL/DR' | 'FULL/BDR';
  interfaceName: string;
  neighborIp: string;
  area: number;
}

export type LabCheck =
  | {
      id: string;
      type: 'interface_up';
      label: string;
      device: string;
      interface: string;
    }
  | {
      id: string;
      type: 'admin_down';
      label: string;
      device: string;
      interface: string;
    }
  | {
      id: string;
      type: 'ip_matches';
      label: string;
      device: string;
      interface?: string;
      field?: 'ip' | 'defaultGateway';
      ip: string;
      mask?: string;
    }
  | {
      id: string;
      type: 'vlan_exists';
      label: string;
      device: string;
      vlanId: number;
      name?: string;
    }
  | {
      id: string;
      type: 'switchport_vlan';
      label: string;
      device: string;
      interface: string;
      vlanId?: number;
      mode?: 'access' | 'trunk';
    }
  | {
      id: string;
      type: 'trunk_allows_vlan';
      label: string;
      device: string;
      interface: string;
      vlanId: number;
    }
  | {
      id: string;
      type: 'native_vlan';
      label: string;
      device: string;
      interface: string;
      vlanId: number;
    }
  | {
      id: string;
      type: 'port_security';
      label: string;
      device: string;
      interface: string;
      maxMac?: number;
    }
  | {
      id: string;
      type: 'must_reach';
      label: string;
      fromDevice: string;
      toTarget: string;
      protocol?: 'icmp' | 'tcp' | 'udp';
      destPort?: number;
    }
  | {
      id: string;
      type: 'must_not_reach';
      label: string;
      fromDevice: string;
      toTarget: string;
      protocol?: 'icmp' | 'tcp' | 'udp';
      destPort?: number;
    }
  | {
      id: string;
      type: 'route_exists';
      label: string;
      device: string;
      prefix: string;
      mask: string;
      protocol?: 'C' | 'S' | 'O';
      nextHop?: string;
    }
  | {
      id: string;
      type: 'ospf_neighbor';
      label: string;
      device: string;
      minNeighbors?: number;
      neighborDevice?: string;
    }
  | {
      id: string;
      type: 'ospf_passive';
      label: string;
      device: string;
      interface: string;
    }
  | {
      id: string;
      type: 'hostname_matches';
      label: string;
      device: string;
      hostname: string;
    }
  | {
      id: string;
      type: 'link_exists';
      label: string;
      fromDevice: string;
      fromInterface?: string;
      toDevice: string;
      toInterface?: string;
      cableType?: CableType;
    }
  | {
      id: string;
      type: 'interface_description';
      label: string;
      device: string;
      interface: string;
      contains?: string;
    }
  | {
      id: string;
      type: 'config_saved';
      label: string;
      device: string;
    }
  | {
      id: string;
      type: 'stp_root';
      label: string;
      device: string;
    }
  | {
      id: string;
      type: 'portfast_enabled';
      label: string;
      device: string;
      interface: string;
    }
  | {
      id: string;
      type: 'port_channel_up';
      label: string;
      device: string;
      groupId: number;
      minMembers?: number;
    }
  | {
      id: string;
      type: 'ssh_configured';
      label: string;
      device: string;
    }
  | {
      id: string;
      type: 'dhcp_lease';
      label: string;
      device: string;
      interface?: string;
      network: string;
      mask: string;
    }
  | {
      id: string;
      type: 'nat_configured';
      label: string;
      device: string;
      insideInterface: string;
      outsideInterface: string;
    };

export type FaultMutation =
  | { type: 'shutdown_interface'; device: string; interface: string }
  | { type: 'set_interface_ip'; device: string; interface: string; ip: string; mask: string }
  | { type: 'set_default_gateway'; device: string; gateway: string }
  | { type: 'set_switchport_vlan'; device: string; interface: string; vlanId: number }
  | { type: 'set_switchport_mode'; device: string; interface: string; mode: 'access' | 'trunk' }
  | { type: 'remove_static_route'; device: string; prefix: string; mask: string }
  | { type: 'set_static_route'; device: string; prefix: string; mask: string; nextHop: string }
  | { type: 'set_ospf_area'; device: string; network: string; area: number }
  | {
      type: 'add_acl_rule';
      device: string;
      aclId: string;
      action: 'permit' | 'deny';
      source: string;
      wildcard?: string;
      prepend?: boolean;
    };

export interface LabFault {
  id: string;
  title: string;
  difficulty: 'ZERO' | 'CCENT' | 'CCNA' | 'CCNP' | 'SECURITY';
  symptom: string;
  rootCause: string;
  fixHint: string;
  mutations: FaultMutation[];
}

export interface CommandChip {
  command: string;
  syntax: string;
  mode: string;
  description: string;
  example: string;
}

export interface LabDeviceTemplate {
  id: string;
  name: string;
  type: DeviceType;
  catalogId?: string;
  vendorVariant?: string;
  x: number;
  y: number;
  interfaces?: string[];
}

export interface LabLinkTemplate {
  id?: string;
  from: [string, string];
  to: [string, string];
  cableType?: CableType;
}

export interface LabInterfaceInitialConfig {
  ipAddress?: string;
  subnetMask?: string;
  adminUp?: boolean;
  description?: string;
  zone?: string;
  switchportMode?: 'access' | 'trunk' | 'routed';
  accessVlan?: number;
  trunkAllowedVlans?: number[];
  nativeVlan?: number;
  encapsulationDot1q?: number;
  natRole?: 'inside' | 'outside';
  aclIn?: string;
  aclOut?: string;
  portfast?: boolean;
  channelGroup?: number;
  channelMode?: 'active' | 'on';
  portSecurity?: PortSecurityConfig;
}

export interface LabDeviceInitialConfig {
  hostname?: string;
  defaultGateway?: string;
  dnsServer?: string;
  ipRouting?: boolean;
  stpPriority?: number;
  domainName?: string;
  sshEnabled?: boolean;
  sshUsers?: Array<{ username: string }>;
  vtyTransportInput?: 'ssh' | 'telnet' | 'all';
  startupConfigSaved?: boolean;
  interfaces?: Record<string, LabInterfaceInitialConfig>;
  vlans?: Array<{ id: number; name: string }>;
  staticRoutes?: StaticRoute[];
  ospf?: OspfConfig;
  acls?: Record<string, AclList>;
  firewallPolicies?: FirewallPolicy[];
  natStatic?: NatStaticRule[];
  natOverload?: NatOverloadRule[];
  dhcpPools?: Record<string, DhcpPool>;
  dhcpExcluded?: Array<{ low: string; high?: string }>;
}

export interface LabAddressingRow {
  device: string;
  role: string;
  interfaceName: string;
  ipOrMask: string;
  vlanOrZone: string;
  cableHint: string;
}

export interface LabStepTask {
  step: number;
  checkId: string;
  title: string;
  instruction: string;
}

export interface LabBriefing {
  scenario: string;
  objectives: string[];
  addressingGuide: LabAddressingRow[];
  stepTasks: LabStepTask[];
  prerequisites: string[];
  learnModuleLink: {
    module: number;
    title: string;
    conceptSummary: string;
  };
}

export interface LabDefinition {
  id: string;
  order: number;
  module: number;
  moduleTitle: string;
  track: TrackId;
  tags?: TrackId[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  title: string;
  summary: string;
  objective: string;
  briefing: LabBriefing;
  steps: string[];
  hints: string[];
  walkthrough?: string[];
  commandChips: CommandChip[];
  topology: {
    devices: LabDeviceTemplate[];
    links: LabLinkTemplate[];
  };
  initialConfig?: Record<string, LabDeviceInitialConfig>;
  faults?: LabFault[];
  checks: LabCheck[];
}

export type DropCategory =
  | 'ACL deny'
  | 'Missing route'
  | 'Trunk VLAN mismatch'
  | 'Admin down'
  | 'Cable unplugged'
  | 'STP blocking'
  | 'ARP failure'
  | 'Loop detected';

export interface PduTraceHop {
  step: number;
  direction: 'forward' | 'return';
  fromDeviceId: string;
  fromDeviceName: string;
  fromInterface: string;
  toDeviceId: string;
  toDeviceName: string;
  toInterface: string;
  linkId?: string;
  cableType?: CableType;
  srcMac: string;
  dstMac: string;
  srcIp: string;
  dstIp: string;
  ttl: number;
  vlanId?: number;
  l2Summary: string;
  l3Summary: string;
  status: 'ok' | 'drop';
  dropCategory?: DropCategory;
  dropReason?: string;
}

export interface PduSimulationTrace {
  fromDeviceId: string;
  toTarget: string;
  targetIp: string;
  protocol: 'icmp' | 'tcp' | 'udp';
  destPort?: number;
  success: boolean;
  failureReason?: string;
  hops: PduTraceHop[];
}

export interface CheckResult {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface GradeReport {
  passed: boolean;
  score: number;
  total: number;
  results: CheckResult[];
}
