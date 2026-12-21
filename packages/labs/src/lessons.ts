import { TrackId } from '@netgit/engine';

export interface LessonSection {
  heading: string;
  summary: string;
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
  callout?: string;
}

export interface KnowledgeQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ModuleLesson {
  module: number;
  title: string;
  track: TrackId;
  estimatedMinutes: number;
  overview: string;
  sections: LessonSection[];
  questions: KnowledgeQuestion[];
}

export const MODULE_LESSONS: Record<number, ModuleLesson> = {
  1: {
    module: 1,
    title: 'Module 1: What Is a Network & Types',
    track: 'ZERO',
    estimatedMinutes: 5,
    overview:
      'Zero-prior-knowledge start: how standalone hosts connect into local networks (PAN/LAN), campus meshes (MAN), and routed enterprise links (WAN).',
    sections: [
      {
        heading: 'What Is a Computer Network?',
        summary:
          'A network connects two or more endpoints over a shared transmission medium so they can exchange packets reliably.',
        bullets: [
          'Host / Endpoint: PC, Laptop, or Server generating and receiving application traffic.',
          'Switch (Layer 2): Connects endpoints inside the same local subnet (LAN).',
          'Router (Layer 3): Connects separate LAN subnets across branches or to the Internet (WAN).',
        ],
      },
      {
        heading: 'Network Scopes: PAN, LAN, MAN & WAN',
        summary: 'Networks are classified by physical footprint and administrative boundary.',
        table: {
          headers: ['Type', 'Scope', 'Typical Devices'],
          rows: [
            ['PAN', 'Personal workspace (~10 m)', 'Laptop + Phone / Local peripherals'],
            ['LAN', 'Home, room, or office floor', 'Switch, Access Point, PCs, Server'],
            ['MAN', 'Multiple buildings across a campus/city', 'L3 Core Switch + Fiber uplinks'],
            ['WAN', 'Branches separated by city/country', 'Routers, Firewalls, ISP Circuits'],
          ],
        },
      },
    ],
    questions: [
      {
        id: 'm1-q1',
        prompt: 'Which device forwards traffic between two different IP subnets (for example LAN A and LAN B)?',
        options: ['Cat6 Patch Cable', 'Layer 2 Access Switch', 'Router', 'RJ45 Keystone Jack'],
        correctIndex: 2,
        explanation: 'A Router makes Layer 3 IP forwarding decisions across distinct subnets.',
      },
      {
        id: 'm1-q2',
        prompt: 'Which network scope best describes PCs and a switch inside a single office suite?',
        options: ['WAN', 'LAN', 'PAN', 'CAN-BGP'],
        correctIndex: 1,
        explanation: 'LAN (Local Area Network) covers a single building, room, or office.',
      },
    ],
  },

  2: {
    module: 2,
    title: 'Module 2: Physical Media, Connectors & LEDs',
    track: 'ZERO',
    estimatedMinutes: 6,
    overview:
      'Match physical ports to the right cables (Patch, Crossover, Fiber SFP, Console, Wireless) and read hardware LED link indicators.',
    sections: [
      {
        heading: 'Physical Ports & Cable Types',
        summary: 'Using the wrong media or leaving an interface shut down keeps Layer 1 offline.',
        bullets: [
          'Cat6 Patch (straight-through): `Eth0`/`Gi0/0`/`Fa0/1` RJ45 Ethernet ports (green LED when up).',
          'Rollover Console: Serial out-of-band CLI management (`RS232` <-> `Con0`, cyan LED).',
          'Fiber SFP: High-speed optical switch uplinks (`1000Mbps+`, cyan-blue link badge).',
          'Wireless (`Wlan0`): Associates Laptops directly to a Wireless Access Point (`AP`).',
        ],
        callout: 'Both connected ports must be `Admin Up` (`no shutdown`) for green Ethernet LEDs to illuminate.',
      },
    ],
    questions: [
      {
        id: 'm2-q1',
        prompt: 'Which cable connects a PC RS232 port to a Router Console (Con0) port for out-of-band CLI?',
        options: ['Fiber SFP', 'Rollover Console Cable', 'Crossover Ethernet', 'Coax RF'],
        correctIndex: 1,
        explanation: 'Out-of-band serial CLI configuration uses a Console rollover cable (`RS232` <-> `Con0`).',
      },
      {
        id: 'm2-q2',
        prompt: 'A Switch `Fa0/1` shows `notconnect`. What does that indicate?',
        options: ['OSPF area mismatch', 'No physical cable is plugged into Fa0/1', 'ACL deny', 'Duplicate IP'],
        correctIndex: 1,
        explanation: '`notconnect` indicates an admin-up switch port with no physical cable attached.',
      },
    ],
  },

  3: {
    module: 3,
    title: 'Module 3: NICs, MACs, IPv4 & Binary CIDR',
    track: 'ZERO',
    estimatedMinutes: 6,
    overview:
      'Understand hardware MAC addresses, IPv4 32-bit addresses, RFC1918 private blocks, and binary subnet masks (/24, /25, /26).',
    sections: [
      {
        heading: 'MAC vs IPv4 & CIDR Splits',
        summary: 'MAC addresses identify a NIC on the local wire; IPv4 identifies logical networks and hosts.',
        table: {
          headers: ['CIDR', 'Subnet Mask', 'Usable Hosts'],
          rows: [
            ['/24', '255.255.255.0', '254 hosts'],
            ['/25', '255.255.255.128', '126 hosts per half'],
            ['/26', '255.255.255.192', '62 hosts per quarter'],
            ['/30', '255.255.255.252', '2 point-to-point router IPs'],
          ],
        },
        callout: 'Never assign the first address (Network ID) or last address (Broadcast) to a host NIC.',
      },
    ],
    questions: [
      {
        id: 'm3-q1',
        prompt: 'How many usable host IPs exist in a `/26` (`255.255.255.192`) subnet?',
        options: ['14', '30', '62', '126'],
        correctIndex: 2,
        explanation: '6 host bits yield 2^6 - 2 = 62 usable host addresses.',
      },
      {
        id: 'm3-q2',
        prompt: 'In `192.168.10.0/24`, which address is reserved as the directed broadcast?',
        options: ['192.168.10.1', '192.168.10.128', '192.168.10.254', '192.168.10.255'],
        correctIndex: 3,
        explanation: 'The all-ones host address `.255` is the broadcast address and cannot be assigned to a PC.',
      },
    ],
  },

  4: {
    module: 4,
    title: 'Module 4: Subnetting, ARP & Default Gateways',
    track: 'CCENT',
    estimatedMinutes: 7,
    overview:
      'Learn how hosts detect whether destinations are local via ARP or remote via the Default Gateway router.',
    sections: [
      {
        heading: 'Local ARP vs Remote Gateway',
        summary: 'Hosts apply their own Subnet Mask first to decide where to send Ethernet frames.',
        bullets: [
          'Same Subnet -> Broadcast ARP for destination host MAC directly.',
          'Different Subnet -> ARP for Default Gateway MAC and hand packet to the Router.',
          'Use `ping` and `traceroute` to distinguish L1/L2 local failures from missing return gateways.',
        ],
      },
    ],
    questions: [
      {
        id: 'm4-q1',
        prompt: 'PC1 (`192.168.10.10/24`) pings `192.168.20.20` with no Default Gateway set. What happens?',
        options: ['Switch routes it', 'Fails because PC1 has no route off its local /24', 'ARP finds PC2 across R1', 'DHCP replies'],
        correctIndex: 1,
        explanation: 'Without a Default Gateway, non-routing endpoints cannot reach off-subnet IPv4 targets.',
      },
    ],
  },

  5: {
    module: 5,
    title: 'Module 5: IOS CLI Modes & Interface Control',
    track: 'CCENT',
    estimatedMinutes: 7,
    overview:
      'Master Cisco IOS prompt hierarchy (`>`, `#`, `(config)#`, `(config-if)#`), verification `show` commands, and saving config to NVRAM.',
    sections: [
      {
        heading: 'IOS Modes & Verification Commands',
        summary: 'Configuration requires moving up the privilege hierarchy; verification uses read-only `show` commands.',
        bullets: [
          '`enable` -> enter Privileged EXEC (`#`); `configure terminal` -> enter Global Config (`(config)#`).',
          '`interface Gi0/0` -> configure port IP, `description`, and `no shutdown`.',
          '`show ip interface brief` verifies status (`up`, `notconnect`, `administratively down`).',
          '`copy running-config startup-config` (`write memory`) saves RAM changes to NVRAM.',
        ],
      },
    ],
    questions: [
      {
        id: 'm5-q1',
        prompt: 'Which command brings a newly IP-configured router interface out of `administratively down`?',
        options: ['enable port', 'no shutdown', 'write memory', 'switchport up'],
        correctIndex: 1,
        explanation: 'Router ports default to `shutdown`; run `no shutdown` in `(config-if)#`.',
      },
    ],
  },

  6: {
    module: 6,
    title: 'Module 6: Core Services — DHCP & DNS Discovery',
    track: 'CCENT',
    estimatedMinutes: 7,
    overview:
      'Configure router-hosted DHCP pools (`network`, `default-router`, `dns-server`, `excluded-address`) so clients obtain valid leases automatically.',
    sections: [
      {
        heading: 'DHCP Server Configuration Order',
        summary: 'Always exclude static router/server IPs before clients pull from the dynamic range.',
        bullets: [
          '`ip dhcp excluded-address 192.168.1.1 192.168.1.10` protects infrastructure IPs.',
          '`ip dhcp pool LAN` defines `network <net> <mask>`, `default-router <gw>`, and `dns-server <ip>`.',
          'Clients request dynamic leases via `ip dhcp` (CLI) or `Request DHCP` (PC GUI).',
        ],
      },
    ],
    questions: [
      {
        id: 'm6-q1',
        prompt: 'What happens if a DHCP pool omits `default-router`?',
        options: ['Clients get no IP', 'Clients lease an IP but cannot reach remote subnets off-LAN', 'Switch blocks the port', 'OSPF shuts down'],
        correctIndex: 1,
        explanation: 'Hosts receive an IP and subnet mask, but lack a default gateway for external routing.',
      },
    ],
  },

  7: {
    module: 7,
    title: 'Module 7: Layer 2 Switching & VLANs',
    track: 'CCNA',
    estimatedMinutes: 7,
    overview:
      'Segment single switches into isolated broadcast domains with named VLANs and untagged access switchports.',
    sections: [
      {
        heading: 'VLAN Database & Access Ports',
        summary: 'Devices in different VLANs cannot communicate at Layer 2 even when plugged into the same switch.',
        bullets: [
          '`vlan 10` -> `name ENG` creates named VLANs.',
          '`switchport mode access` + `switchport access vlan 10` places host ports in VLAN 10.',
          '`show vlan brief` audits VLAN IDs and assigned switchports.',
        ],
      },
    ],
    questions: [
      {
        id: 'm7-q1',
        prompt: 'PC1 is in VLAN 10 (`Fa0/1`) and PC2 is in VLAN 20 (`Fa0/2`) on `SW1` with no router. Can PC1 ping PC2?',
        options: ['Yes via MAC table', 'No — switches isolate separate VLAN broadcast domains', 'Yes via CDP', 'Only with PortFast'],
        correctIndex: 1,
        explanation: 'Inter-VLAN communication requires a Layer 3 device (Router or L3 Switch SVI).',
      },
    ],
  },

  8: {
    module: 8,
    title: 'Module 8: 802.1Q Trunks & Inter-VLAN Routing',
    track: 'CCNA',
    estimatedMinutes: 8,
    overview:
      'Carry multiple tagged VLANs across 802.1Q trunks and route between them using Router-on-a-Stick or Layer 3 Switch SVIs.',
    sections: [
      {
        heading: 'Trunking & Inter-VLAN Gateways',
        summary: 'Keep allowed VLAN lists aligned across both ends of an inter-switch trunk.',
        bullets: [
          'Trunk port: `switchport mode trunk` + `switchport trunk allowed vlan 10,20`.',
          'ROAS: `interface Gi0/0.10` -> `encapsulation dot1Q 10` + `ip address ...` (with parent `Gi0/0` `no shutdown`).',
          'L3 Switch: Enable `ip routing` globally and configure active `interface Vlan10` / `Vlan20` SVIs.',
        ],
      },
    ],
    questions: [
      {
        id: 'm8-q1',
        prompt: 'What global command must be enabled on a Layer 3 Switch so its VLAN SVIs can route between VLAN 10 and VLAN 20?',
        options: ['vlan routing', 'ip routing', 'trunk all', 'router svi'],
        correctIndex: 1,
        explanation: '`ip routing` enables Layer 3 IP forwarding between SVIs on multilayer switches.',
      },
    ],
  },

  9: {
    module: 9,
    title: 'Module 9: Spanning Tree (STP) & Redundancy',
    track: 'CCNA',
    estimatedMinutes: 8,
    overview:
      'Prevent Layer 2 broadcast storms on redundant links using STP Root election, Alternate `BLK` states, PortFast, and LACP EtherChannel.',
    sections: [
      {
        heading: 'Loop Prevention & Port Aggregation',
        summary: 'STP blocks one redundant path (`ALT`/`BLK`, amber LED) unless bundled cleanly via LACP.',
        bullets: [
          'Root Bridge has lowest Bridge Priority (`spanning-tree vlan 1 priority 4096` < default `32768`).',
          '`spanning-tree portfast` allows immediate edge forwarding on host-facing ports.',
          '`channel-group 1 mode active` on matching links forms a single loop-free LACP bundle.',
        ],
      },
    ],
    questions: [
      {
        id: 'm9-q1',
        prompt: 'SW1 has priority `4096` and SW2 has default priority `32768`. Which switch becomes STP Root Bridge?',
        options: ['SW2', 'SW1', 'Highest MAC wins', 'Neither'],
        correctIndex: 1,
        explanation: 'STP always elects the switch with the numerically lowest Bridge Priority.',
      },
    ],
  },

  10: {
    module: 10,
    title: 'Module 10: Static Routing & Default Paths',
    track: 'CCNA',
    estimatedMinutes: 7,
    overview:
      'Build predictable multi-hop Layer 3 paths and stub default routes (`0.0.0.0/0`), verifying both forward and return reachability.',
    sections: [
      {
        heading: 'Forward & Return Path Symmetry',
        summary: 'Echo requests arrive ONLY if every router forward AND backward holds a valid route.',
        bullets: [
          'Static route: `ip route <prefix> <mask> <next-hop-ip>`.',
          'Default route: `ip route 0.0.0.0 0.0.0.0 <isp-next-hop>`.',
          'Longest prefix match wins first among `C`, `S`, and `O` routes in `show ip route`.',
        ],
      },
    ],
    questions: [
      {
        id: 'm10-q1',
        prompt: 'Forward traffic reaches a server across R1 -> R2, yet ping times out. What is missing?',
        options: ['PortFast', 'Return static route on R2 back toward the source subnet', 'VLAN name', 'Console cable'],
        correctIndex: 1,
        explanation: 'Bidirectional ping requires a valid return route from destination back to source.',
      },
    ],
  },

  11: {
    module: 11,
    title: 'Module 11: Dynamic Routing — Single-Area OSPF',
    track: 'CCNA',
    estimatedMinutes: 8,
    overview:
      'Deploy OSPF Area 0 across multi-router topologies, inspect FULL neighbor states, suppress LAN Hellos, and repair area mismatches.',
    sections: [
      {
        heading: 'OSPF Adjacency Requirements',
        summary: 'Connected interfaces form `FULL` neighbors only when subnet, mask, and Area ID agree.',
        bullets: [
          '`router ospf 1` + `router-id 1.1.1.1`.',
          '`network <ip> <wildcard> area 0` (note: `/30` = `0.0.0.3`, `/24` = `0.0.0.255`).',
          '`passive-interface Gi0/0` stops Hellos toward end-host LANs while keeping the prefix advertised.',
        ],
      },
    ],
    questions: [
      {
        id: 'm11-q1',
        prompt: 'What wildcard mask matches a `/30` (`255.255.255.252`) router link in OSPF?',
        options: ['0.0.0.255', '0.0.0.3', '0.0.0.15', '0.0.255.255'],
        correctIndex: 1,
        explanation: '255.255.255.255 - 255.255.255.252 = 0.0.0.3.',
      },
    ],
  },

  12: {
    module: 12,
    title: 'Module 12: Multi-Area OSPF & Enterprise Design',
    track: 'CCNP',
    estimatedMinutes: 9,
    overview:
      'Scale OSPF beyond Area 0 using Area Border Routers (ABRs) linking Area 10 and Area 20 cleanly to the backbone.',
    sections: [
      {
        heading: 'Area Border Routers (ABRs) & Backbone Area 0',
        summary: 'Every non-backbone area (`Area 10`, `Area 20`) must attach directly to `Area 0` via an ABR.',
        bullets: [
          'ABR has at least one active interface matched in `area 0` and another in `area 10`/`area 20`.',
          'Both ends of any transit link MUST be advertised in the exact same Area ID.',
          'Management `Loopback0` `/32` (`wildcard 0.0.0.0`) provides stable OSPF Router-ID and reachability.',
        ],
      },
    ],
    questions: [
      {
        id: 'm12-q1',
        prompt: 'To interconnect `Area 10` and `Area 20` cleanly in OSPF, what role must the central router perform?',
        options: ['Have interfaces in Area 0 connecting to Area 10 and Area 20 (ABR)', 'Enable STP Root', 'Disable ip routing', 'Use passive-interface on uplinks'],
        correctIndex: 0,
        explanation: 'Multi-area OSPF relies on Area Border Routers bridging non-backbone areas through Area 0.',
      },
    ],
  },

  13: {
    module: 13,
    title: 'Module 13: Redundant Gateways & Core Transit',
    track: 'CCNP',
    estimatedMinutes: 9,
    overview:
      'Engineer resilient enterprise cores combining Layer 3 switch SVIs, active/standby gateway paths, and failover transit routing.',
    sections: [
      {
        heading: 'HSRP/VRRP Gateway & Core Routing Patterns',
        summary: 'Dual-path enterprise cores maintain alternate transit uplinks so branch traffic survives single link faults.',
        bullets: [
          'Core switches terminate client VLAN SVIs while routing uplinks use `/30` point-to-point links.',
          'Static backup routes or dynamic OSPF ensure alternate core paths converge around failed uplinks.',
          'Verify both primary active path and symmetric return forwarding.',
        ],
      },
    ],
    questions: [
      {
        id: 'm13-q1',
        prompt: 'In an active/standby enterprise core design, why do both core routers need routes back to downstream LAN VLANs?',
        options: ['To speed up PortFast', 'So asymmetric failover return packets reach clients via the standby path', 'To assign console passwords', 'To disable ARP'],
        correctIndex: 1,
        explanation: 'Failover fails if the standby router lacks return routes to access VLAN subnets.',
      },
    ],
  },

  14: {
    module: 14,
    title: 'Module 14: WAN Edge, Static NAT & PAT Overload',
    track: 'CCNP',
    estimatedMinutes: 8,
    overview:
      'Translate internal RFC1918 LANs to public WAN IPs via PAT Overload and publish DMZ servers via 1-to-1 Static NAT.',
    sections: [
      {
        heading: 'NAT Roles, PAT Overload & Static NAT',
        summary: 'NAT fails completely if `ip nat inside` / `ip nat outside` or the matching ACL are reversed.',
        bullets: [
          'Mark LAN-facing interface `ip nat inside` and ISP-facing interface `ip nat outside`.',
          'PAT Overload: `ip nat inside source list 1 interface Gi0/1 overload` with ACL 1 matching private LANs.',
          'Static DMZ NAT: `ip nat inside source static <private-srv> <public-ip>`.',
        ],
      },
    ],
    questions: [
      {
        id: 'm14-q1',
        prompt: 'LAN traffic exits `Gi0/1` (`ip nat outside`) untranslated with its `192.168.x.x` source IP. What should you inspect first?',
        options: ['Whether LAN `Gi0/0` has `ip nat inside` and ACL 1 permits `192.168.x.x`', 'Whether STP is active', 'Console baud rate', 'PortFast'],
        correctIndex: 0,
        explanation: 'NAT triggers only when packets enter an `inside` interface, match the ACL, and exit an `outside` interface.',
      },
    ],
  },

  15: {
    module: 15,
    title: 'Module 15: Device Hardening, SSHv2 & AAA Access',
    track: 'SECURITY',
    estimatedMinutes: 8,
    overview:
      'Replace plaintext Telnet management with encrypted SSHv2, RSA keypairs, local credential enforcement, and management VLAN isolation.',
    sections: [
      {
        heading: 'Management Plane Lockdown Checklist',
        summary: 'Every Router, Switch, and Firewall must enforce SSHv2 and disallow clear-text VTY access.',
        bullets: [
          '`ip domain-name netgit.local` is required before running `crypto key generate rsa`.',
          'Configure local auth (`username secadmin`) and restrict lines: `line vty 0 4` -> `transport input ssh`.',
          'Never leave `transport input telnet` or `transport input all` in production.',
        ],
      },
    ],
    questions: [
      {
        id: 'm15-q1',
        prompt: 'Why does `crypto key generate rsa` fail on a fresh router with default hostname?',
        options: ['No OSPF process running', 'Both `hostname` (non-default) and `ip domain-name` must be set first', 'No static route exists', 'NAT overload active'],
        correctIndex: 1,
        explanation: 'IOS derives the RSA keypair label from `<hostname>.<domain-name>`.',
      },
    ],
  },

  16: {
    module: 16,
    title: 'Module 16: ACLs & Zone Firewall Filtering',
    track: 'SECURITY',
    estimatedMinutes: 9,
    overview:
      'Enforce zero-trust Layer 3/4 firewall policies using Standard and Extended ACLs (`tcp eq 80/443/22`, `udp eq 53`, `icmp`), while avoiding implicit `deny any` outages.',
    sections: [
      {
        heading: 'Top-Down ACL Evaluation & Directionality',
        summary: 'ACLs process top-to-bottom on first match and append an invisible `deny any` at the end.',
        bullets: [
          'Standard ACL (`1–99`): Matches source IP only -> apply closest to destination (`out`).',
          'Extended ACL (`100–199`): Filters protocol, src, dst, and port (`eq 80`, `eq 53`, `eq 22`) -> apply closest to source (`in`).',
          'Always end selective block ACLs with `permit ip any any` / `permit any` when remaining traffic should pass.',
        ],
        callout: 'Watch `Simulation (Trace)`: ACL drops immediately surface `Drop reason: ACL deny` on the exact blocking interface.',
      },
    ],
    questions: [
      {
        id: 'm16-q1',
        prompt: 'An Extended ACL denies `tcp host 10.1.1.5 host 172.16.0.10 eq 80`, and has no further lines. What happens to DNS (`udp 53`)?',
        options: ['Permitted', 'Blocked by the invisible implicit `deny ip any any` at the end of the ACL', 'Sent over Loopback', 'Routed by STP'],
        correctIndex: 1,
        explanation: 'Without an explicit `permit ip any any` (or specific permit rule), every unmatched packet is silently dropped.',
      },
    ],
  },

  17: {
    module: 17,
    title: 'Module 17: L2 Security, Spoofing Defense & IPsec VPN Concepts',
    track: 'SECURITY',
    estimatedMinutes: 9,
    overview:
      'Defend Layer 2 switches against rogue MAC flooding & VLAN hopping (`port-security`, shutting unused ports, changing Native VLAN) and secure IPsec site-to-site peer paths.',
    sections: [
      {
        heading: 'Layer 2 Hardening & Encrypted WAN Tunnels',
        summary: 'Attack surfaces start at unused ports, default VLAN 1 trunks, and exposed WAN tunnel ACLs.',
        bullets: [
          'Unused ports: Always `shutdown` unused access interfaces and migrate hosts off VLAN 1.',
          'MAC lockdown: `switchport port-security` + `switchport port-security maximum 1` caps endpoints per jack.',
          'Anti-VLAN-hopping: Change trunk `switchport trunk native vlan 99` to an unused dedicated VLAN.',
          'Site-to-site VPN peer reachability: ISP/Firewall ACLs must permit encrypted tunnel endpoints (`Loopback`/WAN peer IPs) while protecting internal subnets.',
        ],
      },
    ],
    questions: [
      {
        id: 'm17-q1',
        prompt: 'Which switch configuration protects against double-tagged 802.1Q VLAN hopping over trunks?',
        options: ['Leaving all users in VLAN 1', 'Changing the trunk Native VLAN to an unused dedicated VLAN (e.g. `switchport trunk native vlan 99`)', 'Enabling Telnet', 'Running `no ip routing`'],
        correctIndex: 1,
        explanation: 'Setting a dedicated unused Native VLAN ensures attackers cannot inject untagged native frames to hop VLANs.',
      },
    ],
  },

  18: {
    module: 18,
    title: 'Module 18: Hard Red/Blue Fault Drills & Capstones',
    track: 'SECURITY',
    estimatedMinutes: 12,
    overview:
      'Apply systematic OSI troubleshooting (`Show -> Trace -> Repair -> Verify`) to solve randomized single-fault and chained L1/L2/L3/Security capstones.',
    sections: [
      {
        heading: 'Systematic Fault Triage Playbook',
        summary: 'Combine **Live Simulation** packet tracing with CLI `show` verification to isolate chained outages.',
        bullets: [
          '1. Layer 1: Look for red cables, `notconnect` vs `administratively down`, and bring links up.',
          '2. Layer 2: Audit `show vlan brief`, allowed trunk VLANs, native VLANs, and STP `BLK` states.',
          '3. Layer 3: Run `show ip route`, `show ip ospf neighbor`, and verify BOTH forward and return paths.',
          '4. Security: Run **Live Simulation** (`Send PDU`) to spot exact `ACL deny` drop points, then fix rules/direction.',
        ],
      },
    ],
    questions: [
      {
        id: 'm18-q1',
        prompt: 'In Live Simulation (`Send PDU`), a packet drops at `FW1:Gi0/0` with `ACL deny`. Which action resolves an accidental lockout without removing valid filters?',
        options: ['Shut down Gi0/0', 'Inspect `show access-lists` / Firewall tab and permit the legitimate flow above the deny/implicit deny', 'Change hostname', 'Remove Loopback0'],
        correctIndex: 1,
        explanation: 'Check hit order and rule specificity in `show access-lists` or the Firewall tab to permit valid traffic safely.',
      },
    ],
  },
};
