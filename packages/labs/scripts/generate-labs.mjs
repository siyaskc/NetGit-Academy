import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('packages/labs');
const BASE_LABS_PATH = path.resolve('packages/labs/scripts/base-labs.json');
const LEGACY_DIR = path.resolve('src/data/labs');
const SOLVER_OUT = path.resolve('tests/generated-solvers.json');

const BASE_LABS = fs.existsSync(BASE_LABS_PATH)
  ? JSON.parse(fs.readFileSync(BASE_LABS_PATH, 'utf8'))
  : {};

const MODULE_CONTEXT = {
  1: {
    domainStory:
      'Production networks begin by clearly separating scope boundaries across Personal, Local, Metropolitan, and Wide Area domains before scaling hardware.',
    conceptSummary: 'Node links, PAN/LAN/MAN/WAN boundaries, switches vs routers',
  },
  2: {
    domainStory:
      'Most early field tickets originate at OSI Layer 1: mismatched console/patch media, unplugged jacks, wrong SFP fiber uplinks, or admin-down ports.',
    conceptSummary: 'Console vs patch, RJ45, crossover, fiber SFP, Wi-Fi AP, port LEDs',
  },
  3: {
    domainStory:
      'Hosts on the same broadcast domain must share valid RFC1918 subnet boundaries and avoid network or directed-broadcast address collisions.',
    conceptSummary: 'RFC1918 LAN IPs, binary subnet split (/25 /26), broadcast guard',
  },
  4: {
    domainStory:
      'Cross-subnet traffic stalls immediately whenever hosts hold mismatched subnet masks or omit an active Layer 3 default gateway address.',
    conceptSummary: 'Subnet masks, L3 gateways, ARP resolution, ping/traceroute triage',
  },
  5: {
    domainStory:
      'Network engineers rely on privileged IOS modes, clean interface descriptions, live show verification, and NVRAM saves so configs survive reboots.',
    conceptSummary: 'User/Priv/Config modes, no shutdown, show commands, save NVRAM',
  },
  6: {
    domainStory:
      'Enterprise edge routers automate workstation IPv4 onboarding via DHCP pools while excluding static infrastructure and supplying DNS/gateway options.',
    conceptSummary: 'DHCP pools, excluded ranges, gateway/DNS options, client lease',
  },
  7: {
    domainStory:
      'Grouping users into named VLANs prevents noisy Layer 2 broadcasts from flooding across departments and keeps HR, Finance, and IoT hosts isolated.',
    conceptSummary: 'MAC forwarding, named VLANs, access ports, departmental isolation',
  },
  8: {
    domainStory:
      'Campus switches carry multiple VLANs across shared 802.1Q uplinks toward Router-on-a-Stick subinterfaces or Layer 3 SVIs for policy-checked routing.',
    conceptSummary: 'Trunk links, allowed VLAN pruning, ROAS subinterfaces, L3 SVIs',
  },
  9: {
    domainStory:
      'Redundant inter-switch links protect availability, while Spanning Tree Protocol, PortFast, and LACP EtherChannel prevent fatal broadcast storms.',
    conceptSummary: 'Loop blocking, Root Bridge priority, PortFast, LACP EtherChannel',
  },
  10: {
    domainStory:
      'Deterministic multi-hop WAN paths require matching forward and return static routes or an explicit 0.0.0.0/0 default route toward upstream transit.',
    conceptSummary: 'Next-hop static routes, return paths, multi-hop chains, 0.0.0.0/0',
  },
  11: {
    domainStory:
      'Single-area OSPF automates dynamic path convergence across Point-to-Point links using matching Area 0 policies, precise wildcards, and passive LAN edges.',
    conceptSummary: 'OSPF Area 0 neighbors, Router-ID, wildcards, passive-interface',
  },
  12: {
    domainStory:
      'Larger campus backbones isolate LSAs into non-backbone areas linked through Area Border Routers (ABRs) bridging Area 0 and regional /29 or /24 blocks.',
    conceptSummary: 'Area 0 + Area 10/20 ABRs, /29 wildcards, inter-area convergence',
  },
  13: {
    domainStory:
      'Dual-homed enterprise core topologies eliminate single points of failure with standby gateway transit and non-stop L2/L3 forwarding paths.',
    conceptSummary: 'HSRP/VRRP core gateway resilience, SVI+router transit, failover',
  },
  14: {
    domainStory:
      'Private RFC1918 LAN addresses cannot route publicly without inside/outside NAT roles, PAT overload translation, or 1:1 DMZ static bindings.',
    conceptSummary: 'NAT inside/outside roles, PAT overload ACLs, 1:1 DMZ web NAT',
  },
  15: {
    domainStory:
      'Remote device management must ban plaintext Telnet on VTY lines and enforce RSA-backed SSHv2 authentication across hardened management interfaces.',
    conceptSummary: 'RSA SSHv2 lockdown, banning Telnet, management VLAN isolation',
  },
  16: {
    domainStory:
      'Edge firewalls and ACLs enforce least-privilege access across LAN and DMZ zones by explicitly permitting required TCP/UDP ports before implicit deny.',
    conceptSummary: 'Standard/Extended TCP/UDP/ICMP ACLs, DMZ policies, implicit deny',
  },
  17: {
    domainStory:
      'Switching access edges and encrypted WAN tunnels remain exposed unless unused ports are quarantined, port-security bounds MACs, native VLANs shift off VLAN 1, and VPN peer paths converge.',
    conceptSummary: 'Port-security, unused port quarantine, native VLAN, VPN peer transit',
  },
  18: {
    domainStory:
      'Real-world severity-1 outages combine simultaneous physical, VLAN, routing, NAT, and firewall failures that must be isolated methodically layer by layer.',
    conceptSummary: 'Multi-fault L1/L2/L3 outages, SIEM/ACL triage, capstone drills',
  },
};

const MODULES = {
  1: { title: 'Module 1: What Is a Network & Types', track: 'ZERO' },
  2: { title: 'Module 2: Physical Media, Connectors & LEDs', track: 'ZERO' },
  3: { title: 'Module 3: NICs, MACs, IPv4 & Binary CIDR', track: 'ZERO' },
  4: { title: 'Module 4: Subnetting, ARP & Default Gateways', track: 'CCENT' },
  5: { title: 'Module 5: IOS CLI Modes & Interface Control', track: 'CCENT' },
  6: { title: 'Module 6: Core Services — DHCP & DNS Discovery', track: 'CCENT' },
  7: { title: 'Module 7: Layer 2 Switching & VLANs', track: 'CCNA' },
  8: { title: 'Module 8: 802.1Q Trunks & Inter-VLAN Routing', track: 'CCNA' },
  9: { title: 'Module 9: Spanning Tree (STP) & Redundancy', track: 'CCNA' },
  10: { title: 'Module 10: Static Routing & Default Paths', track: 'CCNA' },
  11: { title: 'Module 11: Dynamic Routing — Single-Area OSPF', track: 'CCNA' },
  12: { title: 'Module 12: Multi-Area OSPF & Enterprise Design', track: 'CCNP' },
  13: { title: 'Module 13: Redundant Gateways & Core Transit', track: 'CCNP' },
  14: { title: 'Module 14: WAN Edge, Static NAT & PAT Overload', track: 'CCNP' },
  15: { title: 'Module 15: Device Hardening, SSHv2 & AAA Access', track: 'SECURITY' },
  16: { title: 'Module 16: ACLs & Zone Firewall Filtering', track: 'SECURITY' },
  17: { title: 'Module 17: L2 Security, Spoofing & IPsec VPN Paths', track: 'SECURITY' },
  18: { title: 'Module 18: Hard Red/Blue Fault Drills & Capstones', track: 'SECURITY' },
};

const CHIPS = {
  cable: {
    command: 'Cable Tool',
    syntax: 'Plug Cable -> Port A -> Port B',
    mode: 'Topology Canvas',
    description: 'Connects two hardware sockets with Patch, Crossover, Fiber, Console, or Wireless media.',
    example: 'PC1:Eth0 <-> SW1:Fa0/1',
  },
  pcGui: {
    command: 'IP & VLANs Tab',
    syntax: 'Select Host -> IP & VLANs Tab',
    mode: 'Visual Config',
    description: 'Sets IPv4 address, subnet mask, default gateway, or requests DHCP lease.',
    example: '192.168.10.10 / 255.255.255.0',
  },
  ping: {
    command: 'ping',
    syntax: 'ping <target-ip>',
    mode: 'Privileged EXEC',
    description: 'Tests bidirectional ICMP Echo reachability across connected subnets.',
    example: 'PC1# ping 192.168.10.1',
  },
  noShut: {
    command: 'no shutdown',
    syntax: 'no shutdown',
    mode: 'Interface Config',
    description: 'Administratively enables an interface so Layer 1 link comes up.',
    example: 'R1(config-if)# no shutdown',
  },
  showIpInt: {
    command: 'show ip interface brief',
    syntax: 'show ip interface brief',
    mode: 'Privileged EXEC',
    description: 'Summarizes interface IPs, admin/link status (up, notconnect, down), and line protocol.',
    example: 'R1# show ip interface brief',
  },
  vlan: {
    command: 'switchport access vlan',
    syntax: 'switchport access vlan <id>',
    mode: 'Interface Config',
    description: 'Assigns an untagged L2 access port to the specified VLAN.',
    example: 'SW1(config-if)# switchport access vlan 10',
  },
  trunk: {
    command: 'switchport mode trunk',
    syntax: 'switchport mode trunk',
    mode: 'Interface Config',
    description: 'Enables 802.1Q VLAN tagging across inter-switch or router links.',
    example: 'SW1(config-if)# switchport mode trunk',
  },
  route: {
    command: 'ip route',
    syntax: 'ip route <prefix> <mask> <next-hop>',
    mode: 'Global Config',
    description: 'Installs a persistent static Layer 3 route toward a remote subnet.',
    example: 'R1(config)# ip route 10.20.0.0 255.255.255.0 10.0.12.2',
  },
  ospf: {
    command: 'router ospf',
    syntax: 'network <net> <wildcard> area <id>',
    mode: 'OSPF Config',
    description: 'Activates OSPF on matching interfaces and advertises their prefixes in the area.',
    example: 'R1(config-router)# network 10.0.12.0 0.0.0.3 area 0',
  },
  acl: {
    command: 'ip access-group',
    syntax: 'ip access-group <id> <in|out>',
    mode: 'Interface Config',
    description: 'Applies a configured Standard or Extended packet-filter ACL to an interface direction.',
    example: 'FW1(config-if)# ip access-group 100 in',
  },
  ssh: {
    command: 'transport input ssh',
    syntax: 'transport input ssh',
    mode: 'Line VTY Config',
    description: 'Enforces encrypted SSHv2 remote management and rejects plaintext Telnet.',
    example: 'R1(config-line)# transport input ssh',
  },
  portSec: {
    command: 'switchport port-security',
    syntax: 'switchport port-security [maximum <n>]',
    mode: 'Interface Config',
    description: 'Locks switchport access to verified MAC addresses to deter rogue jack spoofing.',
    example: 'SW1(config-if)# switchport port-security maximum 1',
  },
};

function readLegacy(filename) {
  if (BASE_LABS[filename]) {
    return JSON.parse(JSON.stringify(BASE_LABS[filename]));
  }
  return JSON.parse(fs.readFileSync(path.join(LEGACY_DIR, filename), 'utf8'));
}

const labs = [];
const solvers = {};

function pushLab(spec, solutionActions) {
  const order = labs.length + 1;
  const mod = MODULES[spec.module];
  if (!mod) throw new Error(`Unknown module ${spec.module}`);
  const slug = spec.slug.replace(/^\d+-/, '');
  const id = `${String(order).padStart(3, '0')}-${slug}`;
  const lab = {
    ...spec,
    id,
    order,
    module: spec.module,
    moduleTitle: mod.title,
    track: mod.track,
  };
  delete lab.slug;
  labs.push(lab);
  if (solutionActions) {
    solvers[id] = solutionActions;
  }
}

function importLegacy(legacyFile, moduleNum, overrides = {}, solverOps = null) {
  const raw = readLegacy(legacyFile);
  pushLab(
    {
      ...raw,
      ...overrides,
      slug: overrides.slug ?? raw.id,
      module: moduleNum,
    },
    solverOps
  );
}

// ============================================================================
// TIER 0 — ABSOLUTE ZERO (M1: 6, M2: 7, M3: 7 => Total 20)
// ============================================================================

// M1 (1..6): What Is a Network & Types
pushLab(
  {
    slug: 'two-hosts-point-to-point-link',
    module: 1,
    difficulty: 'Beginner',
    estimatedMinutes: 4,
    title: 'First Network: Two Hosts Direct Link',
    summary: 'Connect PC1 and PC2 directly with a crossover/patch link and verify Ethernet link-up and ping.',
    objective: 'Wire PC1:Eth0 to PC2:Eth0 and verify both hosts communicate on 192.168.1.0/24.',
    steps: [
      'Select Plug Cable -> wire PC1:Eth0 to PC2:Eth0.',
      'Open Live Simulation -> Send PDU from PC1 to PC2 to confirm ICMP Echo Request & Reply.',
    ],
    hints: ['PC1 (192.168.1.10) and PC2 (192.168.1.20) already have IPs assigned.', 'Click Eth0 on PC1, then Eth0 on PC2.'],
    walkthrough: ['Plug Cable -> `PC1:Eth0` <-> `PC2:Eth0`', 'Click Check Lab or Live Simulation `Send PDU` (`PC1` -> `PC2`)'],
    commandChips: [CHIPS.cable, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 240, y: 185 },
        { id: 'PC2', name: 'PC2', type: 'pc', x: 660, y: 185 },
      ],
      links: [],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '192.168.1.10', subnetMask: '255.255.255.0', adminUp: true } } },
      PC2: { interfaces: { Eth0: { ipAddress: '192.168.1.20', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'link_exists', label: 'PC1:Eth0 linked to PC2:Eth0', fromDevice: 'PC1', fromInterface: 'Eth0', toDevice: 'PC2', toInterface: 'Eth0' },
      { id: 'c2', type: 'must_reach', label: 'PC1 reaches PC2 over local wire', fromDevice: 'PC1', toTarget: 'PC2' },
    ],
  },
  [{ op: 'connect', from: ['PC1', 'Eth0'], to: ['PC2', 'Eth0'], cable: 'crossover' }]
);

pushLab(
  {
    slug: 'home-pan-wireless-association',
    module: 1,
    difficulty: 'Beginner',
    estimatedMinutes: 4,
    title: 'Home PAN & Wireless Association',
    summary: 'Connect Laptop1 to your home Wireless Access Point (AP1) and reach local NAS server SRV1.',
    objective: 'Associate Laptop1 Wlan0 to AP1 Wlan0 with a Wireless link and assign Laptop1 IP 192.168.0.15/24.',
    steps: [
      'Pick Wireless cable -> connect Laptop1:Wlan0 to AP1:Wlan0.',
      'Select Laptop1 -> IP & VLANs tab -> set IP 192.168.0.15 / 255.255.255.0.',
    ],
    hints: ['Laptop1 has both Eth0 and Wlan0 ports—connect Wlan0 to AP1 Wlan0.', 'SRV1 is wired to AP1 at 192.168.0.50/24.'],
    walkthrough: ['Select Wireless -> click `Laptop1:Wlan0` -> `AP1:Wlan0`', 'Laptop1 IP: `192.168.0.15` Mask: `255.255.255.0`'],
    commandChips: [CHIPS.cable, CHIPS.pcGui],
    topology: {
      devices: [
        { id: 'LAP1', name: 'Laptop1', type: 'laptop', x: 180, y: 185 },
        { id: 'AP1', name: 'AP1', type: 'ap', x: 450, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 720, y: 185 },
      ],
      links: [{ from: ['AP1', 'Gi0/0'], to: ['SRV1', 'Eth0'], cableType: 'patch' }],
    },
    initialConfig: {
      SRV1: { interfaces: { Eth0: { ipAddress: '192.168.0.50', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'link_exists', label: 'Laptop1 Wlan0 linked to AP1 Wlan0', fromDevice: 'LAP1', fromInterface: 'Wlan0', toDevice: 'AP1', toInterface: 'Wlan0' },
      { id: 'c2', type: 'ip_matches', label: 'Laptop1 Wlan0 IP is 192.168.0.15/24', device: 'LAP1', interface: 'Wlan0', ip: '192.168.0.15', mask: '255.255.255.0' },
      { id: 'c3', type: 'must_reach', label: 'Laptop1 reaches SRV1 via AP1', fromDevice: 'LAP1', toTarget: 'SRV1' },
    ],
  },
  [
    { op: 'connect', from: ['LAP1', 'Wlan0'], to: ['AP1', 'Wlan0'], cable: 'wireless' },
    { op: 'pc', dev: 'LAP1', ip: '192.168.0.15', mask: '255.255.255.0' },
  ]
);

pushLab(
  {
    slug: 'office-lan-star-topology',
    module: 1,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Small Office Star LAN via Switch',
    summary: 'Connect three office nodes (PC1, PC2, SRV1) into central switch SW1 to form a Local Area Network.',
    objective: 'Plug PC2 into SW1:Fa0/2, configure 192.168.5.20/24 on PC2, and reach SRV1.',
    steps: [
      'Wire PC2:Eth0 to SW1:Fa0/2 with Cat6 Patch.',
      'Configure PC2 with 192.168.5.20 / 255.255.255.0 and verify ping to SRV1 (192.168.5.100).',
    ],
    hints: ['PC1 and SRV1 are already cabled and configured on 192.168.5.0/24.', 'SW1 switches Ethernet frames inside the office LAN.'],
    walkthrough: ['`PC2:Eth0` <-> `SW1:Fa0/2`', 'PC2 IP `192.168.5.20` Mask `255.255.255.0`'],
    commandChips: [CHIPS.cable, CHIPS.pcGui, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 180, y: 105 },
        { id: 'PC2', name: 'PC2', type: 'pc', x: 180, y: 265 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 460, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 730, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['SW1', 'Fa0/3'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '192.168.5.10', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { interfaces: { Eth0: { ipAddress: '192.168.5.100', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'link_exists', label: 'PC2 linked to SW1:Fa0/2', fromDevice: 'PC2', fromInterface: 'Eth0', toDevice: 'SW1', toInterface: 'Fa0/2' },
      { id: 'c2', type: 'must_reach', label: 'PC2 reaches SRV1 on the office LAN', fromDevice: 'PC2', toTarget: 'SRV1' },
    ],
  },
  [
    { op: 'connect', from: ['PC2', 'Eth0'], to: ['SW1', 'Fa0/2'] },
    { op: 'pc', dev: 'PC2', ip: '192.168.5.20', mask: '255.255.255.0' },
  ]
);

pushLab(
  {
    slug: 'campus-man-fiber-uplink',
    module: 1,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Campus MAN Fiber Interconnect',
    summary: 'Connect Building A Switch (SW1) to Building B Switch (SW2) using Fiber SFP cabling.',
    objective: 'Connect SW1:Fa0/24 to SW2:Fa0/24 using Fiber cable and confirm PC1 reaches SRV1 across buildings.',
    steps: [
      'Select Fiber SFP from cable selector -> link SW1:Fa0/24 to SW2:Fa0/24.',
      'Ensure both uplink ports show green link lights and verify PC1 -> SRV1.',
    ],
    hints: ['PC1 (10.10.0.10/24) and SRV1 (10.10.0.50/24) share one MAN broadcast domain.', 'Choose Fiber SFP before clicking Fa0/24 endpoints.'],
    walkthrough: ['Select `Fiber SFP` -> connect `SW1:Fa0/24` <-> `SW2:Fa0/24`'],
    commandChips: [CHIPS.cable, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'BldgA-PC', type: 'pc', x: 140, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 350, y: 185 },
        { id: 'SW2', name: 'SW2', type: 'l2switch', x: 560, y: 185 },
        { id: 'SRV1', name: 'BldgB-SRV', type: 'server', x: 760, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['SW2', 'Fa0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '10.10.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { interfaces: { Eth0: { ipAddress: '10.10.0.50', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'link_exists', label: 'Fiber link connects SW1:Fa0/24 <-> SW2:Fa0/24', fromDevice: 'SW1', fromInterface: 'Fa0/24', toDevice: 'SW2', toInterface: 'Fa0/24', cableType: 'fiber' },
      { id: 'c2', type: 'must_reach', label: 'PC1 reaches BldgB-SRV across campus MAN', fromDevice: 'PC1', toTarget: 'SRV1' },
    ],
  },
  [{ op: 'connect', from: ['SW1', 'Fa0/24'], to: ['SW2', 'Fa0/24'], cable: 'fiber' }]
);

pushLab(
  {
    slug: 'branch-to-hq-wan-router-link',
    module: 1,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Branch-to-HQ Router WAN Link',
    summary: 'Bring up Router R1 WAN interface Gi0/1 connecting Branch LAN (192.168.1.0/24) to HQ (192.168.2.0/24).',
    objective: 'Connect R1:Gi0/1 to HQ_SRV:Eth0 (or bring R1 Gi0/1 Admin Up) so PC1 reaches HQ_SRV.',
    steps: [
      'Inspect R1 in the hardware rack — notice Gi0/1 LED is red.',
      'Select R1 -> Ports tab -> enable Admin Up on Gi0/1 (no shutdown).',
    ],
    hints: ['Routers separate two distinct LAN subnets across WAN links.', 'All IPs and cables are pre-wired; only R1:Gi0/1 is shutdown.'],
    walkthrough: ['Select `R1` -> `Ports` tab -> toggle `Gi0/1` `Admin Up` (or `int g0/1` -> `no shutdown`)'],
    commandChips: [CHIPS.noShut, CHIPS.showIpInt],
    topology: {
      devices: [
        { id: 'PC1', name: 'Branch-PC', type: 'pc', x: 165, y: 185 },
        { id: 'R1', name: 'WAN-RTR', type: 'router', x: 450, y: 185 },
        { id: 'HQ_SRV', name: 'HQ-SRV', type: 'server', x: 735, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
        { from: ['R1', 'Gi0/1'], to: ['HQ_SRV', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { defaultGateway: '192.168.1.1', interfaces: { Eth0: { ipAddress: '192.168.1.10', subnetMask: '255.255.255.0', adminUp: true } } },
      R1: { interfaces: { 'Gi0/0': { ipAddress: '192.168.1.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '192.168.2.1', subnetMask: '255.255.255.0', adminUp: false } } },
      HQ_SRV: { defaultGateway: '192.168.2.1', interfaces: { Eth0: { ipAddress: '192.168.2.100', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'interface_up', label: 'WAN-RTR Gi0/1 is up/up', device: 'R1', interface: 'Gi0/1' },
      { id: 'c2', type: 'must_reach', label: 'Branch-PC reaches HQ-SRV across router', fromDevice: 'PC1', toTarget: 'HQ_SRV' },
    ],
  },
  [{ op: 'adminUp', dev: 'R1', iface: 'Gi0/1', up: true }]
);

pushLab(
  {
    slug: 'device-roles-switch-vs-router-discovery',
    module: 1,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Device Roles & Inventory Naming',
    summary: 'Label the network Switch and Router cleanly by hostname so NOC documentation matches rack layout.',
    objective: 'Set SW1 hostname to ACCESS-SW and R1 hostname to EDGE-RTR via IP & VLANs Device Identity or CLI.',
    steps: [
      'Click SW1 -> IP & VLANs -> Device Identity -> rename to ACCESS-SW.',
      'Click R1 -> IP & VLANs -> Device Identity -> rename to EDGE-RTR.',
    ],
    hints: ['Layer 2 Switches switch within a LAN; Routers connect LANs together.', 'Look under Device Identity in IP & VLANs tab or run `hostname` in CLI.'],
    walkthrough: ['SW1 Device Identity -> `ACCESS-SW`', 'R1 Device Identity -> `EDGE-RTR`'],
    commandChips: [CHIPS.pcGui],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 170, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 450, y: 185 },
        { id: 'R1', name: 'R1', type: 'router', x: 730, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['SW1', 'Fa0/24'], to: ['R1', 'Gi0/0'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '192.168.10.10', subnetMask: '255.255.255.0', adminUp: true } } },
      R1: { interfaces: { 'Gi0/0': { ipAddress: '192.168.10.1', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'hostname_matches', label: 'Switch named ACCESS-SW', device: 'SW1', hostname: 'ACCESS-SW' },
      { id: 'c2', type: 'hostname_matches', label: 'Router named EDGE-RTR', device: 'R1', hostname: 'EDGE-RTR' },
    ],
  },
  [
    { op: 'hostname', dev: 'SW1', name: 'ACCESS-SW' },
    { op: 'hostname', dev: 'R1', name: 'EDGE-RTR' },
  ]
);

// M2 (7..13): Physical Media, Connectors & LEDs
importLegacy('01-console-vs-patch-cables.json', 2, {}, [
  { op: 'connect', from: ['PC1', 'RS232'], to: ['R1', 'Con0'], cable: 'console' },
  { op: 'connect', from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'], cable: 'patch' },
  { op: 'adminUp', dev: 'R1', iface: 'Gi0/0', up: true },
]);
importLegacy('02-rj45-ports-and-interfaces.json', 2, {}, [
  { op: 'connect', from: ['SW1', 'Fa0/24'], to: ['R1', 'Gi0/0'], cable: 'patch' },
  { op: 'adminUp', dev: 'R1', iface: 'Gi0/0', up: true },
]);
importLegacy('03-link-lights-and-port-state.json', 2, {}, [
  { op: 'adminUp', dev: 'R1', iface: 'Gi0/0', up: true },
  { op: 'adminUp', dev: 'SW1', iface: 'Fa0/2', up: true },
]);

pushLab(
  {
    slug: 'crossover-uplink-between-switches',
    module: 2,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Crossover Cabling Between Legacy Switches',
    summary: 'Connect identical like-devices (SW1 and SW2) explicitly with an Ethernet Crossover cable.',
    objective: 'Connect SW1:Fa0/24 to SW2:Fa0/24 using Crossover cable and verify PC1 reaches PC2.',
    steps: [
      'Choose Crossover in cable selector.',
      'Connect SW1:Fa0/24 -> SW2:Fa0/24 and verify green link LEDs and connectivity.',
    ],
    hints: ['Like-to-like connections (Switch <-> Switch, Router <-> Router) traditionally used Crossover cables.', 'PC1 and PC2 already share 192.168.12.0/24.'],
    walkthrough: ['Cable Selector -> `Crossover` -> link `SW1:Fa0/24` <-> `SW2:Fa0/24`'],
    commandChips: [CHIPS.cable, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 140, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 350, y: 185 },
        { id: 'SW2', name: 'SW2', type: 'l2switch', x: 560, y: 185 },
        { id: 'PC2', name: 'PC2', type: 'pc', x: 760, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['SW2', 'Fa0/1'], to: ['PC2', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '192.168.12.10', subnetMask: '255.255.255.0', adminUp: true } } },
      PC2: { interfaces: { Eth0: { ipAddress: '192.168.12.20', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'link_exists', label: 'Crossover cable between SW1:Fa0/24 and SW2:Fa0/24', fromDevice: 'SW1', fromInterface: 'Fa0/24', toDevice: 'SW2', toInterface: 'Fa0/24', cableType: 'crossover' },
      { id: 'c2', type: 'must_reach', label: 'PC1 reaches PC2 across crossover uplink', fromDevice: 'PC1', toTarget: 'PC2' },
    ],
  },
  [{ op: 'connect', from: ['SW1', 'Fa0/24'], to: ['SW2', 'Fa0/24'], cable: 'crossover' }]
);

pushLab(
  {
    slug: 'fiber-sfp-l3-core-uplink',
    module: 2,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Fiber SFP Uplink to L3 Core Switch',
    summary: 'Replace a dark uplink between Access Switch SW1 and L3 Core L3SW1 using Fiber SFP and enable R1 uplink.',
    objective: 'Connect SW1:Fa0/24 to L3SW1:Gi0/24 via Fiber and bring L3SW1 Gi0/24 Admin Up.',
    steps: [
      'Select Fiber SFP -> connect SW1:Fa0/24 <-> L3SW1:Gi0/24.',
      'Ensure both sides show green LEDs and PC1 reaches SRV1.',
    ],
    hints: ['Check L3SW1 Gi0/24 in Ports tab—it may need Admin Up.', 'Both SRV1 and PC1 sit in VLAN 1 (10.20.0.0/24).'],
    walkthrough: ['`Fiber SFP` -> connect `SW1:Fa0/24` <-> `L3SW1:Gi0/24`', 'L3SW1 `Gi0/24` `Admin Up`'],
    commandChips: [CHIPS.cable, CHIPS.noShut],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 145, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 355, y: 185 },
        { id: 'L3SW1', name: 'L3SW1', type: 'l3switch', x: 565, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 765, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['L3SW1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '10.20.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
      L3SW1: { interfaces: { 'Gi0/24': { adminUp: false } } },
      SRV1: { interfaces: { Eth0: { ipAddress: '10.20.0.99', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'link_exists', label: 'Fiber link connects SW1:Fa0/24 and L3SW1:Gi0/24', fromDevice: 'SW1', fromInterface: 'Fa0/24', toDevice: 'L3SW1', toInterface: 'Gi0/24', cableType: 'fiber' },
      { id: 'c2', type: 'interface_up', label: 'L3SW1 Gi0/24 is up/up', device: 'L3SW1', interface: 'Gi0/24' },
      { id: 'c3', type: 'must_reach', label: 'PC1 reaches SRV1 over Fiber uplink', fromDevice: 'PC1', toTarget: 'SRV1' },
    ],
  },
  [
    { op: 'connect', from: ['SW1', 'Fa0/24'], to: ['L3SW1', 'Gi0/24'], cable: 'fiber' },
    { op: 'adminUp', dev: 'L3SW1', iface: 'Gi0/24', up: true },
  ]
);

pushLab(
  {
    slug: 'wireless-laptop-ap-bridge-to-switch',
    module: 2,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Wireless AP Uplink & Laptop Media',
    summary: 'Bridge a wireless Laptop1 through Access Point AP1 into wired Switch SW1 to reach Server SRV1.',
    objective: 'Wire AP1:Gi0/0 to SW1:Fa0/2 with Cat6 Patch and associate Laptop1:Wlan0 to AP1:Wlan0.',
    steps: [
      'Use Wireless cable to link Laptop1:Wlan0 <-> AP1:Wlan0.',
      'Use Cat6 Patch to link AP1:Gi0/0 <-> SW1:Fa0/2 and verify reachability to SRV1.',
    ],
    hints: ['Laptop1 already has 192.168.30.15/24 on Wlan0; SRV1 is 192.168.30.100/24.', 'Wireless links show violet dashed arcs on the topology rack.'],
    walkthrough: ['`Wireless`: `Laptop1:Wlan0` <-> `AP1:Wlan0`', '`Cat6 Patch`: `AP1:Gi0/0` <-> `SW1:Fa0/2`'],
    commandChips: [CHIPS.cable, CHIPS.ping],
    topology: {
      devices: [
        { id: 'LAP1', name: 'Laptop1', type: 'laptop', x: 145, y: 185 },
        { id: 'AP1', name: 'AP1', type: 'ap', x: 360, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 565, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 765, y: 185 },
      ],
      links: [{ from: ['SW1', 'Fa0/1'], to: ['SRV1', 'Eth0'] }],
    },
    initialConfig: {
      LAP1: { interfaces: { Wlan0: { ipAddress: '192.168.30.15', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { interfaces: { Eth0: { ipAddress: '192.168.30.100', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'link_exists', label: 'Laptop1 wireless Wlan0 associated with AP1:Wlan0', fromDevice: 'LAP1', fromInterface: 'Wlan0', toDevice: 'AP1', toInterface: 'Wlan0', cableType: 'wireless' },
      { id: 'c2', type: 'link_exists', label: 'AP1:Gi0/0 patched into SW1:Fa0/2', fromDevice: 'AP1', fromInterface: 'Gi0/0', toDevice: 'SW1', toInterface: 'Fa0/2' },
      { id: 'c3', type: 'must_reach', label: 'Laptop1 reaches wired SRV1 via AP1 + SW1', fromDevice: 'LAP1', toTarget: 'SRV1' },
    ],
  },
  [
    { op: 'connect', from: ['LAP1', 'Wlan0'], to: ['AP1', 'Wlan0'], cable: 'wireless' },
    { op: 'connect', from: ['AP1', 'Gi0/0'], to: ['SW1', 'Fa0/2'], cable: 'patch' },
  ]
);

importLegacy('05-switch-port-basics.json', 2, {}, [
  { op: 'connect', from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
  { op: 'connect', from: ['PC2', 'Eth0'], to: ['SW1', 'Fa0/2'] },
  { op: 'pc', dev: 'PC1', ip: '192.168.20.10', mask: '255.255.255.0' },
  { op: 'pc', dev: 'PC2', ip: '192.168.20.20', mask: '255.255.255.0' },
]);

// M3 (14..20): NICs, MACs, IPv4 & Binary CIDR
importLegacy('04-pc-nic-setup.json', 3, {}, [
  { op: 'connect', from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
  { op: 'pc', dev: 'PC1', ip: '192.168.10.10', mask: '255.255.255.0' },
]);

pushLab(
  {
    slug: 'rfc1918-private-addressing-fix',
    module: 3,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Replace Non-Standard IP with RFC1918',
    summary: 'PC2 was mistakenly assigned a public IP (203.0.113.20) on an internal LAN. Reassign it to RFC1918 192.168.15.20/24.',
    objective: 'Configure PC2:Eth0 with 192.168.15.20 / 255.255.255.0 so it joins PC1 and SRV1.',
    steps: [
      'Select PC2 -> IP & VLANs tab -> inspect current public IP mismatch.',
      'Set IP 192.168.15.20 and Mask 255.255.255.0, then test ping to SRV1.',
    ],
    hints: ['RFC1918 blocks are 10.0.0.0/8, 172.16.0.0/12, and 192.168.0.0/16.', 'SRV1 uses 192.168.15.100/24.'],
    walkthrough: ['`PC2` -> IP `192.168.15.20` Mask `255.255.255.0`'],
    commandChips: [CHIPS.pcGui, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 180, y: 105 },
        { id: 'PC2', name: 'PC2', type: 'pc', x: 180, y: 265 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 460, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 730, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['PC2', 'Eth0'], to: ['SW1', 'Fa0/2'] },
        { from: ['SW1', 'Fa0/3'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '192.168.15.10', subnetMask: '255.255.255.0', adminUp: true } } },
      PC2: { interfaces: { Eth0: { ipAddress: '203.0.113.20', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { interfaces: { Eth0: { ipAddress: '192.168.15.100', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'ip_matches', label: 'PC2 uses RFC1918 192.168.15.20/24', device: 'PC2', interface: 'Eth0', ip: '192.168.15.20', mask: '255.255.255.0' },
      { id: 'c2', type: 'must_reach', label: 'PC2 reaches SRV1 on private LAN', fromDevice: 'PC2', toTarget: 'SRV1' },
    ],
  },
  [{ op: 'pc', dev: 'PC2', ip: '192.168.15.20', mask: '255.255.255.0' }]
);

importLegacy('06-static-ipv4-configuration.json', 3, {}, [
  { op: 'pc', dev: 'PC1', ip: '10.20.1.10', mask: '255.255.255.0' },
  { op: 'pc', dev: 'SRV1', ip: '10.20.1.100', mask: '255.255.255.0' },
]);

pushLab(
  {
    slug: 'binary-cidr-slash25-half-split',
    module: 3,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Binary Subnetting: The /25 Split',
    summary: 'Divide 192.168.8.0/24 in half using a /25 mask (255.255.255.128) cleanly isolating Host1 and Host2 into separate halves.',
    objective: 'Configure PC1 (192.168.8.10/25) in the lower half and PC2 (192.168.8.150/25) in the upper half.',
    steps: [
      'Lower /25 ranges .1–.126; Upper /25 ranges .129–.254.',
      'Set PC1 to 192.168.8.10 / 255.255.255.128 and PC2 to 192.168.8.150 / 255.255.255.128.',
    ],
    hints: ['In binary, borrowing 1 host bit adds 128 -> mask 255.255.255.128 (/25).', 'With R1 inactive, PC1 and PC2 in opposite /25 subnets should not reach each other at L3.'],
    walkthrough: ['PC1: `192.168.8.10` / `255.255.255.128`', 'PC2: `192.168.8.150` / `255.255.255.128`'],
    commandChips: [CHIPS.pcGui],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 180, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 450, y: 185 },
        { id: 'PC2', name: 'PC2', type: 'pc', x: 720, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['PC2', 'Eth0'], to: ['SW1', 'Fa0/2'] },
      ],
    },
    checks: [
      { id: 'c1', type: 'ip_matches', label: 'PC1 IP 192.168.8.10/25', device: 'PC1', interface: 'Eth0', ip: '192.168.8.10', mask: '255.255.255.128' },
      { id: 'c2', type: 'ip_matches', label: 'PC2 IP 192.168.8.150/25', device: 'PC2', interface: 'Eth0', ip: '192.168.8.150', mask: '255.255.255.128' },
      { id: 'c3', type: 'must_not_reach', label: 'Separate /25 halves do not reach without router', fromDevice: 'PC1', toTarget: 'PC2' },
    ],
  },
  [
    { op: 'pc', dev: 'PC1', ip: '192.168.8.10', mask: '255.255.255.128' },
    { op: 'pc', dev: 'PC2', ip: '192.168.8.150', mask: '255.255.255.128' },
  ]
);

pushLab(
  {
    slug: 'binary-cidr-slash26-quarter-split',
    module: 3,
    difficulty: 'Beginner',
    estimatedMinutes: 6,
    title: 'Binary Subnetting: The /26 Block',
    summary: 'Align PC1 to match SRV1 inside the third /26 block (172.20.4.128/26 -> hosts .129–.190).',
    objective: 'Set PC1:Eth0 to 172.20.4.140 / 255.255.255.192 and reach SRV1 (172.20.4.150/26).',
    steps: [
      'A /26 mask is 255.255.255.192 (block increment = 64: .0, .64, .128, .192).',
      'Assign 172.20.4.140 / 255.255.255.192 to PC1 and verify ping to SRV1.',
    ],
    hints: ['PC1 starts on 172.20.4.20/26 which sits in the first block (.0–.63).', 'Move PC1 to 172.20.4.140 with mask 255.255.255.192.'],
    walkthrough: ['PC1: `172.20.4.140` / `255.255.255.192`'],
    commandChips: [CHIPS.pcGui, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 200, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 460, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 720, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['SRV1', 'Eth0'], to: ['SW1', 'Fa0/2'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '172.20.4.20', subnetMask: '255.255.255.192', adminUp: true } } },
      SRV1: { interfaces: { Eth0: { ipAddress: '172.20.4.150', subnetMask: '255.255.255.192', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'ip_matches', label: 'PC1 set to 172.20.4.140/26', device: 'PC1', interface: 'Eth0', ip: '172.20.4.140', mask: '255.255.255.192' },
      { id: 'c2', type: 'must_reach', label: 'PC1 reaches SRV1 inside .128/26', fromDevice: 'PC1', toTarget: 'SRV1' },
    ],
  },
  [{ op: 'pc', dev: 'PC1', ip: '172.20.4.140', mask: '255.255.255.192' }]
);

pushLab(
  {
    slug: 'host-vs-broadcast-address-fix',
    module: 3,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Fix Reserved Broadcast IP Assignment',
    summary: 'PC1 was given the .63 broadcast IP of 192.168.99.0/26. Reassign it to usable host IP 192.168.99.30/26.',
    objective: 'Reconfigure PC1 from broadcast 192.168.99.63 to usable host 192.168.99.30/26 and reach R1.',
    steps: [
      'Inspect PC1 IP — .63 is the last all-ones host address in 192.168.99.0/26.',
      'Set PC1 to 192.168.99.30 / 255.255.255.192 and ping R1 (192.168.99.1).',
    ],
    hints: ['In /26 (increment 64), .0 is Network ID and .63 is Broadcast.', 'Usable hosts lie strictly between .1 and .62.'],
    walkthrough: ['PC1: `192.168.99.30` / `255.255.255.192`'],
    commandChips: [CHIPS.pcGui, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 240, y: 185 },
        { id: 'R1', name: 'R1', type: 'router', x: 650, y: 185 },
      ],
      links: [{ from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] }],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '192.168.99.63', subnetMask: '255.255.255.192', adminUp: true } } },
      R1: { interfaces: { 'Gi0/0': { ipAddress: '192.168.99.1', subnetMask: '255.255.255.192', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'ip_matches', label: 'PC1 set to usable host 192.168.99.30/26', device: 'PC1', interface: 'Eth0', ip: '192.168.99.30', mask: '255.255.255.192' },
      { id: 'c2', type: 'must_reach', label: 'PC1 reaches R1 Gi0/0', fromDevice: 'PC1', toTarget: 'R1' },
    ],
  },
  [{ op: 'pc', dev: 'PC1', ip: '192.168.99.30', mask: '255.255.255.192' }]
);

pushLab(
  {
    slug: 'multi-host-cidr-slash27-align',
    module: 3,
    difficulty: 'Beginner',
    estimatedMinutes: 6,
    title: 'Align Dual Workstations to /27',
    summary: 'Align PC1 and Laptop1 to share the 10.5.5.0/27 subnet (mask 255.255.255.224) with SRV1.',
    objective: 'Set PC1 to 10.5.5.10/27 and Laptop1 to 10.5.5.11/27, then confirm both reach SRV1 (10.5.5.30/27).',
    steps: [
      'A /27 subnet has 32 addresses (.0–.31) -> mask 255.255.255.224.',
      'Configure PC1 (10.5.5.10/27) and Laptop1 (10.5.5.11/27).',
    ],
    hints: ['Check SRV1 mask first: 255.255.255.224 (/27).', 'Laptop1 is wired to SW1:Fa0/2.'],
    walkthrough: ['PC1: `10.5.5.10` / `255.255.255.224`', 'Laptop1: `10.5.5.11` / `255.255.255.224`'],
    commandChips: [CHIPS.pcGui, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 180, y: 105 },
        { id: 'LAP1', name: 'Laptop1', type: 'laptop', x: 180, y: 265 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 460, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 730, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['LAP1', 'Eth0'], to: ['SW1', 'Fa0/2'] },
        { from: ['SW1', 'Fa0/3'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      SRV1: { interfaces: { Eth0: { ipAddress: '10.5.5.30', subnetMask: '255.255.255.224', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'ip_matches', label: 'PC1 configured 10.5.5.10/27', device: 'PC1', interface: 'Eth0', ip: '10.5.5.10', mask: '255.255.255.224' },
      { id: 'c2', type: 'ip_matches', label: 'Laptop1 configured 10.5.5.11/27', device: 'LAP1', interface: 'Eth0', ip: '10.5.5.11', mask: '255.255.255.224' },
      { id: 'c3', type: 'must_reach', label: 'PC1 reaches SRV1', fromDevice: 'PC1', toTarget: 'SRV1' },
      { id: 'c4', type: 'must_reach', label: 'Laptop1 reaches SRV1', fromDevice: 'LAP1', toTarget: 'SRV1' },
    ],
  },
  [
    { op: 'pc', dev: 'PC1', ip: '10.5.5.10', mask: '255.255.255.224' },
    { op: 'pc', dev: 'LAP1', ip: '10.5.5.11', mask: '255.255.255.224' },
  ]
);

// ============================================================================
// TIER 1 — FOUNDATIONS / CCENT (M4: 8, M5: 8, M6: 8 => Total 24, orders 21..44)
// ============================================================================

// M4 (21..28): Subnetting, ARP & Gateways
importLegacy('07-subnet-masks-and-boundaries.json', 4, {}, [
  { op: 'pc', dev: 'PC2', ip: '192.168.4.25', mask: '255.255.255.192' },
]);
importLegacy('08-default-gateway-routing.json', 4, {}, [
  { op: 'ip', dev: 'R1', iface: 'Gi0/0', ip: '192.168.10.1', mask: '255.255.255.0', up: true },
  { op: 'ip', dev: 'R1', iface: 'Gi0/1', ip: '192.168.20.1', mask: '255.255.255.0', up: true },
  { op: 'pc', dev: 'PC1', ip: '192.168.10.10', mask: '255.255.255.0', gw: '192.168.10.1' },
  { op: 'pc', dev: 'PC2', ip: '192.168.20.20', mask: '255.255.255.0', gw: '192.168.20.1' },
]);
importLegacy('09-ping-and-traceroute-diagnostics.json', 4, {}, [
  { op: 'adminUp', dev: 'R2', iface: 'Gi0/0', up: true },
]);
importLegacy('10-subnet-mismatch-fix.json', 4, {}, [
  { op: 'pc', dev: 'PC1', ip: '192.168.50.20', mask: '255.255.255.0', gw: '192.168.50.1' },
]);

function pushGatewayVariant({ slug, module, title, netA, maskA, gwA, ipA, netB, maskB, gwB, ipB, faulty }) {
  const summary = `Connect ${netA} and ${netB} across gateway router R1.`;
  pushLab(
    {
      slug,
      module,
      difficulty: 'Beginner',
      estimatedMinutes: 6,
      title,
      summary,
      objective: `Ensure PC1 (${ipA}) and SRV1 (${ipB}) use valid subnet masks and default gateways through R1.`,
      steps: [
        `Verify R1 interfaces Gi0/0 (${gwA} / ${maskA}) and Gi0/1 (${gwB} / ${maskB}) are up/up.`,
        `Configure PC1 IP ${ipA} / ${maskA} Gateway ${gwA} and verify end-to-end ping to SRV1 (${ipB}).`,
      ],
      hints: [
        `A host's Default Gateway must sit inside its own local IPv4 subnet.`,
        `Use Live Simulation (Send PDU) to pinpoint whether drops happen at L2 ARP or R1 routing.`,
      ],
      walkthrough: [
        `PC1: \`${ipA}\` / \`${maskA}\` GW \`${gwA}\``,
        `R1: \`Gi0/0=${gwA}\` (${maskA}), \`Gi0/1=${gwB}\` (${maskB}), both \`no shutdown\``,
      ],
      commandChips: [CHIPS.pcGui, CHIPS.showIpInt, CHIPS.ping],
      topology: {
        devices: [
          { id: 'PC1', name: 'PC1', type: 'pc', x: 165, y: 185 },
          { id: 'R1', name: 'R1', type: 'router', x: 450, y: 185 },
          { id: 'SRV1', name: 'SRV1', type: 'server', x: 735, y: 185 },
        ],
        links: [
          { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
          { from: ['R1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
        ],
      },
      initialConfig: faulty,
      checks: [
        { id: 'c1', type: 'ip_matches', label: `PC1 gateway set to ${gwA}`, device: 'PC1', field: 'defaultGateway', ip: gwA },
        { id: 'c2', type: 'interface_up', label: 'R1 Gi0/0 up/up', device: 'R1', interface: 'Gi0/0' },
        { id: 'c3', type: 'interface_up', label: 'R1 Gi0/1 up/up', device: 'R1', interface: 'Gi0/1' },
        { id: 'c4', type: 'must_reach', label: 'PC1 reaches SRV1 across R1', fromDevice: 'PC1', toTarget: 'SRV1' },
      ],
    },
    [
      { op: 'ip', dev: 'R1', iface: 'Gi0/0', ip: gwA, mask: maskA, up: true },
      { op: 'ip', dev: 'R1', iface: 'Gi0/1', ip: gwB, mask: maskB, up: true },
      { op: 'pc', dev: 'PC1', ip: ipA, mask: maskA, gw: gwA },
      { op: 'pc', dev: 'SRV1', ip: ipB, mask: maskB, gw: gwB },
    ]
  );
}

pushGatewayVariant({
  slug: 'slash27-split-across-router',
  module: 4,
  title: 'Route Between Two /27 Subnets',
  netA: '172.16.10.0/27',
  maskA: '255.255.255.224',
  gwA: '172.16.10.1',
  ipA: '172.16.10.10',
  netB: '172.16.10.32/27',
  maskB: '255.255.255.224',
  gwB: '172.16.10.33',
  ipB: '172.16.10.50',
  faulty: {
    SRV1: { defaultGateway: '172.16.10.33', interfaces: { Eth0: { ipAddress: '172.16.10.50', subnetMask: '255.255.255.224', adminUp: true } } },
  },
});

pushGatewayVariant({
  slug: 'wrong-default-gateway-recovery',
  module: 4,
  title: 'Repair Off-Subnet Default Gateway',
  netA: '10.40.1.0/24',
  maskA: '255.255.255.0',
  gwA: '10.40.1.1',
  ipA: '10.40.1.25',
  netB: '10.40.2.0/24',
  maskB: '255.255.255.0',
  gwB: '10.40.2.1',
  ipB: '10.40.2.50',
  faulty: {
    PC1: { defaultGateway: '10.40.2.1', interfaces: { Eth0: { ipAddress: '10.40.1.25', subnetMask: '255.255.255.0', adminUp: true } } },
    R1: { interfaces: { 'Gi0/0': { ipAddress: '10.40.1.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.40.2.1', subnetMask: '255.255.255.0', adminUp: true } } },
    SRV1: { defaultGateway: '10.40.2.1', interfaces: { Eth0: { ipAddress: '10.40.2.50', subnetMask: '255.255.255.0', adminUp: true } } },
  },
});

pushGatewayVariant({
  slug: 'slash28-server-dmz-gateway',
  module: 4,
  title: 'Gateway Setup with /28 Server Subnet',
  netA: '192.168.70.0/24',
  maskA: '255.255.255.0',
  gwA: '192.168.70.1',
  ipA: '192.168.70.15',
  netB: '192.168.71.16/28',
  maskB: '255.255.255.240',
  gwB: '192.168.71.17',
  ipB: '192.168.71.25',
  faulty: {
    R1: { interfaces: { 'Gi0/0': { ipAddress: '192.168.70.1', subnetMask: '255.255.255.0', adminUp: true } } },
    SRV1: { defaultGateway: '192.168.71.17', interfaces: { Eth0: { ipAddress: '192.168.71.25', subnetMask: '255.255.255.240', adminUp: true } } },
  },
});

pushLab(
  {
    slug: 'arp-and-gateway-transit-triage',
    module: 4,
    difficulty: 'Intermediate',
    estimatedMinutes: 7,
    title: 'Dual-Router ARP & Gateway Diagnostics',
    summary: 'PC1 cannot reach Server 10.99.2.50 across R1 and R2. Diagnose which interface IP/mask/admin state broke ARP.',
    objective: 'Fix the mismatched /30 mask on R2:Gi0/0 (255.255.255.252) and missing return gateway on SRV1.',
    steps: [
      'Trace packets with Live Simulation from PC1 to SRV1.',
      'Fix R2:Gi0/0 mask to 255.255.255.252 and set SRV1 default gateway to 10.99.2.1.',
    ],
    hints: ['Check both R1:Gi0/1 and R2:Gi0/0 subnet masks (must both be /30).', 'Verify SRV1 defaultGateway matches R2:Gi0/1.'],
    walkthrough: [
      'R2 `Gi0/0`: `10.0.12.2 255.255.255.252`',
      'SRV1: IP `10.99.2.50 / 255.255.255.0`, GW `10.99.2.1`',
    ],
    commandChips: [CHIPS.showIpInt, CHIPS.pcGui, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 130, y: 185 },
        { id: 'R1', name: 'R1', type: 'router', x: 340, y: 185 },
        { id: 'R2', name: 'R2', type: 'router', x: 550, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 760, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
        { from: ['R1', 'Gi0/1'], to: ['R2', 'Gi0/0'] },
        { from: ['R2', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { defaultGateway: '10.99.1.1', interfaces: { Eth0: { ipAddress: '10.99.1.10', subnetMask: '255.255.255.0', adminUp: true } } },
      R1: {
        interfaces: {
          'Gi0/0': { ipAddress: '10.99.1.1', subnetMask: '255.255.255.0', adminUp: true },
          'Gi0/1': { ipAddress: '10.0.12.1', subnetMask: '255.255.255.252', adminUp: true },
        },
        staticRoutes: [{ prefix: '10.99.2.0', mask: '255.255.255.0', nextHop: '10.0.12.2' }],
      },
      R2: {
        interfaces: {
          'Gi0/0': { ipAddress: '10.0.12.2', subnetMask: '255.255.255.0', adminUp: true },
          'Gi0/1': { ipAddress: '10.99.2.1', subnetMask: '255.255.255.0', adminUp: true },
        },
        staticRoutes: [{ prefix: '10.99.1.0', mask: '255.255.255.0', nextHop: '10.0.12.1' }],
      },
      SRV1: { interfaces: { Eth0: { ipAddress: '10.99.2.50', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'ip_matches', label: 'R2 Gi0/0 uses /30 mask', device: 'R2', interface: 'Gi0/0', ip: '10.0.12.2', mask: '255.255.255.252' },
      { id: 'c2', type: 'ip_matches', label: 'SRV1 gateway set to 10.99.2.1', device: 'SRV1', field: 'defaultGateway', ip: '10.99.2.1' },
      { id: 'c3', type: 'must_reach', label: 'PC1 reaches SRV1 end-to-end', fromDevice: 'PC1', toTarget: 'SRV1' },
    ],
  },
  [
    { op: 'ip', dev: 'R2', iface: 'Gi0/0', ip: '10.0.12.2', mask: '255.255.255.252', up: true },
    { op: 'pc', dev: 'SRV1', ip: '10.99.2.50', mask: '255.255.255.0', gw: '10.99.2.1' },
  ]
);

// M5 (29..36): IOS CLI Modes & Interface Control
importLegacy('11-hostname-and-privileged-mode.json', 5, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'hostname CORE-R1', 'end'] },
  { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'hostname ACC-SW1', 'end'] },
]);
importLegacy('12-interface-up-down-control.json', 5, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'int g0/0', 'ip add 172.16.1.1 255.255.255.0', 'no sh', 'int g0/1', 'ip add 172.16.2.1 255.255.255.0', 'no sh', 'end'] },
]);
importLegacy('13-show-interface-and-config-inspection.json', 5, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'int g0/1', 'no sh', 'end'] },
]);
importLegacy('14-saving-startup-configuration.json', 5, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'int g0/0', 'ip add 192.168.1.1 255.255.255.0', 'no sh', 'end', 'write memory'] },
]);
importLegacy('15-basic-topology-documentation.json', 5, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'int g0/0', 'description Uplink to SW1', 'end', 'write memory'] },
  { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'int fa0/2', 'description Server SRV1', 'end'] },
]);

pushLab(
  {
    slug: 'switch-svi-vlan1-management-ip',
    module: 5,
    difficulty: 'Beginner',
    estimatedMinutes: 6,
    title: 'Configure Switch Management SVI (Vlan1)',
    summary: 'Give L2 Switch SW1 a remote management IP address on Vlan1 and a default gateway pointing to R1.',
    objective: 'Configure SW1 Vlan1 to 192.168.10.2/24, bring it up, set ip default-gateway 192.168.10.1, and reach SRV1.',
    steps: [
      'Open SW1 CLI -> `enable` -> `configure terminal` -> `interface Vlan1`.',
      'Assign `ip address 192.168.10.2 255.255.255.0`, `no shutdown`, then `exit` and `ip default-gateway 192.168.10.1`.',
    ],
    hints: ['Layer 2 switches manage traffic via logical SVI `Vlan1`.', 'Test ping from SW1 to SRV1 (10.50.0.50).'],
    walkthrough: ['SW1: `int Vlan1` -> `ip add 192.168.10.2 255.255.255.0` -> `no sh` -> `exit` -> `ip default-gateway 192.168.10.1`'],
    commandChips: [CHIPS.noShut, CHIPS.showIpInt, CHIPS.ping],
    topology: {
      devices: [
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 180, y: 185 },
        { id: 'R1', name: 'R1', type: 'router', x: 450, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 720, y: 185 },
      ],
      links: [
        { from: ['SW1', 'Fa0/24'], to: ['R1', 'Gi0/0'] },
        { from: ['R1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      R1: { interfaces: { 'Gi0/0': { ipAddress: '192.168.10.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.50.0.1', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { defaultGateway: '10.50.0.1', interfaces: { Eth0: { ipAddress: '10.50.0.50', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'ip_matches', label: 'SW1 Vlan1 is 192.168.10.2/24', device: 'SW1', interface: 'Vlan1', ip: '192.168.10.2', mask: '255.255.255.0' },
      { id: 'c2', type: 'interface_up', label: 'SW1 Vlan1 up/up', device: 'SW1', interface: 'Vlan1' },
      { id: 'c3', type: 'must_reach', label: 'SW1 manages across R1 to SRV1', fromDevice: 'SW1', toTarget: 'SRV1' },
    ],
  },
  [{ op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'int vlan 1', 'ip add 192.168.10.2 255.255.255.0', 'no sh', 'exit', 'ip default-gateway 192.168.10.1', 'end'] }]
);

pushLab(
  {
    slug: 'router-loopback-and-circuit-description',
    module: 5,
    difficulty: 'Beginner',
    estimatedMinutes: 5,
    title: 'Loopback0 Identity & Descriptions',
    summary: 'Create virtual management interface Loopback0 on R1 and document WAN uplink description.',
    objective: 'Create Loopback0 (1.1.1.1 / 255.255.255.255) on R1 and add description containing WAN to Gi0/0, then save config.',
    steps: [
      'On R1: `interface Loopback0` -> `ip address 1.1.1.1 255.255.255.255`.',
      'On `interface Gi0/0`: `description WAN Circuit 101`, then run `write memory`.',
    ],
    hints: ['Virtual Loopback interfaces stay permanently up/up even if physical cables flap.', 'Don’t forget `copy running-config startup-config`.'],
    walkthrough: ['R1: `int lo0` -> `ip add 1.1.1.1 255.255.255.255` -> `int g0/0` -> `description WAN Circuit` -> `end` -> `wr mem`'],
    commandChips: [CHIPS.showIpInt],
    topology: {
      devices: [
        { id: 'R1', name: 'R1', type: 'router', x: 300, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 600, y: 185 },
      ],
      links: [{ from: ['R1', 'Gi0/0'], to: ['SW1', 'Fa0/24'] }],
    },
    initialConfig: {
      R1: { interfaces: { 'Gi0/0': { ipAddress: '10.1.1.1', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'ip_matches', label: 'R1 Loopback0 is 1.1.1.1/32', device: 'R1', interface: 'Loopback0', ip: '1.1.1.1', mask: '255.255.255.255' },
      { id: 'c2', type: 'interface_description', label: 'R1 Gi0/0 describes WAN', device: 'R1', interface: 'Gi0/0', contains: 'WAN' },
      { id: 'c3', type: 'config_saved', label: 'R1 running-config saved to NVRAM', device: 'R1' },
    ],
  },
  [{ op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'int lo0', 'ip add 1.1.1.1 255.255.255.255', 'int g0/0', 'description WAN Uplink', 'end', 'wr mem'] }]
);

pushLab(
  {
    slug: 'dual-router-fleet-bringup-and-save',
    module: 5,
    difficulty: 'Beginner',
    estimatedMinutes: 6,
    title: 'Multi-Device Interface Bring-Up & Save',
    summary: 'Standardize hostnames, bring up all shutdown transit interfaces across R1 and R2, and save NVRAM on both routers.',
    objective: 'Bring up R1:Gi0/0 (10.0.0.1/30) and R2:Gi0/0 (10.0.0.2/30), rename to RTR-A and RTR-B, and save configs.',
    steps: [
      'Enable Gi0/0 with `no shutdown` on both routers.',
      'Rename R1 -> `RTR-A`, R2 -> `RTR-B`, and run `write memory` on each.',
    ],
    hints: ['Check `show ip interface brief` on both routers to verify `up/up`.', 'Ensure PC1 or R1 can ping 10.0.0.2.'],
    walkthrough: ['R1: `hostname RTR-A`, `int g0/0` -> `no sh`, `wr mem`', 'R2: `hostname RTR-B`, `int g0/0` -> `no sh`, `wr mem`'],
    commandChips: [CHIPS.noShut, CHIPS.showIpInt],
    topology: {
      devices: [
        { id: 'R1', name: 'R1', type: 'router', x: 260, y: 185 },
        { id: 'R2', name: 'R2', type: 'router', x: 640, y: 185 },
      ],
      links: [{ from: ['R1', 'Gi0/0'], to: ['R2', 'Gi0/0'] }],
    },
    initialConfig: {
      R1: { interfaces: { 'Gi0/0': { ipAddress: '10.0.0.1', subnetMask: '255.255.255.252', adminUp: false } } },
      R2: { interfaces: { 'Gi0/0': { ipAddress: '10.0.0.2', subnetMask: '255.255.255.252', adminUp: false } } },
    },
    checks: [
      { id: 'c1', type: 'hostname_matches', label: 'R1 renamed to RTR-A', device: 'R1', hostname: 'RTR-A' },
      { id: 'c2', type: 'hostname_matches', label: 'R2 renamed to RTR-B', device: 'R2', hostname: 'RTR-B' },
      { id: 'c3', type: 'must_reach', label: 'RTR-A reaches RTR-B across link', fromDevice: 'R1', toTarget: 'R2' },
      { id: 'c4', type: 'config_saved', label: 'RTR-A NVRAM saved', device: 'R1' },
      { id: 'c5', type: 'config_saved', label: 'RTR-B NVRAM saved', device: 'R2' },
    ],
  },
  [
    { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'hostname RTR-A', 'int g0/0', 'no sh', 'end', 'wr mem'] },
    { op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'hostname RTR-B', 'int g0/0', 'no sh', 'end', 'wr mem'] },
  ]
);

// M6 (37..44): Core Services — DHCP & DNS Discovery
importLegacy('44-dhcp-server-pool-setup.json', 6, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'ip dhcp excluded-address 192.168.30.1 192.168.30.9', 'ip dhcp pool LAN', 'network 192.168.30.0 255.255.255.0', 'default-router 192.168.30.1', 'end'] },
  { op: 'cli', dev: 'PC1', cmds: ['ip dhcp'] },
]);

function pushDhcpLab({ slug, title, net, mask, gw, dns, excludeEnd, preConfigR1, multiClients = false, isFix = false }) {
  const stepHint = isFix
    ? `Inspect R1 DHCP pool settings in \`show running-config\` — verify \`network\` mask matches ${mask} and \`default-router ${gw}\`.`
    : `Create \`ip dhcp pool CLIENT_LAN\`, set \`network ${net} ${mask}\`, \`default-router ${gw}\`${dns ? `, and \`dns-server ${dns}\`` : ''}.`;
  const checks = [
    { id: 'c1', type: 'dhcp_lease', label: `PC1 leased dynamic IP in ${net}`, device: 'PC1', interface: 'Eth0', network: net, mask },
    { id: 'c2', type: 'ip_matches', label: `PC1 default gateway is ${gw}`, device: 'PC1', field: 'defaultGateway', ip: gw },
    { id: 'c3', type: 'must_reach', label: 'PC1 reaches R1 / Server via DHCP lease', fromDevice: 'PC1', toTarget: multiClients ? 'SRV1' : 'R1' },
  ];
  if (multiClients) {
    checks.push({ id: 'c4', type: 'dhcp_lease', label: `Laptop1 leased dynamic IP in ${net}`, device: 'LAP1', interface: 'Eth0', network: net, mask });
  }
  const cmds = ['en', 'conf t'];
  if (excludeEnd) cmds.push(`ip dhcp excluded-address ${gw} ${excludeEnd}`);
  cmds.push(`ip dhcp pool OFFICE`, `network ${net} ${mask}`, `default-router ${gw}`);
  if (dns) cmds.push(`dns-server ${dns}`);
  cmds.push('end');
  const solver = [{ op: 'cli', dev: 'R1', cmds }, { op: 'cli', dev: 'PC1', cmds: ['ip dhcp'] }];
  if (multiClients) solver.push({ op: 'cli', dev: 'LAP1', cmds: ['ip dhcp'] });

  const devices = [
    { id: 'PC1', name: 'PC1', type: 'pc', x: 165, y: multiClients ? 105 : 185 },
    { id: 'SW1', name: 'SW1', type: 'l2switch', x: 420, y: 185 },
    { id: 'R1', name: 'DHCP-RTR', type: 'router', x: 700, y: 185 },
  ];
  const links = [
    { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
    { from: ['SW1', 'Fa0/24'], to: ['R1', 'Gi0/0'] },
  ];
  if (multiClients) {
    devices.push({ id: 'LAP1', name: 'Laptop1', type: 'laptop', x: 165, y: 265 });
    devices.push({ id: 'SRV1', name: 'SRV1', type: 'server', x: 700, y: 65 });
    links.push({ from: ['LAP1', 'Eth0'], to: ['SW1', 'Fa0/2'] });
    links.push({ from: ['R1', 'Gi0/1'], to: ['SRV1', 'Eth0'] });
  }

  pushLab(
    {
      slug,
      module: 6,
      difficulty: 'Beginner',
      estimatedMinutes: 6,
      title,
      summary: `Configure DHCP services on R1 for ${net}/${mask} and request dynamic leases on client workstations.`,
      objective: stepHint,
      steps: [
        `On R1: configure DHCP pool for network ${net} ${mask}, default-router ${gw}${dns ? `, dns-server ${dns}` : ''}.`,
        `Request DHCP on PC1${multiClients ? ' and Laptop1' : ''} (` + '`ip dhcp`' + ` CLI or IP & VLANs -> Request DHCP).`,
      ],
      hints: [stepHint, 'Run `show ip dhcp binding` on R1 to inspect leased addresses.'],
      walkthrough: [`R1: \`${cmds.slice(2).join('` -> `')}\``, 'PC1: run `ip dhcp`'],
      commandChips: [CHIPS.pcGui, CHIPS.ping],
      topology: { devices, links },
      initialConfig: preConfigR1,
      checks,
    },
    solver
  );
}

pushDhcpLab({
  slug: 'dhcp-excluded-address-reservation',
  title: 'DHCP Excluded-Address Reservations',
  net: '192.168.40.0',
  mask: '255.255.255.0',
  gw: '192.168.40.1',
  excludeEnd: '192.168.40.20',
  preConfigR1: {
    R1: { interfaces: { 'Gi0/0': { ipAddress: '192.168.40.1', subnetMask: '255.255.255.0', adminUp: true } } },
  },
});

pushDhcpLab({
  slug: 'dhcp-gateway-and-dns-options',
  title: 'Distribute Gateway & DNS via DHCP',
  net: '10.60.0.0',
  mask: '255.255.255.0',
  gw: '10.60.0.1',
  dns: '8.8.8.8',
  excludeEnd: '10.60.0.10',
  preConfigR1: {
    R1: { interfaces: { 'Gi0/0': { ipAddress: '10.60.0.1', subnetMask: '255.255.255.0', adminUp: true } } },
  },
});

pushDhcpLab({
  slug: 'dhcp-multi-client-office-leasing',
  title: 'Multi-Client DHCP Office Leasing',
  net: '172.16.50.0',
  mask: '255.255.255.0',
  gw: '172.16.50.1',
  dns: '1.1.1.1',
  excludeEnd: '172.16.50.15',
  multiClients: true,
  preConfigR1: {
    R1: { interfaces: { 'Gi0/0': { ipAddress: '172.16.50.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.88.0.1', subnetMask: '255.255.255.0', adminUp: true } } },
    SRV1: { defaultGateway: '10.88.0.1', interfaces: { Eth0: { ipAddress: '10.88.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
  },
});

pushDhcpLab({
  slug: 'dhcp-slash25-pool-subnet',
  title: 'DHCP Pool for a /25 Subnet',
  net: '192.168.77.128',
  mask: '255.255.255.128',
  gw: '192.168.77.129',
  dns: '192.168.77.130',
  excludeEnd: '192.168.77.140',
  preConfigR1: {
    R1: { interfaces: { 'Gi0/0': { ipAddress: '192.168.77.129', subnetMask: '255.255.255.128', adminUp: true } } },
  },
});

pushDhcpLab({
  slug: 'dhcp-misconfigured-mask-repair',
  title: 'Fix Broken DHCP Mask & Missing Router Option',
  net: '10.22.10.0',
  mask: '255.255.255.0',
  gw: '10.22.10.1',
  isFix: true,
  preConfigR1: {
    R1: {
      interfaces: { 'Gi0/0': { ipAddress: '10.22.10.1', subnetMask: '255.255.255.0', adminUp: true } },
      dhcpPools: { OFFICE: { name: 'OFFICE', network: '10.22.99.0', mask: '255.255.255.240', leases: {} } },
    },
  },
});

pushDhcpLab({
  slug: 'dhcp-slash26-branch-pool',
  title: 'Branch /26 DHCP Server Setup',
  net: '192.168.88.64',
  mask: '255.255.255.192',
  gw: '192.168.88.65',
  dns: '9.9.9.9',
  excludeEnd: '192.168.88.70',
  preConfigR1: {
    R1: { interfaces: { 'Gi0/0': { ipAddress: '192.168.88.65', subnetMask: '255.255.255.192', adminUp: true } } },
  },
});

pushDhcpLab({
  slug: 'dhcp-routed-server-reachability',
  title: 'DHCP Lease + Cross-Router Reachability',
  net: '10.75.1.0',
  mask: '255.255.255.0',
  gw: '10.75.1.1',
  dns: '10.88.0.10',
  excludeEnd: '10.75.1.19',
  multiClients: true,
  preConfigR1: {
    R1: { interfaces: { 'Gi0/0': { ipAddress: '10.75.1.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.88.0.1', subnetMask: '255.255.255.0', adminUp: true } } },
    SRV1: { defaultGateway: '10.88.0.1', interfaces: { Eth0: { ipAddress: '10.88.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
  },
});

pushLab(
  {
    slug: 'dhcp-dns-edge-lease-verification',
    module: 6,
    difficulty: 'Beginner',
    estimatedMinutes: 7,
    title: 'DHCP & DNS Edge Discovery Check',
    summary: 'Configure DHCP pool + excluded reservations on R1 and verify leased clients reach the DNS server over UDP port 53.',
    objective: 'Reserve 10.62.0.1–10.62.0.10, lease 10.62.0.0/24 addresses with DNS 10.92.0.53, and verify UDP/53 reachability to DNS-SRV.',
    steps: [
      'Exclude 10.62.0.1 through 10.62.0.10 on DHCP-RTR (`ip dhcp excluded-address 10.62.0.1 10.62.0.10`).',
      'Create `ip dhcp pool EDGE_USERS`, set `network 10.62.0.0 255.255.255.0`, `default-router 10.62.0.1`, and `dns-server 10.92.0.53`.',
      'Run `ip dhcp` on PC1 and verify UDP:53 reachability to DNS-SRV (`10.92.0.53`).',
    ],
    hints: [
      'Always exclude the router interface IP before creating DHCP pools to prevent IP conflicts.',
      'Check `show ip dhcp binding` on DHCP-RTR and `ipconfig` on PC1 to verify DNS Option 6 (`10.92.0.53`).',
    ],
    walkthrough: [
      'R1: `ip dhcp excluded-address 10.62.0.1 10.62.0.10` -> `ip dhcp pool EDGE_USERS` -> `network 10.62.0.0 255.255.255.0` -> `default-router 10.62.0.1` -> `dns-server 10.92.0.53`',
      'PC1: `ip dhcp`',
    ],
    commandChips: [CHIPS.pcGui, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 150, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 380, y: 185 },
        { id: 'R1', name: 'DHCP-RTR', type: 'router', x: 600, y: 185 },
        { id: 'SRV1', name: 'DNS-SRV', type: 'server', catalogId: 'ad-dns-dhcp', x: 785, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['SW1', 'Fa0/24'], to: ['R1', 'Gi0/0'] },
        { from: ['R1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      R1: { interfaces: { 'Gi0/0': { ipAddress: '10.62.0.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.92.0.1', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { defaultGateway: '10.92.0.1', interfaces: { Eth0: { ipAddress: '10.92.0.53', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'dhcp_lease', label: 'PC1 leased dynamic IP in 10.62.0.0/24', device: 'PC1', interface: 'Eth0', network: '10.62.0.0', mask: '255.255.255.0' },
      { id: 'c2', type: 'ip_matches', label: 'PC1 default gateway set to 10.62.0.1', device: 'PC1', field: 'defaultGateway', ip: '10.62.0.1' },
      { id: 'c3', type: 'must_reach', label: 'PC1 reaches DNS-SRV (UDP:53) cleanly', fromDevice: 'PC1', toTarget: 'SRV1', protocol: 'udp', destPort: 53 },
    ],
  },
  [
    { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'ip dhcp excluded-address 10.62.0.1 10.62.0.10', 'ip dhcp pool EDGE_USERS', 'network 10.62.0.0 255.255.255.0', 'default-router 10.62.0.1', 'dns-server 10.92.0.53', 'end'] },
    { op: 'cli', dev: 'PC1', cmds: ['ip dhcp'] },
  ]
);

// ============================================================================
// TIER 2 — SWITCHING & ROUTING / CCNA (M7:8, M8:8, M9:8, M10:9, M11:9 => Total 42, orders 45..86)
// ============================================================================

// M7 (45..52): Layer 2 Switching & VLANs
importLegacy('16-two-pcs-on-a-switch.json', 7, {}, [
  { op: 'pc', dev: 'PC1', ip: '10.1.1.11', mask: '255.255.255.0' },
  { op: 'pc', dev: 'PC2', ip: '10.1.1.12', mask: '255.255.255.0' },
]);
importLegacy('17-creating-named-vlans.json', 7, {}, [
  { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'vlan 10', 'name ENG', 'vlan 20', 'name SALES', 'end'] },
]);
importLegacy('18-assigning-access-ports.json', 7, {}, [
  { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'vlan 10', 'name ENG', 'vlan 20', 'name SALES', 'int fa0/1', 'switchport mode access', 'switchport access vlan 10', 'int fa0/3', 'switchport mode access', 'switchport access vlan 10', 'int fa0/2', 'switchport mode access', 'switchport access vlan 20', 'int fa0/4', 'switchport mode access', 'switchport access vlan 20', 'end'] },
]);
importLegacy('19-isolating-departments.json', 7, {}, [
  { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'vlan 10', 'name STAFF', 'vlan 20', 'name GUEST', 'int fa0/1', 'switchport mode access', 'switchport access vlan 10', 'int fa0/3', 'switchport mode access', 'switchport access vlan 10', 'int fa0/2', 'switchport mode access', 'switchport access vlan 20', 'int fa0/4', 'switchport mode access', 'switchport access vlan 20', 'end'] },
]);
importLegacy('20-vlan-port-audit-and-fix.json', 7, {}, [
  { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'int fa0/1', 'switchport mode access', 'switchport access vlan 10', 'end'] },
]);

function pushVlanLab({ slug, title, vid, vname, setupAccess = false, extraCheckVlan }) {
  const cmds = ['en', 'conf t', `vlan ${vid}`, `name ${vname}`, 'int fa0/1', 'switchport mode access', `switchport access vlan ${vid}`];
  if (setupAccess) cmds.push('int fa0/2', 'switchport mode access', `switchport access vlan ${vid}`);
  cmds.push('end');
  pushLab(
    {
      slug,
      module: 7,
      difficulty: 'Intermediate',
      estimatedMinutes: 6,
      title,
      summary: `Create VLAN ${vid} (${vname}) on SW1 and assign access switchports cleanly so subnet members isolate properly.`,
      objective: `Configure VLAN ${vid} (${vname}) on SW1, place Fa0/1${setupAccess ? ' and Fa0/2' : ''} into VLAN ${vid}, and confirm PC1 reaches SRV1.`,
      steps: [
        `Create VLAN ${vid} named ${vname} via IP & VLANs tab or \`vlan ${vid}\` -> \`name ${vname}\`.`,
        `Assign SW1 access port(s) to VLAN ${vid} and verify isolation from isolated ports.`,
      ],
      hints: [`Check \`show vlan brief\` on SW1 to confirm Fa0/1 and Fa0/2 share VLAN ${vid}.`, 'Devices in separate VLANs cannot reach each other without Layer 3 routing.'],
      walkthrough: [`SW1: \`${cmds.slice(2).join('` -> `')}\``],
      commandChips: [CHIPS.vlan, CHIPS.ping],
      topology: {
        devices: [
          { id: 'PC1', name: 'PC1', type: 'pc', x: 180, y: 105 },
          { id: 'GUEST1', name: 'Guest1', type: 'laptop', x: 180, y: 265 },
          { id: 'SW1', name: 'SW1', type: 'l2switch', x: 460, y: 185 },
          { id: 'SRV1', name: 'SRV1', type: 'server', x: 730, y: 185 },
        ],
        links: [
          { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
          { from: ['SRV1', 'Eth0'], to: ['SW1', 'Fa0/2'] },
          { from: ['GUEST1', 'Eth0'], to: ['SW1', 'Fa0/3'] },
        ],
      },
      initialConfig: {
        PC1: { interfaces: { Eth0: { ipAddress: `10.${vid}.0.10`, subnetMask: '255.255.255.0', adminUp: true } } },
        SRV1: { interfaces: { Eth0: { ipAddress: `10.${vid}.0.50`, subnetMask: '255.255.255.0', adminUp: true } } },
        GUEST1: { interfaces: { Eth0: { ipAddress: `10.${vid}.0.99`, subnetMask: '255.255.255.0', adminUp: true } } },
        SW1: {
          vlans: [{ id: extraCheckVlan ?? 99, name: 'GUEST' }, ...(setupAccess ? [] : [{ id: vid, name: vname }])],
          interfaces: {
            'Fa0/2': { switchportMode: 'access', accessVlan: setupAccess ? 1 : vid },
            'Fa0/3': { switchportMode: 'access', accessVlan: extraCheckVlan ?? 99 },
          },
        },
      },
      checks: [
        { id: 'c1', type: 'vlan_exists', label: `VLAN ${vid} (${vname}) exists on SW1`, device: 'SW1', vlanId: vid, name: vname },
        { id: 'c2', type: 'switchport_vlan', label: `SW1 Fa0/1 access VLAN ${vid}`, device: 'SW1', interface: 'Fa0/1', mode: 'access', vlanId: vid },
        { id: 'c3', type: 'must_reach', label: `PC1 reaches SRV1 inside VLAN ${vid}`, fromDevice: 'PC1', toTarget: 'SRV1' },
        { id: 'c4', type: 'must_not_reach', label: 'Guest1 remains isolated from VLAN', fromDevice: 'GUEST1', toTarget: 'SRV1' },
      ],
    },
    [{ op: 'cli', dev: 'SW1', cmds }]
  );
}

pushVlanLab({ slug: 'dedicated-server-vlan-30', title: 'Dedicated Server VLAN 30 Segmentation', vid: 30, vname: 'SERVERS', setupAccess: true });
pushVlanLab({ slug: 'finance-vlan-40-isolation', title: 'Finance VLAN 40 Access Isolation', vid: 40, vname: 'FINANCE', setupAccess: true });
pushVlanLab({ slug: 'wireless-guest-vs-staff-vlan', title: 'Wireless AP vs Corp VLAN 50 Segment', vid: 50, vname: 'CORP', setupAccess: false, extraCheckVlan: 60 });

// M8 (53..60): 802.1Q Trunks & Inter-VLAN Routing
importLegacy('21-8021q-trunking-between-switches.json', 8, {}, [
  { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'int fa0/24', 'switchport mode trunk', 'end'] },
  { op: 'cli', dev: 'SW2', cmds: ['en', 'conf t', 'int fa0/24', 'switchport mode trunk', 'end'] },
]);
importLegacy('22-native-and-allowed-vlans.json', 8, {}, [
  { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'int fa0/24', 'switchport mode trunk', 'switchport trunk allowed vlan 10,20', 'end'] },
  { op: 'cli', dev: 'SW2', cmds: ['en', 'conf t', 'int fa0/24', 'switchport mode trunk', 'switchport trunk allowed vlan 10,20', 'end'] },
]);
importLegacy('23-router-on-a-stick.json', 8, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'int g0/0', 'no sh', 'int g0/0.10', 'encapsulation dot1Q 10', 'ip add 192.168.10.1 255.255.255.0', 'int g0/0.20', 'encapsulation dot1Q 20', 'ip add 192.168.20.1 255.255.255.0', 'end'] },
]);
importLegacy('24-l3-switch-svi-routing.json', 8, {}, [
  { op: 'cli', dev: 'L3SW1', cmds: ['en', 'conf t', 'ip routing', 'int vlan 10', 'ip add 10.10.10.1 255.255.255.0', 'no sh', 'int vlan 20', 'ip add 10.10.20.1 255.255.255.0', 'no sh', 'end'] },
]);
importLegacy('25-trunk-fault-repair.json', 8, {}, [
  { op: 'cli', dev: 'SW2', cmds: ['en', 'conf t', 'int fa0/24', 'switchport trunk allowed vlan 10,20', 'end'] },
]);

pushLab(
  {
    slug: 'expand-roas-vlan-30-dmz',
    module: 8,
    difficulty: 'Intermediate',
    estimatedMinutes: 7,
    title: 'Expand Router-on-a-Stick with VLAN 30',
    summary: 'Add subinterface Gi0/0.30 (192.168.30.1/24) to Router R1 and allow VLAN 30 on SW1 trunk Gi0/0 <-> Fa0/24.',
    objective: 'Route between VLAN 10 (PC1) and newly added VLAN 30 (SRV1) via ROAS on R1.',
    steps: [
      'Create `VLAN 30` (`DMZ`) on SW1 and allow `10,30` on trunk `SW1:Fa0/24`.',
      'On R1 configure `interface Gi0/0.30` with `encapsulation dot1Q 30` and IP `192.168.30.1 255.255.255.0`.',
    ],
    hints: ['Check SW1:Fa0/24 `switchport trunk allowed vlan`.', 'Remember subinterface dot1Q tag must match VLAN 30.'],
    walkthrough: [
      'SW1: `int fa0/24` -> `switchport trunk allowed vlan 10,30`',
      'R1: `int g0/0.30` -> `encapsulation dot1Q 30` -> `ip add 192.168.30.1 255.255.255.0`',
    ],
    commandChips: [CHIPS.trunk, CHIPS.vlan, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 180, y: 105 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 180, y: 265 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 450, y: 185 },
        { id: 'R1', name: 'R1', type: 'router', x: 720, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['SRV1', 'Eth0'], to: ['SW1', 'Fa0/2'] },
        { from: ['SW1', 'Fa0/24'], to: ['R1', 'Gi0/0'] },
      ],
    },
    initialConfig: {
      PC1: { defaultGateway: '192.168.10.1', interfaces: { Eth0: { ipAddress: '192.168.10.10', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { defaultGateway: '192.168.30.1', interfaces: { Eth0: { ipAddress: '192.168.30.10', subnetMask: '255.255.255.0', adminUp: true } } },
      SW1: {
        vlans: [{ id: 10, name: 'ENG' }, { id: 30, name: 'DMZ' }],
        interfaces: {
          'Fa0/1': { switchportMode: 'access', accessVlan: 10 },
          'Fa0/2': { switchportMode: 'access', accessVlan: 30 },
          'Fa0/24': { switchportMode: 'trunk', trunkAllowedVlans: [10] },
        },
      },
      R1: {
        interfaces: {
          'Gi0/0': { adminUp: true },
          'Gi0/0.10': { encapsulationDot1q: 10, ipAddress: '192.168.10.1', subnetMask: '255.255.255.0', adminUp: true },
        },
      },
    },
    checks: [
      { id: 'c1', type: 'trunk_allows_vlan', label: 'SW1 Fa0/24 trunk allows VLAN 30', device: 'SW1', interface: 'Fa0/24', vlanId: 30 },
      { id: 'c2', type: 'ip_matches', label: 'R1 Gi0/0.30 is 192.168.30.1/24', device: 'R1', interface: 'Gi0/0.30', ip: '192.168.30.1', mask: '255.255.255.0' },
      { id: 'c3', type: 'must_reach', label: 'PC1 (VLAN 10) reaches SRV1 (VLAN 30)', fromDevice: 'PC1', toTarget: 'SRV1' },
    ],
  },
  [
    { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'int fa0/24', 'switchport trunk allowed vlan 10,30', 'end'] },
    { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'int g0/0.30', 'encapsulation dot1Q 30', 'ip add 192.168.30.1 255.255.255.0', 'end'] },
  ]
);

pushLab(
  {
    slug: 'core-l3-switch-three-vlan-svis',
    module: 8,
    difficulty: 'Intermediate',
    estimatedMinutes: 7,
    title: 'Multilayer Switch Three-VLAN SVI Routing',
    summary: 'Enable `ip routing` on L3SW1 and bring up Vlan10, Vlan20, and Vlan30 SVIs for full campus routing.',
    objective: 'Route between VLAN 10 (PC1), VLAN 20 (Laptop1), and VLAN 30 (SRV1) internally on L3SW1.',
    steps: [
      'Enable `ip routing` globally on L3SW1.',
      'Bring up Vlan10 (`10.1.10.1/24`), Vlan20 (`10.1.20.1/24`), and Vlan30 (`10.1.30.1/24`) with `no shutdown`.',
    ],
    hints: ['Check L3SW1 IP & VLANs tab or CLI `ip routing`.', 'Each SVI needs `no shutdown` and an active port in that VLAN.'],
    walkthrough: ['L3SW1: `ip routing` -> configure `int vlan 10/20/30` with `.1` IPs and `no shutdown`'],
    commandChips: [CHIPS.vlan, CHIPS.noShut, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 165, y: 105 },
        { id: 'LAP1', name: 'Laptop1', type: 'laptop', x: 165, y: 265 },
        { id: 'L3SW1', name: 'L3SW1', type: 'l3switch', x: 460, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 735, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['L3SW1', 'Gi0/1'] },
        { from: ['LAP1', 'Eth0'], to: ['L3SW1', 'Gi0/2'] },
        { from: ['SRV1', 'Eth0'], to: ['L3SW1', 'Gi0/3'] },
      ],
    },
    initialConfig: {
      PC1: { defaultGateway: '10.1.10.1', interfaces: { Eth0: { ipAddress: '10.1.10.10', subnetMask: '255.255.255.0', adminUp: true } } },
      LAP1: { defaultGateway: '10.1.20.1', interfaces: { Eth0: { ipAddress: '10.1.20.10', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { defaultGateway: '10.1.30.1', interfaces: { Eth0: { ipAddress: '10.1.30.100', subnetMask: '255.255.255.0', adminUp: true } } },
      L3SW1: {
        ipRouting: false,
        vlans: [{ id: 10, name: 'USER' }, { id: 20, name: 'DEV' }, { id: 30, name: 'SRV' }],
        interfaces: {
          'Gi0/1': { switchportMode: 'access', accessVlan: 10 },
          'Gi0/2': { switchportMode: 'access', accessVlan: 20 },
          'Gi0/3': { switchportMode: 'access', accessVlan: 30 },
        },
      },
    },
    checks: [
      { id: 'c1', type: 'ip_matches', label: 'Vlan10 SVI is 10.1.10.1/24', device: 'L3SW1', interface: 'Vlan10', ip: '10.1.10.1', mask: '255.255.255.0' },
      { id: 'c2', type: 'ip_matches', label: 'Vlan30 SVI is 10.1.30.1/24', device: 'L3SW1', interface: 'Vlan30', ip: '10.1.30.1', mask: '255.255.255.0' },
      { id: 'c3', type: 'must_reach', label: 'PC1 reaches SRV1 across L3SW1 SVIs', fromDevice: 'PC1', toTarget: 'SRV1' },
      { id: 'c4', type: 'must_reach', label: 'Laptop1 reaches SRV1 across L3SW1 SVIs', fromDevice: 'LAP1', toTarget: 'SRV1' },
    ],
  },
  [{ op: 'cli', dev: 'L3SW1', cmds: ['en', 'conf t', 'ip routing', 'int vlan 10', 'ip add 10.1.10.1 255.255.255.0', 'no sh', 'int vlan 20', 'ip add 10.1.20.1 255.255.255.0', 'no sh', 'int vlan 30', 'ip add 10.1.30.1 255.255.255.0', 'no sh', 'end'] }]
);

pushLab(
  {
    slug: 'trunk-native-vlan-alignment',
    module: 8,
    difficulty: 'Intermediate',
    estimatedMinutes: 6,
    title: 'Align 802.1Q Trunk Native VLAN 99',
    summary: 'Standardize the trunk native VLAN across SW1 and SW2 to dedicated unused VLAN 99.',
    objective: 'Set `switchport trunk native vlan 99` on SW1:Fa0/24 and SW2:Fa0/24 while carrying VLAN 10 traffic cleanly.',
    steps: [
      'Create VLAN 99 (NATIVE) on both switches.',
      'Configure `switchport trunk native vlan 99` on both ends of the Fa0/24 trunk.',
    ],
    hints: ['Both switches already allow VLAN 10; set matching `switchport trunk native vlan 99`.', 'Run `show running-config` on Fa0/24 to verify.'],
    walkthrough: ['SW1 & SW2: `vlan 99` -> `name NATIVE` -> `int fa0/24` -> `switchport trunk native vlan 99`'],
    commandChips: [CHIPS.trunk, CHIPS.vlan],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 145, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 355, y: 185 },
        { id: 'SW2', name: 'SW2', type: 'l2switch', x: 565, y: 185 },
        { id: 'PC2', name: 'PC2', type: 'pc', x: 765, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['SW1', 'Fa0/24'], to: ['SW2', 'Fa0/24'] },
        { from: ['SW2', 'Fa0/1'], to: ['PC2', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '10.10.1.10', subnetMask: '255.255.255.0', adminUp: true } } },
      PC2: { interfaces: { Eth0: { ipAddress: '10.10.1.20', subnetMask: '255.255.255.0', adminUp: true } } },
      SW1: { vlans: [{ id: 10, name: 'DATA' }], interfaces: { 'Fa0/1': { switchportMode: 'access', accessVlan: 10 }, 'Fa0/24': { switchportMode: 'trunk', trunkAllowedVlans: [10, 99], nativeVlan: 1 } } },
      SW2: { vlans: [{ id: 10, name: 'DATA' }], interfaces: { 'Fa0/1': { switchportMode: 'access', accessVlan: 10 }, 'Fa0/24': { switchportMode: 'trunk', trunkAllowedVlans: [10, 99], nativeVlan: 88 } } },
    },
    checks: [
      { id: 'c1', type: 'native_vlan', label: 'SW1 Fa0/24 native VLAN is 99', device: 'SW1', interface: 'Fa0/24', vlanId: 99 },
      { id: 'c2', type: 'native_vlan', label: 'SW2 Fa0/24 native VLAN is 99', device: 'SW2', interface: 'Fa0/24', vlanId: 99 },
      { id: 'c3', type: 'must_reach', label: 'PC1 reaches PC2 across aligned trunk', fromDevice: 'PC1', toTarget: 'PC2' },
    ],
  },
  [
    { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'vlan 99', 'name NATIVE', 'int fa0/24', 'switchport trunk native vlan 99', 'end'] },
    { op: 'cli', dev: 'SW2', cmds: ['en', 'conf t', 'vlan 99', 'name NATIVE', 'int fa0/24', 'switchport trunk native vlan 99', 'end'] },
  ]
);

// M9 (61..68): Spanning Tree (STP) & Redundancy
importLegacy('26-redundant-switch-links.json', 9, {}, [
  { op: 'connect', from: ['SW1', 'Fa0/2'], to: ['SW2', 'Fa0/2'] },
]);
importLegacy('27-root-bridge-inspection.json', 9, {}, [
  { op: 'cli', dev: 'SW2', cmds: ['en', 'conf t', 'spanning-tree vlan 1 priority 4096', 'end'] },
]);
importLegacy('28-loop-prevention-and-port-states.json', 9, {}, [
  { op: 'adminUp', dev: 'SW2', iface: 'Fa0/2', up: true },
]);
importLegacy('29-portfast-on-edge-ports.json', 9, {}, [
  { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'int fa0/1', 'spanning-tree portfast', 'int fa0/2', 'spanning-tree portfast', 'end'] },
]);
importLegacy('30-etherchannel-lacp-basics.json', 9, {}, [
  { op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'int fa0/3', 'channel-group 1 mode active', 'int fa0/4', 'channel-group 1 mode active', 'end'] },
  { op: 'cli', dev: 'SW2', cmds: ['en', 'conf t', 'int fa0/3', 'channel-group 1 mode active', 'int fa0/4', 'channel-group 1 mode active', 'end'] },
]);

pushLab(
  {
    slug: 'stp-elect-l3-core-root-bridge',
    module: 9,
    difficulty: 'Intermediate',
    estimatedMinutes: 6,
    title: 'Elect Core L3 Switch as STP Root Bridge',
    summary: 'Lower L3SW1 bridge priority to 4096 so core switch becomes STP Root Bridge over access switches.',
    objective: 'Make L3SW1 the Spanning Tree Root Bridge and verify end-to-end host reachability.',
    steps: [
      'Run `show spanning-tree` on SW1 and L3SW1 to inspect the current Root Bridge.',
      'Set `spanning-tree vlan 1 priority 4096` on L3SW1.',
    ],
    hints: ['Access switches have priority 32768 by default.', 'Lowest numeric bridge priority wins Root election.'],
    walkthrough: ['L3SW1: `spanning-tree vlan 1 priority 4096`'],
    commandChips: [CHIPS.showIpInt],
    topology: {
      devices: [
        { id: 'SW1', name: 'Access-SW1', type: 'l2switch', x: 220, y: 245 },
        { id: 'L3SW1', name: 'Core-L3SW', type: 'l3switch', x: 450, y: 115 },
        { id: 'SW2', name: 'Access-SW2', type: 'l2switch', x: 680, y: 245 },
      ],
      links: [
        { from: ['SW1', 'Fa0/24'], to: ['L3SW1', 'Gi0/24'] },
        { from: ['SW2', 'Fa0/24'], to: ['L3SW1', 'Gi0/4'] },
        { from: ['SW1', 'Fa0/2'], to: ['SW2', 'Fa0/2'] },
      ],
    },
    initialConfig: {
      SW1: { stpPriority: 8192 },
      SW2: { stpPriority: 16384 },
      L3SW1: { stpPriority: 32768 },
    },
    checks: [{ id: 'c1', type: 'stp_root', label: 'Core-L3SW is STP Root Bridge', device: 'L3SW1' }],
  },
  [{ op: 'cli', dev: 'L3SW1', cmds: ['en', 'conf t', 'spanning-tree vlan 1 priority 4096', 'end'] }]
);

pushLab(
  {
    slug: 'stp-failover-alternate-link-verify',
    module: 9,
    difficulty: 'Intermediate',
    estimatedMinutes: 6,
    title: 'Restore Redundant Backup Link for STP Failover',
    summary: 'Primary uplink SW1:Fa0/24 went down; bring up the redundant SW1:Fa0/3 <-> SW2:Fa0/3 link so hosts converge.',
    objective: 'Connect/enable the backup inter-switch path on Fa0/3 and confirm PC1 reaches PC2.',
    steps: [
      'Inspect SW1:Fa0/3 LED — it is administratively down.',
      'Enable SW1:Fa0/3 (`no shutdown`) so STP reconverges traffic across the redundant link.',
    ],
    hints: ['Check `show ip interface brief` on SW1.', 'Redundant L2 topologies automatically restore connectivity when alternate ports come up.'],
    walkthrough: ['SW1: `int fa0/3` -> `no shutdown`'],
    commandChips: [CHIPS.noShut, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 145, y: 185 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 355, y: 185 },
        { id: 'SW2', name: 'SW2', type: 'l2switch', x: 565, y: 185 },
        { id: 'PC2', name: 'PC2', type: 'pc', x: 765, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['SW1', 'Fa0/24'], to: ['SW2', 'Fa0/24'] },
        { from: ['SW1', 'Fa0/3'], to: ['SW2', 'Fa0/3'] },
        { from: ['SW2', 'Fa0/1'], to: ['PC2', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '10.9.9.10', subnetMask: '255.255.255.0', adminUp: true } } },
      PC2: { interfaces: { Eth0: { ipAddress: '10.9.9.20', subnetMask: '255.255.255.0', adminUp: true } } },
      SW1: { interfaces: { 'Fa0/24': { adminUp: false }, 'Fa0/3': { adminUp: false } } },
    },
    checks: [
      { id: 'c1', type: 'interface_up', label: 'SW1 Fa0/3 backup link is up/up', device: 'SW1', interface: 'Fa0/3' },
      { id: 'c2', type: 'must_reach', label: 'PC1 reaches PC2 across converged STP path', fromDevice: 'PC1', toTarget: 'PC2' },
    ],
  },
  [{ op: 'adminUp', dev: 'SW1', iface: 'Fa0/3', up: true }]
);

pushLab(
  {
    slug: 'campus-stp-root-portfast-lacp-combined',
    module: 9,
    difficulty: 'Advanced',
    estimatedMinutes: 8,
    title: 'Full Campus STP: Root + PortFast + LACP Bundle',
    summary: 'Harden switch Layer 2 redundancy: set SW1 Root, PortFast on PC1/Laptop1 access ports, and bundle Fa0/3-4 via LACP.',
    objective: 'Make SW1 Root (priority 4096), enable PortFast on SW1 Fa0/1 & Fa0/2, and activate Port-channel 1 on SW1 & SW2.',
    steps: [
      'Set `spanning-tree vlan 1 priority 4096` on SW1 and PortFast on Fa0/1 & Fa0/2.',
      'Configure `channel-group 1 mode active` on Fa0/3 and Fa0/4 on both SW1 and SW2.',
    ],
    hints: ['PortFast belongs strictly on edge host ports, not inter-switch trunks.', 'Verify with `show etherchannel summary` and `show spanning-tree`.'],
    walkthrough: [
      'SW1: `spanning-tree vlan 1 priority 4096` -> `int fa0/1-2` `portfast` -> `int fa0/3-4` `channel-group 1 mode active`',
      'SW2: `int fa0/3-4` `channel-group 1 mode active`',
    ],
    commandChips: [CHIPS.showIpInt],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 150, y: 105 },
        { id: 'LAP1', name: 'Laptop1', type: 'laptop', x: 150, y: 265 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 420, y: 185 },
        { id: 'SW2', name: 'SW2', type: 'l2switch', x: 640, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 810, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['LAP1', 'Eth0'], to: ['SW1', 'Fa0/2'] },
        { from: ['SW1', 'Fa0/3'], to: ['SW2', 'Fa0/3'] },
        { from: ['SW1', 'Fa0/4'], to: ['SW2', 'Fa0/4'] },
        { from: ['SW2', 'Fa0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '10.99.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
      LAP1: { interfaces: { Eth0: { ipAddress: '10.99.0.11', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { interfaces: { Eth0: { ipAddress: '10.99.0.100', subnetMask: '255.255.255.0', adminUp: true } } },
      SW1: { stpPriority: 32768 },
      SW2: { stpPriority: 16384 },
    },
    checks: [
      { id: 'c1', type: 'stp_root', label: 'SW1 elected STP Root Bridge', device: 'SW1' },
      { id: 'c2', type: 'portfast_enabled', label: 'PortFast enabled on SW1 Fa0/1', device: 'SW1', interface: 'Fa0/1' },
      { id: 'c3', type: 'port_channel_up', label: 'SW1 Port-channel 1 up (2 members)', device: 'SW1', groupId: 1, minMembers: 2 },
      { id: 'c4', type: 'must_reach', label: 'PC1 reaches SRV1 over LACP bundle', fromDevice: 'PC1', toTarget: 'SRV1' },
    ],
  },
  [{ op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'spanning-tree vlan 1 priority 4096', 'int fa0/1', 'spanning-tree portfast', 'int fa0/2', 'spanning-tree portfast', 'int fa0/3', 'channel-group 1 mode active', 'int fa0/4', 'channel-group 1 mode active', 'end'] }, { op: 'cli', dev: 'SW2', cmds: ['en', 'conf t', 'int fa0/3', 'channel-group 1 mode active', 'int fa0/4', 'channel-group 1 mode active', 'end'] }]
);

// M10 (69..77): Static Routing & Default Gateways
importLegacy('31-single-static-route.json', 10, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'ip route 192.168.2.0 255.255.255.0 10.0.12.2', 'end'] },
]);
importLegacy('32-bidirectional-return-path.json', 10, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'ip route 192.168.2.0 255.255.255.0 10.0.12.2', 'end'] },
  { op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'ip route 192.168.1.0 255.255.255.0 10.0.12.1', 'end'] },
]);
importLegacy('33-multi-hop-static-routing.json', 10, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'ip route 10.3.0.0 255.255.255.0 10.0.12.2', 'end'] },
  { op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'ip route 10.3.0.0 255.255.255.0 10.0.23.2', 'ip route 10.1.0.0 255.255.255.0 10.0.12.1', 'end'] },
  { op: 'cli', dev: 'R3', cmds: ['en', 'conf t', 'ip route 10.1.0.0 255.255.255.0 10.0.23.1', 'end'] },
]);
importLegacy('34-default-route.json', 10, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'ip route 0.0.0.0 0.0.0.0 10.0.12.2', 'end'] },
]);
importLegacy('35-missing-route-fix.json', 10, {}, [
  { op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'ip route 10.10.0.0 255.255.255.0 10.0.12.1', 'end'] },
]);

function pushTwoRouterStaticFix({ slug, title, r1Lan, r2Lan, badR2Route, fixCmds }) {
  pushLab(
    {
      slug,
      module: 10,
      difficulty: 'Intermediate',
      estimatedMinutes: 6,
      title,
      summary: `Repair broken static routing between ${r1Lan}.0/24 and ${r2Lan}.0/24 across R1 and R2.`,
      objective: `Verify forward & return routes between PC1 (${r1Lan}.10) and SRV1 (${r2Lan}.100).`,
      steps: [
        'Inspect `show ip route` on R1 and R2 and trace via Live Simulation.',
        'Replace any wrong next-hop/mask static routes cleanly so bidirectional ping passes.',
      ],
      hints: ['A wrong next-hop IP or missing default route drops return packets.', 'You can use Routing tab -> Add/Delete Static Route or `ip route`.'],
      walkthrough: fixCmds.map((f) => `${f.dev}: \`${f.cmds.slice(2, -1).join('` -> `')}\``),
      commandChips: [CHIPS.route, CHIPS.ping],
      topology: {
        devices: [
          { id: 'PC1', name: 'PC1', type: 'pc', x: 135, y: 185 },
          { id: 'R1', name: 'R1', type: 'router', x: 350, y: 185 },
          { id: 'R2', name: 'R2', type: 'router', x: 560, y: 185 },
          { id: 'SRV1', name: 'SRV1', type: 'server', x: 765, y: 185 },
        ],
        links: [
          { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
          { from: ['R1', 'Gi0/1'], to: ['R2', 'Gi0/0'] },
          { from: ['R2', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
        ],
      },
      initialConfig: {
        PC1: { defaultGateway: `${r1Lan}.1`, interfaces: { Eth0: { ipAddress: `${r1Lan}.10`, subnetMask: '255.255.255.0', adminUp: true } } },
        SRV1: { defaultGateway: `${r2Lan}.1`, interfaces: { Eth0: { ipAddress: `${r2Lan}.100`, subnetMask: '255.255.255.0', adminUp: true } } },
        R1: {
          interfaces: { 'Gi0/0': { ipAddress: `${r1Lan}.1`, subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.12.1', subnetMask: '255.255.255.252', adminUp: true } },
          staticRoutes: [{ prefix: `${r2Lan}.0`, mask: '255.255.255.0', nextHop: '10.0.12.2' }],
        },
        R2: {
          interfaces: { 'Gi0/0': { ipAddress: '10.0.12.2', subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: `${r2Lan}.1`, subnetMask: '255.255.255.0', adminUp: true } },
          staticRoutes: badR2Route ? [badR2Route] : [],
        },
      },
      checks: [
        { id: 'c1', type: 'route_exists', label: `R2 has return route to ${r1Lan}.0/24 or 0.0.0.0/0`, device: 'R2', prefix: badR2Route === null ? '0.0.0.0' : `${r1Lan}.0`, mask: badR2Route === null ? '0.0.0.0' : '255.255.255.0' },
        { id: 'c2', type: 'must_reach', label: 'PC1 reaches SRV1 end-to-end', fromDevice: 'PC1', toTarget: 'SRV1' },
      ],
    },
    fixCmds.map((f) => ({ op: 'cli', dev: f.dev, cmds: f.cmds }))
  );
}

pushTwoRouterStaticFix({
  slug: 'wrong-next-hop-static-repair',
  title: 'Fix Wrong Next-Hop Static Route',
  r1Lan: '172.20.1',
  r2Lan: '172.20.2',
  badR2Route: { prefix: '172.20.1.0', mask: '255.255.255.0', nextHop: '10.0.12.99' },
  fixCmds: [{ dev: 'R2', cmds: ['en', 'conf t', 'no ip route 172.20.1.0 255.255.255.0', 'ip route 172.20.1.0 255.255.255.0 10.0.12.1', 'end'] }],
});

pushTwoRouterStaticFix({
  slug: 'branch-default-gateway-to-hq',
  title: 'Branch Default Route Return Symmetry',
  r1Lan: '10.60.1',
  r2Lan: '10.60.2',
  badR2Route: null,
  fixCmds: [{ dev: 'R2', cmds: ['en', 'conf t', 'ip route 0.0.0.0 0.0.0.0 10.0.12.1', 'end'] }],
});

// Dual-branch hub + 4-hop static chain (76, 77)
pushLab(
  {
    slug: 'dual-branch-hub-static-routing',
    module: 10,
    difficulty: 'Intermediate',
    estimatedMinutes: 7,
    title: 'Dual-Branch Hub-and-Spoke Static Routing',
    summary: 'Route Branch A (10.11.0.0/24) to Branch B (10.22.0.0/24) through Central Hub Router HUB_R1.',
    objective: 'Add return static routes on BR_A and BR_B pointing through HUB_R1 so PC1 reaches PC2.',
    steps: [
      'HUB_R1 already knows both branch LANs; configure BR_A and BR_B default or specific branch routes via HUB_R1.',
      'Verify PC1 -> PC2 reachability.',
    ],
    hints: ['BR_A next-hop is HUB_R1 (10.0.10.2).', 'BR_B next-hop is HUB_R1 (10.0.20.2).'],
    walkthrough: [
      'BR_A: `ip route 0.0.0.0 0.0.0.0 10.0.10.2`',
      'BR_B: `ip route 0.0.0.0 0.0.0.0 10.0.20.2`',
    ],
    commandChips: [CHIPS.route, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'BR_A-PC', type: 'pc', x: 115, y: 185 },
        { id: 'BR_A', name: 'BR_A', type: 'router', x: 280, y: 185 },
        { id: 'HUB', name: 'HUB_R1', type: 'router', x: 455, y: 115 },
        { id: 'BR_B', name: 'BR_B', type: 'router', x: 630, y: 185 },
        { id: 'PC2', name: 'BR_B-PC', type: 'pc', x: 785, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['BR_A', 'Gi0/0'] },
        { from: ['BR_A', 'Gi0/1'], to: ['HUB', 'Gi0/0'] },
        { from: ['HUB', 'Gi0/1'], to: ['BR_B', 'Gi0/1'] },
        { from: ['BR_B', 'Gi0/0'], to: ['PC2', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { defaultGateway: '10.11.0.1', interfaces: { Eth0: { ipAddress: '10.11.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
      PC2: { defaultGateway: '10.22.0.1', interfaces: { Eth0: { ipAddress: '10.22.0.20', subnetMask: '255.255.255.0', adminUp: true } } },
      BR_A: { interfaces: { 'Gi0/0': { ipAddress: '10.11.0.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.10.1', subnetMask: '255.255.255.252', adminUp: true } } },
      HUB: {
        interfaces: { 'Gi0/0': { ipAddress: '10.0.10.2', subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.20.2', subnetMask: '255.255.255.252', adminUp: true } },
        staticRoutes: [{ prefix: '10.11.0.0', mask: '255.255.255.0', nextHop: '10.0.10.1' }, { prefix: '10.22.0.0', mask: '255.255.255.0', nextHop: '10.0.20.1' }],
      },
      BR_B: { interfaces: { 'Gi0/0': { ipAddress: '10.22.0.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.20.1', subnetMask: '255.255.255.252', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'must_reach', label: 'BR_A-PC reaches BR_B-PC through HUB_R1', fromDevice: 'PC1', toTarget: 'PC2' },
    ],
  },
  [
    { op: 'cli', dev: 'BR_A', cmds: ['en', 'conf t', 'ip route 0.0.0.0 0.0.0.0 10.0.10.2', 'end'] },
    { op: 'cli', dev: 'BR_B', cmds: ['en', 'conf t', 'ip route 0.0.0.0 0.0.0.0 10.0.20.2', 'end'] },
  ]
);

pushLab(
  {
    slug: 'enterprise-summary-static-route',
    module: 10,
    difficulty: 'Intermediate',
    estimatedMinutes: 6,
    title: 'Static Summary Route at ISP Edge',
    summary: 'Add a summarized static route (`172.16.0.0/16`) on Edge_R2 back toward Core_R1 covering both 172.16.1.0/24 and 172.16.2.0/24.',
    objective: 'Install `ip route 172.16.0.0 255.255.0.0 10.0.12.1` on R2 so PC1 and Laptop1 reach SRV1.',
    steps: ['Configure the /16 summary route on R2.', 'Verify both PC1 and Laptop1 reach SRV1.'],
    hints: ['One /16 route covers 172.16.0.0–172.16.255.255 cleanly.', 'Check `show ip route` on R2.'],
    walkthrough: ['R2: `ip route 172.16.0.0 255.255.0.0 10.0.12.1`'],
    commandChips: [CHIPS.route, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 150, y: 105 },
        { id: 'LAP1', name: 'Laptop1', type: 'laptop', x: 150, y: 265 },
        { id: 'R1', name: 'Core_R1', type: 'router', x: 420, y: 185 },
        { id: 'R2', name: 'Edge_R2', type: 'router', x: 630, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 805, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
        { from: ['LAP1', 'Eth0'], to: ['R1', 'Gi0/2'] },
        { from: ['R1', 'Gi0/1'], to: ['R2', 'Gi0/0'] },
        { from: ['R2', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { defaultGateway: '172.16.1.1', interfaces: { Eth0: { ipAddress: '172.16.1.10', subnetMask: '255.255.255.0', adminUp: true } } },
      LAP1: { defaultGateway: '172.16.2.1', interfaces: { Eth0: { ipAddress: '172.16.2.20', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { defaultGateway: '198.51.100.1', interfaces: { Eth0: { ipAddress: '198.51.100.10', subnetMask: '255.255.255.0', adminUp: true } } },
      R1: {
        interfaces: { 'Gi0/0': { ipAddress: '172.16.1.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/2': { ipAddress: '172.16.2.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.12.1', subnetMask: '255.255.255.252', adminUp: true } },
        staticRoutes: [{ prefix: '0.0.0.0', mask: '0.0.0.0', nextHop: '10.0.12.2' }],
      },
      R2: {
        interfaces: { 'Gi0/0': { ipAddress: '10.0.12.2', subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: '198.51.100.1', subnetMask: '255.255.255.0', adminUp: true } },
      },
    },
    checks: [
      { id: 'c1', type: 'route_exists', label: 'Edge_R2 has summary route 172.16.0.0/16', device: 'R2', prefix: '172.16.0.0', mask: '255.255.0.0', protocol: 'S' },
      { id: 'c2', type: 'must_reach', label: 'PC1 reaches SRV1', fromDevice: 'PC1', toTarget: 'SRV1' },
      { id: 'c3', type: 'must_reach', label: 'Laptop1 reaches SRV1', fromDevice: 'LAP1', toTarget: 'SRV1' },
    ],
  },
  [{ op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'ip route 172.16.0.0 255.255.0.0 10.0.12.1', 'end'] }]
);

// M11 (78..86): Dynamic Routing — Single-Area OSPF
importLegacy('36-single-area-ospf-setup.json', 11, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'router ospf 1', 'network 172.16.1.0 0.0.0.255 area 0', 'network 10.0.12.0 0.0.0.3 area 0', 'end'] },
  { op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'router ospf 1', 'network 10.0.12.0 0.0.0.3 area 0', 'network 10.0.23.0 0.0.0.3 area 0', 'end'] },
  { op: 'cli', dev: 'R3', cmds: ['en', 'conf t', 'router ospf 1', 'network 10.0.23.0 0.0.0.3 area 0', 'network 172.16.3.0 0.0.0.255 area 0', 'end'] },
]);
importLegacy('37-ospf-neighbor-adjacencies.json', 11, {}, [
  { op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'router ospf 1', 'router-id 2.2.2.2', 'network 10.0.12.0 0.0.0.3 area 0', 'network 10.0.23.0 0.0.0.3 area 0', 'end'] },
]);
importLegacy('38-ospf-passive-interfaces.json', 11, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'router ospf 1', 'passive-interface Gi0/0', 'end'] },
  { op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'router ospf 1', 'passive-interface Gi0/0', 'end'] },
]);
importLegacy('39-ospf-route-verification.json', 11, {}, [
  { op: 'cli', dev: 'R3', cmds: ['en', 'conf t', 'router ospf 1', 'network 10.0.23.0 0.0.0.3 area 0', 'network 172.16.30.0 0.0.0.255 area 0', 'end'] },
]);
importLegacy('40-mismatched-ospf-area-fix.json', 11, {}, [
  { op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'router ospf 1', 'no network 10.0.12.0 0.0.0.3 area 1', 'network 10.0.12.0 0.0.0.3 area 0', 'end'] },
]);

// 4 more Single-Area OSPF labs (83..86)
pushLab(
  {
    slug: 'ospf-slash30-mask-mismatch-fix',
    module: 11,
    difficulty: 'Intermediate',
    estimatedMinutes: 6,
    title: 'Fix OSPF Link Mask Mismatch (/30 vs /24)',
    summary: 'R1 and R2 fail to form OSPF adjacency because R2 Gi0/0 has a /24 subnet mask instead of /30.',
    objective: 'Fix R2:Gi0/0 subnet mask to 255.255.255.252 so FULL neighbor forms and PC1 reaches SRV1.',
    steps: [
      'Inspect `show ip interface brief` / `show interfaces` on R1 & R2 Gi0/0.',
      'Reconfigure R2:Gi0/0 to `10.0.12.2 255.255.255.252`.',
    ],
    hints: ['OSPF drops Hellos when peer interfaces disagree on subnet mask.', 'Verify with `show ip ospf neighbor`.'],
    walkthrough: ['R2: `int g0/0` -> `ip add 10.0.12.2 255.255.255.252`'],
    commandChips: [CHIPS.ospf, CHIPS.showIpInt],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 135, y: 185 },
        { id: 'R1', name: 'R1', type: 'router', x: 350, y: 185 },
        { id: 'R2', name: 'R2', type: 'router', x: 560, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 765, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
        { from: ['R1', 'Gi0/1'], to: ['R2', 'Gi0/0'] },
        { from: ['R2', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { defaultGateway: '192.168.10.1', interfaces: { Eth0: { ipAddress: '192.168.10.10', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { defaultGateway: '192.168.20.1', interfaces: { Eth0: { ipAddress: '192.168.20.100', subnetMask: '255.255.255.0', adminUp: true } } },
      R1: { interfaces: { 'Gi0/0': { ipAddress: '192.168.10.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.12.1', subnetMask: '255.255.255.252', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '192.168.10.0', wildcard: '0.0.0.255', area: 0 }, { network: '10.0.12.0', wildcard: '0.0.0.3', area: 0 }], passiveInterfaces: ['Gi0/0'] } },
      R2: { interfaces: { 'Gi0/0': { ipAddress: '10.0.12.2', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '192.168.20.1', subnetMask: '255.255.255.0', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '192.168.20.0', wildcard: '0.0.0.255', area: 0 }, { network: '10.0.12.0', wildcard: '0.0.0.3', area: 0 }], passiveInterfaces: ['Gi0/1'] } },
    },
    checks: [
      { id: 'c1', type: 'ospf_neighbor', label: 'R1 forms FULL OSPF neighbor with R2', device: 'R1', neighborDevice: 'R2' },
      { id: 'c2', type: 'must_reach', label: 'PC1 reaches SRV1 via OSPF', fromDevice: 'PC1', toTarget: 'SRV1' },
    ],
  },
  [{ op: 'ip', dev: 'R2', iface: 'Gi0/0', ip: '10.0.12.2', mask: '255.255.255.252', up: true }]
);

pushLab(
  {
    slug: 'ospf-advertise-loopback0-identity',
    module: 11,
    difficulty: 'Intermediate',
    estimatedMinutes: 6,
    title: 'Advertise Loopback0 in OSPF Area 0',
    summary: 'Advertise R2 Loopback0 (`2.2.2.2/32`) into OSPF so R1 learns a /32 `O` host route.',
    objective: 'Configure R2 OSPF network `2.2.2.2 0.0.0.0 area 0` so R1 reaches 2.2.2.2.',
    steps: [
      'Open R2 Routing tab (or CLI `router ospf 1`).',
      'Advertise `2.2.2.2` with wildcard `0.0.0.0` in Area `0`.',
    ],
    hints: ['Wildcard `0.0.0.0` matches an exact single /32 Loopback IP.', 'Check `show ip route` on R1.'],
    walkthrough: ['R2: `router ospf 1` -> `network 2.2.2.2 0.0.0.0 area 0`'],
    commandChips: [CHIPS.ospf, CHIPS.ping],
    topology: {
      devices: [
        { id: 'R1', name: 'R1', type: 'router', x: 280, y: 185 },
        { id: 'R2', name: 'R2', type: 'router', x: 620, y: 185 },
      ],
      links: [{ from: ['R1', 'Gi0/0'], to: ['R2', 'Gi0/0'] }],
    },
    initialConfig: {
      R1: { interfaces: { 'Gi0/0': { ipAddress: '10.0.12.1', subnetMask: '255.255.255.252', adminUp: true } }, ospf: { processId: 1, routerId: '1.1.1.1', networks: [{ network: '10.0.12.0', wildcard: '0.0.0.3', area: 0 }], passiveInterfaces: [] } },
      R2: { interfaces: { 'Gi0/0': { ipAddress: '10.0.12.2', subnetMask: '255.255.255.252', adminUp: true }, Loopback0: { ipAddress: '2.2.2.2', subnetMask: '255.255.255.255', adminUp: true } }, ospf: { processId: 1, routerId: '2.2.2.2', networks: [{ network: '10.0.12.0', wildcard: '0.0.0.3', area: 0 }], passiveInterfaces: [] } },
    },
    checks: [
      { id: 'c1', type: 'route_exists', label: 'R1 learns OSPF route to 2.2.2.2/32', device: 'R1', prefix: '2.2.2.2', mask: '255.255.255.255', protocol: 'O' },
      { id: 'c2', type: 'must_reach', label: 'R1 pings R2 Loopback 2.2.2.2', fromDevice: 'R1', toTarget: '2.2.2.2' },
    ],
  },
  [{ op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'router ospf 1', 'network 2.2.2.2 0.0.0.0 area 0', 'end'] }]
);

pushLab(
  {
    slug: 'l3-switch-svi-core-in-ospf',
    module: 11,
    difficulty: 'Intermediate',
    estimatedMinutes: 7,
    title: 'Multilayer Switch Core in OSPF Area 0',
    summary: 'Join Layer 3 Switch L3SW1 to Edge Router R1 in OSPF Area 0 using its routed uplink Gi0/24.',
    objective: 'Enable `ip routing` on L3SW1 and advertise 10.10.10.0/24 and 10.0.10.0/30 into Area 0.',
    steps: [
      'Ensure `ip routing` is enabled on L3SW1.',
      'Add `network 10.10.10.0 0.0.0.255 area 0` and `network 10.0.10.0 0.0.0.3 area 0` under `router ospf 1`.',
    ],
    hints: ['Check L3SW1 Routing tab or CLI.', 'R1 is already configured in Area 0.'],
    walkthrough: ['L3SW1: `ip routing` -> `router ospf 1` -> `network 10.10.10.0 0.0.0.255 area 0` & `network 10.0.10.0 0.0.0.3 area 0`'],
    commandChips: [CHIPS.ospf, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 145, y: 185 },
        { id: 'L3SW1', name: 'L3SW1', type: 'l3switch', x: 360, y: 185 },
        { id: 'R1', name: 'R1', type: 'router', x: 575, y: 185 },
        { id: 'SRV1', name: 'SRV1', type: 'server', x: 775, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['L3SW1', 'Gi0/1'] },
        { from: ['L3SW1', 'Gi0/24'], to: ['R1', 'Gi0/0'] },
        { from: ['R1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { defaultGateway: '10.10.10.1', interfaces: { Eth0: { ipAddress: '10.10.10.10', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { defaultGateway: '10.20.20.1', interfaces: { Eth0: { ipAddress: '10.20.20.100', subnetMask: '255.255.255.0', adminUp: true } } },
      L3SW1: { ipRouting: false, vlans: [{ id: 10, name: 'STAFF' }], interfaces: { 'Gi0/1': { switchportMode: 'access', accessVlan: 10 }, Vlan10: { ipAddress: '10.10.10.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/24': { switchportMode: 'routed', ipAddress: '10.0.10.1', subnetMask: '255.255.255.252', adminUp: true } } },
      R1: { interfaces: { 'Gi0/0': { ipAddress: '10.0.10.2', subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: '10.20.20.1', subnetMask: '255.255.255.0', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '10.0.10.0', wildcard: '0.0.0.3', area: 0 }, { network: '10.20.20.0', wildcard: '0.0.0.255', area: 0 }], passiveInterfaces: ['Gi0/1'] } },
    },
    checks: [
      { id: 'c1', type: 'ospf_neighbor', label: 'L3SW1 forms OSPF neighbor with R1', device: 'L3SW1', neighborDevice: 'R1' },
      { id: 'c2', type: 'must_reach', label: 'PC1 reaches SRV1 via L3SW1 SVI + OSPF', fromDevice: 'PC1', toTarget: 'SRV1' },
    ],
  },
  [{ op: 'cli', dev: 'L3SW1', cmds: ['en', 'conf t', 'ip routing', 'router ospf 1', 'network 10.10.10.0 0.0.0.255 area 0', 'network 10.0.10.0 0.0.0.3 area 0', 'end'] }]
);

pushLab(
  {
    slug: 'ospf-missing-passive-and-new-branch',
    module: 11,
    difficulty: 'Intermediate',
    estimatedMinutes: 7,
    title: 'Add Branch LAN & Harden OSPF Passive-Interface',
    summary: 'Advertise Branch R2 LAN 172.16.40.0/24 into Area 0 and suppress Hellos toward PC2 via passive-interface.',
    objective: 'Add network `172.16.40.0 0.0.0.255 area 0` and set `passive-interface Gi0/1` on R2.',
    steps: [
      'On R2 under `router ospf 1`: add `network 172.16.40.0 0.0.0.255 area 0`.',
      'Enable `passive-interface Gi0/1` so no OSPF Hellos leak to end users.',
    ],
    hints: ['Check R2 OSPF config in Routing tab or CLI.', 'Confirm R1 learns 172.16.40.0/24.'],
    walkthrough: ['R2: `router ospf 1` -> `network 172.16.40.0 0.0.0.255 area 0` -> `passive-interface Gi0/1`'],
    commandChips: [CHIPS.ospf, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 135, y: 185 },
        { id: 'R1', name: 'R1', type: 'router', x: 350, y: 185 },
        { id: 'R2', name: 'R2', type: 'router', x: 560, y: 185 },
        { id: 'PC2', name: 'Branch-PC', type: 'laptop', x: 765, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
        { from: ['R1', 'Gi0/1'], to: ['R2', 'Gi0/0'] },
        { from: ['R2', 'Gi0/1'], to: ['PC2', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { defaultGateway: '172.16.10.1', interfaces: { Eth0: { ipAddress: '172.16.10.10', subnetMask: '255.255.255.0', adminUp: true } } },
      PC2: { defaultGateway: '172.16.40.1', interfaces: { Eth0: { ipAddress: '172.16.40.20', subnetMask: '255.255.255.0', adminUp: true } } },
      R1: { interfaces: { 'Gi0/0': { ipAddress: '172.16.10.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.12.1', subnetMask: '255.255.255.252', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '172.16.10.0', wildcard: '0.0.0.255', area: 0 }, { network: '10.0.12.0', wildcard: '0.0.0.3', area: 0 }], passiveInterfaces: ['Gi0/0'] } },
      R2: { interfaces: { 'Gi0/0': { ipAddress: '10.0.12.2', subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: '172.16.40.1', subnetMask: '255.255.255.0', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '10.0.12.0', wildcard: '0.0.0.3', area: 0 }], passiveInterfaces: [] } },
    },
    checks: [
      { id: 'c1', type: 'ospf_passive', label: 'R2 Gi0/1 set as OSPF passive-interface', device: 'R2', interface: 'Gi0/1' },
      { id: 'c2', type: 'route_exists', label: 'R1 learned 172.16.40.0/24 via OSPF', device: 'R1', prefix: '172.16.40.0', mask: '255.255.255.0', protocol: 'O' },
      { id: 'c3', type: 'must_reach', label: 'PC1 reaches Branch-PC via OSPF', fromDevice: 'PC1', toTarget: 'PC2' },
    ],
  },
  [{ op: 'cli', dev: 'R2', cmds: ['en', 'conf t', 'router ospf 1', 'network 172.16.40.0 0.0.0.255 area 0', 'passive-interface Gi0/1', 'end'] }]
);

// ============================================================================
// TIER 3 — ENTERPRISE & WAN / CCNP (M12:9, M13:8, M14:9 => Total 26, orders 87..112)
// ============================================================================

// M12 (87..95): Multi-Area OSPF & Enterprise Design
function pushMultiAreaOspf({ slug, title, areaLeft, areaRight, netLeft, netRight, linkLeft = '10.1.12', linkRight = '10.1.23', brokenAbr = false, fixWildcard = false, passiveCheck = false, includeLoopback = false }) {
  const cmdsAbr = ['en', 'conf t', 'router ospf 1'];
  if (!brokenAbr && !fixWildcard) {
    cmdsAbr.push(`network ${linkLeft}.0 0.0.0.3 area ${areaLeft}`, `network ${linkRight}.0 0.0.0.3 area ${areaRight}`);
  } else if (brokenAbr) {
    cmdsAbr.push(`no network ${linkRight}.0 0.0.0.3 area ${areaLeft}`, `network ${linkRight}.0 0.0.0.3 area ${areaRight}`);
  } else if (fixWildcard) {
    cmdsAbr.push(`network ${linkRight}.0 0.0.0.3 area ${areaRight}`);
  }
  if (includeLoopback) cmdsAbr.push('network 10.255.0.2 0.0.0.0 area 0');
  cmdsAbr.push('end');

  const abrNetworks = brokenAbr
    ? [{ network: `${linkLeft}.0`, wildcard: '0.0.0.3', area: areaLeft }, { network: `${linkRight}.0`, wildcard: '0.0.0.3', area: areaLeft }]
    : fixWildcard
      ? [{ network: `${linkLeft}.0`, wildcard: '0.0.0.3', area: areaLeft }]
      : [];

  const r1Init = {
    interfaces: { 'Gi0/0': { ipAddress: `${netLeft}.1`, subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: `${linkLeft}.1`, subnetMask: '255.255.255.252', adminUp: true } },
    ospf: { processId: 1, routerId: '1.1.1.1', networks: [{ network: `${netLeft}.0`, wildcard: '0.0.0.255', area: areaLeft }, { network: `${linkLeft}.0`, wildcard: '0.0.0.3', area: areaLeft }], passiveInterfaces: passiveCheck ? [] : ['Gi0/0'] },
  };
  const abrInit = {
    interfaces: {
      'Gi0/0': { ipAddress: `${linkLeft}.2`, subnetMask: '255.255.255.252', adminUp: true },
      'Gi0/1': { ipAddress: `${linkRight}.1`, subnetMask: '255.255.255.252', adminUp: true },
      ...(includeLoopback ? { Loopback0: { ipAddress: '10.255.0.2', subnetMask: '255.255.255.255', adminUp: true } } : {}),
    },
    ...(abrNetworks.length > 0 ? { ospf: { processId: 1, routerId: '2.2.2.2', networks: abrNetworks, passiveInterfaces: [] } } : {}),
  };
  const r3Init = {
    interfaces: { 'Gi0/0': { ipAddress: `${linkRight}.2`, subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: `${netRight}.1`, subnetMask: '255.255.255.0', adminUp: true } },
    ospf: { processId: 1, routerId: '3.3.3.3', networks: [{ network: `${linkRight}.0`, wildcard: '0.0.0.3', area: areaRight }, { network: `${netRight}.0`, wildcard: '0.0.0.255', area: areaRight }], passiveInterfaces: ['Gi0/1'] },
  };

  const solver = [{ op: 'cli', dev: 'R2', cmds: cmdsAbr }];
  if (passiveCheck) {
    solver.push({ op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'router ospf 1', 'passive-interface Gi0/0', 'end'] });
  }

  const checks = [
    { id: 'c1', type: 'ospf_neighbor', label: `ABR R2 forms FULL adjacency in Area ${areaLeft}`, device: 'R2', neighborDevice: 'R1' },
    { id: 'c2', type: 'ospf_neighbor', label: `ABR R2 forms FULL adjacency in Area ${areaRight}`, device: 'R2', neighborDevice: 'R3' },
    { id: 'c3', type: 'must_reach', label: `PC1 (${netLeft}.10) reaches SRV1 (${netRight}.100)`, fromDevice: 'PC1', toTarget: 'SRV1' },
  ];
  if (passiveCheck) checks.push({ id: 'c4', type: 'ospf_passive', label: 'R1 Gi0/0 passive-interface tuned', device: 'R1', interface: 'Gi0/0' });
  if (includeLoopback) checks.push({ id: 'c4', type: 'route_exists', label: 'R1 learned ABR Loopback 10.255.0.2/32', device: 'R1', prefix: '10.255.0.2', mask: '255.255.255.255', protocol: 'O' });

  pushLab(
    {
      slug,
      module: 12,
      difficulty: 'Advanced',
      estimatedMinutes: 8,
      title,
      summary: `Connect Area ${areaLeft} (${netLeft}.0/24) and Area ${areaRight} (${netRight}.0/24) through ABR router R2.`,
      objective: `Configure ABR R2 matching Area ${areaLeft} toward R1 and Area ${areaRight} toward R3 so inter-area routes converge.`,
      steps: [
        `Inspect R1 (Area ${areaLeft}) and R3 (Area ${areaRight}) OSPF config via Routing tab or \`show running-config\`.`,
        `Match R2 interfaces cleanly to Area ${areaLeft} and Area ${areaRight}${includeLoopback ? ' plus Loopback0 in Area 0' : ''}.`,
      ],
      hints: [
        `Both ends of a point-to-point OSPF transit link must share the exact same Area ID.`,
        `Check \`show ip ospf neighbor\` on R2 until both R1 and R3 reach FULL.`,
      ],
      walkthrough: solver.map((s) => `${s.dev}: \`${s.cmds.slice(2, -1).join('` -> `')}\``),
      commandChips: [CHIPS.ospf, CHIPS.showIpInt, CHIPS.ping],
      topology: {
        devices: [
          { id: 'PC1', name: 'PC1', type: 'pc', x: 115, y: 185 },
          { id: 'R1', name: `R1 (A${areaLeft})`, type: 'router', x: 280, y: 185 },
          { id: 'R2', name: 'R2 (ABR)', type: 'router', x: 455, y: 115 },
          { id: 'R3', name: `R3 (A${areaRight})`, type: 'router', x: 630, y: 185 },
          { id: 'SRV1', name: 'SRV1', type: 'server', x: 790, y: 185 },
        ],
        links: [
          { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
          { from: ['R1', 'Gi0/1'], to: ['R2', 'Gi0/0'] },
          { from: ['R2', 'Gi0/1'], to: ['R3', 'Gi0/0'] },
          { from: ['R3', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
        ],
      },
      initialConfig: {
        PC1: { defaultGateway: `${netLeft}.1`, interfaces: { Eth0: { ipAddress: `${netLeft}.10`, subnetMask: '255.255.255.0', adminUp: true } } },
        SRV1: { defaultGateway: `${netRight}.1`, interfaces: { Eth0: { ipAddress: `${netRight}.100`, subnetMask: '255.255.255.0', adminUp: true } } },
        R1: r1Init,
        R2: abrInit,
        R3: r3Init,
      },
      checks,
    },
    solver
  );
}

pushMultiAreaOspf({ slug: 'abr-area0-and-area10-setup', title: 'ABR Bridging Area 0 and Area 10', areaLeft: 0, areaRight: 10, netLeft: '172.16.0', netRight: '172.16.10' });
pushMultiAreaOspf({ slug: 'abr-area0-and-area20-backbone', title: 'Connect Area 20 Branch Through Backbone', areaLeft: 0, areaRight: 20, netLeft: '10.10.0', netRight: '10.20.0', linkLeft: '10.2.12', linkRight: '10.2.23' });
pushMultiAreaOspf({ slug: 'fix-abr-area-mismatch', title: 'Repair ABR Inter-Area Adjacency Mismatch', areaLeft: 0, areaRight: 10, netLeft: '192.168.1', netRight: '192.168.10', linkLeft: '10.3.12', linkRight: '10.3.23', brokenAbr: true });
pushMultiAreaOspf({ slug: 'stub-branch-passive-multiarea', title: 'Area 30 Branch Stub Passive Tuning', areaLeft: 0, areaRight: 30, netLeft: '10.30.0', netRight: '10.30.1', linkLeft: '10.4.12', linkRight: '10.4.23', passiveCheck: true });
pushMultiAreaOspf({ slug: 'ospf-abr-loopback-interarea', title: 'Propagate ABR Loopback0 Across Area 0 & 50', areaLeft: 0, areaRight: 50, netLeft: '172.17.0', netRight: '172.17.50', linkLeft: '10.5.12', linkRight: '10.5.23', includeLoopback: true });
pushMultiAreaOspf({ slug: 'ospf-abr-area-100-dc-transit', title: 'Datacenter Area 100 Inter-Area Convergence', areaLeft: 0, areaRight: 100, netLeft: '10.100.1', netRight: '10.100.2', linkLeft: '10.6.12', linkRight: '10.6.23', fixWildcard: true });
pushMultiAreaOspf({ slug: 'fix-abr-wrong-area-in-area-40', title: 'Troubleshoot Area 40 ABR Partition', areaLeft: 0, areaRight: 40, netLeft: '10.40.1', netRight: '10.40.2', linkLeft: '10.7.12', linkRight: '10.7.23', brokenAbr: true });
pushMultiAreaOspf({ slug: 'multiarea-campus-core-area5-to-area0', title: 'Campus Area 5 Uplink into Backbone Area 0', areaLeft: 5, areaRight: 0, netLeft: '192.168.5', netRight: '192.168.0', linkLeft: '10.8.12', linkRight: '10.8.23' });

// 9th lab in M12 (95): L3 Switch SVI Core + ABR
pushLab(
  {
    slug: 'core-svi-plus-multiarea-ospf-abr',
    module: 12,
    difficulty: 'Advanced',
    estimatedMinutes: 9,
    title: 'Core L3 SVI Participating in Multi-Area ABR',
    summary: 'Enable `ip routing` and join Core L3SW1 (Area 10) across ABR R1 into WAN R2 (Area 0).',
    objective: 'L3SW1 enables OSPF Area 10 toward ABR R1 and advertises VLAN 10 (10.10.1.0/24) to reach Area 0 Server.',
    steps: [
      'Enable `ip routing` on L3SW1.',
      'Join `network 10.10.1.0 0.0.0.255 area 10` and `network 10.0.10.0 0.0.0.3 area 10` on L3SW1.',
    ],
    hints: ['Check L3SW1 `Gi0/24` link to ABR R1 (`Area 10`).', 'R1 already connects `Area 10` to `Area 0`.'],
    walkthrough: ['L3SW1: `ip routing` -> `router ospf 1` -> `network 10.10.1.0 0.0.0.255 area 10` & `network 10.0.10.0 0.0.0.3 area 10`'],
    commandChips: [CHIPS.ospf, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 115, y: 185 },
        { id: 'L3SW1', name: 'Core_L3', type: 'l3switch', x: 280, y: 185 },
        { id: 'R1', name: 'ABR_R1', type: 'router', x: 455, y: 185 },
        { id: 'R2', name: 'WAN_R2', type: 'router', x: 630, y: 185 },
        { id: 'SRV1', name: 'WAN_SRV', type: 'server', x: 790, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['L3SW1', 'Gi0/1'] },
        { from: ['L3SW1', 'Gi0/24'], to: ['R1', 'Gi0/0'] },
        { from: ['R1', 'Gi0/1'], to: ['R2', 'Gi0/0'] },
        { from: ['R2', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      PC1: { defaultGateway: '10.10.1.1', interfaces: { Eth0: { ipAddress: '10.10.1.10', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { defaultGateway: '198.51.100.1', interfaces: { Eth0: { ipAddress: '198.51.100.50', subnetMask: '255.255.255.0', adminUp: true } } },
      L3SW1: { ipRouting: false, vlans: [{ id: 10, name: 'ACCESS' }], interfaces: { 'Gi0/1': { switchportMode: 'access', accessVlan: 10 }, Vlan10: { ipAddress: '10.10.1.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/24': { switchportMode: 'routed', ipAddress: '10.0.10.1', subnetMask: '255.255.255.252', adminUp: true } } },
      R1: { interfaces: { 'Gi0/0': { ipAddress: '10.0.10.2', subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.20.1', subnetMask: '255.255.255.252', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '10.0.10.0', wildcard: '0.0.0.3', area: 10 }, { network: '10.0.20.0', wildcard: '0.0.0.3', area: 0 }], passiveInterfaces: [] } },
      R2: { interfaces: { 'Gi0/0': { ipAddress: '10.0.20.2', subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: '198.51.100.1', subnetMask: '255.255.255.0', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '10.0.20.0', wildcard: '0.0.0.3', area: 0 }, { network: '198.51.100.0', wildcard: '0.0.0.255', area: 0 }], passiveInterfaces: ['Gi0/1'] } },
    },
    checks: [
      { id: 'c1', type: 'ospf_neighbor', label: 'Core_L3 forms FULL adjacency in Area 10', device: 'L3SW1', neighborDevice: 'R1' },
      { id: 'c2', type: 'must_reach', label: 'PC1 reaches WAN_SRV across Area 10 -> Area 0', fromDevice: 'PC1', toTarget: 'SRV1' },
    ],
  },
  [{ op: 'cli', dev: 'L3SW1', cmds: ['en', 'conf t', 'ip routing', 'router ospf 1', 'network 10.10.1.0 0.0.0.255 area 10', 'network 10.0.10.0 0.0.0.3 area 10', 'end'] }]
);

// M13 (96..103): Redundant Gateways & Core Transit (8 labs)
for (const [idx, v] of [
  { slug: 'active-standby-core-gateway-failover', title: 'Standby Gateway Router Bring-Up', subnet: '10.110.1', dstNet: '10.210.1', mode: 'shutStandby' },
  { slug: 'l3-core-redistribution-static-to-ospf', title: 'Core Static Return for OSPF Stub Branch', subnet: '10.112.1', dstNet: '10.212.1', mode: 'missingReturn' },
  { slug: 'dual-core-asymmetric-transit-fix', title: 'Repair Asymmetric Core Return Transit', subnet: '10.114.1', dstNet: '10.214.1', mode: 'missingReturn' },
  { slug: 'svi-core-to-wan-gateway-transit', title: 'Multilayer SVI Core WAN Gateway Transit', subnet: '10.116.1', dstNet: '10.216.1', mode: 'shutStandby' },
  { slug: 'redundant-wan-circuit-switchover', title: 'WAN Primary Down -> Bring Standby Online', subnet: '10.118.1', dstNet: '10.218.1', mode: 'shutStandby' },
  { slug: 'enterprise-hub-return-route-fix', title: 'Enterprise Hub-Core Return Route Alignment', subnet: '10.120.1', dstNet: '10.220.1', mode: 'missingReturn' },
  { slug: 'core-dist-access-l3-bringup', title: 'Core-to-Edge Layer 3 Redundant Link', subnet: '10.122.1', dstNet: '10.222.1', mode: 'shutStandby' },
  { slug: 'multi-vlan-core-failover-audit', title: 'Campus Redundant Gateway Final Verification', subnet: '10.124.1', dstNet: '10.224.1', mode: 'missingReturn' },
].entries()) {
  const isShut = v.mode === 'shutStandby';
  const r2Ip = `10.0.${50 + idx}.2`;
  const r1Ip = `10.0.${50 + idx}.1`;
  pushLab(
    {
      slug: v.slug,
      module: 13,
      difficulty: 'Advanced',
      estimatedMinutes: 7,
      title: v.title,
      summary: isShut
        ? `Primary uplink failed; bring up standby gateway interface on Core_R2 (Gi0/0) so LAN traffic restores.`
        : `Add missing return path on Standby/Edge Core_R2 back to ${v.subnet}.0/24.`,
      objective: isShut
        ? `Enable Gi0/0 on R2 with \`no shutdown\` and verify PC1 reaches SRV1.`
        : `Configure \`ip route ${v.subnet}.0 255.255.255.0 ${r1Ip}\` on R2.`,
      steps: [
        'Inspect link LEDs and routing tables across Core_R1 and Standby_R2.',
        isShut ? 'Bring up R2:Gi0/0 so redundant core forwarding takes over.' : `Install return route ${v.subnet}.0/24 via ${r1Ip} on R2.`,
      ],
      hints: ['Use Live Simulation to inspect forward vs return path behavior.', isShut ? 'Check R2 Gi0/0 in Ports tab.' : 'Check `show ip route` on R2.'],
      walkthrough: [isShut ? 'R2: `int g0/0` -> `no shutdown`' : `R2: \`ip route ${v.subnet}.0 255.255.255.0 ${r1Ip}\``],
      commandChips: [CHIPS.route, CHIPS.noShut, CHIPS.ping],
      topology: {
        devices: [
          { id: 'PC1', name: 'PC1', type: 'pc', x: 135, y: 185 },
          { id: 'R1', name: 'Core_R1', type: 'router', x: 350, y: 185 },
          { id: 'R2', name: 'Standby_R2', type: 'router', x: 560, y: 185 },
          { id: 'SRV1', name: 'SRV1', type: 'server', x: 765, y: 185 },
        ],
        links: [
          { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
          { from: ['R1', 'Gi0/1'], to: ['R2', 'Gi0/0'] },
          { from: ['R2', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
        ],
      },
      initialConfig: {
        PC1: { defaultGateway: `${v.subnet}.1`, interfaces: { Eth0: { ipAddress: `${v.subnet}.10`, subnetMask: '255.255.255.0', adminUp: true } } },
        SRV1: { defaultGateway: `${v.dstNet}.1`, interfaces: { Eth0: { ipAddress: `${v.dstNet}.100`, subnetMask: '255.255.255.0', adminUp: true } } },
        R1: {
          interfaces: { 'Gi0/0': { ipAddress: `${v.subnet}.1`, subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: r1Ip, subnetMask: '255.255.255.252', adminUp: true } },
          staticRoutes: [{ prefix: `${v.dstNet}.0`, mask: '255.255.255.0', nextHop: r2Ip }],
        },
        R2: {
          interfaces: { 'Gi0/0': { ipAddress: r2Ip, subnetMask: '255.255.255.252', adminUp: !isShut }, 'Gi0/1': { ipAddress: `${v.dstNet}.1`, subnetMask: '255.255.255.0', adminUp: true } },
          staticRoutes: isShut ? [{ prefix: `${v.subnet}.0`, mask: '255.255.255.0', nextHop: r1Ip }] : [],
        },
      },
      checks: [
        { id: 'c1', type: 'interface_up', label: 'Standby_R2 Gi0/0 is up/up', device: 'R2', interface: 'Gi0/0' },
        { id: 'c2', type: 'route_exists', label: `R2 knows route back to ${v.subnet}.0/24`, device: 'R2', prefix: `${v.subnet}.0`, mask: '255.255.255.0' },
        { id: 'c3', type: 'must_reach', label: 'PC1 reaches SRV1 across redundant core', fromDevice: 'PC1', toTarget: 'SRV1' },
      ],
    },
    isShut
      ? [{ op: 'adminUp', dev: 'R2', iface: 'Gi0/0', up: true }]
      : [{ op: 'cli', dev: 'R2', cmds: ['en', 'conf t', `ip route ${v.subnet}.0 255.255.255.0 ${r1Ip}`, 'end'] }]
  );
}

// M14 (104..112): WAN Edge, Static NAT & PAT Overload (9 labs)
importLegacy('45-nat-pat-overload.json', 14, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'int g0/0', 'ip nat inside', 'int g0/1', 'ip nat outside', 'exit', 'access-list 1 permit 192.168.1.0 0.0.0.255', 'ip nat inside source list 1 interface Gi0/1 overload', 'end'] },
]);

function pushNatLab({ slug, title, lanPrefix, wanIp, srvIp, isStatic = false, invertedInit = false }) {
  const lanIp = `${lanPrefix}.10`;
  const gwIp = `${lanPrefix}.1`;
  const staticVip = '209.165.200.50';
  const natCfg = isStatic
    ? ['en', 'conf t', 'int g0/0', 'ip nat inside', 'int g0/1', 'ip nat outside', 'exit', `ip nat inside source static ${lanIp} ${staticVip}`, 'end']
    : ['en', 'conf t', 'int g0/0', 'ip nat inside', 'int g0/1', 'ip nat outside', 'exit', `access-list 1 permit ${lanPrefix}.0 0.0.0.255`, 'ip nat inside source list 1 interface Gi0/1 overload', 'end'];

  pushLab(
    {
      slug,
      module: 14,
      difficulty: 'Advanced',
      estimatedMinutes: 7,
      title,
      summary: isStatic
        ? `Publish internal DMZ host ${lanIp} via 1:1 Static NAT (${staticVip}) on Gi0/1 outside interface.`
        : `Translate internal ${lanPrefix}.0/24 hosts behind public WAN IP ${wanIp} using PAT Overload.`,
      objective: `Configure \`ip nat inside\` on Gi0/0, \`ip nat outside\` on Gi0/1, and translation rules so traffic reaches ISP ${srvIp}.`,
      steps: [
        'Verify NAT interface roles (`Gi0/0 = inside`, `Gi0/1 = outside`).',
        isStatic
          ? `Configure \`ip nat inside source static ${lanIp} ${staticVip}\`.`
          : `Permit ${lanPrefix}.0/24 in ACL 1 and enable \`ip nat inside source list 1 interface Gi0/1 overload\`.`,
      ],
      hints: ['Remember ISP router only knows how to reply to public WAN subnet IPs, NOT private LAN prefixes.', 'Inspect NAT translations with `show ip nat translations`.'],
      walkthrough: [`R1: \`${natCfg.slice(2, -1).join('` -> `')}\``],
      commandChips: [CHIPS.showIpInt, CHIPS.ping],
      topology: {
        devices: [
          { id: 'PC1', name: isStatic ? 'DMZ_Web' : 'Corp_PC', type: isStatic ? 'server' : 'pc', x: 135, y: 185 },
          { id: 'R1', name: 'Edge_R1', type: 'router', x: 350, y: 185 },
          { id: 'ISP', name: 'ISP', type: 'router', x: 560, y: 185 },
          { id: 'SRV1', name: 'Ext_Client', type: 'server', x: 765, y: 185 },
        ],
        links: [
          { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
          { from: ['R1', 'Gi0/1'], to: ['ISP', 'Gi0/0'] },
          { from: ['ISP', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
        ],
      },
      initialConfig: {
        PC1: { defaultGateway: gwIp, interfaces: { Eth0: { ipAddress: lanIp, subnetMask: '255.255.255.0', adminUp: true } } },
        SRV1: { defaultGateway: '198.51.100.1', interfaces: { Eth0: { ipAddress: srvIp, subnetMask: '255.255.255.0', adminUp: true } } },
        R1: {
          interfaces: {
            'Gi0/0': { ipAddress: gwIp, subnetMask: '255.255.255.0', adminUp: true, ...(invertedInit ? { natRole: 'outside' } : {}) },
            'Gi0/1': { ipAddress: wanIp, subnetMask: '255.255.255.252', adminUp: true, ...(invertedInit ? { natRole: 'inside' } : {}) },
          },
          staticRoutes: [{ prefix: '0.0.0.0', mask: '0.0.0.0', nextHop: wanIp.replace(/\.\d+$/, '.2') }],
          ...(invertedInit ? { acls: { '1': { id: '1', type: 'standard', rules: [{ action: 'permit', source: `${lanPrefix}.0`, wildcard: '0.0.0.255' }] } }, natOverload: [{ aclId: '1', interfaceName: 'Gi0/1' }] } : {}),
        },
        ISP: {
          interfaces: { 'Gi0/0': { ipAddress: wanIp.replace(/\.\d+$/, '.2'), subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: '198.51.100.1', subnetMask: '255.255.255.0', adminUp: true } },
          staticRoutes: isStatic ? [{ prefix: '209.165.200.0', mask: '255.255.255.0', nextHop: wanIp }] : [],
        },
      },
      checks: [
        { id: 'c1', type: 'nat_configured', label: 'Edge_R1 NAT roles and translation rule configured', device: 'R1', insideInterface: 'Gi0/0', outsideInterface: 'Gi0/1' },
        { id: 'c2', type: 'must_reach', label: `${isStatic ? 'DMZ_Web' : 'Corp_PC'} reaches Ext_Client via NAT`, fromDevice: 'PC1', toTarget: 'SRV1' },
      ],
    },
    [{ op: 'cli', dev: 'R1', cmds: natCfg }]
  );
}

pushNatLab({ slug: 'static-one-to-one-dmz-nat', title: 'Static 1:1 DMZ Server NAT', lanPrefix: '192.168.100', wanIp: '203.0.113.1', srvIp: '198.51.100.80', isStatic: true });
pushNatLab({ slug: 'fix-inverted-nat-inside-outside', title: 'Repair Inverted NAT Inside/Outside Roles', lanPrefix: '10.80.1', wanIp: '203.0.114.1', srvIp: '198.51.100.81', invertedInit: true });
pushNatLab({ slug: 'fix-nat-acl-source-match', title: 'Fix PAT ACL Matching Branch Subnet', lanPrefix: '172.16.82', wanIp: '203.0.115.1', srvIp: '198.51.100.82' });
pushNatLab({ slug: 'corp-pat-overload-wan-egress', title: 'Corporate Branch PAT Overload Egress', lanPrefix: '10.84.1', wanIp: '203.0.116.1', srvIp: '198.51.100.84' });
pushNatLab({ slug: 'wan-edge-static-nat-dmz-publish', title: 'Publish DMZ Portal via Static NAT', lanPrefix: '192.168.85', wanIp: '203.0.117.1', srvIp: '198.51.100.85', isStatic: true });
pushNatLab({ slug: 'branch-pat-with-default-route', title: 'WAN Branch PAT & Default Route Gate', lanPrefix: '10.86.1', wanIp: '203.0.118.1', srvIp: '198.51.100.86' });
pushNatLab({ slug: 'enterprise-edge-pat-verification', title: 'Enterprise Edge PAT Verification', lanPrefix: '172.22.1', wanIp: '203.0.119.1', srvIp: '198.51.100.87' });
pushNatLab({ slug: 'wan-nat-outage-triage-drill', title: 'WAN NAT Inside/Outside Triage Drill', lanPrefix: '10.88.1', wanIp: '203.0.120.1', srvIp: '198.51.100.88', invertedInit: true });
pushNatLab({ slug: 'nat-overload-multi-subnet-audit', title: 'Dual-Subnet NAT Overload Verification', lanPrefix: '10.94.10', wanIp: '203.0.121.1', srvIp: '198.51.100.90' });

// ============================================================================
// TIER 4 — HARD SECURITY TRACK (M15:9, M16:10, M17:10, M18:9 => Total 38, orders 113..150)
// ============================================================================

// M15 (113..121): Device Hardening, SSHv2 & AAA Management
importLegacy('41-device-ssh-and-management.json', 15, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'ip domain-name netgit.local', 'username admin', 'crypto key generate rsa', 'line vty 0 4', 'transport input ssh', 'end'] },
]);

function pushSshHardeningLab({ slug, title, targetType, initCfg = {}, twoDevices = false, checkReach = false }) {
  const sshCmds = ['en', 'conf t', 'ip domain-name sec.netgit.local', 'username secadmin', 'crypto key generate rsa', 'line vty 0 4', 'transport input ssh', 'end'];
  const solver = [{ op: 'cli', dev: 'R1', cmds: sshCmds }];
  if (twoDevices) solver.push({ op: 'cli', dev: 'SW1', cmds: sshCmds });

  const checks = [{ id: 'c1', type: 'ssh_configured', label: `${targetType === 'firewall' ? 'FW1' : 'R1'} enforces SSHv2 with RSA + local auth`, device: 'R1' }];
  if (twoDevices) checks.push({ id: 'c2', type: 'ssh_configured', label: 'SW1 enforces SSHv2 with RSA + local auth', device: 'SW1' });
  if (checkReach) checks.push({ id: 'c3', type: 'must_reach', label: 'Admin PC reaches secured management interface', fromDevice: 'PC1', toTarget: 'R1' });

  pushLab(
    {
      slug,
      module: 15,
      difficulty: 'Advanced',
      estimatedMinutes: 7,
      title,
      summary: `Harden management plane on ${targetType === 'firewall' ? 'Firewall FW1' : 'Core Router/Switch'} to require SSHv2 and reject Telnet.`,
      objective: `Configure \`ip domain-name\`, local user \`secadmin\`, RSA keypair, and VTY \`transport input ssh\`.`,
      steps: [
        'Set `ip domain-name sec.netgit.local` and create local admin (`username secadmin`).',
        'Generate RSA keys (`crypto key generate rsa`) and set `line vty 0 4` -> `transport input ssh`.',
      ],
      hints: ['Devices must NOT leave `transport input telnet` or `all` active.', 'Check `show running-config` line vty section.'],
      walkthrough: solver.map((s) => `${s.dev}: \`${s.cmds.slice(2, -1).join('` -> `')}\``),
      commandChips: [CHIPS.ssh, CHIPS.ping],
      topology: {
        devices: [
          { id: 'PC1', name: 'Admin-PC', type: 'pc', x: 180, y: 185 },
          { id: 'R1', name: targetType === 'firewall' ? 'FW1' : 'R1', type: targetType, x: 450, y: 185 },
          { id: 'SW1', name: 'SW1', type: 'l2switch', x: 720, y: 185 },
        ],
        links: [
          { from: ['PC1', 'Eth0'], to: ['R1', targetType === 'l2switch' ? 'Fa0/1' : 'Gi0/0'] },
          { from: ['R1', targetType === 'l2switch' ? 'Fa0/24' : 'Gi0/1'], to: ['SW1', 'Fa0/24'] },
        ],
      },
      initialConfig: {
        PC1: { defaultGateway: '10.250.0.1', interfaces: { Eth0: { ipAddress: '10.250.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
        R1: {
          interfaces: { [targetType === 'l2switch' ? 'Vlan1' : 'Gi0/0']: { ipAddress: '10.250.0.1', subnetMask: '255.255.255.0', adminUp: true } },
          ...initCfg,
        },
        ...(twoDevices ? { SW1: { vtyTransportInput: 'telnet', interfaces: { Vlan1: { ipAddress: '10.250.0.2', subnetMask: '255.255.255.0', adminUp: true } } } } : {}),
      },
      checks,
    },
    solver
  );
}

pushSshHardeningLab({ slug: 'ban-plaintext-telnet-on-vty', title: 'Ban Plaintext Telnet -> Enforce SSHv2', targetType: 'router', initCfg: { vtyTransportInput: 'telnet' }, checkReach: true });
pushSshHardeningLab({ slug: 'harden-l2-switch-vty-and-vlan1', title: 'Hardening Switch Management Plane (SSH)', targetType: 'l2switch', initCfg: { vtyTransportInput: 'all' }, checkReach: true });
pushSshHardeningLab({ slug: 'harden-edge-firewall-ssh-admin', title: 'Lock Down Edge Firewall Management to SSH', targetType: 'firewall', initCfg: { vtyTransportInput: 'telnet' }, checkReach: true });
pushSshHardeningLab({ slug: 'fix-missing-domain-rsa-ssh-init', title: 'Fix Broken SSH RSA Generation (Missing Domain)', targetType: 'router', initCfg: { sshUsers: [{ username: 'secadmin' }], vtyTransportInput: 'ssh', sshEnabled: false } });
pushSshHardeningLab({ slug: 'fleet-ssh-hardening-router-and-switch', title: 'Fleet Hardening: Router + Switch SSHv2', targetType: 'router', twoDevices: true, initCfg: { vtyTransportInput: 'all' } });
pushSshHardeningLab({ slug: 'management-oob-bastion-ssh-audit', title: 'OOB Bastion Reachability & SSH Audit', targetType: 'firewall', initCfg: {}, checkReach: true });
pushSshHardeningLab({ slug: 'l3-core-switch-ssh-lockdown', title: 'L3 Core Management SSHv2 Lockdown', targetType: 'l3switch', initCfg: { vtyTransportInput: 'telnet' } });
pushSshHardeningLab({ slug: 'security-baseline-ssh-and-save', title: 'Full Management Baseline Lock & Verification', targetType: 'router', twoDevices: true, checkReach: true });

// M16 (122..131): ACLs & Zone Firewall Filtering (10 labs)
importLegacy('42-standard-acl-filtering.json', 16, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'access-list 10 deny host 192.168.10.20', 'access-list 10 permit any', 'int g0/1', 'ip access-group 10 out', 'end'] },
]);
importLegacy('43-extended-acl-traffic-rules.json', 16, {}, [
  { op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'access-list 100 deny tcp host 192.168.10.20 host 10.10.10.100 eq 80', 'access-list 100 permit ip any any', 'int g0/0', 'ip access-group 100 in', 'end'] },
]);

function pushFirewallAclLab({ slug, title, proto, port, denyHost = '192.168.10.20', allowHost = '192.168.10.10', initAcls = {}, initBound = {}, mode = 'build' }) {
  const cmds =
    mode === 'fixImplicit'
      ? ['en', 'conf t', 'access-list 100 permit ip any any', 'end']
      : mode === 'fixDir'
        ? ['en', 'conf t', 'int g0/1', 'no ip access-group 100 in', 'int g0/0', 'ip access-group 100 in', 'end']
        : [
            'en', 'conf t',
            port !== undefined
              ? `access-list 100 deny ${proto} host ${denyHost} host 10.10.10.100 eq ${port}`
              : `access-list 100 deny ${proto} host ${denyHost} host 10.10.10.100`,
            'access-list 100 permit ip any any',
            'int g0/0',
            'ip access-group 100 in',
            'end',
          ];

  const checks = [
    { id: 'c1', type: 'must_not_reach', label: `Firewall blocks ${denyHost} ${proto.toUpperCase()}${port ? `:${port}` : ''} -> DMZ`, fromDevice: 'BAD_PC', toTarget: 'SRV1', protocol: proto, ...(port ? { destPort: port } : {}) },
    { id: 'c2', type: 'must_reach', label: `Permitted traffic from ${allowHost} reaches DMZ SRV1`, fromDevice: 'GOOD_PC', toTarget: 'SRV1', protocol: port ? 'tcp' : 'icmp', ...(port === 53 ? { destPort: 80 } : port ? { destPort: port } : {}) },
  ];

  pushLab(
    {
      slug,
      module: 16,
      difficulty: 'Advanced',
      estimatedMinutes: 8,
      title,
      summary: `Apply Extended Firewall ACL 100 on FW1 to block unauthorized ${proto.toUpperCase()}${port ? `/${port}` : ''} from Untrusted Host while passing clean traffic.`,
      objective: `Block ${denyHost} (${proto.toUpperCase()}${port ? ` port ${port}` : ''}) at FW1:Gi0/0 while allowing GOOD_PC.`,
      steps: [
        'Trace packet behavior in Live Simulation (`Send PDU`) before and after ACL binding.',
        'Configure Extended ACL 100 via Firewall Tab or CLI and bind `ip access-group 100 in` on Gi0/0.',
      ],
      hints: ['Always add explicit `permit ip any any` after deny statements unless blocking all other traffic.', 'Use `Firewall` visual tab to add and bind ACLs cleanly.'],
      walkthrough: [`FW1: \`${cmds.slice(2, -1).join('` -> `')}\``],
      commandChips: [CHIPS.acl, CHIPS.ping],
      topology: {
        devices: [
          { id: 'GOOD_PC', name: 'Corp-PC', type: 'pc', x: 145, y: 105 },
          { id: 'BAD_PC', name: 'Untrusted-PC', type: 'laptop', x: 145, y: 265 },
          { id: 'SW1', name: 'SW1', type: 'l2switch', x: 375, y: 185 },
          { id: 'FW1', name: 'FW1', type: 'firewall', x: 565, y: 185 },
          { id: 'SRV1', name: 'DMZ-SRV', type: 'server', x: 765, y: 185 },
        ],
        links: [
          { from: ['GOOD_PC', 'Eth0'], to: ['SW1', 'Fa0/1'] },
          { from: ['BAD_PC', 'Eth0'], to: ['SW1', 'Fa0/2'] },
          { from: ['SW1', 'Fa0/24'], to: ['FW1', 'Gi0/0'] },
          { from: ['FW1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
        ],
      },
      initialConfig: {
        GOOD_PC: { defaultGateway: '192.168.10.1', interfaces: { Eth0: { ipAddress: allowHost, subnetMask: '255.255.255.0', adminUp: true } } },
        BAD_PC: { defaultGateway: '192.168.10.1', interfaces: { Eth0: { ipAddress: denyHost, subnetMask: '255.255.255.0', adminUp: true } } },
        SRV1: { defaultGateway: '10.10.10.1', interfaces: { Eth0: { ipAddress: '10.10.10.100', subnetMask: '255.255.255.0', adminUp: true } } },
        FW1: {
          interfaces: {
            'Gi0/0': { ipAddress: '192.168.10.1', subnetMask: '255.255.255.0', adminUp: true, ...(initBound.g0 ? { aclIn: initBound.g0 } : {}) },
            'Gi0/1': { ipAddress: '10.10.10.1', subnetMask: '255.255.255.0', adminUp: true, ...(initBound.g1 ? { aclIn: initBound.g1 } : {}) },
          },
          acls: initAcls,
        },
      },
      checks,
    },
    [{ op: 'cli', dev: 'FW1', cmds }]
  );
}

pushFirewallAclLab({ slug: 'allow-dns-block-rogue-http', title: 'Extended ACL: Block Untrusted HTTP Allow DNS/Corp', proto: 'tcp', port: 80 });
pushFirewallAclLab({ slug: 'drop-dmz-icmp-ping-keep-web', title: 'Firewall Zone: Drop ICMP Probes Allow TCP Web', proto: 'icmp' });
pushFirewallAclLab({ slug: 'block-rogue-dns-udp-53', title: 'Block Unauthorized DNS UDP/53 Queries', proto: 'udp', port: 53 });
pushFirewallAclLab({
  slug: 'recover-implicit-deny-outage',
  title: 'Recover Production Outage From Implicit Deny Any',
  proto: 'tcp',
  port: 80,
  mode: 'fixImplicit',
  initAcls: { '100': { id: '100', type: 'extended', rules: [{ action: 'deny', protocol: 'tcp', source: '192.168.10.20', wildcard: '0.0.0.0', destination: '10.10.10.100', destWildcard: '0.0.0.0', destPort: 80 }] } },
  initBound: { g0: '100' },
});
pushFirewallAclLab({
  slug: 'fix-reversed-inbound-interface-acl',
  title: 'Repair Misbound ACL on Wrong Firewall Interface',
  proto: 'tcp',
  port: 443,
  mode: 'fixDir',
  initAcls: { '100': { id: '100', type: 'extended', rules: [{ action: 'deny', protocol: 'tcp', source: '192.168.10.20', wildcard: '0.0.0.0', destination: '10.10.10.100', destWildcard: '0.0.0.0', destPort: 443 }, { action: 'permit', protocol: 'ip', source: 'any', destination: 'any' }] } },
  initBound: { g1: '100' },
});
pushFirewallAclLab({ slug: 'protect-dmz-ssh-port-22', title: 'Block Untrusted SSH (TCP:22) to DMZ Server', proto: 'tcp', port: 22 });
pushFirewallAclLab({ slug: 'protect-dmz-https-port-443', title: 'Filter Unauthorized HTTPS (TCP:443) Access', proto: 'tcp', port: 443 });
pushFirewallAclLab({ slug: 'zero-trust-dmz-microsegmentation', title: 'Zero-Trust DMZ Micro-Segmentation Policy', proto: 'icmp' });

pushLab(
  {
    slug: 'inter-vlan-acl-asymmetric-block',
    module: 16,
    difficulty: 'Advanced',
    estimatedMinutes: 9,
    title: 'Inter-VLAN Extended ACL Return-Path Triage',
    summary: 'Repair an over-restrictive Router-on-a-Stick ACL blocking VLAN 10 HTTP/80 while enforcing a Telnet TCP/23 deny rule toward VLAN 20.',
    objective: 'Rebuild ACL 110 on ROAS-R1 Gi0/0.10 to permit TCP/80 between VLAN 10 and VLAN 20 while dropping unauthorized TCP/23 Telnet.',
    steps: [
      'Inspect `show access-lists` and `show running-config` on ROAS-R1 to see why VLAN 10 -> VLAN 20 web access fails.',
      'Reset ACL 110 (`no access-list 110`), deny Telnet (`deny tcp 172.16.10.0 0.0.0.255 172.16.20.0 0.0.0.255 eq 23`), and permit authorized IP (`permit ip any any`).',
    ],
    hints: [
      'Use `no access-list 110` in config mode to clear the broken rule order before adding clean rules.',
      'Verify both HTTP (`TCP:80`) pass and Telnet (`TCP:23`) block using Check or Live Simulation.',
    ],
    walkthrough: [
      'R1: `no access-list 110` -> `access-list 110 deny tcp 172.16.10.0 0.0.0.255 172.16.20.0 0.0.0.255 eq 23` -> `access-list 110 permit ip any any`',
    ],
    commandChips: [CHIPS.acl, CHIPS.vlan, CHIPS.ping],
    topology: {
      devices: [
        { id: 'HR_PC', name: 'HR-PC', type: 'pc', x: 145, y: 110 },
        { id: 'ENG_PC', name: 'ENG-Web', type: 'server', catalogId: 'web-server', x: 145, y: 265 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 410, y: 185 },
        { id: 'R1', name: 'ROAS-R1', type: 'router', x: 675, y: 185 },
      ],
      links: [
        { from: ['HR_PC', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['ENG_PC', 'Eth0'], to: ['SW1', 'Fa0/2'] },
        { from: ['SW1', 'Fa0/24'], to: ['R1', 'Gi0/0'] },
      ],
    },
    initialConfig: {
      HR_PC: { defaultGateway: '172.16.10.1', interfaces: { Eth0: { ipAddress: '172.16.10.10', subnetMask: '255.255.255.0', adminUp: true } } },
      ENG_PC: { defaultGateway: '172.16.20.1', interfaces: { Eth0: { ipAddress: '172.16.20.10', subnetMask: '255.255.255.0', adminUp: true } } },
      SW1: {
        vlans: [{ id: 10, name: 'HR' }, { id: 20, name: 'ENG' }],
        interfaces: {
          'Fa0/1': { switchportMode: 'access', accessVlan: 10 },
          'Fa0/2': { switchportMode: 'access', accessVlan: 20 },
          'Fa0/24': { switchportMode: 'trunk', trunkAllowedVlans: [10, 20] },
        },
      },
      R1: {
        interfaces: {
          'Gi0/0': { adminUp: true },
          'Gi0/0.10': { encapsulationDot1q: 10, ipAddress: '172.16.10.1', subnetMask: '255.255.255.0', adminUp: true, aclIn: '110' },
          'Gi0/0.20': { encapsulationDot1q: 20, ipAddress: '172.16.20.1', subnetMask: '255.255.255.0', adminUp: true },
        },
        acls: {
          '110': {
            id: '110',
            type: 'extended',
            rules: [{ action: 'deny', protocol: 'ip', source: 'any', destination: 'any' }],
          },
        },
      },
    },
    checks: [
      { id: 'c1', type: 'must_not_reach', label: 'ROAS-R1 blocks HR-PC Telnet (TCP:23) to ENG-Web', fromDevice: 'HR_PC', toTarget: 'ENG_PC', protocol: 'tcp', destPort: 23 },
      { id: 'c2', type: 'must_reach', label: 'HR-PC reaches ENG-Web over HTTP (TCP:80)', fromDevice: 'HR_PC', toTarget: 'ENG_PC', protocol: 'tcp', destPort: 80 },
    ],
  },
  [{ op: 'cli', dev: 'R1', cmds: ['en', 'conf t', 'no access-list 110', 'access-list 110 deny tcp 172.16.10.0 0.0.0.255 172.16.20.0 0.0.0.255 eq 23', 'access-list 110 permit ip any any', 'end'] }]
);

pushLab(
  {
    slug: 'firewall-policy-rule-order-shadow',
    module: 16,
    difficulty: 'Advanced',
    estimatedMinutes: 8,
    title: 'Firewall Policy Order & Shadowed Rule Fix',
    summary: 'An early broad deny entry inside ACL 100 shadows valid HTTPS permit rules below it, cutting off DMZ portal users.',
    objective: 'Fix rule ordering in FW1 ACL 100 so Corp-PC reaches DMZ-SRV on HTTPS TCP:443 while Untrusted-PC remains denied.',
    steps: [
      'Run `show access-lists` on FW1 and spot which line shadows HTTPS traffic from Corp-PC.',
      'Replace ACL 100 in proper specific-to-general order (`deny host Untrusted-PC`, then `permit ip any any`).',
    ],
    hints: [
      'Firewall ACLs stop evaluating on the first match — remove any broad `deny ip any any` at the top.',
      'Run `no access-list 100` before adding the ordered `deny` and `permit` rules.',
    ],
    walkthrough: [
      'FW1: `no access-list 100` -> `access-list 100 deny tcp host 192.168.10.20 host 10.10.10.100 eq 443` -> `access-list 100 permit ip any any`',
    ],
    commandChips: [CHIPS.acl, CHIPS.ping],
    topology: {
      devices: [
        { id: 'GOOD_PC', name: 'Corp-PC', type: 'pc', x: 145, y: 105 },
        { id: 'BAD_PC', name: 'Untrusted-PC', type: 'laptop', x: 145, y: 265 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 375, y: 185 },
        { id: 'FW1', name: 'FW-EDGE', type: 'firewall', catalogId: 'firewall-fortigate', x: 565, y: 185 },
        { id: 'SRV1', name: 'DMZ-Portal', type: 'server', catalogId: 'web-server', x: 765, y: 185 },
      ],
      links: [
        { from: ['GOOD_PC', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['BAD_PC', 'Eth0'], to: ['SW1', 'Fa0/2'] },
        { from: ['SW1', 'Fa0/24'], to: ['FW1', 'Gi0/0'] },
        { from: ['FW1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
      ],
    },
    initialConfig: {
      GOOD_PC: { defaultGateway: '192.168.10.1', interfaces: { Eth0: { ipAddress: '192.168.10.10', subnetMask: '255.255.255.0', adminUp: true } } },
      BAD_PC: { defaultGateway: '192.168.10.1', interfaces: { Eth0: { ipAddress: '192.168.10.20', subnetMask: '255.255.255.0', adminUp: true } } },
      SRV1: { defaultGateway: '10.10.10.1', interfaces: { Eth0: { ipAddress: '10.10.10.100', subnetMask: '255.255.255.0', adminUp: true } } },
      FW1: {
        interfaces: {
          'Gi0/0': { ipAddress: '192.168.10.1', subnetMask: '255.255.255.0', adminUp: true, aclIn: '100' },
          'Gi0/1': { ipAddress: '10.10.10.1', subnetMask: '255.255.255.0', adminUp: true },
        },
        acls: {
          '100': {
            id: '100',
            type: 'extended',
            rules: [
              { action: 'deny', protocol: 'ip', source: 'any', destination: 'any' },
              { action: 'permit', protocol: 'tcp', source: '192.168.10.10', wildcard: '0.0.0.0', destination: '10.10.10.100', destWildcard: '0.0.0.0', destPort: 443 },
            ],
          },
        },
      },
    },
    checks: [
      { id: 'c1', type: 'must_not_reach', label: 'FW-EDGE blocks Untrusted-PC HTTPS (TCP:443)', fromDevice: 'BAD_PC', toTarget: 'SRV1', protocol: 'tcp', destPort: 443 },
      { id: 'c2', type: 'must_reach', label: 'Corp-PC reaches DMZ-Portal HTTPS (TCP:443)', fromDevice: 'GOOD_PC', toTarget: 'SRV1', protocol: 'tcp', destPort: 443 },
    ],
  },
  [{ op: 'cli', dev: 'FW1', cmds: ['en', 'conf t', 'no access-list 100', 'access-list 100 deny tcp host 192.168.10.20 host 10.10.10.100 eq 443', 'access-list 100 permit ip any any', 'end'] }]
);

// M17 (132..141): L2 Security, Spoofing Defense & IPsec VPN Concepts (10 labs)
function pushPortSecLab({ slug, title, ifaceCheck = 'Fa0/1', unusedIface = 'Fa0/4', maxMac = 1, migrateVlan = false, native99 = false }) {
  const cmds = ['en', 'conf t'];
  if (migrateVlan) cmds.push('vlan 50', 'name DATA', 'int fa0/1', 'switchport mode access', 'switchport access vlan 50');
  cmds.push(`int ${ifaceCheck}`, 'switchport port-security', `switchport port-security maximum ${maxMac}`);
  if (unusedIface) cmds.push(`int ${unusedIface}`, 'shutdown');
  if (native99) cmds.push('vlan 99', 'name BLACKHOLE', 'int fa0/24', 'switchport mode trunk', 'switchport trunk native vlan 99');
  cmds.push('end');

  const checks = [
    { id: 'c1', type: 'port_security', label: `Port-Security enforced on SW1:${ifaceCheck} (max ${maxMac})`, device: 'SW1', interface: ifaceCheck, maxMac },
  ];
  if (unusedIface) checks.push({ id: 'c2', type: 'admin_down', label: `Unused port SW1:${unusedIface} quarantined (shutdown)`, device: 'SW1', interface: unusedIface });
  if (migrateVlan) checks.push({ id: 'c3', type: 'switchport_vlan', label: 'Host moved off default VLAN 1 -> VLAN 50', device: 'SW1', interface: 'Fa0/1', mode: 'access', vlanId: 50 });
  if (native99) checks.push({ id: 'c4', type: 'native_vlan', label: 'Trunk Fa0/24 hardened with Native VLAN 99', device: 'SW1', interface: 'Fa0/24', vlanId: 99 });

  pushLab(
    {
      slug,
      module: 17,
      difficulty: 'Advanced',
      estimatedMinutes: 7,
      title,
      summary: 'Apply Layer 2 switch hardening to stop rogue MAC spoofing, shut down unused jacks, and guard against VLAN hopping.',
      objective: `Enable \`switchport port-security maximum ${maxMac}\` on ${ifaceCheck}${unusedIface ? `, shut down ${unusedIface}` : ''}${migrateVlan ? ', move hosts off VLAN 1' : ''}${native99 ? ', set native VLAN 99' : ''}.`,
      steps: [
        `Open SW1 CLI -> \`interface ${ifaceCheck}\` -> \`switchport port-security\` -> \`switchport port-security maximum ${maxMac}\`.`,
        `${unusedIface ? `Shut down unused jack \`${unusedIface}\` (` + '`shutdown`' + `).` : ''} ${native99 ? 'Set trunk native VLAN to unused VLAN 99.' : ''}`.trim(),
      ],
      hints: ['Always quarantine unused physical switch ports so attackers cannot patch in undetected.', 'Check `show running-config` on SW1.'],
      walkthrough: [`SW1: \`${cmds.slice(2, -1).join('` -> `')}\``],
      commandChips: [CHIPS.portSec, CHIPS.vlan, CHIPS.trunk],
      topology: {
        devices: [
          { id: 'PC1', name: 'Trusted-PC', type: 'pc', x: 180, y: 185 },
          { id: 'SW1', name: 'SW1', type: 'l2switch', x: 460, y: 185 },
          { id: 'SW2', name: 'Core_SW', type: 'l2switch', x: 730, y: 185 },
        ],
        links: [
          { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
          { from: ['SW1', 'Fa0/24'], to: ['SW2', 'Fa0/24'] },
        ],
      },
      initialConfig: {
        PC1: { interfaces: { Eth0: { ipAddress: '10.50.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
        SW1: { interfaces: { 'Fa0/4': { adminUp: true }, 'Fa0/24': { switchportMode: 'trunk', nativeVlan: 1 } } },
      },
      checks,
    },
    [{ op: 'cli', dev: 'SW1', cmds }]
  );
}

pushPortSecLab({ slug: 'quarantine-unused-ports-and-port-security', title: 'Quarantine Unused Jacks & Port-Security', maxMac: 1 });
pushPortSecLab({ slug: 'port-security-max-2-voip-workstation', title: 'Port-Security Max-MAC 2 (PC + Phone)', maxMac: 2, unusedIface: 'Fa0/4' });
pushPortSecLab({ slug: 'migrate-hosts-off-default-vlan-1', title: 'Migrate Access Ports Off VLAN 1 + Lockdown', maxMac: 1, migrateVlan: true });
pushPortSecLab({ slug: 'anti-vlan-hopping-native-vlan-99', title: 'Defeat Double-Tagged VLAN Hopping (Native 99)', maxMac: 1, native99: true });
pushPortSecLab({ slug: 'full-l2-switch-hardening-baseline', title: 'Complete L2 Access Hardening Baseline', maxMac: 1, migrateVlan: true, native99: true });

// Rogue Server Isolation + DHCP Spoofing Mitigation + 4 IPsec Site-to-Site VPN Tunnel Path Labs (137..141)
pushLab(
  {
    slug: 'quarantine-rogue-dhcp-server-port',
    module: 17,
    difficulty: 'Advanced',
    estimatedMinutes: 7,
    title: 'Isolate Rogue Device Port & Enable Port-Security',
    summary: 'An unauthorized device is connected to SW1:Fa0/3. Shut down Fa0/3, lock down Fa0/1 with port-security, and keep PC1 reaching R1.',
    objective: 'Shut down SW1:Fa0/3 (`shutdown`), enable `switchport port-security` on Fa0/1, and keep PC1 -> R1 working.',
    steps: [
      'Trace active ports on SW1 — ROGUE-SRV sits on `Fa0/3`.',
      'Quarantine `Fa0/3` via `shutdown` (or Ports tab Admin Down) and lock `Fa0/1`.',
    ],
    hints: ['Check `SW1` connected ports in Hardware Chassis or `Ports` tab.', 'PC1 must still reach R1 after ROGUE-SRV is quarantined.'],
    walkthrough: ['SW1: `int fa0/3` -> `shutdown` -> `int fa0/1` -> `switchport port-security`'],
    commandChips: [CHIPS.portSec, CHIPS.ping],
    topology: {
      devices: [
        { id: 'PC1', name: 'PC1', type: 'pc', x: 165, y: 105 },
        { id: 'ROGUE', name: 'ROGUE-SRV', type: 'server', x: 165, y: 265 },
        { id: 'SW1', name: 'SW1', type: 'l2switch', x: 450, y: 185 },
        { id: 'R1', name: 'Gateway-R1', type: 'router', x: 735, y: 185 },
      ],
      links: [
        { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['ROGUE', 'Eth0'], to: ['SW1', 'Fa0/3'] },
        { from: ['SW1', 'Fa0/24'], to: ['R1', 'Gi0/0'] },
      ],
    },
    initialConfig: {
      PC1: { interfaces: { Eth0: { ipAddress: '10.70.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
      ROGUE: { interfaces: { Eth0: { ipAddress: '10.70.0.66', subnetMask: '255.255.255.0', adminUp: true } } },
      R1: { interfaces: { 'Gi0/0': { ipAddress: '10.70.0.1', subnetMask: '255.255.255.0', adminUp: true } } },
    },
    checks: [
      { id: 'c1', type: 'admin_down', label: 'Rogue port SW1:Fa0/3 shut down', device: 'SW1', interface: 'Fa0/3' },
      { id: 'c2', type: 'port_security', label: 'PC1 port SW1:Fa0/1 secured', device: 'SW1', interface: 'Fa0/1' },
      { id: 'c3', type: 'must_not_reach', label: 'ROGUE-SRV blocked from gateway', fromDevice: 'ROGUE', toTarget: 'R1' },
      { id: 'c4', type: 'must_reach', label: 'Trusted PC1 reaches Gateway-R1', fromDevice: 'PC1', toTarget: 'R1' },
    ],
  },
  [{ op: 'cli', dev: 'SW1', cmds: ['en', 'conf t', 'int fa0/3', 'shutdown', 'int fa0/1', 'switchport port-security', 'end'] }]
);

function pushIpsecVpnLab({ slug, title, hqLoop, brLoop, brokenAcl = false, missingRoute = false }) {
  const cmds = [];
  if (brokenAcl) {
    cmds.push({ op: 'cli', dev: 'HQ_FW', cmds: ['en', 'conf t', `access-list 110 permit ip any host ${hqLoop}`, 'access-list 110 permit ip any any', 'end'] });
  }
  if (missingRoute) {
    cmds.push({ op: 'cli', dev: 'BR_FW', cmds: ['en', 'conf t', 'ip route 0.0.0.0 0.0.0.0 198.51.100.2', 'end'] });
  }
  if (!brokenAcl && !missingRoute) {
    cmds.push({ op: 'cli', dev: 'HQ_FW', cmds: ['en', 'conf t', 'ip route 0.0.0.0 0.0.0.0 203.0.113.2', 'end'] });
    cmds.push({ op: 'cli', dev: 'BR_FW', cmds: ['en', 'conf t', 'ip route 0.0.0.0 0.0.0.0 198.51.100.2', 'end'] });
  }

  pushLab(
    {
      slug,
      module: 17,
      difficulty: 'Advanced',
      estimatedMinutes: 8,
      title,
      summary: `Establish encrypted IPsec site-to-site tunnel endpoint reachability between HQ_FW (${hqLoop}) and BR_FW (${brLoop}) across ISP.`,
      objective: `Ensure HQ_FW Loopback0 (${hqLoop}/32) and BR_FW Loopback0 (${brLoop}/32) reach each other cleanly over WAN ISP.`,
      steps: [
        'Use Live Simulation (`Send PDU`) from `HQ_FW` to `' + brLoop + '` to locate where VPN peer handshake packets drop.',
        brokenAcl ? 'Update HQ_FW ACL 110 so IPsec peer packets permit `' + brLoop + '` -> `' + hqLoop + '`.' : 'Add default/tunnel-peer routes on HQ_FW / BR_FW toward ISP.',
      ],
      hints: ['IPsec peers need clean bidirectional Loopback + WAN reachability before IKE Phase 1 establishes.', 'Inspect `show access-lists` and `show ip route`.'],
      walkthrough: cmds.map((c) => `${c.dev}: \`${c.cmds.slice(2, -1).join('` -> `')}\``),
      commandChips: [CHIPS.route, CHIPS.acl, CHIPS.ping],
      topology: {
        devices: [
          { id: 'HQ_FW', name: 'HQ_FW', type: 'firewall', x: 185, y: 185 },
          { id: 'ISP', name: 'ISP_Core', type: 'router', x: 455, y: 185 },
          { id: 'BR_FW', name: 'BR_FW', type: 'firewall', x: 725, y: 185 },
        ],
        links: [
          { from: ['HQ_FW', 'Gi0/0'], to: ['ISP', 'Gi0/0'] },
          { from: ['ISP', 'Gi0/1'], to: ['BR_FW', 'Gi0/0'] },
        ],
      },
      initialConfig: {
        HQ_FW: {
          interfaces: {
            'Gi0/0': { ipAddress: '203.0.113.1', subnetMask: '255.255.255.252', adminUp: true, ...(brokenAcl ? { aclIn: '110' } : {}) },
            Loopback0: { ipAddress: hqLoop, subnetMask: '255.255.255.255', adminUp: true },
          },
          staticRoutes: brokenAcl || missingRoute ? [{ prefix: '0.0.0.0', mask: '0.0.0.0', nextHop: '203.0.113.2' }] : [],
          ...(brokenAcl ? { acls: { '110': { id: '110', type: 'extended', rules: [{ action: 'deny', protocol: 'ip', source: '198.51.100.1', wildcard: '0.0.0.0', destination: 'any' }] } } } : {}),
        },
        ISP: {
          interfaces: { 'Gi0/0': { ipAddress: '203.0.113.2', subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: '198.51.100.2', subnetMask: '255.255.255.252', adminUp: true } },
          staticRoutes: [
            { prefix: hqLoop, mask: '255.255.255.255', nextHop: '203.0.113.1' },
            { prefix: brLoop, mask: '255.255.255.255', nextHop: '198.51.100.1' },
          ],
        },
        BR_FW: {
          interfaces: { 'Gi0/0': { ipAddress: '198.51.100.1', subnetMask: '255.255.255.252', adminUp: true }, Loopback0: { ipAddress: brLoop, subnetMask: '255.255.255.255', adminUp: true } },
          staticRoutes: brokenAcl ? [{ prefix: '0.0.0.0', mask: '0.0.0.0', nextHop: '198.51.100.2' }] : [],
        },
      },
      checks: [
        { id: 'c1', type: 'must_reach', label: `IPsec Tunnel Peers (${hqLoop} <-> ${brLoop}) reachable`, fromDevice: 'HQ_FW', toTarget: brLoop },
      ],
    },
    cmds
  );
}

pushIpsecVpnLab({ slug: 'site-to-site-ipsec-peer-route', title: 'Site-to-Site IPsec VPN Tunnel Peer Bring-Up', hqLoop: '10.254.1.1', brLoop: '10.254.2.2' });
pushIpsecVpnLab({ slug: 'repair-fw-acl-blocking-ipsec-tunnel', title: 'Fix Firewall ACL Blocking IPsec IKE Peers', hqLoop: '10.254.3.1', brLoop: '10.254.4.2', brokenAcl: true });
pushIpsecVpnLab({ slug: 'branch-ipsec-return-tunnel-route', title: 'Restore Branch-to-HQ IPsec Return Path', hqLoop: '10.254.5.1', brLoop: '10.254.6.2', missingRoute: true });
pushIpsecVpnLab({ slug: 'dual-fw-crypto-acl-audit-capstone', title: 'Multi-Site Encrypted Tunnel Verification', hqLoop: '10.254.7.1', brLoop: '10.254.8.2', brokenAcl: true });

// M18 (142..150): Hard Red/Blue Fault Drills & Capstones (9 labs with randomized faults!)
importLegacy('46-fault-drill-shutdown-uplink.json', 18);
importLegacy('47-fault-drill-wrong-vlan-or-mask.json', 18);
importLegacy('48-fault-drill-broken-return-route.json', 18);
importLegacy('49-fault-drill-misplaced-acl.json', 18);
importLegacy('50-capstone-multi-fault-outage.json', 18);

function pushHardFaultDrill({ slug, title, faults, baseInitial, baseDevices, baseLinks, checks }) {
  pushLab(
    {
      slug,
      module: 18,
      difficulty: 'Advanced',
      estimatedMinutes: 12,
      title,
      summary: 'High-severity Red/Blue fault drill injecting randomized security, routing, and L2 outages across an enterprise topology.',
      objective: 'Diagnose active outage using `show` inspection and Live Simulation, repair all broken layers, and pass Check Lab.',
      steps: [
        'Launch Live Simulation (`Send PDU`) from PC1 -> SRV1 to identify the exact drop layer and reason.',
        'Inspect device interfaces, VLANs, routes, SSH/VTY, and Firewall ACLs; repair without breaking valid protections.',
      ],
      hints: ['Reset generates a fresh randomized failure combination.', 'Check every check card via `Check Task` as you isolate each fault.'],
      walkthrough: ['Use `show ip interface brief`, `show ip route`, `show access-lists`, and `Firewall` / `Routing` tabs to locate injected faults.'],
      commandChips: [CHIPS.showIpInt, CHIPS.route, CHIPS.acl, CHIPS.ssh, CHIPS.ping],
      topology: { devices: baseDevices, links: baseLinks },
      initialConfig: baseInitial,
      faults,
      checks,
    },
    null // Verified in fault drill suite: baseline passes & each fault breaks baseline!
  );
}

pushHardFaultDrill({
  slug: 'hard-drill-6-exposed-vty-and-acl-lockout',
  title: 'Hard Drill 6: ACL Lockout & Firewall Outage',
  baseDevices: [
    { id: 'PC1', name: 'Sec-Admin', type: 'pc', x: 145, y: 185 },
    { id: 'FW1', name: 'FW1', type: 'firewall', x: 380, y: 185 },
    { id: 'R1', name: 'Core-R1', type: 'router', x: 585, y: 185 },
    { id: 'SRV1', name: 'SIEM-SRV', type: 'server', x: 785, y: 185 },
  ],
  baseLinks: [
    { from: ['PC1', 'Eth0'], to: ['FW1', 'Gi0/0'] },
    { from: ['FW1', 'Gi0/1'], to: ['R1', 'Gi0/0'] },
    { from: ['R1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
  ],
  baseInitial: {
    PC1: { defaultGateway: '10.1.0.1', interfaces: { Eth0: { ipAddress: '10.1.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
    SRV1: { defaultGateway: '10.2.0.1', interfaces: { Eth0: { ipAddress: '10.2.0.50', subnetMask: '255.255.255.0', adminUp: true } } },
    FW1: {
      domainName: 'sec.netgit.local',
      sshEnabled: true,
      sshUsers: [{ username: 'secadmin' }],
      vtyTransportInput: 'ssh',
      interfaces: {
        'Gi0/0': { ipAddress: '10.1.0.1', subnetMask: '255.255.255.0', adminUp: true, aclIn: '10' },
        'Gi0/1': { ipAddress: '10.0.12.1', subnetMask: '255.255.255.252', adminUp: true },
      },
      staticRoutes: [{ prefix: '10.2.0.0', mask: '255.255.255.0', nextHop: '10.0.12.2' }],
      acls: { '10': { id: '10', type: 'standard', rules: [{ action: 'permit', source: '10.1.0.0', wildcard: '0.0.0.255' }] } },
    },
    R1: {
      interfaces: {
        'Gi0/0': { ipAddress: '10.0.12.2', subnetMask: '255.255.255.252', adminUp: true },
        'Gi0/1': { ipAddress: '10.2.0.1', subnetMask: '255.255.255.0', adminUp: true },
      },
      staticRoutes: [{ prefix: '10.1.0.0', mask: '255.255.255.0', nextHop: '10.0.12.1' }],
    },
  },
  faults: [
    {
      id: 'hd6-acl',
      title: 'Accidental Admin Deny in ACL 10',
      difficulty: 'SECURITY',
      symptom: 'Sec-Admin fails to reach SIEM-SRV; Live Simulation shows ACL deny at FW1:Gi0/0.',
      rootCause: 'A rogue `deny host 10.1.0.10` rule was prepended to ACL 10 on FW1 Gi0/0.',
      fixHint: 'Remove the top deny rule from ACL 10 on FW1 via Firewall tab or CLI.',
      mutations: [{ type: 'add_acl_rule', device: 'FW1', aclId: '10', action: 'deny', source: '10.1.0.10', wildcard: '0.0.0.0', prepend: true }],
    },
    {
      id: 'hd6-shut',
      title: 'FW1 Transit Link Shutdown',
      difficulty: 'SECURITY',
      symptom: 'Connectivity stops cleanly at FW1:Gi0/1.',
      rootCause: 'FW1 Gi0/1 was administratively shut down during maintenance.',
      fixHint: 'Bring FW1:Gi0/1 up (`no shutdown`).',
      mutations: [{ type: 'shutdown_interface', device: 'FW1', interface: 'Gi0/1' }],
    },
  ],
  checks: [
    { id: 'c1', type: 'interface_up', label: 'FW1 Gi0/1 up/up', device: 'FW1', interface: 'Gi0/1' },
    { id: 'c2', type: 'ssh_configured', label: 'FW1 enforces SSHv2 management', device: 'FW1' },
    { id: 'c3', type: 'must_reach', label: 'Sec-Admin reaches SIEM-SRV cleanly', fromDevice: 'PC1', toTarget: 'SRV1' },
  ],
});

pushHardFaultDrill({
  slug: 'hard-drill-7-vlan-trunk-and-ospf-partition',
  title: 'Hard Drill 7: Multi-Layer VLAN + OSPF Partition',
  baseDevices: [
    { id: 'PC1', name: 'PC1', type: 'pc', x: 115, y: 185 },
    { id: 'SW1', name: 'SW1', type: 'l2switch', x: 280, y: 185 },
    { id: 'R1', name: 'R1', type: 'router', x: 455, y: 185 },
    { id: 'R2', name: 'R2', type: 'router', x: 630, y: 185 },
    { id: 'SRV1', name: 'SRV1', type: 'server', x: 790, y: 185 },
  ],
  baseLinks: [
    { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
    { from: ['SW1', 'Fa0/24'], to: ['R1', 'Gi0/0'] },
    { from: ['R1', 'Gi0/1'], to: ['R2', 'Gi0/0'] },
    { from: ['R2', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
  ],
  baseInitial: {
    PC1: { defaultGateway: '172.16.10.1', interfaces: { Eth0: { ipAddress: '172.16.10.10', subnetMask: '255.255.255.0', adminUp: true } } },
    SRV1: { defaultGateway: '172.16.20.1', interfaces: { Eth0: { ipAddress: '172.16.20.100', subnetMask: '255.255.255.0', adminUp: true } } },
    SW1: { vlans: [{ id: 10, name: 'CORP' }], interfaces: { 'Fa0/1': { switchportMode: 'access', accessVlan: 10 }, 'Fa0/24': { switchportMode: 'trunk', trunkAllowedVlans: [10] } } },
    R1: { interfaces: { 'Gi0/0': { adminUp: true }, 'Gi0/0.10': { encapsulationDot1q: 10, ipAddress: '172.16.10.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.12.1', subnetMask: '255.255.255.252', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '172.16.10.0', wildcard: '0.0.0.255', area: 0 }, { network: '10.0.12.0', wildcard: '0.0.0.3', area: 0 }], passiveInterfaces: [] } },
    R2: { interfaces: { 'Gi0/0': { ipAddress: '10.0.12.2', subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: '172.16.20.1', subnetMask: '255.255.255.0', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '10.0.12.0', wildcard: '0.0.0.3', area: 0 }, { network: '172.16.20.0', wildcard: '0.0.0.255', area: 0 }], passiveInterfaces: [] } },
  },
  faults: [
    {
      id: 'hd7-ospf-vlan',
      title: 'Mismatched OSPF Area + Access Port VLAN',
      difficulty: 'SECURITY',
      symptom: 'PC1 cannot resolve gateway or reach SRV1 over R1-R2 OSPF core.',
      rootCause: 'SW1:Fa0/1 was put in VLAN 99 and R2 transit network 10.0.12.0/30 was moved into Area 1.',
      fixHint: 'Verify `show vlan brief` on SW1 and `show ip ospf neighbor` / `show running-config` on R2.',
      mutations: [
        { type: 'set_switchport_vlan', device: 'SW1', interface: 'Fa0/1', vlanId: 99 },
        { type: 'set_ospf_area', device: 'R2', network: '10.0.12.0', area: 1 },
      ],
    },
  ],
  checks: [
    { id: 'c1', type: 'switchport_vlan', label: 'SW1 Fa0/1 in access VLAN 10', device: 'SW1', interface: 'Fa0/1', vlanId: 10 },
    { id: 'c2', type: 'ospf_neighbor', label: 'R1 forms FULL OSPF neighbor with R2', device: 'R1', neighborDevice: 'R2' },
    { id: 'c3', type: 'must_reach', label: 'PC1 reaches SRV1 end-to-end', fromDevice: 'PC1', toTarget: 'SRV1' },
  ],
});

pushHardFaultDrill({
  slug: 'hard-drill-8-multi-area-and-fw-zone-outage',
  title: 'Hard Drill 8: Multi-Area OSPF + FW Zone Outage',
  baseDevices: [
    { id: 'PC1', name: 'PC1', type: 'pc', x: 115, y: 185 },
    { id: 'R1', name: 'Branch-R1', type: 'router', x: 280, y: 185 },
    { id: 'R2', name: 'ABR-R2', type: 'router', x: 455, y: 185 },
    { id: 'FW1', name: 'Perimeter-FW', type: 'firewall', x: 630, y: 185 },
    { id: 'SRV1', name: 'Core-App', type: 'server', x: 790, y: 185 },
  ],
  baseLinks: [
    { from: ['PC1', 'Eth0'], to: ['R1', 'Gi0/0'] },
    { from: ['R1', 'Gi0/1'], to: ['R2', 'Gi0/0'] },
    { from: ['R2', 'Gi0/1'], to: ['FW1', 'Gi0/0'] },
    { from: ['FW1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
  ],
  baseInitial: {
    PC1: { defaultGateway: '10.10.1.1', interfaces: { Eth0: { ipAddress: '10.10.1.10', subnetMask: '255.255.255.0', adminUp: true } } },
    SRV1: { defaultGateway: '10.20.2.1', interfaces: { Eth0: { ipAddress: '10.20.2.100', subnetMask: '255.255.255.0', adminUp: true } } },
    R1: { interfaces: { 'Gi0/0': { ipAddress: '10.10.1.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.10.1', subnetMask: '255.255.255.252', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '10.10.1.0', wildcard: '0.0.0.255', area: 10 }, { network: '10.0.10.0', wildcard: '0.0.0.3', area: 10 }], passiveInterfaces: [] } },
    R2: { interfaces: { 'Gi0/0': { ipAddress: '10.0.10.2', subnetMask: '255.255.255.252', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.20.1', subnetMask: '255.255.255.252', adminUp: true } }, ospf: { processId: 1, networks: [{ network: '10.0.10.0', wildcard: '0.0.0.3', area: 10 }, { network: '10.0.20.0', wildcard: '0.0.0.3', area: 0 }], passiveInterfaces: [] } },
    FW1: {
      interfaces: { 'Gi0/0': { ipAddress: '10.0.20.2', subnetMask: '255.255.255.252', adminUp: true, aclIn: '10' }, 'Gi0/1': { ipAddress: '10.20.2.1', subnetMask: '255.255.255.0', adminUp: true } },
      ospf: { processId: 1, networks: [{ network: '10.0.20.0', wildcard: '0.0.0.3', area: 0 }, { network: '10.20.2.0', wildcard: '0.0.0.255', area: 0 }], passiveInterfaces: ['Gi0/1'] },
      acls: { '10': { id: '10', type: 'standard', rules: [{ action: 'permit', source: 'any' }] } },
    },
  },
  faults: [
    {
      id: 'hd8-multi',
      title: 'ABR Area Partition + FW Ingress Block',
      difficulty: 'SECURITY',
      symptom: 'PC1 traffic never reaches Core-App across ABR-R2 and Perimeter-FW.',
      rootCause: 'ABR-R2 10.0.20.0 was shifted to Area 99 and Perimeter-FW ACL 10 received a deny rule for 10.10.1.10.',
      fixHint: 'Fix R2 10.0.20.0/30 back to Area 0 and clear deny 10.10.1.10 on FW1 ACL 10.',
      mutations: [
        { type: 'set_ospf_area', device: 'R2', network: '10.0.20.0', area: 99 },
        { type: 'add_acl_rule', device: 'FW1', aclId: '10', action: 'deny', source: '10.10.1.10', wildcard: '0.0.0.0', prepend: true },
      ],
    },
  ],
  checks: [
    { id: 'c1', type: 'ospf_neighbor', label: 'Perimeter-FW forms OSPF neighbor with ABR-R2', device: 'FW1', neighborDevice: 'R2' },
    { id: 'c2', type: 'must_reach', label: 'PC1 reaches Core-App through ABR + FW', fromDevice: 'PC1', toTarget: 'SRV1' },
  ],
});

pushHardFaultDrill({
  slug: 'final-security-architect-4-layer-capstone',
  title: 'Final Architect Capstone: 4-Layer Core Outage',
  baseDevices: [
    { id: 'PC1', name: 'Sec-Client', type: 'pc', x: 110, y: 185 },
    { id: 'SW1', name: 'Access-SW1', type: 'l2switch', x: 265, y: 185 },
    { id: 'R1', name: 'Core-R1', type: 'router', x: 430, y: 185 },
    { id: 'FW1', name: 'Edge-FW1', type: 'firewall', x: 600, y: 185 },
    { id: 'SRV1', name: 'Vault-SRV', type: 'server', x: 775, y: 185 },
  ],
  baseLinks: [
    { from: ['PC1', 'Eth0'], to: ['SW1', 'Fa0/1'] },
    { from: ['SW1', 'Fa0/24'], to: ['R1', 'Gi0/0'] },
    { from: ['R1', 'Gi0/1'], to: ['FW1', 'Gi0/0'] },
    { from: ['FW1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
  ],
  baseInitial: {
    PC1: { defaultGateway: '192.168.100.1', interfaces: { Eth0: { ipAddress: '192.168.100.10', subnetMask: '255.255.255.0', adminUp: true } } },
    SRV1: { defaultGateway: '10.200.0.1', interfaces: { Eth0: { ipAddress: '10.200.0.50', subnetMask: '255.255.255.0', adminUp: true } } },
    SW1: { vlans: [{ id: 100, name: 'SEC_CORP' }], interfaces: { 'Fa0/1': { switchportMode: 'access', accessVlan: 100, portSecurity: { enabled: true, maxMac: 1, violation: 'shutdown' } }, 'Fa0/24': { switchportMode: 'trunk', trunkAllowedVlans: [100] } } },
    R1: { interfaces: { 'Gi0/0': { adminUp: true }, 'Gi0/0.100': { encapsulationDot1q: 100, ipAddress: '192.168.100.1', subnetMask: '255.255.255.0', adminUp: true }, 'Gi0/1': { ipAddress: '10.0.99.1', subnetMask: '255.255.255.252', adminUp: true } }, staticRoutes: [{ prefix: '10.200.0.0', mask: '255.255.255.0', nextHop: '10.0.99.2' }] },
    FW1: { domainName: 'sec.netgit.local', sshEnabled: true, sshUsers: [{ username: 'secadmin' }], vtyTransportInput: 'ssh', interfaces: { 'Gi0/0': { ipAddress: '10.0.99.2', subnetMask: '255.255.255.252', adminUp: true, aclIn: '100' }, 'Gi0/1': { ipAddress: '10.200.0.1', subnetMask: '255.255.255.0', adminUp: true } }, staticRoutes: [{ prefix: '192.168.100.0', mask: '255.255.255.0', nextHop: '10.0.99.1' }], acls: { '100': { id: '100', type: 'extended', rules: [{ action: 'permit', protocol: 'ip', source: '192.168.100.0', wildcard: '0.0.0.255', destination: '10.200.0.0', destWildcard: '0.0.0.255' }] } } },
  },
  faults: [
    {
      id: 'cap-4-layer',
      title: 'Simultaneous L1/L2/L3/Firewall Core Breach Recovery',
      difficulty: 'SECURITY',
      symptom: 'Complete loss of reachability to Vault-SRV following emergency quarantine changes.',
      rootCause: 'SW1:Fa0/1 was moved to VLAN 99, Core-R1:Gi0/1 was shutdown, FW1 return static route was deleted, and FW1 ACL 100 gained a top deny for Sec-Client.',
      fixHint: 'Work systematically bottom-up: SW1 VLAN 100 -> R1 Gi0/1 no shutdown -> FW1 return static route -> FW1 ACL 100 remove deny.',
      mutations: [
        { type: 'set_switchport_vlan', device: 'SW1', interface: 'Fa0/1', vlanId: 99 },
        { type: 'shutdown_interface', device: 'R1', interface: 'Gi0/1' },
        { type: 'remove_static_route', device: 'FW1', prefix: '192.168.100.0', mask: '255.255.255.0' },
        { type: 'add_acl_rule', device: 'FW1', aclId: '100', action: 'deny', source: '192.168.100.10', wildcard: '0.0.0.0', prepend: true },
      ],
    },
  ],
  checks: [
    { id: 'c1', type: 'port_security', label: 'SW1 Fa0/1 keeps Port-Security active', device: 'SW1', interface: 'Fa0/1' },
    { id: 'c2', type: 'switchport_vlan', label: 'SW1 Fa0/1 back in VLAN 100', device: 'SW1', interface: 'Fa0/1', vlanId: 100 },
    { id: 'c3', type: 'interface_up', label: 'Core-R1 Gi0/1 up/up', device: 'R1', interface: 'Gi0/1' },
    { id: 'c4', type: 'ssh_configured', label: 'Edge-FW1 SSHv2 management verified', device: 'FW1' },
    { id: 'c5', type: 'must_reach', label: 'Sec-Client reaches Vault-SRV across all 4 layers', fromDevice: 'PC1', toTarget: 'SRV1' },
  ],
});

pushLab(
  {
    slug: 'siem-syslog-alert-and-scan-triage',
    module: 18,
    difficulty: 'Advanced',
    estimatedMinutes: 10,
    title: 'SIEM Syslog Alert & Unauthorized Scan Triage',
    summary: 'SOC alert triage reveals Audit-Kali scanning Vault-DB while NGFW-1 mistakenly drops Sec-Admin syslog streams headed to SIEM-01.',
    objective: 'Reconfigure NGFW-1 ACL 105 to block Audit-Kali TCP:443 probes toward Vault-DB while restoring Sec-Admin UDP:514 telemetry to SIEM-01.',
    steps: [
      'Inspect `show access-lists` on NGFW-1 to spot the dropped UDP/514 rule and missing Kali quarantine.',
      'Reset ACL 105 (`no access-list 105`), deny Audit-Kali (`10.40.0.99`) -> Vault-DB (`10.50.0.200`) TCP:443, and permit `ip any any`.',
    ],
    hints: [
      'Syslog telemetry relies on UDP port 514; verify Sec-Admin -> SIEM-01 succeeds while Audit-Kali -> Vault-DB drops.',
      'Use `diagnose sys status` and `show access-lists` on NGFW-1.',
    ],
    walkthrough: [
      'NGFW-1: `no access-list 105` -> `access-list 105 deny tcp host 10.40.0.99 host 10.50.0.200 eq 443` -> `access-list 105 permit ip any any`',
    ],
    commandChips: [CHIPS.acl, CHIPS.ping],
    topology: {
      devices: [
        { id: 'SEC_PC', name: 'Sec-Admin', type: 'pc', x: 135, y: 110 },
        { id: 'KALI1', name: 'Audit-Kali', type: 'pc', catalogId: 'kali-auditor', x: 135, y: 265 },
        { id: 'SW1', name: 'SW-SOC', type: 'l2switch', x: 350, y: 185 },
        { id: 'FW1', name: 'NGFW-1', type: 'firewall', catalogId: 'firewall-ngfw', x: 555, y: 185 },
        { id: 'SIEM1', name: 'SIEM-01', type: 'server', catalogId: 'siem-node', x: 775, y: 110 },
        { id: 'DB1', name: 'Vault-DB', type: 'server', catalogId: 'db-server', x: 775, y: 265 },
      ],
      links: [
        { from: ['SEC_PC', 'Eth0'], to: ['SW1', 'Fa0/1'] },
        { from: ['KALI1', 'Eth0'], to: ['SW1', 'Fa0/2'] },
        { from: ['SW1', 'Fa0/24'], to: ['FW1', 'Gi0/0'] },
        { from: ['FW1', 'Gi0/1'], to: ['SIEM1', 'Eth0'] },
        { from: ['FW1', 'Gi0/2'], to: ['DB1', 'Eth0'] },
      ],
    },
    initialConfig: {
      SEC_PC: { defaultGateway: '10.40.0.1', interfaces: { Eth0: { ipAddress: '10.40.0.10', subnetMask: '255.255.255.0', adminUp: true } } },
      KALI1: { defaultGateway: '10.40.0.1', interfaces: { Eth0: { ipAddress: '10.40.0.99', subnetMask: '255.255.255.0', adminUp: true } } },
      SIEM1: { defaultGateway: '10.50.0.1', interfaces: { Eth0: { ipAddress: '10.50.0.100', subnetMask: '255.255.255.0', adminUp: true } } },
      DB1: { defaultGateway: '10.60.0.1', interfaces: { Eth0: { ipAddress: '10.60.0.200', subnetMask: '255.255.255.0', adminUp: true } } },
      FW1: {
        interfaces: {
          'Gi0/0': { ipAddress: '10.40.0.1', subnetMask: '255.255.255.0', adminUp: true, aclIn: '105' },
          'Gi0/1': { ipAddress: '10.50.0.1', subnetMask: '255.255.255.0', adminUp: true },
          'Gi0/2': { ipAddress: '10.60.0.1', subnetMask: '255.255.255.0', adminUp: true },
        },
        acls: {
          '105': {
            id: '105',
            type: 'extended',
            rules: [
              { action: 'deny', protocol: 'udp', source: '10.40.0.10', wildcard: '0.0.0.0', destination: '10.50.0.100', destWildcard: '0.0.0.0', destPort: 514 },
              { action: 'permit', protocol: 'ip', source: 'any', destination: 'any' },
            ],
          },
        },
      },
    },
    checks: [
      { id: 'c1', type: 'must_reach', label: 'Sec-Admin streams syslog UDP:514 to SIEM-01', fromDevice: 'SEC_PC', toTarget: 'SIEM1', protocol: 'udp', destPort: 514 },
      { id: 'c2', type: 'must_not_reach', label: 'Audit-Kali TCP:443 pivot to Vault-DB is blocked', fromDevice: 'KALI1', toTarget: 'DB1', protocol: 'tcp', destPort: 443 },
    ],
  },
  [{ op: 'cli', dev: 'FW1', cmds: ['en', 'conf t', 'no access-list 105', 'access-list 105 deny tcp host 10.40.0.99 host 10.60.0.200 eq 443', 'access-list 105 permit ip any any', 'end'] }]
);

pushHardFaultDrill({
  slug: 'hard-drill-9-edge-nat-acl-outage',
  title: 'Hard Drill 9: Edge NAT & Firewall Policy Outage',
  baseDevices: [
    { id: 'PC1', name: 'Branch-PC', type: 'pc', x: 135, y: 185 },
    { id: 'FW1', name: 'Edge-FW', type: 'firewall', catalogId: 'firewall-fortigate', x: 350, y: 185 },
    { id: 'R1', name: 'WAN-Core', type: 'router', x: 565, y: 185 },
    { id: 'SRV1', name: 'Cloud-API', type: 'server', catalogId: 'web-server', x: 775, y: 185 },
  ],
  baseLinks: [
    { from: ['PC1', 'Eth0'], to: ['FW1', 'Gi0/0'] },
    { from: ['FW1', 'Gi0/1'], to: ['R1', 'Gi0/0'] },
    { from: ['R1', 'Gi0/1'], to: ['SRV1', 'Eth0'] },
  ],
  baseInitial: {
    PC1: { defaultGateway: '192.168.55.1', interfaces: { Eth0: { ipAddress: '192.168.55.10', subnetMask: '255.255.255.0', adminUp: true } } },
    SRV1: { defaultGateway: '198.51.100.1', interfaces: { Eth0: { ipAddress: '198.51.100.55', subnetMask: '255.255.255.0', adminUp: true } } },
    FW1: {
      interfaces: {
        'Gi0/0': { ipAddress: '192.168.55.1', subnetMask: '255.255.255.0', adminUp: true, natRole: 'inside', aclIn: '100' },
        'Gi0/1': { ipAddress: '203.0.125.1', subnetMask: '255.255.255.252', adminUp: true, natRole: 'outside' },
      },
      staticRoutes: [{ prefix: '0.0.0.0', mask: '0.0.0.0', nextHop: '203.0.125.2' }],
      acls: {
        '1': { id: '1', type: 'standard', rules: [{ action: 'permit', source: '192.168.55.0', wildcard: '0.0.0.255' }] },
        '100': { id: '100', type: 'extended', rules: [{ action: 'permit', protocol: 'ip', source: 'any', destination: 'any' }] },
      },
      natOverload: [{ aclId: '1', interfaceName: 'Gi0/1' }],
    },
    R1: {
      interfaces: {
        'Gi0/0': { ipAddress: '203.0.125.2', subnetMask: '255.255.255.252', adminUp: true },
        'Gi0/1': { ipAddress: '198.51.100.1', subnetMask: '255.255.255.0', adminUp: true },
      },
    },
  },
  faults: [
    {
      id: 'hd9-wan-acl',
      title: 'Edge Firewall WAN Down & Prepended Deny',
      difficulty: 'SECURITY',
      symptom: 'Branch-PC cannot reach Cloud-API; Edge-FW Gi0/1 is down or ACL 100 drops branch traffic.',
      rootCause: 'Edge-FW Gi0/1 was shut down and ACL 100 received a top deny for 192.168.55.10.',
      fixHint: 'Run `no shutdown` on Edge-FW Gi0/1 and clear the rogue top deny in ACL 100.',
      mutations: [
        { type: 'shutdown_interface', device: 'FW1', interface: 'Gi0/1' },
        { type: 'add_acl_rule', device: 'FW1', aclId: '100', action: 'deny', source: '192.168.55.10', wildcard: '0.0.0.0', prepend: true },
      ],
    },
  ],
  checks: [
    { id: 'c1', type: 'interface_up', label: 'Edge-FW Gi0/1 up/up', device: 'FW1', interface: 'Gi0/1' },
    { id: 'c2', type: 'nat_configured', label: 'Edge-FW NAT roles & PAT overload configured', device: 'FW1', insideInterface: 'Gi0/0', outsideInterface: 'Gi0/1' },
    { id: 'c3', type: 'must_reach', label: 'Branch-PC reaches Cloud-API over PAT', fromDevice: 'PC1', toTarget: 'SRV1' },
  ],
});

const ROLE_LABELS = {
  router: 'Router',
  l2switch: 'L2 Switch',
  l3switch: 'L3 Switch',
  firewall: 'Firewall',
  pc: 'Workstation',
  laptop: 'Laptop',
  server: 'Server',
  ap: 'Wireless AP',
};

function maskToPrefix(mask) {
  if (!mask) return '';
  const bits = mask
    .split('.')
    .map((n) => Number(n).toString(2).padStart(8, '0'))
    .join('');
  const idx = bits.indexOf('0');
  return '/' + (idx === -1 ? 32 : idx);
}

function buildScenarioText(lab) {
  const ctx = MODULE_CONTEXT[lab.module];
  const devNames = (lab.topology?.devices ?? []).map((d) => d.name);
  const devList =
    devNames.length > 3
      ? `${devNames.slice(0, 3).join(', ')}, and ${devNames.length - 3} more node(s)`
      : devNames.join(', ');
  const isFault = Boolean(lab.faults && lab.faults.length > 0);
  if (isFault) {
    const f = lab.faults[0];
    return `${ctx.domainStory} Across ${devList}, an unplanned configuration drift or link disruption just triggered an active incident: "${f.symptom}" Without methodical bottom-up verification, downstream hosts fail silently or bypass intended policies. Your task is to inspect live device state, pinpoint the root cause, and restore verified behavior while keeping security controls intact.`;
  }
  return `${ctx.domainStory} In this scenario involving ${devList}, your objective is straightforward: ${lab.objective} Completing every verification check guarantees deterministic L1–L3 forwarding before handing the topology over to live production traffic.`;
}

function buildAddressingGuide(lab) {
  const rows = [];
  const devices = lab.topology?.devices ?? [];
  const links = lab.topology?.links ?? [];
  const init = lab.initialConfig ?? {};
  const ops = solvers[lab.id] ?? [];

  for (const dev of devices) {
    const cfg = init[dev.id] ?? {};
    const cfgIfaces = cfg.interfaces ?? {};
    const ifaceSet = new Set(Object.keys(cfgIfaces));

    for (const l of links) {
      if (l.from[0] === dev.id) ifaceSet.add(l.from[1]);
      if (l.to[0] === dev.id) ifaceSet.add(l.to[1]);
    }
    for (const chk of lab.checks ?? []) {
      if (chk.device === dev.id && chk.interface) ifaceSet.add(chk.interface);
      if (chk.fromDevice === dev.id && chk.fromInterface) ifaceSet.add(chk.fromInterface);
      if (chk.toDevice === dev.id && chk.toInterface) ifaceSet.add(chk.toInterface);
      if (chk.device === dev.id && chk.insideInterface) ifaceSet.add(chk.insideInterface);
      if (chk.device === dev.id && chk.outsideInterface) ifaceSet.add(chk.outsideInterface);
    }
    if (ifaceSet.size === 0) {
      const def =
        dev.type === 'pc' || dev.type === 'server'
          ? 'Eth0'
          : dev.type === 'laptop' || dev.type === 'ap'
            ? 'Wlan0'
            : dev.type === 'l2switch'
              ? 'Fa0/1'
              : 'Gi0/0';
      ifaceSet.add(def);
    }

    for (const ifaceName of ifaceSet) {
      const icfg = cfgIfaces[ifaceName] ?? {};
      const ipMatchCheck = (lab.checks ?? []).find(
        (c) =>
          c.type === 'ip_matches' &&
          c.device === dev.id &&
          (c.interface === ifaceName ||
            (!c.interface && (ifaceName === 'Eth0' || ifaceName === 'Wlan0')))
      );
      const ipSolver = ops.find(
        (o) =>
          (o.op === 'ip' && o.dev === dev.id && o.iface === ifaceName) ||
          (o.op === 'pc' && o.dev === dev.id && (ifaceName === 'Eth0' || ifaceName === 'Wlan0'))
      );

      let ipOrMask = '—';
      if (icfg.ipAddress) {
        ipOrMask = `${icfg.ipAddress}${maskToPrefix(icfg.subnetMask ?? '255.255.255.0')}`;
      } else if (ipMatchCheck?.ip) {
        ipOrMask = `${ipMatchCheck.ip}${maskToPrefix(ipMatchCheck.mask ?? '255.255.255.0')} (target)`;
      } else if (ipSolver?.ip) {
        ipOrMask = `${ipSolver.ip}${maskToPrefix(ipSolver.mask ?? '255.255.255.0')} (target)`;
      } else if (dev.type === 'l2switch') {
        ipOrMask = 'L2 Switchport';
      } else if ((lab.checks ?? []).some((c) => c.type === 'dhcp_lease' && c.device === dev.id)) {
        ipOrMask = 'DHCP Client';
      } else {
        ipOrMask = 'Unassigned';
      }

      const zoneParts = [];
      if (icfg.switchportMode === 'trunk') {
        const vl = icfg.trunkAllowedVlans?.length ? icfg.trunkAllowedVlans.join(',') : 'All';
        zoneParts.push(`Trunk (${vl})`);
      } else if (icfg.accessVlan) {
        zoneParts.push(`VLAN ${icfg.accessVlan}`);
      } else if (icfg.encapsulationDot1q) {
        zoneParts.push(`802.1Q VLAN ${icfg.encapsulationDot1q}`);
      }
      if (icfg.nativeVlan) zoneParts.push(`Native ${icfg.nativeVlan}`);
      if (icfg.natRole) zoneParts.push(`NAT ${icfg.natRole}`);
      if (icfg.aclIn) zoneParts.push(`ACL ${icfg.aclIn} In`);
      if (icfg.aclOut) zoneParts.push(`ACL ${icfg.aclOut} Out`);
      if (cfg.defaultGateway && (ifaceName === 'Eth0' || ifaceName === 'Wlan0')) {
        zoneParts.push(`GW ${cfg.defaultGateway}`);
      }
      const vlanOrZone =
        zoneParts.length > 0
          ? zoneParts.join(' · ')
          : dev.type === 'l2switch'
            ? 'VLAN 1 Default'
            : dev.type === 'router' || dev.type === 'firewall' || dev.type === 'l3switch'
              ? 'L3 Routed'
              : 'LAN Host';

      let cableHint = 'Unplugged / Optional';
      const wired = links.find(
        (l) =>
          (l.from[0] === dev.id && l.from[1] === ifaceName) ||
          (l.to[0] === dev.id && l.to[1] === ifaceName)
      );
      if (wired) {
        const peer = wired.from[0] === dev.id && wired.from[1] === ifaceName ? wired.to : wired.from;
        cableHint = `${wired.cableType ?? 'patch'} -> ${peer[0]}:${peer[1]}`;
      } else {
        const reqLink = (lab.checks ?? []).find(
          (c) =>
            c.type === 'link_exists' &&
            ((c.fromDevice === dev.id && (!c.fromInterface || c.fromInterface === ifaceName)) ||
              (c.toDevice === dev.id && (!c.toInterface || c.toInterface === ifaceName)))
        );
        if (reqLink) {
          const peer =
            reqLink.fromDevice === dev.id
              ? `${reqLink.toDevice}:${reqLink.toInterface ?? 'any'}`
              : `${reqLink.fromDevice}:${reqLink.fromInterface ?? 'any'}`;
          cableHint = `Wire ${reqLink.cableType ?? 'patch'} -> ${peer}`;
        }
      }

      rows.push({
        device: dev.name,
        role: ROLE_LABELS[dev.type] ?? dev.type,
        interfaceName: ifaceName,
        ipOrMask,
        vlanOrZone,
        cableHint,
      });
    }
  }
  return rows;
}

function buildStepInstruction(lab, chk, idx) {
  const existingStep = (lab.steps ?? [])[idx];
  switch (chk.type) {
    case 'link_exists':
      return `Use Plug Cable or drag between ${chk.fromDevice}:${chk.fromInterface ?? 'port'} and ${chk.toDevice}:${chk.toInterface ?? 'port'}${chk.cableType ? ` (${chk.cableType})` : ''} until link status is connected.`;
    case 'interface_up':
      return `Select ${chk.device}, open Ports tab or CLI interface ${chk.interface}, and ensure administrative state is up (no shutdown) with a connected peer link.`;
    case 'admin_down':
      return `Quarantine ${chk.device}:${chk.interface} via Ports tab (Admin Down) or CLI shutdown to isolate unused/rogue links.`;
    case 'ip_matches':
      return chk.field === 'defaultGateway'
        ? `Set ${chk.device} Default Gateway to ${chk.ip} in the IP & VLANs tab or PC Settings form.`
        : `Assign IPv4 ${chk.ip}${chk.mask ? ` / ${chk.mask}` : ''} to ${chk.device}${chk.interface ? `:${chk.interface}` : ''} and verify link protocol up.`;
    case 'vlan_exists':
      return `Create VLAN ${chk.vlanId}${chk.name ? ` named ${chk.name}` : ''} on ${chk.device} via IP & VLANs or CLI vlan ${chk.vlanId}.`;
    case 'switchport_vlan':
      return `Configure ${chk.device}:${chk.interface} as ${chk.mode ?? 'access'}${chk.vlanId ? ` in VLAN ${chk.vlanId}` : ''} via Ports tab or CLI.`;
    case 'trunk_allows_vlan':
      return `Verify 802.1Q trunk ${chk.device}:${chk.interface} permits VLAN ${chk.vlanId} across the uplink.`;
    case 'native_vlan':
      return `Set 802.1Q native VLAN on ${chk.device}:${chk.interface} to VLAN ${chk.vlanId} (switchport trunk native vlan ${chk.vlanId}).`;
    case 'port_security':
      return `Enable switchport port-security on ${chk.device}:${chk.interface}${chk.maxMac ? ` with maximum ${chk.maxMac}` : ''}.`;
    case 'route_exists':
      return `Ensure ${chk.device} routing table contains ${chk.prefix}/${maskToPrefix(chk.mask).slice(1)}${chk.nextHop ? ` via ${chk.nextHop}` : ''}.`;
    case 'ospf_neighbor':
      return `Verify OSPF process on ${chk.device} forms a FULL neighbor adjacency${chk.neighborDevice ? ` with ${chk.neighborDevice}` : ''}.`;
    case 'ospf_passive':
      return `Mark LAN edge ${chk.device}:${chk.interface} passive inside OSPF config (passive-interface ${chk.interface}).`;
    case 'must_reach':
      return `Send PDU or ping from ${chk.fromDevice} to ${chk.toTarget}${chk.protocol === 'tcp' ? ` (TCP:${chk.destPort ?? 80})` : chk.protocol === 'udp' ? ` (UDP:${chk.destPort ?? 53})` : ''} and verify bidirectional reply.`;
    case 'must_not_reach':
      return `Test policy enforcement from ${chk.fromDevice} to ${chk.toTarget}${chk.destPort ? ` (port ${chk.destPort})` : ''} and confirm Packets inspector shows blocked/dropped traffic.`;
    case 'dhcp_lease':
      return `Verify ${chk.device} receives or assigns an active IPv4 lease inside ${chk.network}/${maskToPrefix(chk.mask).slice(1)}.`;
    case 'nat_configured':
      return `Verify ${chk.device} marks ${chk.insideInterface} as ip nat inside and ${chk.outsideInterface} as ip nat outside with translation rules.`;
    case 'ssh_configured':
      return `Confirm ${chk.device} has a domain name, SSH user, SSH enabled, and VTY lines set to transport input ssh.`;
    case 'hostname_matches':
      return `Rename ${chk.device} hostname to ${chk.hostname} in visual device identity or global config.`;
    case 'config_saved':
      return `Run Save Startup Config (or copy running-config startup-config) on ${chk.device}.`;
    default:
      return existingStep ?? chk.label;
  }
}

function buildLabBriefing(lab, prevLab) {
  const mod = MODULES[lab.module];
  const ctx = MODULE_CONTEXT[lab.module];
  const objectives = [lab.objective];
  for (const chk of lab.checks ?? []) {
    const item = `Confirm: ${chk.label}`;
    if (!objectives.includes(item)) objectives.push(item);
  }
  const prerequisites = [];
  if (prevLab) {
    prerequisites.push(
      `Pass Lab ${String(prevLab.order).padStart(3, '0')}: ${prevLab.title} (or toggle Review Mode in Settings).`
    );
  }
  prerequisites.push(`Review ${mod.title} theory (${ctx.conceptSummary}).`);

  return {
    scenario: buildScenarioText(lab),
    objectives,
    addressingGuide: buildAddressingGuide(lab),
    stepTasks: (lab.checks ?? []).map((chk, idx) => ({
      step: idx + 1,
      checkId: chk.id,
      title: chk.label,
      instruction: buildStepInstruction(lab, chk, idx),
    })),
    prerequisites,
    learnModuleLink: {
      module: lab.module,
      title: mod.title,
      conceptSummary: ctx.conceptSummary,
    },
  };
}

// Synthesize rich structured LabBriefing fields for every generated lab
for (let i = 0; i < labs.length; i++) {
  labs[i].briefing = buildLabBriefing(labs[i], i > 0 ? labs[i - 1] : null);
}

// Clean previously generated *.json in packages/labs/*.json first
for (const f of fs.readdirSync(OUT_DIR)) {
  if (f.endsWith('.json') && f !== 'package.json') {
    fs.unlinkSync(path.join(OUT_DIR, f));
  }
}

for (const lab of labs) {
  fs.writeFileSync(path.join(OUT_DIR, `${lab.id}.json`), JSON.stringify(lab, null, 2) + '\n', 'utf8');
}
fs.writeFileSync(SOLVER_OUT, JSON.stringify(solvers, null, 2) + '\n', 'utf8');

console.log(`Generated ${labs.length} labs into ${OUT_DIR}`);
for (let m = 1; m <= 18; m++) {
  const cnt = labs.filter((l) => l.module === m).length;
  console.log(`  Module ${String(m).padStart(2, '0')} (${MODULES[m].track}): ${cnt} labs`);
}
