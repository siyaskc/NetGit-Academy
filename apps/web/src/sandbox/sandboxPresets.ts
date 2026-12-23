import {
  NetworkState,
  addAclRuleVisual,
  bindInterfaceAclVisual,
  cloneNetworkState,
  connectCable,
  createDeviceState,
  setInterfaceAdmin,
  setInterfaceIpConfig,
  setSwitchportConfig,
  upsertVlan,
} from '@netgit/engine';

export type SandboxPresetId =
  | 'empty'
  | 'branch-fortigate'
  | 'vlan-core-switch'
  | 'soc-siem-lab';

export interface SandboxPresetMeta {
  id: SandboxPresetId;
  label: string;
  shortLabel: string;
  description: string;
}

export const SANDBOX_STORAGE_KEY = 'netgit_custom_sandbox_v1';

export const SANDBOX_PRESETS: SandboxPresetMeta[] = [
  {
    id: 'empty',
    label: 'Empty Canvas',
    shortLabel: 'Empty',
    description: 'Start blank and place any hardware role from the 27-device palette.',
  },
  {
    id: 'branch-fortigate',
    label: 'Branch + FortiGate Edge',
    shortLabel: 'FortiGate Edge',
    description: 'Workstation -> Cisco Catalyst L2 Switch -> FortiGate Firewall -> ISP Cloud.',
  },
  {
    id: 'vlan-core-switch',
    label: 'VLAN + Core Switch',
    shortLabel: 'VLAN Core',
    description: 'VLAN 10 Workstation & VLAN 20 Server routed across Core L3 Switch SVIs.',
  },
  {
    id: 'soc-siem-lab',
    label: 'SOC + SIEM Lab',
    shortLabel: 'SOC + SIEM',
    description: 'Kali Auditor -> DMZ Switch -> NGFW policy inspecting SIEM-01 & DC-01.',
  },
];

export function buildSandboxPreset(presetId: SandboxPresetId): NetworkState {
  if (presetId === 'empty') {
    return { devices: {}, links: [] };
  }

  if (presetId === 'branch-fortigate') {
    const pc1 = createDeviceState('PC1', 'PC1', 'pc', 140, 185, {
      catalogId: 'pc',
      vendorVariant: 'Workstation',
    });
    pc1.defaultGateway = '192.168.10.1';
    pc1.dnsServer = '8.8.8.8';

    const sw1 = createDeviceState('SW1', 'SW-BRANCH', 'l2switch', 340, 185, {
      catalogId: 'switch-l2',
      vendorVariant: 'Cisco IOS L2',
    });

    const fw = createDeviceState('FW1', 'FW-EDGE', 'firewall', 550, 185, {
      catalogId: 'firewall-fortigate',
      vendorVariant: 'FortiOS-style',
    });

    const isp = createDeviceState('ISP1', 'ISP-CLOUD', 'router', 760, 185, {
      catalogId: 'internet-cloud',
      vendorVariant: 'Upstream ISP',
    });
    isp.staticRoutes.push({
      prefix: '192.168.10.0',
      mask: '255.255.255.0',
      nextHop: '203.0.113.2',
    });

    fw.staticRoutes.push({
      prefix: '0.0.0.0',
      mask: '0.0.0.0',
      nextHop: '203.0.113.1',
    });

    let state: NetworkState = {
      devices: { PC1: pc1, SW1: sw1, FW1: fw, ISP1: isp },
      links: [],
    };
    state = connectCable(state, 'PC1', 'Eth0', 'SW1', 'Fa0/1', 'ethernet');
    state = connectCable(state, 'SW1', 'Fa0/24', 'FW1', 'Gi0/0', 'ethernet');
    state = connectCable(state, 'FW1', 'Gi0/1', 'ISP1', 'Gi0/0', 'ethernet');

    state = setInterfaceIpConfig(state, 'PC1', 'Eth0', '192.168.10.10', '255.255.255.0');
    state = setInterfaceIpConfig(state, 'FW1', 'Gi0/0', '192.168.10.1', '255.255.255.0');
    state = setInterfaceIpConfig(state, 'FW1', 'Gi0/1', '203.0.113.2', '255.255.255.252');
    state = setInterfaceIpConfig(state, 'ISP1', 'Gi0/0', '203.0.113.1', '255.255.255.252');
    state = setInterfaceAdmin(state, 'FW1', 'Gi0/0', true);
    state = setInterfaceAdmin(state, 'FW1', 'Gi0/1', true);
    state = setInterfaceAdmin(state, 'ISP1', 'Gi0/0', true);

    state.devices.FW1.interfaces['Gi0/0'].description = 'Zone: LAN-TRUST';
    state.devices.FW1.interfaces['Gi0/1'].description = 'Zone: WAN-UNTRUST';
    return state;
  }

  if (presetId === 'vlan-core-switch') {
    const pc1 = createDeviceState('PC1', 'PC-ENG', 'pc', 160, 115, {
      catalogId: 'pc',
      vendorVariant: 'Workstation',
    });
    pc1.defaultGateway = '10.10.10.1';

    const srv1 = createDeviceState('SRV1', 'SRV-APP', 'server', 160, 265, {
      catalogId: 'web-server',
      vendorVariant: 'HTTP/TLS Host',
    });
    srv1.defaultGateway = '10.10.20.1';

    const swAcc = createDeviceState('SW1', 'SW-ACCESS', 'l2switch', 440, 185, {
      catalogId: 'switch-l2',
      vendorVariant: 'Cisco IOS L2',
    });

    const swCore = createDeviceState('L3SW1', 'SW-CORE', 'l3switch', 710, 185, {
      catalogId: 'switch-l3',
      vendorVariant: 'Core Multilayer',
      explicitInterfaces: ['Gi0/1', 'Gi0/24', 'Con0', 'Vlan10', 'Vlan20'],
    });
    swCore.ipRouting = true;

    let state: NetworkState = {
      devices: { PC1: pc1, SRV1: srv1, SW1: swAcc, L3SW1: swCore },
      links: [],
    };
    state = connectCable(state, 'PC1', 'Eth0', 'SW1', 'Fa0/1', 'ethernet');
    state = connectCable(state, 'SRV1', 'Eth0', 'SW1', 'Fa0/2', 'ethernet');
    state = connectCable(state, 'SW1', 'Fa0/24', 'L3SW1', 'Gi0/24', 'trunk');

    state = setInterfaceIpConfig(state, 'PC1', 'Eth0', '10.10.10.10', '255.255.255.0');
    state = setInterfaceIpConfig(state, 'SRV1', 'Eth0', '10.10.20.10', '255.255.255.0');

    state = upsertVlan(state, 'SW1', 10, 'ENGINEERING');
    state = upsertVlan(state, 'SW1', 20, 'SERVERS');
    state = setSwitchportConfig(state, 'SW1', 'Fa0/1', { mode: 'access', accessVlan: 10 });
    state = setSwitchportConfig(state, 'SW1', 'Fa0/2', { mode: 'access', accessVlan: 20 });
    state = setSwitchportConfig(state, 'SW1', 'Fa0/24', {
      mode: 'trunk',
      trunkAllowedVlans: [10, 20],
    });

    state = upsertVlan(state, 'L3SW1', 10, 'ENGINEERING');
    state = upsertVlan(state, 'L3SW1', 20, 'SERVERS');
    state = setSwitchportConfig(state, 'L3SW1', 'Gi0/24', {
      mode: 'trunk',
      trunkAllowedVlans: [10, 20],
    });
    state = setInterfaceIpConfig(state, 'L3SW1', 'Vlan10', '10.10.10.1', '255.255.255.0');
    state = setInterfaceIpConfig(state, 'L3SW1', 'Vlan20', '10.10.20.1', '255.255.255.0');
    state = setInterfaceAdmin(state, 'L3SW1', 'Vlan10', true);
    state = setInterfaceAdmin(state, 'L3SW1', 'Vlan20', true);
    return state;
  }

  // soc-siem-lab
  const kali = createDeviceState('KALI1', 'KALI-1', 'pc', 140, 185, {
    catalogId: 'kali-auditor',
    vendorVariant: 'Red-Team Auditor',
  });
  kali.defaultGateway = '172.16.10.1';

  const swDmz = createDeviceState('SW1', 'SW-DMZ', 'l2switch', 320, 185, {
    catalogId: 'switch-l2',
    vendorVariant: 'Cisco IOS L2',
  });

  const ngfw = createDeviceState('NGFW1', 'FW-SOC', 'firewall', 515, 185, {
    catalogId: 'firewall-ngfw',
    vendorVariant: 'Deep-Inspect NGFW',
  });

  const siem = createDeviceState('SIEM1', 'SIEM-01', 'server', 735, 110, {
    catalogId: 'siem-node',
    vendorVariant: 'SOC Collector',
  });
  siem.defaultGateway = '10.20.0.1';

  const dc = createDeviceState('DC1', 'DC-01', 'server', 735, 265, {
    catalogId: 'ad-dns-dhcp',
    vendorVariant: 'Core Identity',
  });
  dc.defaultGateway = '10.30.0.1';

  let state: NetworkState = {
    devices: { KALI1: kali, SW1: swDmz, NGFW1: ngfw, SIEM1: siem, DC1: dc },
    links: [],
  };
  state = connectCable(state, 'KALI1', 'Eth0', 'SW1', 'Fa0/1', 'ethernet');
  state = connectCable(state, 'SW1', 'Fa0/24', 'NGFW1', 'Gi0/0', 'ethernet');
  state = connectCable(state, 'NGFW1', 'Gi0/1', 'SIEM1', 'Eth0', 'ethernet');
  state = connectCable(state, 'NGFW1', 'Gi0/2', 'DC1', 'Eth0', 'ethernet');

  state = setInterfaceIpConfig(state, 'KALI1', 'Eth0', '172.16.10.50', '255.255.255.0');
  state = setInterfaceIpConfig(state, 'SIEM1', 'Eth0', '10.20.0.10', '255.255.255.0');
  state = setInterfaceIpConfig(state, 'DC1', 'Eth0', '10.30.0.10', '255.255.255.0');

  state = setInterfaceIpConfig(state, 'NGFW1', 'Gi0/0', '172.16.10.1', '255.255.255.0');
  state = setInterfaceIpConfig(state, 'NGFW1', 'Gi0/1', '10.20.0.1', '255.255.255.0');
  state = setInterfaceIpConfig(state, 'NGFW1', 'Gi0/2', '10.30.0.1', '255.255.255.0');
  state = setInterfaceAdmin(state, 'NGFW1', 'Gi0/0', true);
  state = setInterfaceAdmin(state, 'NGFW1', 'Gi0/1', true);
  state = setInterfaceAdmin(state, 'NGFW1', 'Gi0/2', true);

  state.devices.NGFW1.interfaces['Gi0/0'].description = 'Zone: AUDIT-DMZ';
  state.devices.NGFW1.interfaces['Gi0/1'].description = 'Zone: SOC-TELEMETRY';
  state.devices.NGFW1.interfaces['Gi0/2'].description = 'Zone: CORP-IDENTITY';

  // Permit ICMP/telemetry from KALI-1 to SIEM-01, block KALI-1 -> DC-01 with explicit ACL
  state = addAclRuleVisual(state, 'NGFW1', '110', 'extended', {
    action: 'deny',
    protocol: 'ip',
    source: '172.16.10.0',
    wildcard: '0.0.0.255',
    destination: '10.30.0.0',
    destWildcard: '0.0.0.255',
  });
  state = addAclRuleVisual(state, 'NGFW1', '110', 'extended', {
    action: 'permit',
    protocol: 'ip',
    source: 'any',
    destination: 'any',
  });
  state = bindInterfaceAclVisual(state, 'NGFW1', 'Gi0/0', 'in', '110');
  return state;
}

export interface SerializedSandboxFile {
  format: 'netgit-academy-sandbox';
  version: 1;
  name: string;
  exportedAt: string;
  network: NetworkState;
}

export function serializeSandboxTopology(
  network: NetworkState,
  name = 'Custom NetGit Topology'
): string {
  const payload: SerializedSandboxFile = {
    format: 'netgit-academy-sandbox',
    version: 1,
    name,
    exportedAt: new Date().toISOString(),
    network: cloneNetworkState(network),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseSandboxTopology(
  jsonText: string
): { ok: true; state: NetworkState; name: string } | { ok: false; message: string } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<SerializedSandboxFile> & Partial<NetworkState>;
    // Support either wrapped format OR raw NetworkState object
    const rawNetwork =
      parsed && typeof parsed === 'object' && 'network' in parsed && parsed.network
        ? parsed.network
        : parsed;
    if (
      !rawNetwork ||
      typeof rawNetwork !== 'object' ||
      !rawNetwork.devices ||
      typeof rawNetwork.devices !== 'object' ||
      !Array.isArray(rawNetwork.links)
    ) {
      return { ok: false, message: 'Invalid Sandbox JSON: expected devices object & links array.' };
    }
    const cleanDevices = cloneNetworkState({
      devices: rawNetwork.devices as NetworkState['devices'],
      links: rawNetwork.links as NetworkState['links'],
    });
    return {
      ok: true,
      state: cleanDevices,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Imported Topology',
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Failed to parse Sandbox JSON.',
    };
  }
}

export function saveSandboxToLocalStorage(network: NetworkState): boolean {
  try {
    localStorage.setItem(SANDBOX_STORAGE_KEY, serializeSandboxTopology(network));
    return true;
  } catch {
    return false;
  }
}

export function loadSandboxFromLocalStorage(): NetworkState | null {
  try {
    const raw = localStorage.getItem(SANDBOX_STORAGE_KEY);
    if (!raw) return null;
    const parsed = parseSandboxTopology(raw);
    return parsed.ok ? parsed.state : null;
  } catch {
    return null;
  }
}
