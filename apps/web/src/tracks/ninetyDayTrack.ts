import { LabDefinition } from '@netgit/engine';

export interface SprintWeekTemplate {
  week: number;
  phaseNumber: 1 | 2 | 3 | 4;
  phaseTitle: string;
  title: string;
  focusSummary: string;
  dayRange: string;
  minOrder: number;
  maxOrder: number;
}

export interface GuidedSprintWeek extends SprintWeekTemplate {
  labs: LabDefinition[];
}

export const NINETY_DAY_PHASES: Array<{
  phaseNumber: 1 | 2 | 3 | 4;
  weeksLabel: string;
  title: string;
  summary: string;
}> = [
  {
    phaseNumber: 1,
    weeksLabel: 'Weeks 1–3',
    title: 'Layer 1–2 & Cabling Foundations',
    summary: 'Physical boundaries, cabling media, MACs, RFC1918 IPv4, CIDR subnetting, CLI basics & DHCP.',
  },
  {
    phaseNumber: 2,
    weeksLabel: 'Weeks 4–6',
    title: 'VLANs, STP & Inter-VLAN Switching',
    summary: 'Departmental VLANs, 802.1Q trunks, Router-on-a-Stick, L3 SVIs, STP loop guard & LACP.',
  },
  {
    phaseNumber: 3,
    weeksLabel: 'Weeks 7–9',
    title: 'Core Routing & WAN NAT',
    summary: 'Static/default routes, single & multi-area OSPF ABRs, HSRP/VRRP transit core, Static NAT & PAT.',
  },
  {
    phaseNumber: 4,
    weeksLabel: 'Weeks 10–12',
    title: 'ACLs, VPN, Firewall & Troubleshooting',
    summary: 'SSHv2 hardening, extended ACLs, DMZ firewalls, L2 port-security, IPsec tunnels & capstones.',
  },
];

export const NINETY_DAY_SPRINTS: SprintWeekTemplate[] = [
  {
    week: 1,
    phaseNumber: 1,
    phaseTitle: 'Layer 1–2 & Cabling',
    title: 'Network Scope, Cables & Port LEDs',
    focusSummary: 'Wire PAN/LAN/WAN links, RJ45, console, crossover, SFP fiber, and Wi-Fi AP bridges.',
    dayRange: 'Days 1–7',
    minOrder: 1,
    maxOrder: 13,
  },
  {
    week: 2,
    phaseNumber: 1,
    phaseTitle: 'Layer 1–2 & Cabling',
    title: 'NICs, RFC1918 IPv4 & Binary CIDR',
    focusSummary: 'Assign workstation IPs, practice /25–/28 subnet splits, and resolve subnet mismatches.',
    dayRange: 'Days 8–14',
    minOrder: 14,
    maxOrder: 26,
  },
  {
    week: 3,
    phaseNumber: 1,
    phaseTitle: 'Layer 1–2 & Cabling',
    title: 'Default Gateways, IOS CLI & DHCP',
    focusSummary: 'Navigate IOS modes, enable interfaces, configure router DHCP pools, and verify ARP.',
    dayRange: 'Days 15–21',
    minOrder: 27,
    maxOrder: 38,
  },
  {
    week: 4,
    phaseNumber: 2,
    phaseTitle: 'VLANs, STP & Inter-VLAN',
    title: 'DHCP Renewal & Layer 2 VLAN Switching',
    focusSummary: 'Verify DNS/DHCP leases, build named campus VLANs, and isolate department switchports.',
    dayRange: 'Days 22–29',
    minOrder: 39,
    maxOrder: 51,
  },
  {
    week: 5,
    phaseNumber: 2,
    phaseTitle: 'VLANs, STP & Inter-VLAN',
    title: '802.1Q Trunks, ROAS & L3 SVIs',
    focusSummary: 'Pass multi-VLAN traffic across trunk uplinks, Router-on-a-Stick subinterfaces, and SVIs.',
    dayRange: 'Days 30–37',
    minOrder: 52,
    maxOrder: 64,
  },
  {
    week: 6,
    phaseNumber: 2,
    phaseTitle: 'VLANs, STP & Inter-VLAN',
    title: 'Spanning Tree, PortFast, LACP & Early Routes',
    focusSummary: 'Elect STP root bridges, prevent switching loops, bundle EtherChannel, and start L3 routes.',
    dayRange: 'Days 38–45',
    minOrder: 65,
    maxOrder: 76,
  },
  {
    week: 7,
    phaseNumber: 3,
    phaseTitle: 'Routing & NAT',
    title: 'Multi-Hop Static & Single-Area OSPF',
    focusSummary: 'Build full return paths, configure OSPF Area 0 adjacencies, router IDs, and passive LANs.',
    dayRange: 'Days 46–53',
    minOrder: 77,
    maxOrder: 89,
  },
  {
    week: 8,
    phaseNumber: 3,
    phaseTitle: 'Routing & NAT',
    title: 'Multi-Area OSPF ABRs & Redundant Core',
    focusSummary: 'Bridge Area 0 and regional /29 ABR areas with HSRP/VRRP core gateway resilience.',
    dayRange: 'Days 54–60',
    minOrder: 90,
    maxOrder: 101,
  },
  {
    week: 9,
    phaseNumber: 3,
    phaseTitle: 'Routing & NAT',
    title: 'WAN Failover, Static DMZ NAT & PAT Overload',
    focusSummary: 'Configure NAT inside/outside interfaces, overload PAT ACLs, and publish DMZ static 1:1 hosts.',
    dayRange: 'Days 61–67',
    minOrder: 102,
    maxOrder: 112,
  },
  {
    week: 10,
    phaseNumber: 4,
    phaseTitle: 'ACLs, VPN, Firewall & Troubleshooting',
    title: 'SSHv2 Lockdown & Standard/Extended ACLs',
    focusSummary: 'Enforce RSA SSH management, retire plaintext Telnet, and deploy protocol/port ACL rules.',
    dayRange: 'Days 68–75',
    minOrder: 113,
    maxOrder: 125,
  },
  {
    week: 11,
    phaseNumber: 4,
    phaseTitle: 'ACLs, VPN, Firewall & Troubleshooting',
    title: 'Zero-Trust DMZ, Port-Security & Native VLAN',
    focusSummary: 'Secure TCP 22/443/UDP 53 boundaries, quarantine unused switchports, and block VLAN hopping.',
    dayRange: 'Days 76–83',
    minOrder: 126,
    maxOrder: 137,
  },
  {
    week: 12,
    phaseNumber: 4,
    phaseTitle: 'ACLs, VPN, Firewall & Troubleshooting',
    title: 'Site-to-Site IPsec VPN & Multi-Layer Capstones',
    focusSummary: 'Establish encrypted branch VPN paths and resolve simultaneous 4-layer red/blue outages.',
    dayRange: 'Days 84–90',
    minOrder: 138,
    maxOrder: 150,
  },
];

export function buildNinetyDayRoadmap(labs: LabDefinition[]): GuidedSprintWeek[] {
  return NINETY_DAY_SPRINTS.map((tpl) => ({
    ...tpl,
    labs: labs
      .filter((l) => l.order >= tpl.minOrder && l.order <= tpl.maxOrder)
      .sort((a, b) => a.order - b.order),
  }));
}

export function getActiveSprintWeek(
  roadmap: GuidedSprintWeek[],
  completedLabIds: string[]
): number {
  const completedSet = new Set(completedLabIds);
  const active = roadmap.find((week) => week.labs.some((lab) => !completedSet.has(lab.id)));
  return active ? active.week : roadmap[roadmap.length - 1]?.week ?? 1;
}
