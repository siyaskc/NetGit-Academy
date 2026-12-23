import { DeviceType } from '@netgit/engine';

export type DeviceCategory =
  | 'Endpoints'
  | 'Switches & Wi-Fi'
  | 'Routers & WAN'
  | 'Firewalls & SOC'
  | 'Servers';

export type CatalogDeviceId =
  | 'pc'
  | 'laptop'
  | 'ip-phone'
  | 'printer'
  | 'switch-l2'
  | 'switch-l3'
  | 'ap'
  | 'wlc'
  | 'hub'
  | 'router'
  | 'mikrotik'
  | 'modem-ont'
  | 'internet-cloud'
  | 'vpn-gw'
  | 'firewall-fortigate'
  | 'firewall-ngfw'
  | 'waf'
  | 'ids-ips'
  | 'siem-node'
  | 'kali-auditor'
  | 'server-rack'
  | 'ad-dns-dhcp'
  | 'web-server'
  | 'db-server'
  | 'nas-storage'
  | 'mqtt-broker'
  | 'load-balancer';

export interface CatalogDeviceSpec {
  id: CatalogDeviceId;
  name: string;
  shortCode: string;
  category: DeviceCategory;
  baseType: DeviceType;
  vendorVariant: string;
  roleSummary: string;
  defaultPrefix: string;
  accentColor: string;
  defaultPorts: string[];
  optionalLegacy?: boolean;
}

export const DEVICE_CATEGORIES: DeviceCategory[] = [
  'Endpoints',
  'Switches & Wi-Fi',
  'Routers & WAN',
  'Firewalls & SOC',
  'Servers',
];

export const DEVICE_CATALOG: CatalogDeviceSpec[] = [
  // Endpoints
  {
    id: 'pc',
    name: 'Desktop PC',
    shortCode: 'PC',
    category: 'Endpoints',
    baseType: 'pc',
    vendorVariant: 'Workstation',
    roleSummary: 'User desktop endpoint with Ethernet NIC & diagnostics CLI',
    defaultPrefix: 'PC',
    accentColor: '#38BDF8',
    defaultPorts: ['Eth0'],
  },
  {
    id: 'laptop',
    name: 'Laptop',
    shortCode: 'LAP',
    category: 'Endpoints',
    baseType: 'laptop',
    vendorVariant: 'Mobile Client',
    roleSummary: 'Portable host with wired Ethernet & 802.11 wireless NIC',
    defaultPrefix: 'LAP',
    accentColor: '#38BDF8',
    defaultPorts: ['Eth0', 'Wlan0'],
  },
  {
    id: 'ip-phone',
    name: 'IP Phone',
    shortCode: 'PHN',
    category: 'Endpoints',
    baseType: 'pc',
    vendorVariant: 'VoIP Desk',
    roleSummary: 'PoE Voice over IP endpoint with pass-through switch port',
    defaultPrefix: 'PHONE',
    accentColor: '#22D3EE',
    defaultPorts: ['Eth0', 'Eth1'],
  },
  {
    id: 'printer',
    name: 'Network Printer',
    shortCode: 'PRT',
    category: 'Endpoints',
    baseType: 'pc',
    vendorVariant: 'Workgroup Print',
    roleSummary: 'Managed office printer on fixed DHCP reservation / VLAN',
    defaultPrefix: 'PRT',
    accentColor: '#94A3B8',
    defaultPorts: ['Eth0'],
  },

  // Switching & Wireless
  {
    id: 'switch-l2',
    name: 'Cisco Catalyst-style Switch',
    shortCode: 'SW',
    category: 'Switches & Wi-Fi',
    baseType: 'l2switch',
    vendorVariant: 'Cisco IOS L2',
    roleSummary: '24-port managed L2 switch supporting 802.1Q VLANs, STP & Port-Security',
    defaultPrefix: 'SW',
    accentColor: '#38BDF8',
    defaultPorts: ['Fa0/1', 'Fa0/2', 'Fa0/3', 'Fa0/4', 'Fa0/24'],
  },
  {
    id: 'switch-l3',
    name: 'Core L3 Switch',
    shortCode: 'L3',
    category: 'Switches & Wi-Fi',
    baseType: 'l3switch',
    vendorVariant: 'Core Multilayer',
    roleSummary: 'Distribution/core multilayer switch with SVIs and inter-VLAN routing',
    defaultPrefix: 'L3SW',
    accentColor: '#10B981',
    defaultPorts: ['Gi0/1', 'Gi0/2', 'Gi0/3', 'Gi0/4', 'Gi0/24'],
  },
  {
    id: 'ap',
    name: 'Wi-Fi Access Point',
    shortCode: 'AP',
    category: 'Switches & Wi-Fi',
    baseType: 'ap',
    vendorVariant: 'Dual-Band AP',
    roleSummary: '802.11ax bridged access point connecting wireless SSIDs to wired VLANs',
    defaultPrefix: 'AP',
    accentColor: '#8B5CF6',
    defaultPorts: ['Gi0/0', 'Wlan0'],
  },
  {
    id: 'wlc',
    name: 'Wireless Controller',
    shortCode: 'WLC',
    category: 'Switches & Wi-Fi',
    baseType: 'l3switch',
    vendorVariant: 'Campus WLC',
    roleSummary: 'Centralized CAPWAP wireless controller managing AP profiles & WLANs',
    defaultPrefix: 'WLC',
    accentColor: '#8B5CF6',
    defaultPorts: ['Gi0/1', 'Gi0/2', 'Gi0/3'],
  },
  {
    id: 'hub',
    name: 'Legacy Hub',
    shortCode: 'HUB',
    category: 'Switches & Wi-Fi',
    baseType: 'hub',
    vendorVariant: 'Legacy Repeater',
    roleSummary: 'Half-duplex shared L1 collision domain repeater (legacy troubleshooting)',
    defaultPrefix: 'HUB',
    accentColor: '#F59E0B',
    defaultPorts: ['Eth0', 'Eth1', 'Eth2', 'Eth3'],
    optionalLegacy: true,
  },

  // Routing & WAN
  {
    id: 'router',
    name: 'Cisco ISR-style Router',
    shortCode: 'RTR',
    category: 'Routers & WAN',
    baseType: 'router',
    vendorVariant: 'Cisco IOS ISR',
    roleSummary: 'Enterprise Layer 3 router supporting OSPF, static routes, NAT, ACLs & ROAS',
    defaultPrefix: 'R',
    accentColor: '#7C3AED',
    defaultPorts: ['Gi0/0', 'Gi0/1', 'Gi0/2'],
  },
  {
    id: 'mikrotik',
    name: 'MikroTik-style Router',
    shortCode: 'MK',
    category: 'Routers & WAN',
    baseType: 'router',
    vendorVariant: 'RouterOS-style',
    roleSummary: 'Compact edge router & firewall appliance for SME WAN, NAT & VPN transit',
    defaultPrefix: 'MK',
    accentColor: '#A855F7',
    defaultPorts: ['Gi0/0', 'Gi0/1', 'Gi0/2'],
  },
  {
    id: 'modem-ont',
    name: 'ISP Modem / ONT',
    shortCode: 'ONT',
    category: 'Routers & WAN',
    baseType: 'router',
    vendorVariant: 'Fiber ONT',
    roleSummary: 'Carrier optical network terminal bridging fiber handoff to WAN RJ-45',
    defaultPrefix: 'ONT',
    accentColor: '#06B6D4',
    defaultPorts: ['Gi0/0', 'Gi0/1'],
  },
  {
    id: 'internet-cloud',
    name: 'Internet / WAN Cloud',
    shortCode: 'WAN',
    category: 'Routers & WAN',
    baseType: 'router',
    vendorVariant: 'Upstream ISP',
    roleSummary: 'External ISP transit cloud & upstream public reachability target',
    defaultPrefix: 'ISP',
    accentColor: '#38BDF8',
    defaultPorts: ['Gi0/0', 'Gi0/1'],
  },
  {
    id: 'vpn-gw',
    name: 'VPN Gateway',
    shortCode: 'VPN',
    category: 'Routers & WAN',
    baseType: 'firewall',
    vendorVariant: 'IPsec Concentrator',
    roleSummary: 'Site-to-site IPsec & remote-access encrypted tunnel concentrator',
    defaultPrefix: 'VPN',
    accentColor: '#6366F1',
    defaultPorts: ['Gi0/0', 'Gi0/1', 'Gi0/2'],
  },

  // Security & SOC
  {
    id: 'firewall-fortigate',
    name: 'Fortinet-style Firewall',
    shortCode: 'FGW',
    category: 'Firewalls & SOC',
    baseType: 'firewall',
    vendorVariant: 'FortiOS-style',
    roleSummary: 'Stateful perimeter firewall enforcing zone policies, NAT & outbound rules',
    defaultPrefix: 'FW',
    accentColor: '#F59E0B',
    defaultPorts: ['Gi0/0', 'Gi0/1', 'Gi0/2'],
  },
  {
    id: 'firewall-ngfw',
    name: 'Enterprise NGFW',
    shortCode: 'NGFW',
    category: 'Firewalls & SOC',
    baseType: 'firewall',
    vendorVariant: 'Deep-Inspect NGFW',
    roleSummary: 'Next-gen Layer 7 inspection firewall separating LAN, DMZ & WAN zones',
    defaultPrefix: 'NGFW',
    accentColor: '#EF4444',
    defaultPorts: ['Gi0/0', 'Gi0/1', 'Gi0/2'],
  },
  {
    id: 'waf',
    name: 'WAF / Reverse Proxy',
    shortCode: 'WAF',
    category: 'Firewalls & SOC',
    baseType: 'firewall',
    vendorVariant: 'HTTP App Shield',
    roleSummary: 'DMZ HTTP/TLS reverse proxy filtering OWASP attacks ahead of web tiers',
    defaultPrefix: 'WAF',
    accentColor: '#F97316',
    defaultPorts: ['Gi0/0', 'Gi0/1'],
  },
  {
    id: 'ids-ips',
    name: 'IDS / IPS Sensor',
    shortCode: 'IPS',
    category: 'Firewalls & SOC',
    baseType: 'firewall',
    vendorVariant: 'Inline / SPAN Sensor',
    roleSummary: 'Packet signature inspection node flagging anomalous lateral/C2 flows',
    defaultPrefix: 'IDS',
    accentColor: '#EC4899',
    defaultPorts: ['Gi0/0', 'Gi0/1'],
  },
  {
    id: 'siem-node',
    name: 'Wazuh / Splunk Collector',
    shortCode: 'SIEM',
    category: 'Firewalls & SOC',
    baseType: 'server',
    vendorVariant: 'SOC Collector',
    roleSummary: 'Central syslog & telemetry SIEM receiver indexing firewall and switch logs',
    defaultPrefix: 'SIEM',
    accentColor: '#8B5CF6',
    defaultPorts: ['Eth0'],
  },
  {
    id: 'kali-auditor',
    name: 'Security Audit / Pentest Box',
    shortCode: 'KALI',
    category: 'Firewalls & SOC',
    baseType: 'pc',
    vendorVariant: 'Red-Team Auditor',
    roleSummary: 'Authorized security testing workstation for ACL, port & segmentation audits',
    defaultPrefix: 'KALI',
    accentColor: '#A855F7',
    defaultPorts: ['Eth0'],
  },

  // Servers & Core Services
  {
    id: 'server-rack',
    name: 'Generic Rack Server',
    shortCode: 'SRV',
    category: 'Servers',
    baseType: 'server',
    vendorVariant: '2U Compute',
    roleSummary: 'General-purpose Linux/Windows server hosting enterprise LAN or DMZ services',
    defaultPrefix: 'SRV',
    accentColor: '#10B981',
    defaultPorts: ['Eth0'],
  },
  {
    id: 'ad-dns-dhcp',
    name: 'AD / DNS / DHCP Server',
    shortCode: 'DC',
    category: 'Servers',
    baseType: 'server',
    vendorVariant: 'Core Identity',
    roleSummary: 'Directory domain controller providing DNS resolution and DHCP services',
    defaultPrefix: 'DC',
    accentColor: '#3B82F6',
    defaultPorts: ['Eth0'],
  },
  {
    id: 'web-server',
    name: 'Web / App Server',
    shortCode: 'WEB',
    category: 'Servers',
    baseType: 'server',
    vendorVariant: 'HTTP/TLS Host',
    roleSummary: 'DMZ or internal HTTP/HTTPS application host reachable on TCP 80/443',
    defaultPrefix: 'WEB',
    accentColor: '#10B981',
    defaultPorts: ['Eth0'],
  },
  {
    id: 'db-server',
    name: 'Database Server',
    shortCode: 'DB',
    category: 'Servers',
    baseType: 'server',
    vendorVariant: 'SQL Backend',
    roleSummary: 'Restricted internal data tier isolated from public WAN/DMZ access',
    defaultPrefix: 'DB',
    accentColor: '#0EA5E9',
    defaultPorts: ['Eth0'],
  },
  {
    id: 'nas-storage',
    name: 'NAS / Storage',
    shortCode: 'NAS',
    category: 'Servers',
    baseType: 'server',
    vendorVariant: 'Storage Array',
    roleSummary: 'Network-attached SMB/NFS storage appliance on dedicated storage VLAN',
    defaultPrefix: 'NAS',
    accentColor: '#14B8A6',
    defaultPorts: ['Eth0', 'Eth1'],
  },
  {
    id: 'mqtt-broker',
    name: 'MQTT / IoT Broker',
    shortCode: 'MQTT',
    category: 'Servers',
    baseType: 'server',
    vendorVariant: 'IoT Telemetry',
    roleSummary: 'Pub/Sub IoT telemetry broker collecting segmented OT/sensor messages',
    defaultPrefix: 'MQTT',
    accentColor: '#06B6D4',
    defaultPorts: ['Eth0'],
  },
  {
    id: 'load-balancer',
    name: 'Load Balancer',
    shortCode: 'LB',
    category: 'Servers',
    baseType: 'l3switch',
    vendorVariant: 'L4/L7 ADC',
    roleSummary: 'High-availability virtual IP load balancer distributing web traffic pools',
    defaultPrefix: 'LB',
    accentColor: '#10B981',
    defaultPorts: ['Gi0/1', 'Gi0/2', 'Gi0/3'],
  },
];

const BY_ID = new Map<CatalogDeviceId, CatalogDeviceSpec>(
  DEVICE_CATALOG.map((spec) => [spec.id, spec])
);

export function getCatalogDevice(id: string | undefined): CatalogDeviceSpec | undefined {
  if (!id) return undefined;
  return BY_ID.get(id as CatalogDeviceId);
}

/**
 * Infers the best matching catalog artwork ID for any lab or user-placed device.
 */
export function inferCatalogIdFromDevice(dev: {
  id: string;
  name: string;
  type: DeviceType;
  catalogId?: string;
}): CatalogDeviceId {
  if (dev.catalogId && BY_ID.has(dev.catalogId as CatalogDeviceId)) {
    return dev.catalogId as CatalogDeviceId;
  }

  const hint = `${dev.id} ${dev.name}`.toUpperCase();
  if (hint.includes('KALI') || hint.includes('PENTEST') || hint.includes('AUDIT')) {
    return 'kali-auditor';
  }
  if (hint.includes('SIEM') || hint.includes('WAZUH') || hint.includes('SPLUNK') || hint.includes('LOG')) {
    return 'siem-node';
  }
  if (hint.includes('IDS') || hint.includes('IPS')) return 'ids-ips';
  if (hint.includes('WAF')) return 'waf';
  if (hint.includes('NGFW')) return 'firewall-ngfw';
  if (hint.includes('VPN')) return 'vpn-gw';
  if (hint.includes('MIKROTIK') || /^MK\d*/.test(hint)) return 'mikrotik';
  if (hint.includes('ONT') || hint.includes('MODEM')) return 'modem-ont';
  if (hint.includes('ISP') || hint.includes('CLOUD') || hint.includes('INET')) return 'internet-cloud';
  if (hint.includes('WLC')) return 'wlc';
  if (hint.includes('MQTT') || hint.includes('IOT')) return 'mqtt-broker';
  if (hint.includes('NAS') || hint.includes('STORAGE')) return 'nas-storage';
  if (hint.includes('DB') || hint.includes('SQL')) return 'db-server';
  if (hint.includes('WEB') || hint.includes('APP') || hint.includes('HTTP')) return 'web-server';
  if (hint.includes('DC') || hint.includes('DNS') || hint.includes('DHCP') || hint.includes('AD')) {
    return 'ad-dns-dhcp';
  }
  if (hint.includes('LB') || hint.includes('BALANCER')) return 'load-balancer';
  if (hint.includes('PHONE') || hint.includes('VOIP')) return 'ip-phone';
  if (hint.includes('PRT') || hint.includes('PRINT')) return 'printer';

  switch (dev.type) {
    case 'pc':
      return 'pc';
    case 'laptop':
      return 'laptop';
    case 'l2switch':
      return 'switch-l2';
    case 'l3switch':
      return 'switch-l3';
    case 'ap':
      return 'ap';
    case 'hub':
      return 'hub';
    case 'router':
      return 'router';
    case 'firewall':
      return 'firewall-fortigate';
    case 'server':
      return 'server-rack';
  }
}

export function listCatalogDevices(opts?: {
  includeLegacy?: boolean;
  category?: DeviceCategory | 'all';
  query?: string;
}): CatalogDeviceSpec[] {
  const q = opts?.query?.trim().toLowerCase() ?? '';
  const cat = opts?.category ?? 'all';
  const includeLegacy = Boolean(opts?.includeLegacy);

  return DEVICE_CATALOG.filter((item) => {
    if (item.optionalLegacy && !includeLegacy && !q.includes('hub')) return false;
    if (cat !== 'all' && item.category !== cat) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      item.vendorVariant.toLowerCase().includes(q) ||
      item.roleSummary.toLowerCase().includes(q) ||
      item.shortCode.toLowerCase().includes(q)
    );
  });
}
