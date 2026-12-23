import { TrackId } from '@netgit/engine';

export interface TierMeta {
  id: TrackId;
  tierLabel: string;
  title: string;
  description: string;
  modules: number[];
}

export interface ModuleMeta {
  module: number;
  title: string;
  track: TrackId;
  tierLabel: string;
  labCount: number;
  focus: string;
}

export const CURRICULUM_TIERS: TierMeta[] = [
  {
    id: 'ZERO',
    tierLabel: 'Tier 0 · Zero-to-Basics',
    title: 'Absolute Zero (No Prior Networking)',
    description:
      'Micro-labs introducing what networks are (PAN/LAN/MAN/WAN), physical media & LEDs, MAC addresses, binary CIDR, and first NIC IPv4 setup.',
    modules: [1, 2, 3],
  },
  {
    id: 'CCENT',
    tierLabel: 'Tier 1 · Foundations',
    title: 'Foundations (CCENT)',
    description:
      'IPv4 subnetting, default gateways, ARP, ping/traceroute, IOS CLI navigation, saving startup configs, and router DHCP pools.',
    modules: [4, 5, 6],
  },
  {
    id: 'CCNA',
    tierLabel: 'Tier 2 · Switching & Routing',
    title: 'Core Switching & Routing (CCNA)',
    description:
      'VLAN segmentation, 802.1Q trunks, Router-on-a-Stick, L3 SVIs, STP Root/PortFast, LACP EtherChannel, static routes, and single-area OSPF.',
    modules: [7, 8, 9, 10, 11],
  },
  {
    id: 'CCNP',
    tierLabel: 'Tier 3 · Enterprise & WAN',
    title: 'Enterprise & WAN (CCNP)',
    description:
      'Multi-area OSPF ABR design, active/standby gateway core redundancy, static + OSPF redistribution concepts, Static DMZ NAT, and PAT overload.',
    modules: [12, 13, 14],
  },
  {
    id: 'SECURITY',
    tierLabel: 'Tier 4 · Hard Security',
    title: 'Hard Security & Defense Track',
    description:
      'SSHv2/VTY hardening, standard/extended firewall rules, L2 port-security & native-VLAN defense, IPsec tunnel routing, and multi-fault red/blue capstones.',
    modules: [15, 16, 17, 18],
  },
];

export const CURRICULUM_MODULES: ModuleMeta[] = [
  {
    module: 1,
    title: 'Module 1: What Is a Network & Types',
    track: 'ZERO',
    tierLabel: 'Tier 0',
    labCount: 6,
    focus: 'Node links, PAN/LAN/MAN/WAN boundaries, switches vs routers',
  },
  {
    module: 2,
    title: 'Module 2: Physical Media, Connectors & LEDs',
    track: 'ZERO',
    tierLabel: 'Tier 0',
    labCount: 7,
    focus: 'Console vs patch, RJ45, crossover, fiber SFP, Wi-Fi AP, port LEDs',
  },
  {
    module: 3,
    title: 'Module 3: NICs, MACs, IPv4 & Binary CIDR',
    track: 'ZERO',
    tierLabel: 'Tier 0',
    labCount: 7,
    focus: 'RFC1918 LAN IPs, binary subnet split (/25 /26), broadcast guard',
  },
  {
    module: 4,
    title: 'Module 4: Subnetting, ARP & Default Gateways',
    track: 'CCENT',
    tierLabel: 'Tier 1',
    labCount: 8,
    focus: 'Subnet masks, L3 gateways, ARP resolution, ping/traceroute triage',
  },
  {
    module: 5,
    title: 'Module 5: IOS CLI Modes & Interface Control',
    track: 'CCENT',
    tierLabel: 'Tier 1',
    labCount: 8,
    focus: 'User/Priv/Config modes, no shutdown, show commands, save NVRAM',
  },
  {
    module: 6,
    title: 'Module 6: Core Services — DHCP & DNS Discovery',
    track: 'CCENT',
    tierLabel: 'Tier 1',
    labCount: 9,
    focus: 'DHCP pools, excluded ranges, gateway/DNS options, client lease',
  },
  {
    module: 7,
    title: 'Module 7: Layer 2 Switching & VLANs',
    track: 'CCNA',
    tierLabel: 'Tier 2',
    labCount: 8,
    focus: 'MAC forwarding, named VLANs, access ports, departmental isolation',
  },
  {
    module: 8,
    title: 'Module 8: 802.1Q Trunks & Inter-VLAN Routing',
    track: 'CCNA',
    tierLabel: 'Tier 2',
    labCount: 8,
    focus: 'Trunk links, allowed VLAN pruning, ROAS subinterfaces, L3 SVIs',
  },
  {
    module: 9,
    title: 'Module 9: Spanning Tree (STP) & Redundancy',
    track: 'CCNA',
    tierLabel: 'Tier 2',
    labCount: 8,
    focus: 'Loop blocking, Root Bridge priority, PortFast, LACP EtherChannel',
  },
  {
    module: 10,
    title: 'Module 10: Static Routing & Default Paths',
    track: 'CCNA',
    tierLabel: 'Tier 2',
    labCount: 9,
    focus: 'Next-hop static routes, return paths, multi-hop chains, 0.0.0.0/0',
  },
  {
    module: 11,
    title: 'Module 11: Dynamic Routing — Single-Area OSPF',
    track: 'CCNA',
    tierLabel: 'Tier 2',
    labCount: 9,
    focus: 'OSPF Area 0 neighbors, Router-ID, wildcards, passive-interface',
  },
  {
    module: 12,
    title: 'Module 12: Multi-Area OSPF & Enterprise Design',
    track: 'CCNP',
    tierLabel: 'Tier 3',
    labCount: 9,
    focus: 'Area 0 + Area 10/20 ABRs, /29 wildcards, inter-area convergence',
  },
  {
    module: 13,
    title: 'Module 13: Redundant Gateways & Core Transit',
    track: 'CCNP',
    tierLabel: 'Tier 3',
    labCount: 8,
    focus: 'HSRP/VRRP core gateway resilience, SVI+router transit, failover',
  },
  {
    module: 14,
    title: 'Module 14: WAN Edge, Static NAT & PAT Overload',
    track: 'CCNP',
    tierLabel: 'Tier 3',
    labCount: 10,
    focus: 'NAT inside/outside roles, PAT overload ACLs, 1:1 DMZ web NAT',
  },
  {
    module: 15,
    title: 'Module 15: Device Hardening, SSHv2 & AAA Access',
    track: 'SECURITY',
    tierLabel: 'Tier 4 · Hard',
    labCount: 9,
    focus: 'RSA SSHv2 lockdown, banning Telnet, management VLAN isolation',
  },
  {
    module: 16,
    title: 'Module 16: ACLs & Zone Firewall Filtering',
    track: 'SECURITY',
    tierLabel: 'Tier 4 · Hard',
    labCount: 12,
    focus: 'Standard/Extended TCP/UDP/ICMP ACLs, DMZ policies, implicit deny',
  },
  {
    module: 17,
    title: 'Module 17: L2 Security, Spoofing & IPsec VPN Paths',
    track: 'SECURITY',
    tierLabel: 'Tier 4 · Hard',
    labCount: 10,
    focus: 'Port-security, unused port quarantine, native VLAN, VPN peer transit',
  },
  {
    module: 18,
    title: 'Module 18: Hard Red/Blue Fault Drills & Capstones',
    track: 'SECURITY',
    tierLabel: 'Tier 4 · Hard',
    labCount: 11,
    focus: 'Multi-fault L1/L2/L3 outages, SIEM/ACL triage, capstone drills',
  },
];

export const PUBLIC_REFERENCES = [
  'Cisco CCNA (200-301) & CCNP ENCOR (350-401) public exam topic blueprints',
  'Containerlab declarative YAML topology conventions (containerlab.dev)',
  'Open networking lab UX inspirations (netdrill.certblueprint.com, Packet Tracer)',
];
