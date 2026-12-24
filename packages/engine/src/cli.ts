import {
  AclRule,
  CliMode,
  DeviceState,
  NetworkState,
  TerminalLine,
} from './types';
import {
  cloneNetworkState,
  computeArpTable,
  computeMacAddressTable,
  computeOspfNeighbors,
  computeStpSummary,
  findPeerEndpoint,
  getInterfaceStatus,
  getRoutingTable,
  isConsolePort,
  isInterfaceUp,
  makeTerminalLine,
  normalizeFirewallInterfaceRef,
  normalizeInterfaceName,
  resolveDevicePrimaryIp,
  simulatePacketForward,
  simulateReachability,
} from './simulator';
import {
  intToIp,
  ipInNetwork,
  ipToInt,
  isValidIp,
  isValidMask,
  maskToCidr,
  networkAddress,
} from './ip';

export interface HelpEntry {
  cmd: string;
  desc: string;
}

export function getCliPrompt(device: DeviceState): string {
  switch (device.cliMode) {
    case 'user':
      return `${device.name}>`;
    case 'privileged':
      return `${device.name}#`;
    case 'global-config':
      return `${device.name}(config)#`;
    case 'interface-config':
      return `${device.name}(config-if)#`;
    case 'router-ospf':
      return `${device.name}(config-router)#`;
    case 'std-nacl':
      return `${device.name}(config-std-nacl)#`;
    case 'ext-nacl':
      return `${device.name}(config-ext-nacl)#`;
    case 'dhcp-config':
      return `${device.name}(dhcp-config)#`;
    case 'vlan-config':
      return `${device.name}(config-vlan)#`;
    case 'line-config':
      return `${device.name}(config-line)#`;
    case 'fg-sys-interface':
      return `${device.name} (interface) #`;
    case 'fg-if-edit':
      return `${device.name} (${device.selectedFgInterface ?? 'port'}) #`;
    case 'fg-fw-policy':
      return `${device.name} (policy) #`;
    case 'fg-policy-edit':
      return `${device.name} (${device.selectedFgPolicyId ?? '1'}) #`;
  }
}

function getModeHelpEntries(device: DeviceState): HelpEntry[] {
  const isEndHost = device.type === 'pc' || device.type === 'laptop' || device.type === 'server';
  const isFirewall =
    device.type === 'firewall' ||
    Boolean(device.catalogId?.startsWith('firewall')) ||
    device.catalogId === 'waf';

  switch (device.cliMode) {
    case 'user': {
      const base: HelpEntry[] = [
        { cmd: 'enable', desc: 'Turn on privileged commands' },
        { cmd: 'ping', desc: 'Send echo messages to an IP address' },
        { cmd: 'traceroute', desc: 'Trace route to destination IP' },
        { cmd: 'show ip interface brief', desc: 'Brief summary of IP interfaces' },
        { cmd: 'show', desc: 'Show running system information' },
        { cmd: 'clear', desc: 'Clear terminal display' },
        { cmd: 'exit', desc: 'Exit current mode' },
      ];
      if (isEndHost) {
        base.unshift(
          { cmd: 'ip', desc: 'Set host IP: ip <ip> <mask> [gateway]' },
          { cmd: 'ipconfig', desc: 'Show host IPv4 configuration summary' },
          { cmd: 'ifconfig', desc: 'Show Linux/BSD interface configuration' },
          { cmd: 'ip addr', desc: 'Show IPv4 interface addresses and link status' },
          { cmd: 'arp -a', desc: 'Show dynamic ARP neighbor cache' },
          { cmd: 'route -n', desc: 'Display kernel IP routing table' }
        );
      }
      if (isFirewall) {
        base.unshift(
          { cmd: 'config system interface', desc: 'Configure FortiGate interfaces and zones' },
          { cmd: 'config firewall policy', desc: 'Configure stateful firewall allow/deny policies' },
          { cmd: 'get firewall policy', desc: 'Display configured firewall policies' },
          { cmd: 'get router info routing-table all', desc: 'Display active firewall routing table' },
          { cmd: 'diagnose sys status', desc: 'FortiGate system & HA health diagnostics' },
          { cmd: 'get system status', desc: 'Show firewall firmware, serial, and mode' },
          { cmd: 'get system interface', desc: 'Show firewall interface zones and IPs' },
          { cmd: 'execute ping', desc: 'Send ICMP diagnostics from firewall' },
          { cmd: 'execute traceroute', desc: 'Trace Layer 3 path from firewall' }
        );
      }
      return base;
    }
    case 'privileged': {
      const base: HelpEntry[] = [
        { cmd: 'configure terminal', desc: 'Enter global configuration mode' },
        { cmd: 'ping', desc: 'Send ICMP echo packets' },
        { cmd: 'traceroute', desc: 'Trace route to destination IP' },
        { cmd: 'show ip interface brief', desc: 'Brief summary of IP interfaces' },
        { cmd: 'show interfaces', desc: 'Show interface status and config' },
        { cmd: 'show running-config', desc: 'Current operating configuration' },
        { cmd: 'show ip route', desc: 'IP routing table' },
        { cmd: 'show arp', desc: 'Live IP-to-MAC ARP table' },
        { cmd: 'show mac address-table', desc: 'Dynamic L2 switch MAC address table' },
        { cmd: 'show vlan brief', desc: 'VLAN database and port assignment' },
        { cmd: 'show spanning-tree', desc: 'Spanning Tree root & port forwarding states' },
        { cmd: 'show etherchannel summary', desc: 'Port-channel link aggregation summary' },
        { cmd: 'show ip ospf neighbor', desc: 'OSPF neighbor adjacencies' },
        { cmd: 'show access-lists', desc: 'List configured ACLs' },
        { cmd: 'show ip nat translations', desc: 'Active NAT translation rules' },
        { cmd: 'show ip dhcp binding', desc: 'DHCP client address bindings' },
        { cmd: 'copy running-config startup-config', desc: 'Save configuration' },
        { cmd: 'write memory', desc: 'Save running configuration' },
        { cmd: 'disable', desc: 'Turn off privileged commands' },
        { cmd: 'clear', desc: 'Clear terminal screen' },
      ];
      if (isEndHost) {
        base.unshift(
          { cmd: 'ip', desc: 'Set host IP: ip <ip> <mask> [gateway]' },
          { cmd: 'ipconfig', desc: 'Show host IPv4 configuration summary' },
          { cmd: 'ifconfig', desc: 'Show Linux/BSD interface configuration' },
          { cmd: 'ip addr', desc: 'Show IPv4 interface addresses and link status' },
          { cmd: 'arp -a', desc: 'Show dynamic ARP neighbor cache' },
          { cmd: 'route -n', desc: 'Display kernel IP routing table' }
        );
      }
      if (isFirewall) {
        base.unshift(
          { cmd: 'config system interface', desc: 'Configure FortiGate interfaces and zones' },
          { cmd: 'config firewall policy', desc: 'Configure stateful firewall allow/deny policies' },
          { cmd: 'get firewall policy', desc: 'Display configured firewall policies' },
          { cmd: 'get router info routing-table all', desc: 'Display active firewall routing table' },
          { cmd: 'diagnose sys status', desc: 'FortiGate system & HA health diagnostics' },
          { cmd: 'get system status', desc: 'Show firewall firmware, serial, and mode' },
          { cmd: 'get system interface', desc: 'Show firewall interface zones and IPs' },
          { cmd: 'execute ping', desc: 'Send ICMP diagnostics from firewall' },
          { cmd: 'execute traceroute', desc: 'Trace Layer 3 path from firewall' }
        );
      }
      return base;
    }
    case 'global-config':
      return [
        { cmd: 'hostname', desc: 'Set system network name' },
        { cmd: 'interface', desc: 'Select an interface to configure' },
        { cmd: 'ip route', desc: 'Establish static routes' },
        { cmd: 'ip default-gateway', desc: 'Specify default gateway' },
        { cmd: 'ip name-server', desc: 'Specify DNS name server IP' },
        { cmd: 'ip routing', desc: 'Enable IP routing (L3 switch/router)' },
        { cmd: 'vlan', desc: 'Create or configure a VLAN' },
        { cmd: 'spanning-tree vlan', desc: 'Set STP bridge priority for a VLAN' },
        { cmd: 'router ospf', desc: 'Enable OSPF routing process' },
        { cmd: 'access-list', desc: 'Add a standard or extended numbered ACL entry' },
        { cmd: 'ip access-list standard', desc: 'Configure named standard ACL' },
        { cmd: 'ip access-list extended', desc: 'Configure named extended ACL' },
        { cmd: 'ip domain-name', desc: 'Set DNS domain name for SSH keys' },
        { cmd: 'username', desc: 'Create local user for SSH authentication' },
        { cmd: 'crypto key generate rsa', desc: 'Generate RSA keys to enable SSH' },
        { cmd: 'line vty 0 4', desc: 'Configure virtual terminal lines' },
        { cmd: 'ip nat inside source', desc: 'Configure NAT translation rule' },
        { cmd: 'ip dhcp pool', desc: 'Configure a DHCP address pool' },
        { cmd: 'ip dhcp excluded-address', desc: 'Prevent DHCP from assigning addresses' },
        { cmd: 'no', desc: 'Negate a command or remove configuration' },
        { cmd: 'end', desc: 'Exit back to privileged EXEC mode' },
        { cmd: 'exit', desc: 'Exit from configure mode' },
      ];
    case 'interface-config':
      return [
        { cmd: 'ip address', desc: 'Set IP address and subnet mask (or dhcp)' },
        { cmd: 'no shutdown', desc: 'Enable the selected interface' },
        { cmd: 'shutdown', desc: 'Disable the selected interface' },
        { cmd: 'description', desc: 'Interface specific description' },
        { cmd: 'switchport mode', desc: 'Set switchport mode (access or trunk)' },
        { cmd: 'switchport access vlan', desc: 'Assign port to an access VLAN' },
        { cmd: 'switchport trunk allowed vlan', desc: 'Set allowed VLANs on trunk' },
        { cmd: 'spanning-tree portfast', desc: 'Enable PortFast on edge access port' },
        { cmd: 'channel-group', desc: 'Bundle port into an EtherChannel Port-channel' },
        { cmd: 'no switchport', desc: 'Configure interface as routed L3 port' },
        { cmd: 'encapsulation dot1Q', desc: 'Set IEEE 802.1Q VLAN on subinterface' },
        { cmd: 'ip access-group', desc: 'Apply an ACL inbound or outbound' },
        { cmd: 'ip nat', desc: 'Mark interface as NAT inside or outside' },
        { cmd: 'no', desc: 'Negate interface setting' },
        { cmd: 'end', desc: 'Return to privileged EXEC mode' },
        { cmd: 'exit', desc: 'Exit interface configuration mode' },
      ];
    case 'router-ospf':
      return [
        { cmd: 'router-id', desc: 'Set OSPF router-id IP address' },
        { cmd: 'network', desc: 'Enable OSPF on IP network: network <ip> <wildcard> area <id>' },
        { cmd: 'passive-interface', desc: 'Suppress OSPF hellos on an interface' },
        { cmd: 'no', desc: 'Negate OSPF setting' },
        { cmd: 'end', desc: 'Exit to privileged mode' },
        { cmd: 'exit', desc: 'Exit OSPF router mode' },
      ];
    case 'std-nacl':
      return [
        { cmd: 'permit', desc: 'Permit matching packets (any | host <ip> | <ip> <mask>)' },
        { cmd: 'deny', desc: 'Deny matching packets (any | host <ip> | <ip> <mask>)' },
        { cmd: 'end', desc: 'Exit to privileged mode' },
        { cmd: 'exit', desc: 'Exit ACL configuration mode' },
      ];
    case 'ext-nacl':
      return [
        { cmd: 'permit', desc: 'permit <ip|icmp|tcp|udp> <src> <dst> [eq <port>]' },
        { cmd: 'deny', desc: 'deny <ip|icmp|tcp|udp> <src> <dst> [eq <port>]' },
        { cmd: 'end', desc: 'Exit to privileged mode' },
        { cmd: 'exit', desc: 'Exit extended ACL mode' },
      ];
    case 'line-config':
      return [
        { cmd: 'transport input', desc: 'Set allowed VTY protocols (ssh | telnet | all)' },
        { cmd: 'login local', desc: 'Authenticate using local username database' },
        { cmd: 'end', desc: 'Exit to privileged mode' },
        { cmd: 'exit', desc: 'Exit line configuration mode' },
      ];
    case 'dhcp-config':
      return [
        { cmd: 'network', desc: 'Configure DHCP pool subnet: network <ip> <mask>' },
        { cmd: 'default-router', desc: 'Configure default gateway option' },
        { cmd: 'dns-server', desc: 'Configure DNS server option' },
        { cmd: 'end', desc: 'Exit to privileged mode' },
        { cmd: 'exit', desc: 'Exit DHCP pool mode' },
      ];
    case 'vlan-config':
      return [
        { cmd: 'name', desc: 'Assign ASCII name to the VLAN' },
        { cmd: 'end', desc: 'Exit to privileged mode' },
        { cmd: 'exit', desc: 'Exit VLAN configuration mode' },
      ];
    case 'fg-sys-interface':
      return [
        { cmd: 'edit', desc: 'Select interface (e.g. edit port1 or edit Gi0/0)' },
        { cmd: 'show', desc: 'Display system interface stanzas' },
        { cmd: 'end', desc: 'Apply and return to firewall CLI' },
      ];
    case 'fg-if-edit':
      return [
        { cmd: 'set ip', desc: 'Set interface IP: set ip <ip> <mask> (or <ip>/<cidr>)' },
        { cmd: 'set status', desc: 'Enable or disable interface (up | down)' },
        { cmd: 'set alias', desc: 'Assign security zone alias (e.g. lan, wan, dmz)' },
        { cmd: 'set allowaccess', desc: 'Set management protocols (ping https ssh)' },
        { cmd: 'show', desc: 'Show current interface stanza' },
        { cmd: 'next', desc: 'Save stanza and return to interface table' },
        { cmd: 'end', desc: 'Apply and return to root prompt' },
      ];
    case 'fg-fw-policy':
      return [
        { cmd: 'edit', desc: 'Create or edit firewall policy ID (e.g. edit 1)' },
        { cmd: 'delete', desc: 'Delete policy ID (e.g. delete 1)' },
        { cmd: 'purge', desc: 'Remove all firewall policies' },
        { cmd: 'show', desc: 'Display firewall policy stanzas' },
        { cmd: 'end', desc: 'Apply and return to root prompt' },
      ];
    case 'fg-policy-edit':
      return [
        { cmd: 'set name', desc: 'Set policy name' },
        { cmd: 'set srcintf', desc: 'Set source interface/zone (e.g. port1, Gi0/0, any)' },
        { cmd: 'set dstintf', desc: 'Set destination interface/zone (e.g. port2, Gi0/1, any)' },
        { cmd: 'set srcaddr', desc: 'Set source address (all | ip | cidr)' },
        { cmd: 'set dstaddr', desc: 'Set destination address (all | ip | cidr)' },
        { cmd: 'set action', desc: 'Set enforcement action (accept | deny)' },
        { cmd: 'set service', desc: 'Set service filter (ALL | PING | HTTP | HTTPS | SSH | DNS)' },
        { cmd: 'set nat', desc: 'Set source NAT (enable | disable)' },
        { cmd: 'set status', desc: 'Enable or disable rule (enable | disable)' },
        { cmd: 'show', desc: 'Show current policy stanza' },
        { cmd: 'next', desc: 'Save policy and return to policy list' },
        { cmd: 'end', desc: 'Apply and return to root prompt' },
      ];
  }
}

export function getContextualHelp(device: DeviceState, inputPrefix: string): string[] {
  const trimmed = inputPrefix.trimStart();
  const entries = getModeHelpEntries(device);
  const lower = trimmed.toLowerCase();

  if (!lower) {
    return entries.map((e) => `  ${e.cmd.padEnd(32)} ${e.desc}`);
  }

  // Contextual sub-helps for common commands
  if (lower.startsWith('int ') || lower.startsWith('interface ')) {
    const typed = lower.split(/\s+/)[1] ?? '';
    const ifaces = Object.keys(device.interfaces).filter((i) =>
      i.toLowerCase().startsWith(typed)
    );
    if (ifaces.length > 0) {
      return ifaces.map((i) => `  ${i.padEnd(22)} Interface ${i}`);
    }
  }

  const matched = entries.filter((e) => e.cmd.toLowerCase().startsWith(lower));
  if (matched.length === 0) {
    return ['% Unrecognized command prefix'];
  }
  return matched.map((e) => `  ${e.cmd.padEnd(32)} ${e.desc}`);
}

export function getTabCompletion(
  device: DeviceState,
  input: string
): { completed: string; candidates: string[] } {
  const trimmed = input.trimStart();
  if (!trimmed) return { completed: input, candidates: [] };

  const tokens = trimmed.split(/\s+/);
  const entries = getModeHelpEntries(device);

  // Interface name completion
  if (
    tokens.length === 2 &&
    ['int', 'inte', 'inter', 'interfa', 'interfac', 'interface'].includes(tokens[0].toLowerCase())
  ) {
    const partial = tokens[1].toLowerCase();
    const candidates = Object.keys(device.interfaces).filter((i) =>
      i.toLowerCase().startsWith(partial)
    );
    if (candidates.length === 1) {
      return { completed: `interface ${candidates[0]} `, candidates: [] };
    }
    if (candidates.length > 1) {
      return { completed: input, candidates };
    }
  }

  const lower = trimmed.toLowerCase();
  const matchingCmds = entries
    .map((e) => e.cmd)
    .filter((c) => c.toLowerCase().startsWith(lower));

  if (matchingCmds.length === 1) {
    return { completed: matchingCmds[0] + ' ', candidates: [] };
  }
  if (matchingCmds.length > 1) {
    // Longest common prefix
    let prefix = matchingCmds[0];
    for (const c of matchingCmds.slice(1)) {
      let i = 0;
      while (i < prefix.length && i < c.length && prefix[i].toLowerCase() === c[i].toLowerCase()) {
        i++;
      }
      prefix = prefix.slice(0, i);
    }
    return {
      completed: prefix.length > trimmed.length ? prefix : input,
      candidates: matchingCmds,
    };
  }

  return { completed: input, candidates: [] };
}

function matchKeyword(token: string, target: string): boolean {
  const t = token.toLowerCase();
  const full = target.toLowerCase();
  return full.startsWith(t) && t.length >= 1;
}

function formatShowIpIntBrief(state: NetworkState, device: DeviceState): string[] {
  const lines = [
    'Interface              IP-Address      OK? Method Status                Protocol',
  ];
  for (const iface of Object.values(device.interfaces)) {
    if (isConsolePort(iface.name)) continue;
    const st = getInterfaceStatus(state, device.id, iface.name);
    const ip = iface.ipAddress ?? 'unassigned';
    const method = iface.dhcpClient ? 'DHCP  ' : iface.ipAddress ? 'manual' : 'unset ';
    lines.push(
      `${iface.name.padEnd(23)}${ip.padEnd(16)}YES ${method} ${st.statusText.padEnd(22)}${st.protocolText}`
    );
  }
  return lines;
}

function formatShowInterfaces(state: NetworkState, device: DeviceState, filter?: string): string[] {
  const ifaces = filter
    ? Object.values(device.interfaces).filter(
        (i) => i.name.toLowerCase() === normalizeInterfaceName(filter).toLowerCase()
      )
    : Object.values(device.interfaces);

  if (ifaces.length === 0) {
    return [`% Invalid interface '${filter ?? ''}'`];
  }

  const lines: string[] = [];
  for (const iface of ifaces) {
    const st = getInterfaceStatus(state, device.id, iface.name);
    lines.push(`${iface.name} is ${st.statusText}, line protocol is ${st.protocolText}`);
    if (iface.description) lines.push(`  Description: ${iface.description}`);
    if (iface.ipAddress && iface.subnetMask) {
      lines.push(`  Internet address is ${iface.ipAddress}/${maskToCidr(iface.subnetMask)}`);
    } else {
      lines.push(`  Internet address is not set`);
    }
    if (iface.switchportMode && iface.switchportMode !== 'routed') {
      lines.push(
        `  Switchport: Enabled, Mode: ${iface.switchportMode}, ${
          iface.switchportMode === 'access'
            ? `Access VLAN: ${iface.accessVlan ?? 1}`
            : `Allowed VLANs: ${iface.trunkAllowedVlans?.join(',') ?? 'all'}`
        }`
      );
    }
    if (iface.aclIn) lines.push(`  Inbound access list is ${iface.aclIn}`);
    if (iface.aclOut) lines.push(`  Outbound access list is ${iface.aclOut}`);
    if (iface.natRole) lines.push(`  NAT role: ${iface.natRole}`);
  }
  return lines;
}

function formatShowRunningConfig(device: DeviceState): string[] {
  const lines = [
    'Building configuration...',
    '',
    `Current configuration :`,
    '!',
    `hostname ${device.name}`,
    '!',
  ];
  if (device.type === 'l3switch') {
    lines.push(device.ipRouting ? 'ip routing' : 'no ip routing');
  }
  if (device.domainName) {
    lines.push(`ip domain-name ${device.domainName}`);
  }
  for (const u of device.sshUsers) {
    lines.push(`username ${u.username} privilege 15 secret *****`);
  }
  if (device.stpPriority !== 32768) {
    lines.push(`spanning-tree vlan 1 priority ${device.stpPriority}`);
  }
  if (device.defaultGateway) {
    lines.push(`ip default-gateway ${device.defaultGateway}`);
  }
  if (device.dnsServer) {
    lines.push(`ip name-server ${device.dnsServer}`);
  }
  for (const ex of device.dhcpExcluded) {
    lines.push(
      ex.high ? `ip dhcp excluded-address ${ex.low} ${ex.high}` : `ip dhcp excluded-address ${ex.low}`
    );
  }
  for (const pool of Object.values(device.dhcpPools)) {
    lines.push(`ip dhcp pool ${pool.name}`);
    if (pool.network && pool.mask) lines.push(` network ${pool.network} ${pool.mask}`);
    if (pool.defaultRouter) lines.push(` default-router ${pool.defaultRouter}`);
    if (pool.dnsServer) lines.push(` dns-server ${pool.dnsServer}`);
  }

  for (const v of Object.values(device.vlans)) {
    if (v.id === 1) continue;
    lines.push('!');
    lines.push(`vlan ${v.id}`);
    lines.push(` name ${v.name}`);
  }

  for (const iface of Object.values(device.interfaces)) {
    if (isConsolePort(iface.name)) continue;
    lines.push('!');
    lines.push(`interface ${iface.name}`);
    if (iface.description) lines.push(` description ${iface.description}`);
    if (iface.encapsulationDot1q) lines.push(` encapsulation dot1Q ${iface.encapsulationDot1q}`);
    if (iface.switchportMode === 'routed' && (device.type === 'l2switch' || device.type === 'l3switch') && !iface.name.startsWith('Vlan')) {
      lines.push(' no switchport');
    } else if (iface.switchportMode === 'trunk') {
      lines.push(' switchport mode trunk');
      if (iface.nativeVlan && iface.nativeVlan !== 1) {
        lines.push(` switchport trunk native vlan ${iface.nativeVlan}`);
      }
      if (iface.trunkAllowedVlans) {
        lines.push(` switchport trunk allowed vlan ${iface.trunkAllowedVlans.join(',')}`);
      }
    } else if (iface.switchportMode === 'access' && iface.accessVlan && iface.accessVlan !== 1) {
      lines.push(' switchport mode access');
      lines.push(` switchport access vlan ${iface.accessVlan}`);
    }
    if (iface.portSecurity?.enabled) {
      lines.push(' switchport port-security');
      if (iface.portSecurity.maxMac && iface.portSecurity.maxMac !== 1) {
        lines.push(` switchport port-security maximum ${iface.portSecurity.maxMac}`);
      }
      if (iface.portSecurity.violation && iface.portSecurity.violation !== 'shutdown') {
        lines.push(` switchport port-security violation ${iface.portSecurity.violation}`);
      }
    }
    if (iface.portfast) lines.push(' spanning-tree portfast');
    if (iface.channelGroup) {
      lines.push(` channel-group ${iface.channelGroup} mode ${iface.channelMode ?? 'active'}`);
    }
    if (iface.ipAddress && iface.subnetMask) {
      lines.push(` ip address ${iface.ipAddress} ${iface.subnetMask}`);
    } else if (iface.dhcpClient) {
      lines.push(' ip address dhcp');
    } else if (iface.switchportMode === 'routed' || iface.name.startsWith('Vlan')) {
      lines.push(' no ip address');
    }
    if (iface.aclIn) lines.push(` ip access-group ${iface.aclIn} in`);
    if (iface.aclOut) lines.push(` ip access-group ${iface.aclOut} out`);
    if (iface.natRole) lines.push(` ip nat ${iface.natRole}`);
    if (!iface.adminUp) lines.push(' shutdown');
  }

  if (device.ospf) {
    lines.push('!');
    lines.push(`router ospf ${device.ospf.processId}`);
    if (device.ospf.routerId) lines.push(` router-id ${device.ospf.routerId}`);
    for (const p of device.ospf.passiveInterfaces) {
      lines.push(` passive-interface ${p}`);
    }
    for (const n of device.ospf.networks) {
      lines.push(` network ${n.network} ${n.wildcard} area ${n.area}`);
    }
  }

  for (const sr of device.staticRoutes) {
    lines.push(
      `ip route ${sr.prefix} ${sr.mask} ${sr.nextHop ?? sr.exitInterface ?? ''}`.trim()
    );
  }

  for (const acl of Object.values(device.acls)) {
    lines.push('!');
    for (const r of acl.rules) {
      const targetStr =
        r.source === 'any'
          ? 'any'
          : !r.wildcard || r.wildcard === '0.0.0.0'
            ? `host ${r.source}`
            : `${r.source} ${r.wildcard}`;
      if (/^\d+$/.test(acl.id)) {
        lines.push(`access-list ${acl.id} ${r.action} ${targetStr}`);
      } else {
        lines.push(`ip access-list standard ${acl.id}`);
        lines.push(` ${r.action} ${targetStr}`);
      }
    }
  }

  for (const nat of device.natStatic) {
    lines.push(`ip nat inside source static ${nat.localIp} ${nat.globalIp}`);
  }
  for (const nat of device.natOverload) {
    lines.push(`ip nat inside source list ${nat.aclId} interface ${nat.interfaceName} overload`);
  }
  if (device.vtyTransportInput) {
    lines.push('!', 'line vty 0 4', ` transport input ${device.vtyTransportInput}`);
  }

  lines.push('!', 'end');
  return lines;
}

function formatShowIpRoute(state: NetworkState, device: DeviceState): string[] {
  const routes = getRoutingTable(state, device.id);
  const lines = [
    'Codes: L - local, C - connected, S - static, O - OSPF',
    '',
  ];
  const defaultRoute = routes.find((r) => r.prefix === '0.0.0.0' && r.cidr === 0);
  lines.push(
    defaultRoute
      ? `Gateway of last resort is ${defaultRoute.nextHop ?? defaultRoute.exitInterface} to network 0.0.0.0`
      : 'Gateway of last resort is not set'
  );
  lines.push('');

  for (const r of routes) {
    const netStr = `${r.prefix}/${r.cidr}`;
    if (r.protocol === 'C') {
      lines.push(`C    ${netStr.padEnd(20)} is directly connected, ${r.exitInterface}`);
    } else if (r.protocol === 'L') {
      lines.push(`L    ${netStr.padEnd(20)} is directly connected, ${r.exitInterface}`);
    } else {
      const via = r.nextHop ? `via ${r.nextHop}` : '';
      const iface = r.exitInterface ? `, ${r.exitInterface}` : '';
      lines.push(
        `${r.protocol}    ${netStr.padEnd(20)} [${r.adminDistance}/${r.metric}] ${via}${iface}`.trimEnd()
      );
    }
  }
  return lines;
}

function formatShowSpanningTree(state: NetworkState, device: DeviceState): string[] {
  if (device.type !== 'l2switch' && device.type !== 'l3switch') {
    return ['% Spanning Tree runs on switches only'];
  }
  const stp = computeStpSummary(state);
  const rootDev = state.devices[stp.rootBridgeId];
  const isRoot = stp.rootBridgeId === device.id;
  const lines = [
    'VLAN0001',
    `  Spanning tree enabled protocol ieee`,
    `  Root ID    Priority    ${rootDev?.stpPriority ?? 32768}`,
    `             Bridge      ${rootDev?.name ?? stp.rootBridgeId}${isRoot ? ' (This bridge is the root)' : ''}`,
    `  Bridge ID  Priority    ${device.stpPriority}`,
    '',
    'Interface        Role Sts  Cost  Type',
    '---------------- ---- ---  ----  --------------------------------',
  ];
  for (const iface of Object.values(device.interfaces)) {
    if (isConsolePort(iface.name) || iface.name.startsWith('Vlan')) continue;
    const st = stp.portStates[`${device.id}:${iface.name}`];
    if (!st) continue;
    lines.push(
      `${iface.name.padEnd(17)}${st.role.padEnd(5)}${st.state.padEnd(5)}19    ${
        iface.portfast ? 'P2p Edge' : 'P2p'
      }`
    );
  }
  return lines;
}

function formatShowEtherchannel(device: DeviceState): string[] {
  const groups = new Map<number, string[]>();
  for (const iface of Object.values(device.interfaces)) {
    if (iface.channelGroup) {
      const list = groups.get(iface.channelGroup) ?? [];
      list.push(`${iface.name}(P)`);
      groups.set(iface.channelGroup, list);
    }
  }
  if (groups.size === 0) return ['(no EtherChannels configured)'];
  const lines = [
    'Group  Port-channel  Protocol    Ports',
    '------+-------------+-----------+-----------------------------------------------',
  ];
  for (const [gid, ports] of groups.entries()) {
    lines.push(`${String(gid).padEnd(7)}${`Po${gid}(SU)`.padEnd(14)}${'LACP'.padEnd(12)}${ports.join(' ')}`);
  }
  return lines;
}

function formatShowVlanBrief(device: DeviceState): string[] {
  const lines = [
    'VLAN Name                             Status    Ports',
    '---- -------------------------------- --------- -------------------------------',
  ];
  const sortedVlans = Object.values(device.vlans).sort((a, b) => a.id - b.id);
  for (const v of sortedVlans) {
    const ports = Object.values(device.interfaces)
      .filter(
        (i) =>
          !isConsolePort(i.name) &&
          !i.name.startsWith('Vlan') &&
          i.switchportMode === 'access' &&
          (i.accessVlan ?? 1) === v.id
      )
      .map((i) => i.name)
      .join(', ');
    lines.push(`${String(v.id).padEnd(5)}${v.name.padEnd(33)}active    ${ports}`);
  }
  return lines;
}

function formatShowOspfNeighbor(state: NetworkState, device: DeviceState): string[] {
  if (!device.ospf) return ['% OSPF not enabled on this device'];
  const nbrs = computeOspfNeighbors(state, device.id);
  if (nbrs.length === 0) return ['(no OSPF neighbors formed yet)'];
  const lines = [
    'Neighbor ID     Pri   State           Address         Interface',
  ];
  for (const n of nbrs) {
    lines.push(
      `${n.neighborId.padEnd(16)}${String(n.priority).padEnd(6)}${n.state.padEnd(16)}${n.neighborIp.padEnd(16)}${n.interfaceName}`
    );
  }
  return lines;
}

function formatShowAcls(device: DeviceState): string[] {
  const lists = Object.values(device.acls);
  if (lists.length === 0) return ['(no access lists configured)'];
  const lines: string[] = [];
  for (const acl of lists) {
    lines.push(`${acl.type === 'extended' ? 'Extended' : 'Standard'} IP access list ${acl.id}`);
    acl.rules.forEach((r, idx) => {
      const srcStr =
        r.source === 'any'
          ? 'any'
          : !r.wildcard || r.wildcard === '0.0.0.0'
            ? r.source
            : `${r.source}, wildcard bits ${r.wildcard}`;
      if (acl.type === 'extended') {
        const dstStr =
          !r.destination || r.destination === 'any'
            ? 'any'
            : !r.destWildcard || r.destWildcard === '0.0.0.0'
              ? `host ${r.destination}`
              : `${r.destination} ${r.destWildcard}`;
        lines.push(
          `    ${(idx + 1) * 10} ${r.action} ${r.protocol ?? 'ip'} ${srcStr} ${dstStr}${
            r.destPort ? ` eq ${r.destPort}` : ''
          }`
        );
      } else {
        lines.push(`    ${(idx + 1) * 10} ${r.action} ${srcStr}`);
      }
    });
  }
  return lines;
}

function assignDhcpLease(state: NetworkState, clientId: string, ifaceName: string): {
  ip?: string;
  mask?: string;
  gateway?: string;
  dns?: string;
  error?: string;
} {
  // Find any DHCP pool reachable over L2 from this interface
  const dev = state.devices[clientId];
  const iface = dev?.interfaces[ifaceName];
  if (!dev || !iface) return { error: 'Interface not found' };

  for (const candidate of Object.values(state.devices)) {
    for (const pool of Object.values(candidate.dhcpPools)) {
      if (!pool.network || !pool.mask) continue;
      // Check if candidate has an active interface in that pool subnet
      const serverIface = Object.values(candidate.interfaces).find(
        (si) =>
          si.ipAddress &&
          isInterfaceUp(state, candidate.id, si.name) &&
          ipInNetwork(si.ipAddress, pool.network!, pool.mask!)
      );
      if (!serverIface) continue;

      // Allocate first unused IP in subnet starting from .10
      const baseInt = ipToInt(networkAddress(pool.network, pool.mask));
      for (let offset = 10; offset < 240; offset++) {
        const candidateIp = intToIp((baseInt + offset) >>> 0);
        const isExcluded = candidate.dhcpExcluded.some((ex) => {
          const low = ipToInt(ex.low);
          const high = ex.high ? ipToInt(ex.high) : low;
          const cur = ipToInt(candidateIp);
          return cur >= low && cur <= high;
        });
        const isServerOwn = serverIface.ipAddress === candidateIp;
        const alreadyLeased = Object.entries(pool.leases).some(
          ([k, leasedIp]) => k !== `${clientId}:${ifaceName}` && leasedIp === candidateIp
        );
        if (!isExcluded && !isServerOwn && !alreadyLeased) {
          pool.leases[`${clientId}:${ifaceName}`] = candidateIp;
          return {
            ip: candidateIp,
            mask: pool.mask,
            gateway: pool.defaultRouter ?? serverIface.ipAddress,
            dns: pool.dnsServer,
          };
        }
      }
    }
  }
  return { error: 'No DHCP server pool found or address pool exhausted' };
}

export function executeCliCommand(
  prevState: NetworkState,
  deviceId: string,
  rawCommand: string
): { state: NetworkState; clearScreen?: boolean } {
  const state = cloneNetworkState(prevState);
  const dev = state.devices[deviceId];
  if (!dev) return { state };

  const prompt = getCliPrompt(dev);
  const trimmed = rawCommand.trim();
  const append = (lines: Array<{ text: string; kind?: TerminalLine['kind'] }>) => {
    for (const l of lines) {
      dev.terminalLines.push(makeTerminalLine(l.text, l.kind ?? 'output'));
    }
  };

  if (!trimmed) {
    append([{ text: prompt, kind: 'command' }]);
    return { state };
  }

  // Handle trailing '?' inline help
  if (trimmed.endsWith('?')) {
    const prefix = trimmed.slice(0, -1).trim();
    append([{ text: `${prompt} ${trimmed}`, kind: 'command' }]);
    const helpLines = getContextualHelp(dev, prefix);
    append(helpLines.map((h) => ({ text: h, kind: 'info' })));
    return { state };
  }

  // Record command echo and history
  append([{ text: `${prompt} ${trimmed}`, kind: 'command' }]);
  if (dev.commandHistory[dev.commandHistory.length - 1] !== trimmed) {
    dev.commandHistory.push(trimmed);
    if (dev.commandHistory.length > 100) dev.commandHistory.shift();
  }

  const tokens = trimmed.split(/\s+/);
  const cmd0 = tokens[0].toLowerCase();

  // Global utility commands available in every mode
  if (matchKeyword(cmd0, 'clear') && tokens.length === 1) {
    dev.terminalLines = [];
    return { state, clearScreen: true };
  }

  // Handle `do <show/ping/traceroute>` inside config modes
  if (
    cmd0 === 'do' &&
    dev.cliMode !== 'user' &&
    dev.cliMode !== 'privileged' &&
    tokens.length > 1
  ) {
    const savedMode = dev.cliMode;
    dev.cliMode = 'privileged';
    const subResult = executePrivilegedOrUser(state, dev, tokens.slice(1));
    dev.cliMode = savedMode;
    if (subResult.lines.length > 0) append(subResult.lines);
    return { state };
  }

  if (dev.cliMode === 'user' || dev.cliMode === 'privileged') {
    const res = executePrivilegedOrUser(state, dev, tokens);
    append(res.lines);
    return { state };
  }

  // Handle end / exit in all config modes
  if (matchKeyword(cmd0, 'end') && tokens.length === 1) {
    dev.cliMode = 'privileged';
    dev.selectedInterface = undefined;
    dev.selectedOspfProcess = undefined;
    dev.selectedAclId = undefined;
    dev.selectedDhcpPool = undefined;
    dev.selectedVlanId = undefined;
    dev.selectedFgInterface = undefined;
    dev.selectedFgPolicyId = undefined;
    if (!isFirewallDevice(dev)) {
      append([{ text: '%SYS-5-CONFIG_I: Configured from console by console', kind: 'info' }]);
    }
    return { state };
  }

  if (matchKeyword(cmd0, 'exit') && tokens.length === 1) {
    if (dev.cliMode === 'fg-if-edit') {
      dev.cliMode = 'fg-sys-interface';
      dev.selectedFgInterface = undefined;
    } else if (dev.cliMode === 'fg-policy-edit') {
      dev.cliMode = 'fg-fw-policy';
      dev.selectedFgPolicyId = undefined;
    } else if (dev.cliMode === 'fg-sys-interface' || dev.cliMode === 'fg-fw-policy') {
      dev.cliMode = 'privileged';
      dev.selectedFgInterface = undefined;
      dev.selectedFgPolicyId = undefined;
    } else if (dev.cliMode === 'global-config') {
      dev.cliMode = 'privileged';
      append([{ text: '%SYS-5-CONFIG_I: Configured from console by console', kind: 'info' }]);
    } else {
      dev.cliMode = 'global-config';
      dev.selectedInterface = undefined;
      dev.selectedOspfProcess = undefined;
      dev.selectedAclId = undefined;
      dev.selectedDhcpPool = undefined;
      dev.selectedVlanId = undefined;
    }
    return { state };
  }

  if (dev.cliMode === 'fg-sys-interface') {
    append(executeFgSysInterface(dev, tokens));
    return { state };
  }
  if (dev.cliMode === 'fg-if-edit') {
    append(executeFgIfEdit(dev, tokens));
    return { state };
  }
  if (dev.cliMode === 'fg-fw-policy') {
    append(executeFgFwPolicy(dev, tokens));
    return { state };
  }
  if (dev.cliMode === 'fg-policy-edit') {
    append(executeFgPolicyEdit(dev, tokens));
    return { state };
  }

  // Mode-specific execution
  if (dev.cliMode === 'global-config') {
    append(executeGlobalConfig(state, dev, tokens));
    return { state };
  }

  // Allow Cisco IOS-style direct submode transitions (e.g. `interface Gi0/1` while in `(config-if)#`,
  // or `vlan 20` while in `(config-vlan)#`)
  const isGlobalTransition =
    matchKeyword(cmd0, 'interface') ||
    matchKeyword(cmd0, 'vlan') ||
    (matchKeyword(cmd0, 'router') && tokens[1]?.toLowerCase() === 'ospf') ||
    matchKeyword(cmd0, 'hostname') ||
    matchKeyword(cmd0, 'access-list') ||
    (cmd0 === 'line' && tokens[1]?.toLowerCase() === 'vty') ||
    (cmd0 === 'ip' &&
      tokens[1] &&
      (matchKeyword(tokens[1].toLowerCase(), 'route') ||
        matchKeyword(tokens[1].toLowerCase(), 'access-list') ||
        matchKeyword(tokens[1].toLowerCase(), 'dhcp') ||
        matchKeyword(tokens[1].toLowerCase(), 'routing') ||
        matchKeyword(tokens[1].toLowerCase(), 'domain-name') ||
        matchKeyword(tokens[1].toLowerCase(), 'default-gateway')));

  if (isGlobalTransition) {
    dev.cliMode = 'global-config';
    dev.selectedInterface = undefined;
    dev.selectedOspfProcess = undefined;
    dev.selectedAclId = undefined;
    dev.selectedDhcpPool = undefined;
    dev.selectedVlanId = undefined;
    append(executeGlobalConfig(state, dev, tokens));
    return { state };
  }

  if (dev.cliMode === 'interface-config') {
    append(executeInterfaceConfig(state, dev, tokens));
    return { state };
  }

  if (dev.cliMode === 'router-ospf') {
    append(executeOspfConfig(dev, tokens));
    return { state };
  }

  if (dev.cliMode === 'std-nacl') {
    append(executeStdAclConfig(dev, tokens));
    return { state };
  }

  if (dev.cliMode === 'ext-nacl') {
    append(executeExtAclConfig(dev, tokens));
    return { state };
  }

  if (dev.cliMode === 'dhcp-config') {
    append(executeDhcpConfig(dev, tokens));
    return { state };
  }

  if (dev.cliMode === 'vlan-config') {
    append(executeVlanConfig(dev, tokens));
    return { state };
  }

  if (dev.cliMode === 'line-config') {
    append(executeLineConfig(dev, tokens));
    return { state };
  }

  return { state };
}

function executePrivilegedOrUser(
  state: NetworkState,
  dev: DeviceState,
  tokens: string[]
): { lines: Array<{ text: string; kind?: TerminalLine['kind'] }> } {
  const c0 = tokens[0].toLowerCase();
  const c1 = tokens[1]?.toLowerCase() ?? '';
  const isUser = dev.cliMode === 'user';

  if (matchKeyword(c0, 'enable') && tokens.length === 1) {
    dev.cliMode = 'privileged';
    return { lines: [] };
  }

  if (matchKeyword(c0, 'disable') && tokens.length === 1) {
    dev.cliMode = 'user';
    return { lines: [] };
  }

  if (matchKeyword(c0, 'exit') && tokens.length === 1) {
    if (!isUser && dev.type !== 'pc' && dev.type !== 'laptop' && dev.type !== 'server') {
      dev.cliMode = 'user';
    }
    return { lines: [] };
  }

  // PC/Laptop/Server beginner-friendly shorthand: `ip <addr> <mask> [gw]`, `ipconfig`, `ifconfig`, `ip addr`, `route -n`
  if (
    (dev.type === 'pc' || dev.type === 'laptop' || dev.type === 'server') &&
    (c0 === 'ipconfig' || c0 === 'ifconfig' || (c0 === 'ip' && (c1 === 'addr' || c1 === 'a' || c1 === 'address')))
  ) {
    const eth = dev.interfaces['Eth0'] ?? Object.values(dev.interfaces)[0];
    const ifaceStatus = eth ? getInterfaceStatus(state, dev.id, eth.name) : null;
    return {
      lines: [
        { text: `Host Configuration (${dev.name}):`, kind: 'info' },
        { text: `  Interface       : ${eth?.name ?? 'Eth0'} (${ifaceStatus?.statusText ?? 'down'})` },
        { text: `  IPv4 Address    : ${eth?.ipAddress ?? 'Not configured'}` },
        { text: `  Subnet Mask     : ${eth?.subnetMask ?? 'Not configured'}` },
        { text: `  Default Gateway : ${dev.defaultGateway ?? 'Not configured'}` },
        { text: `  DNS Server      : ${dev.dnsServer ?? 'Not configured'}` },
      ],
    };
  }

  if (
    (dev.type === 'pc' || dev.type === 'laptop' || dev.type === 'server') &&
    c0 === 'route' &&
    (c1 === '-n' || !c1)
  ) {
    return { lines: formatShowIpRoute(state, dev).map((t) => ({ text: t })) };
  }

  // Host & Network Device Live ARP Cache (`arp -a` / `arp`)
  if (c0 === 'arp' && (!c1 || c1 === '-a')) {
    return { lines: formatShowArp(state, dev).map((t) => ({ text: t })) };
  }

  // Firewall (FortiGate-style) interactive config & diagnostic commands
  if (isFirewallDevice(dev)) {
    if (c0 === 'config' && matchKeyword(c1, 'system') && matchKeyword(tokens[2]?.toLowerCase() ?? '', 'interface')) {
      dev.cliMode = 'fg-sys-interface';
      dev.selectedFgInterface = undefined;
      return { lines: [] };
    }
    if (c0 === 'config' && matchKeyword(c1, 'firewall') && matchKeyword(tokens[2]?.toLowerCase() ?? '', 'policy')) {
      dev.cliMode = 'fg-fw-policy';
      dev.selectedFgPolicyId = undefined;
      return { lines: [] };
    }
    if (
      (c0 === 'get' || c0 === 'show') &&
      matchKeyword(c1, 'firewall') &&
      matchKeyword(tokens[2]?.toLowerCase() ?? '', 'policy')
    ) {
      return { lines: formatFirewallPolicies(dev).map((t) => ({ text: t })) };
    }
    if (
      c0 === 'get' &&
      matchKeyword(c1, 'router') &&
      matchKeyword(tokens[2]?.toLowerCase() ?? '', 'info')
    ) {
      return { lines: formatShowIpRoute(state, dev).map((t) => ({ text: t })) };
    }
    if (
      (c0 === 'diagnose' && matchKeyword(c1, 'sys') && (!tokens[2] || matchKeyword(tokens[2].toLowerCase(), 'status'))) ||
      (c0 === 'get' && matchKeyword(c1, 'system') && tokens[2]?.toLowerCase() === 'status')
    ) {
      const upCount = Object.keys(dev.interfaces).filter((i) => isInterfaceUp(state, dev.id, i)).length;
      const totalCount = Object.keys(dev.interfaces).length;
      const activePols = (dev.firewallPolicies ?? []).filter((p) => p.enabled !== false).length;
      return {
        lines: [
          { text: `Version: ${dev.vendorVariant || 'FortiGate'} Virtual Firewall v7.4`, kind: 'info' },
          { text: `Hostname: ${dev.name} · Operation Mode: NAT/Route` },
          { text: `System time: up 00:42:10 · Interfaces UP: ${upCount}/${totalCount}` },
          {
            text: `Firewall Policies: ${activePols} active (${Object.keys(dev.acls).length} ACL sets) · Stateful Inspection: Enabled`,
            kind: 'success',
          },
        ],
      };
    }
    if (
      (c0 === 'get' || c0 === 'show') &&
      matchKeyword(c1, 'system') &&
      matchKeyword(tokens[2]?.toLowerCase() ?? '', 'interface')
    ) {
      return { lines: formatFgInterfaces(state, dev).map((t) => ({ text: t })) };
    }
    if (matchKeyword(c0, 'diagnose') && (c1 === 'sniffer' || c1 === 'debug')) {
      const upIfaces = Object.keys(dev.interfaces)
        .filter((i) => isInterfaceUp(state, dev.id, i))
        .join(', ');
      return {
        lines: [
          { text: `Live interfaces UP: ${upIfaces || 'none'}`, kind: 'info' },
          { text: `Firewall policy count: ${dev.firewallPolicies.length} · ACL sets: ${Object.keys(dev.acls).length}` },
        ],
      };
    }
    if (matchKeyword(c0, 'execute') && matchKeyword(c1, 'ping')) {
      if (!tokens[2]) {
        return { lines: [{ text: '% Incomplete command. Usage: execute ping <ip-or-host>', kind: 'error' }] };
      }
      return executePrivilegedOrUser(state, dev, ['ping', ...tokens.slice(2)]);
    }
    if (matchKeyword(c0, 'execute') && matchKeyword(c1, 'traceroute')) {
      if (!tokens[2]) {
        return { lines: [{ text: '% Incomplete command. Usage: execute traceroute <ip-or-host>', kind: 'error' }] };
      }
      return executePrivilegedOrUser(state, dev, ['traceroute', ...tokens.slice(2)]);
    }
  }

  if (
    (dev.type === 'pc' || dev.type === 'laptop' || dev.type === 'server') &&
    c0 === 'ip' &&
    tokens.length >= 2
  ) {
    const eth = dev.interfaces['Eth0'] ?? Object.values(dev.interfaces)[0];
    if (!eth) return { lines: [{ text: '% No Ethernet interface found', kind: 'error' }] };

    if (tokens[1].toLowerCase() === 'dhcp') {
      const lease = assignDhcpLease(state, dev.id, eth.name);
      if (lease.error || !lease.ip || !lease.mask) {
        return { lines: [{ text: `% DHCP failed: ${lease.error ?? 'Timeout'}`, kind: 'error' }] };
      }
      eth.ipAddress = lease.ip;
      eth.subnetMask = lease.mask;
      eth.adminUp = true;
      eth.dhcpClient = true;
      if (lease.gateway) dev.defaultGateway = lease.gateway;
      if (lease.dns) dev.dnsServer = lease.dns;
      return {
        lines: [
          {
            text: `DHCP bound: IP ${lease.ip} Mask ${lease.mask} GW ${lease.gateway ?? 'none'}`,
            kind: 'success',
          },
        ],
      };
    }

    if (tokens[1].toLowerCase() === 'default-gateway' && tokens[2]) {
      if (!isValidIp(tokens[2])) {
        return { lines: [{ text: '% Invalid gateway IP address', kind: 'error' }] };
      }
      dev.defaultGateway = tokens[2];
      return { lines: [{ text: `Default gateway set to ${tokens[2]}`, kind: 'success' }] };
    }

    if (tokens[1].toLowerCase() === 'name-server' && tokens[2]) {
      if (!isValidIp(tokens[2])) {
        return { lines: [{ text: '% Invalid DNS IP address', kind: 'error' }] };
      }
      dev.dnsServer = tokens[2];
      return { lines: [{ text: `DNS server set to ${tokens[2]}`, kind: 'success' }] };
    }

    if (tokens.length >= 3 && isValidIp(tokens[1]) && isValidMask(tokens[2])) {
      eth.ipAddress = tokens[1];
      eth.subnetMask = tokens[2];
      eth.adminUp = true;
      eth.dhcpClient = false;
      if (tokens[3] && isValidIp(tokens[3])) {
        dev.defaultGateway = tokens[3];
      }
      return {
        lines: [
          {
            text: `${eth.name} configured: ${eth.ipAddress} ${eth.subnetMask}${
              dev.defaultGateway ? ` GW ${dev.defaultGateway}` : ''
            }`,
            kind: 'success',
          },
        ],
      };
    }
  }

  // configure terminal
  if (matchKeyword(c0, 'configure')) {
    if (isUser) {
      return { lines: [{ text: '% Invalid input detected (enter "enable" first)', kind: 'error' }] };
    }
    if (!c1 || matchKeyword(c1, 'terminal')) {
      dev.cliMode = 'global-config';
      return {
        lines: [{ text: 'Enter configuration commands, one per line. End with CNTL/Z or "end".', kind: 'info' }],
      };
    }
    return { lines: [{ text: '% Incomplete or invalid configure command', kind: 'error' }] };
  }

  // ping <target>
  if (matchKeyword(c0, 'ping')) {
    if (tokens.length < 2) {
      return { lines: [{ text: '% Incomplete command. Usage: ping <ip-or-host>', kind: 'error' }] };
    }
    const target = tokens[1];
    const resolved = resolveDevicePrimaryIp(state, target);
    if ('error' in resolved) {
      return { lines: [{ text: `% ${resolved.error}`, kind: 'error' }] };
    }
    const res = simulateReachability(state, dev.id, resolved.ip);
    const lines: Array<{ text: string; kind?: TerminalLine['kind'] }> = [
      { text: `Type escape sequence to abort.` },
      { text: `Sending 5, 100-byte ICMP Echos to ${resolved.ip}, timeout is 2 seconds:` },
    ];
    if (res.reachable) {
      lines.push({ text: '!!!!!', kind: 'success' });
      lines.push({
        text: 'Success rate is 100 percent (5/5), round-trip min/avg/max = 1/2/4 ms',
        kind: 'success',
      });
    } else {
      lines.push({ text: '.....', kind: 'error' });
      lines.push({
        text: `Success rate is 0 percent (0/5) — ${res.reason ?? 'Request timed out'}`,
        kind: 'error',
      });
    }
    return { lines };
  }

  // traceroute <target>
  if (matchKeyword(c0, 'traceroute')) {
    if (tokens.length < 2) {
      return { lines: [{ text: '% Incomplete command. Usage: traceroute <ip>', kind: 'error' }] };
    }
    const target = tokens[1];
    const resolved = resolveDevicePrimaryIp(state, target);
    if ('error' in resolved) {
      return { lines: [{ text: `% ${resolved.error}`, kind: 'error' }] };
    }
    const fwd = simulatePacketForward(state, dev.id, resolved.ip);
    const lines: Array<{ text: string; kind?: TerminalLine['kind'] }> = [
      { text: `Tracing the route to ${resolved.ip}` },
    ];
    fwd.hops.forEach((h, idx) => {
      lines.push({
        text: `  ${idx + 1}  ${h.hopIp.padEnd(16)} (${h.deviceName} ${h.incomingInterface ?? ''})  2 msec  2 msec  1 msec`,
        kind: 'output',
      });
    });
    if (!fwd.reached) {
      lines.push({
        text: `  ${fwd.hops.length + 1}  *  *  * (${fwd.reason ?? 'Unreachable'})`,
        kind: 'error',
      });
    }
    return { lines };
  }

  // copy running-config startup-config / write memory
  if (
    (matchKeyword(c0, 'copy') && tokens.length >= 3) ||
    (matchKeyword(c0, 'write') && (!c1 || matchKeyword(c1, 'memory')))
  ) {
    dev.startupConfigSaved = true;
    return {
      lines: [
        { text: 'Building configuration...', kind: 'info' },
        { text: '[OK]', kind: 'success' },
      ],
    };
  }

  // show commands
  if (matchKeyword(c0, 'show')) {
    if (tokens.length < 2) {
      return { lines: [{ text: '% Incomplete command.', kind: 'error' }] };
    }
    const s1 = tokens[1].toLowerCase();
    const s2 = tokens[2]?.toLowerCase() ?? '';
    const s3 = tokens[3]?.toLowerCase() ?? '';

    if (matchKeyword(s1, 'running-config')) {
      if (isUser) {
        return { lines: [{ text: '% Privileged mode required ("enable")', kind: 'error' }] };
      }
      return { lines: formatShowRunningConfig(dev).map((t) => ({ text: t })) };
    }
    if (matchKeyword(s1, 'interfaces')) {
      return {
        lines: formatShowInterfaces(state, dev, tokens[2]).map((t) => ({ text: t })),
      };
    }
    if (matchKeyword(s1, 'vlan')) {
      return { lines: formatShowVlanBrief(dev).map((t) => ({ text: t })) };
    }
    if (matchKeyword(s1, 'spanning-tree')) {
      return { lines: formatShowSpanningTree(state, dev).map((t) => ({ text: t })) };
    }
    if (matchKeyword(s1, 'etherchannel')) {
      return { lines: formatShowEtherchannel(dev).map((t) => ({ text: t })) };
    }
    if (matchKeyword(s1, 'access-lists')) {
      return { lines: formatShowAcls(dev).map((t) => ({ text: t })) };
    }
    if (matchKeyword(s1, 'arp')) {
      return { lines: formatShowArp(state, dev).map((t) => ({ text: t })) };
    }
    if (matchKeyword(s1, 'mac') || s1 === 'mac-address-table') {
      return { lines: formatShowMacTable(state, dev).map((t) => ({ text: t })) };
    }
    if (matchKeyword(s1, 'version')) {
      return {
        lines: [
          { text: `NetGit-Academy Virtual IOS Engine v1.0 (${dev.type.toUpperCase()})` },
          { text: `Device hostname: ${dev.name}, Uptime: 00:42:10` },
        ],
      };
    }
    if (s1 === 'ip') {
      if (matchKeyword(s2, 'interface') && (!s3 || matchKeyword(s3, 'brief'))) {
        return { lines: formatShowIpIntBrief(state, dev).map((t) => ({ text: t })) };
      }
      if (matchKeyword(s2, 'route')) {
        return { lines: formatShowIpRoute(state, dev).map((t) => ({ text: t })) };
      }
      if (matchKeyword(s2, 'ospf') && matchKeyword(s3, 'neighbor')) {
        return { lines: formatShowOspfNeighbor(state, dev).map((t) => ({ text: t })) };
      }
      if (matchKeyword(s2, 'nat') && matchKeyword(s3, 'translations')) {
        const lines: string[] = ['Pro  Inside global      Inside local       Outside local      Outside global'];
        for (const n of dev.natStatic) {
          lines.push(`---  ${n.globalIp.padEnd(19)}${n.localIp.padEnd(19)}---                ---`);
        }
        for (const n of dev.natOverload) {
          const outIp = dev.interfaces[n.interfaceName]?.ipAddress ?? 'unassigned';
          lines.push(`PAT  ${outIp.padEnd(19)}ACL ${n.aclId} (${n.interfaceName})`);
        }
        return { lines: lines.map((t) => ({ text: t })) };
      }
      if (matchKeyword(s2, 'dhcp') && matchKeyword(s3, 'binding')) {
        const lines: string[] = ['IP address       Client-ID               Pool'];
        for (const pool of Object.values(dev.dhcpPools)) {
          for (const [cid, ip] of Object.entries(pool.leases)) {
            lines.push(`${ip.padEnd(17)}${cid.padEnd(24)}${pool.name}`);
          }
        }
        if (lines.length === 1) lines.push('(no active DHCP bindings)');
        return { lines: lines.map((t) => ({ text: t })) };
      }
    }

    return { lines: [{ text: `% Invalid show command '${tokens.slice(1).join(' ')}'`, kind: 'error' }] };
  }

  return { lines: [{ text: `% Invalid input detected at '^' marker.`, kind: 'error' }] };
}

function executeGlobalConfig(
  state: NetworkState,
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const isNo = tokens[0].toLowerCase() === 'no';
  const args = isNo ? tokens.slice(1) : tokens;
  if (args.length === 0) return [{ text: '% Incomplete command.', kind: 'error' }];

  const c0 = args[0].toLowerCase();

  // hostname <name>
  if (matchKeyword(c0, 'hostname')) {
    if (isNo) {
      dev.name = dev.id;
      return [];
    }
    if (!args[1]) return [{ text: '% Incomplete command.', kind: 'error' }];
    dev.name = args[1];
    return [];
  }

  // interface <name>
  if (matchKeyword(c0, 'interface') && !isNo) {
    const rawIface = args.slice(1).join('');
    if (!rawIface) return [{ text: '% Incomplete command.', kind: 'error' }];
    const ifaceName = normalizeInterfaceName(rawIface);

    if (!dev.interfaces[ifaceName]) {
      // Allow creating Loopback, SVI VlanX, or router subinterface Gi0/0.10
      const isSvi = /^Vlan\d+$/.test(ifaceName);
      const isLoop = /^Loopback\d+$/.test(ifaceName);
      const isSub = /^Gi\d+\/\d+\.\d+$/.test(ifaceName);
      if (isSvi || isLoop || isSub) {
        if (isSvi) {
          const vid = Number(ifaceName.slice(4));
          if (!dev.vlans[vid]) dev.vlans[vid] = { id: vid, name: `VLAN${String(vid).padStart(4, '0')}` };
        }
        dev.interfaces[ifaceName] = {
          name: ifaceName,
          adminUp: true,
          switchportMode: 'routed',
        };
      } else {
        return [{ text: `% Invalid interface '${ifaceName}'`, kind: 'error' }];
      }
    }
    dev.selectedInterface = ifaceName;
    dev.cliMode = 'interface-config';
    return [];
  }

  // vlan <id>
  if (matchKeyword(c0, 'vlan')) {
    const vid = Number(args[1]);
    if (!Number.isInteger(vid) || vid < 1 || vid > 4094) {
      return [{ text: '% Invalid VLAN ID (1-4094)', kind: 'error' }];
    }
    if (isNo) {
      if (vid === 1) return [{ text: '% Cannot delete default VLAN 1', kind: 'error' }];
      delete dev.vlans[vid];
      return [];
    }
    if (!dev.vlans[vid]) {
      dev.vlans[vid] = { id: vid, name: `VLAN${String(vid).padStart(4, '0')}` };
    }
    dev.selectedVlanId = vid;
    dev.cliMode = 'vlan-config';
    return [];
  }

  // router ospf <pid>
  if (matchKeyword(c0, 'router') && args[1]?.toLowerCase() === 'ospf') {
    const pid = Number(args[2] ?? 1);
    if (!Number.isInteger(pid) || pid < 1) {
      return [{ text: '% Invalid OSPF process ID', kind: 'error' }];
    }
    if (isNo) {
      delete dev.ospf;
      return [];
    }
    if (!dev.ospf) {
      dev.ospf = { processId: pid, networks: [], passiveInterfaces: [] };
    }
    dev.selectedOspfProcess = pid;
    dev.cliMode = 'router-ospf';
    return [];
  }

  // spanning-tree vlan <id> priority <pri>
  if (matchKeyword(c0, 'spanning-tree') && args[1]?.toLowerCase() === 'vlan') {
    const priIdx = args.findIndex((a) => a.toLowerCase() === 'priority');
    if (priIdx !== -1 && args[priIdx + 1]) {
      const pri = Number(args[priIdx + 1]);
      if (!Number.isInteger(pri) || pri < 0 || pri > 61440 || pri % 4096 !== 0) {
        return [{ text: '% Priority must be a multiple of 4096 (0 - 61440)', kind: 'error' }];
      }
      dev.stpPriority = pri;
      return [];
    }
    return [{ text: '% Usage: spanning-tree vlan <id> priority <value>', kind: 'error' }];
  }

  // username <name> ...
  if (matchKeyword(c0, 'username') && args[1]) {
    if (isNo) {
      dev.sshUsers = dev.sshUsers.filter((u) => u.username !== args[1]);
      return [];
    }
    if (!dev.sshUsers.some((u) => u.username === args[1])) {
      dev.sshUsers.push({ username: args[1] });
    }
    return [];
  }

  // crypto key generate rsa
  if (matchKeyword(c0, 'crypto') && args[1]?.toLowerCase() === 'key') {
    if (!dev.domainName) {
      return [{ text: '% Please define a domain-name first (ip domain-name <domain>).', kind: 'error' }];
    }
    dev.sshEnabled = true;
    return [
      { text: '% The name for the keys will be: ' + `${dev.name}.${dev.domainName}`, kind: 'info' },
      { text: '% Generating 2048 bit RSA keys, keys will be non-exportable...[OK]', kind: 'success' },
    ];
  }

  // line vty 0 4
  if (c0 === 'line' && args[1]?.toLowerCase() === 'vty') {
    dev.cliMode = 'line-config';
    return [];
  }

  // access-list <1-99 | 100-199> {permit|deny} ...
  if (matchKeyword(c0, 'access-list')) {
    const aclId = args[1];
    const num = Number(aclId);
    if (!aclId || !Number.isInteger(num) || ((num < 1 || num > 99) && (num < 100 || num > 199))) {
      return [{ text: '% ACL number must be 1-99 (standard) or 100-199 (extended)', kind: 'error' }];
    }
    if (isNo) {
      delete dev.acls[aclId];
      return [];
    }
    const action = args[2]?.toLowerCase();
    if (action !== 'permit' && action !== 'deny') {
      return [{ text: '% Specify permit or deny', kind: 'error' }];
    }
    if (num >= 100) {
      const rule = parseExtAclRule(args.slice(3), action);
      if ('error' in rule) return [{ text: `% ${rule.error}`, kind: 'error' }];
      if (!dev.acls[aclId]) dev.acls[aclId] = { id: aclId, type: 'extended', rules: [] };
      dev.acls[aclId].rules.push(rule);
      return [];
    }
    const rule = parseAclRule(args.slice(3), action);
    if ('error' in rule) return [{ text: `% ${rule.error}`, kind: 'error' }];
    if (!dev.acls[aclId]) dev.acls[aclId] = { id: aclId, type: 'standard', rules: [] };
    dev.acls[aclId].rules.push(rule);
    return [];
  }

  // ip ... commands
  if (c0 === 'ip') {
    const sub = args[1]?.toLowerCase() ?? '';
    if (matchKeyword(sub, 'domain-name')) {
      if (isNo) {
        dev.domainName = undefined;
        return [];
      }
      if (!args[2]) return [{ text: '% Specify domain name', kind: 'error' }];
      dev.domainName = args[2];
      return [];
    }
    if (matchKeyword(sub, 'routing')) {
      dev.ipRouting = !isNo;
      return [];
    }
    if (matchKeyword(sub, 'default-gateway')) {
      if (isNo) {
        dev.defaultGateway = undefined;
        return [];
      }
      if (!args[2] || !isValidIp(args[2])) {
        return [{ text: '% Invalid default-gateway IP', kind: 'error' }];
      }
      dev.defaultGateway = args[2];
      return [];
    }
    if (matchKeyword(sub, 'name-server')) {
      if (isNo) {
        dev.dnsServer = undefined;
        return [];
      }
      if (!args[2] || !isValidIp(args[2])) {
        return [{ text: '% Invalid DNS server IP', kind: 'error' }];
      }
      dev.dnsServer = args[2];
      return [];
    }
    if (matchKeyword(sub, 'route')) {
      const prefix = args[2];
      const mask = args[3];
      const target = args[4];
      if (!prefix || !mask || !isValidIp(prefix) || !isValidMask(mask)) {
        return [{ text: '% Invalid network or mask in ip route', kind: 'error' }];
      }
      const normPrefix = networkAddress(prefix, mask);
      if (isNo) {
        dev.staticRoutes = dev.staticRoutes.filter(
          (r) => !(r.prefix === normPrefix && r.mask === mask && (!target || r.nextHop === target))
        );
        return [];
      }
      if (!target) {
        return [{ text: '% Missing next-hop IP or exit interface', kind: 'error' }];
      }
      const isIp = isValidIp(target);
      const exitIface = isIp ? undefined : normalizeInterfaceName(target);
      if (!isIp && !dev.interfaces[exitIface!]) {
        return [{ text: `% Invalid next-hop or interface '${target}'`, kind: 'error' }];
      }
      // Replace duplicate prefix+mask or add
      dev.staticRoutes = dev.staticRoutes.filter(
        (r) => !(r.prefix === normPrefix && r.mask === mask && r.nextHop === (isIp ? target : undefined))
      );
      dev.staticRoutes.push({
        prefix: normPrefix,
        mask,
        nextHop: isIp ? target : undefined,
        exitInterface: exitIface,
      });
      return [];
    }
    if (matchKeyword(sub, 'access-list') && args[2]) {
      const aclType = args[2].toLowerCase();
      const aclName = args[3];
      if (!aclName) return [{ text: '% Specify ACL name', kind: 'error' }];
      if (isNo) {
        delete dev.acls[aclName];
        return [];
      }
      if (aclType.startsWith('st')) {
        if (!dev.acls[aclName]) dev.acls[aclName] = { id: aclName, type: 'standard', rules: [] };
        dev.selectedAclId = aclName;
        dev.cliMode = 'std-nacl';
        return [];
      }
      if (aclType.startsWith('ex')) {
        if (!dev.acls[aclName]) dev.acls[aclName] = { id: aclName, type: 'extended', rules: [] };
        dev.selectedAclId = aclName;
        dev.cliMode = 'ext-nacl';
        return [];
      }
    }
    if (matchKeyword(sub, 'nat')) {
      // ip nat inside source static <local> <global>
      // ip nat inside source list <acl> interface <iface> overload
      if (args[2] === 'inside' && args[3] === 'source') {
        if (args[4] === 'static' && args[5] && args[6] && isValidIp(args[5]) && isValidIp(args[6])) {
          if (isNo) {
            dev.natStatic = dev.natStatic.filter((n) => n.localIp !== args[5]);
          } else {
            dev.natStatic.push({ localIp: args[5], globalIp: args[6] });
          }
          return [];
        }
        if (args[4] === 'list' && args[5] && args[6] === 'interface' && args[7]) {
          const ifaceName = normalizeInterfaceName(args[7]);
          if (isNo) {
            dev.natOverload = dev.natOverload.filter((n) => n.aclId !== args[5]);
          } else {
            dev.natOverload.push({ aclId: args[5], interfaceName: ifaceName });
          }
          return [];
        }
      }
      return [{ text: '% Invalid NAT command syntax', kind: 'error' }];
    }
    if (matchKeyword(sub, 'dhcp')) {
      if (args[2] === 'pool' && args[3]) {
        const poolName = args[3];
        if (isNo) {
          delete dev.dhcpPools[poolName];
          return [];
        }
        if (!dev.dhcpPools[poolName]) {
          dev.dhcpPools[poolName] = { name: poolName, leases: {} };
        }
        dev.selectedDhcpPool = poolName;
        dev.cliMode = 'dhcp-config';
        return [];
      }
      if (args[2] === 'excluded-address' && args[3] && isValidIp(args[3])) {
        if (isNo) {
          dev.dhcpExcluded = dev.dhcpExcluded.filter((e) => e.low !== args[3]);
        } else {
          dev.dhcpExcluded.push({ low: args[3], high: args[4] && isValidIp(args[4]) ? args[4] : undefined });
        }
        return [];
      }
    }
  }

  // Ensure unused state parameter lint never complains
  void state;
  return [{ text: `% Invalid input detected at '^' marker.`, kind: 'error' }];
}

function executeInterfaceConfig(
  state: NetworkState,
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const iface = dev.selectedInterface ? dev.interfaces[dev.selectedInterface] : undefined;
  if (!iface) {
    dev.cliMode = 'global-config';
    return [{ text: '% Selected interface no longer exists', kind: 'error' }];
  }

  const isNo = tokens[0].toLowerCase() === 'no';
  const args = isNo ? tokens.slice(1) : tokens;
  if (args.length === 0) return [{ text: '% Incomplete command.', kind: 'error' }];

  const c0 = args[0].toLowerCase();

  // shutdown / no shutdown
  if (matchKeyword(c0, 'shutdown')) {
    iface.adminUp = isNo;
    const status = iface.adminUp ? 'up' : 'administratively down';
    return [
      {
        text: `%LINK-5-CHANGED: Interface ${iface.name}, changed state to ${status}`,
        kind: iface.adminUp ? 'success' : 'info',
      },
    ];
  }

  // description
  if (matchKeyword(c0, 'description')) {
    iface.description = isNo ? undefined : args.slice(1).join(' ');
    return [];
  }

  // encapsulation dot1Q <vlan>
  if (matchKeyword(c0, 'encapsulation') && args[1]?.toLowerCase().startsWith('dot1q')) {
    const vid = Number(args[2]);
    if (!Number.isInteger(vid) || vid < 1 || vid > 4094) {
      return [{ text: '% Invalid VLAN ID', kind: 'error' }];
    }
    iface.encapsulationDot1q = isNo ? undefined : vid;
    return [];
  }

  // spanning-tree portfast
  if (matchKeyword(c0, 'spanning-tree') && args[1]?.toLowerCase() === 'portfast') {
    iface.portfast = !isNo;
    return isNo
      ? []
      : [{ text: '%Warning: portfast should only be enabled on ports connected to a single host.', kind: 'info' }];
  }

  // channel-group <id> mode <active|on>
  if (matchKeyword(c0, 'channel-group')) {
    if (isNo) {
      iface.channelGroup = undefined;
      iface.channelMode = undefined;
      return [];
    }
    const gid = Number(args[1]);
    const mode = args[3]?.toLowerCase();
    if (!Number.isInteger(gid) || gid < 1 || gid > 6 || args[2]?.toLowerCase() !== 'mode') {
      return [{ text: '% Usage: channel-group <1-6> mode <active|on>', kind: 'error' }];
    }
    iface.channelGroup = gid;
    iface.channelMode = mode === 'on' ? 'on' : 'active';
    return [{ text: `Creating a port-channel interface Port-channel ${gid}`, kind: 'info' }];
  }

  // switchport ...
  if (matchKeyword(c0, 'switchport')) {
    if (isNo && args.length === 1) {
      iface.switchportMode = 'routed';
      return [];
    }
    const sub = args[1]?.toLowerCase() ?? '';
    if (matchKeyword(sub, 'mode')) {
      const m = args[2]?.toLowerCase();
      if (m === 'access' || m === 'trunk') {
        iface.switchportMode = m;
        if (m === 'access' && !iface.accessVlan) iface.accessVlan = 1;
        return [];
      }
      return [{ text: '% Specify switchport mode access or trunk', kind: 'error' }];
    }
    if (matchKeyword(sub, 'access') && args[2]?.toLowerCase() === 'vlan') {
      const vid = Number(args[3]);
      if (!Number.isInteger(vid) || vid < 1 || vid > 4094) {
        return [{ text: '% Invalid VLAN ID', kind: 'error' }];
      }
      if (isNo) {
        iface.accessVlan = 1;
        return [];
      }
      if (!dev.vlans[vid]) {
        dev.vlans[vid] = { id: vid, name: `VLAN${String(vid).padStart(4, '0')}` };
        iface.accessVlan = vid;
        return [{ text: `% Access VLAN does not exist. Creating vlan ${vid}`, kind: 'info' }];
      }
      iface.accessVlan = vid;
      return [];
    }
    if (matchKeyword(sub, 'trunk') && args[2]?.toLowerCase() === 'allowed' && args[3]?.toLowerCase() === 'vlan') {
      if (isNo || args[4]?.toLowerCase() === 'all') {
        iface.trunkAllowedVlans = undefined;
        return [];
      }
      const vids = (args[4] ?? '')
        .split(',')
        .map((v) => Number(v.trim()))
        .filter((v) => Number.isInteger(v) && v >= 1 && v <= 4094);
      if (vids.length === 0) return [{ text: '% Invalid VLAN list', kind: 'error' }];
      iface.trunkAllowedVlans = vids;
      return [];
    }
    if (matchKeyword(sub, 'trunk') && args[2]?.toLowerCase() === 'native' && args[3]?.toLowerCase() === 'vlan') {
      const vid = Number(args[4]);
      if (isNo) {
        iface.nativeVlan = 1;
        return [];
      }
      if (!Number.isInteger(vid) || vid < 1 || vid > 4094) {
        return [{ text: '% Invalid native VLAN ID', kind: 'error' }];
      }
      iface.nativeVlan = vid;
      return [];
    }
    if (matchKeyword(sub, 'port-security')) {
      if (isNo) {
        iface.portSecurity = undefined;
        return [];
      }
      if (!iface.portSecurity) {
        iface.portSecurity = { enabled: true, maxMac: 1, violation: 'shutdown' };
      } else {
        iface.portSecurity.enabled = true;
      }
      const psArg = args[2]?.toLowerCase();
      if (psArg === 'maximum' && args[3]) {
        const max = Number(args[3]);
        if (!Number.isInteger(max) || max < 1 || max > 128) {
          return [{ text: '% Invalid port-security maximum', kind: 'error' }];
        }
        iface.portSecurity.maxMac = max;
      } else if (psArg === 'violation' && (args[3] === 'shutdown' || args[3] === 'restrict')) {
        iface.portSecurity.violation = args[3];
      }
      return [];
    }
  }

  // ip ...
  if (c0 === 'ip') {
    const sub = args[1]?.toLowerCase() ?? '';
    if (matchKeyword(sub, 'address')) {
      if (isNo) {
        iface.ipAddress = undefined;
        iface.subnetMask = undefined;
        iface.dhcpClient = false;
        return [];
      }
      if (args[2]?.toLowerCase() === 'dhcp') {
        const lease = assignDhcpLease(state, dev.id, iface.name);
        if (lease.error || !lease.ip || !lease.mask) {
          return [{ text: `% DHCP failed: ${lease.error ?? 'Timeout'}`, kind: 'error' }];
        }
        iface.ipAddress = lease.ip;
        iface.subnetMask = lease.mask;
        iface.dhcpClient = true;
        if (lease.gateway && !dev.ipRouting) dev.defaultGateway = lease.gateway;
        if (lease.dns) dev.dnsServer = lease.dns;
        return [{ text: `%DHCP-6-ADDRESS_ASSIGN: Interface ${iface.name} assigned ${lease.ip}`, kind: 'success' }];
      }
      const ip = args[2];
      const mask = args[3];
      if (!ip || !mask || !isValidIp(ip) || !isValidMask(mask)) {
        return [{ text: '% Bad IP address or subnet mask', kind: 'error' }];
      }
      iface.ipAddress = ip;
      iface.subnetMask = mask;
      iface.dhcpClient = false;
      if ((dev.type === 'l2switch' || dev.type === 'l3switch') && !iface.name.startsWith('Vlan')) {
        iface.switchportMode = 'routed';
      }
      return [];
    }

    if (matchKeyword(sub, 'access-group')) {
      const aclId = args[2];
      const dir = args[3]?.toLowerCase();
      if (!aclId || (dir !== 'in' && dir !== 'out')) {
        return [{ text: '% Usage: ip access-group <acl> <in|out>', kind: 'error' }];
      }
      if (dir === 'in') iface.aclIn = isNo ? undefined : aclId;
      else iface.aclOut = isNo ? undefined : aclId;
      return [];
    }

    if (matchKeyword(sub, 'nat')) {
      const role = args[2]?.toLowerCase();
      if (role === 'inside' || role === 'outside') {
        iface.natRole = isNo ? undefined : role;
        return [];
      }
    }
  }

  return [{ text: `% Invalid input detected at '^' marker.`, kind: 'error' }];
}

function executeOspfConfig(
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  if (!dev.ospf) return [{ text: '% OSPF process not active', kind: 'error' }];
  const isNo = tokens[0].toLowerCase() === 'no';
  const args = isNo ? tokens.slice(1) : tokens;
  if (args.length === 0) return [{ text: '% Incomplete command.', kind: 'error' }];
  const c0 = args[0].toLowerCase();

  if (matchKeyword(c0, 'router-id')) {
    if (isNo) {
      dev.ospf.routerId = undefined;
      return [];
    }
    if (!args[1] || !isValidIp(args[1])) {
      return [{ text: '% Invalid router-id', kind: 'error' }];
    }
    dev.ospf.routerId = args[1];
    return [];
  }

  if (matchKeyword(c0, 'network')) {
    const net = args[1];
    const wild = args[2];
    const areaKw = args[3]?.toLowerCase();
    const area = Number(args[4]);
    if (!net || !wild || areaKw !== 'area' || !Number.isInteger(area) || area < 0) {
      return [{ text: '% Usage: network <ip> <wildcard> area <area-id>', kind: 'error' }];
    }
    if (!isValidIp(net) || !isValidIp(wild)) {
      return [{ text: '% Invalid network or wildcard mask', kind: 'error' }];
    }
    if (isNo) {
      dev.ospf.networks = dev.ospf.networks.filter(
        (n) => !(n.network === net && n.wildcard === wild && n.area === area)
      );
      return [];
    }
    const exists = dev.ospf.networks.some(
      (n) => n.network === net && n.wildcard === wild && n.area === area
    );
    if (!exists) {
      dev.ospf.networks.push({ network: net, wildcard: wild, area });
    }
    return [];
  }

  if (matchKeyword(c0, 'passive-interface')) {
    if (!args[1]) return [{ text: '% Specify interface name', kind: 'error' }];
    const ifaceName = normalizeInterfaceName(args[1]);
    if (isNo) {
      dev.ospf.passiveInterfaces = dev.ospf.passiveInterfaces.filter((i) => i !== ifaceName);
    } else if (!dev.ospf.passiveInterfaces.includes(ifaceName)) {
      dev.ospf.passiveInterfaces.push(ifaceName);
    }
    return [];
  }

  return [{ text: `% Invalid input detected at '^' marker.`, kind: 'error' }];
}

function parseAclRule(
  rest: string[],
  action: 'permit' | 'deny'
): { action: 'permit' | 'deny'; source: string; wildcard?: string } | { error: string } {
  if (rest.length === 0) return { error: 'Incomplete ACL statement' };
  const s0 = rest[0].toLowerCase();
  if (s0 === 'any') {
    return { action, source: 'any' };
  }
  if (s0 === 'host') {
    if (!rest[1] || !isValidIp(rest[1])) return { error: 'Invalid host IP' };
    return { action, source: rest[1], wildcard: '0.0.0.0' };
  }
  if (isValidIp(rest[0])) {
    const wildcard = rest[1] ?? '0.0.0.0';
    if (!isValidIp(wildcard)) return { error: 'Invalid wildcard mask' };
    return { action, source: rest[0], wildcard };
  }
  return { error: 'Invalid ACL address specification' };
}

function executeStdAclConfig(
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const acl = dev.selectedAclId ? dev.acls[dev.selectedAclId] : undefined;
  if (!acl) return [{ text: '% No ACL selected', kind: 'error' }];
  const action = tokens[0].toLowerCase();
  if (action !== 'permit' && action !== 'deny') {
    return [{ text: '% Use permit or deny', kind: 'error' }];
  }
  const rule = parseAclRule(tokens.slice(1), action);
  if ('error' in rule) return [{ text: `% ${rule.error}`, kind: 'error' }];
  acl.rules.push(rule);
  return [];
}

function parseAclSpec(tokens: string[]): { ip: string; wildcard?: string; consumed: number } | { error: string } {
  if (tokens.length === 0) return { error: 'Incomplete ACL address' };
  const s0 = tokens[0].toLowerCase();
  if (s0 === 'any') return { ip: 'any', consumed: 1 };
  if (s0 === 'host') {
    if (!tokens[1] || !isValidIp(tokens[1])) return { error: 'Invalid host IP' };
    return { ip: tokens[1], wildcard: '0.0.0.0', consumed: 2 };
  }
  if (isValidIp(tokens[0])) {
    if (tokens[1] && isValidIp(tokens[1])) {
      return { ip: tokens[0], wildcard: tokens[1], consumed: 2 };
    }
    return { ip: tokens[0], wildcard: '0.0.0.0', consumed: 1 };
  }
  return { error: 'Invalid ACL address specification' };
}

function parseExtAclRule(
  rest: string[],
  action: 'permit' | 'deny'
): AclRule | { error: string } {
  const protoRaw = rest[0]?.toLowerCase();
  if (protoRaw !== 'ip' && protoRaw !== 'icmp' && protoRaw !== 'tcp' && protoRaw !== 'udp') {
    return { error: 'Specify protocol (ip, icmp, tcp, udp)' };
  }
  const srcSpec = parseAclSpec(rest.slice(1));
  if ('error' in srcSpec) return srcSpec;
  const afterSrc = rest.slice(1 + srcSpec.consumed);
  const dstSpec = parseAclSpec(afterSrc);
  if ('error' in dstSpec) return dstSpec;
  const afterDst = afterSrc.slice(dstSpec.consumed);
  let destPort: number | undefined;
  if (afterDst[0]?.toLowerCase() === 'eq' && afterDst[1]) {
    const pRaw = afterDst[1].toLowerCase();
    destPort =
      pRaw === 'www' || pRaw === 'http'
        ? 80
        : pRaw === 'https'
          ? 443
          : pRaw === 'ssh'
            ? 22
            : pRaw === 'domain' || pRaw === 'dns'
              ? 53
              : Number(pRaw);
    if (!Number.isInteger(destPort)) return { error: `Invalid port '${afterDst[1]}'` };
  }
  return {
    action,
    protocol: protoRaw,
    source: srcSpec.ip,
    wildcard: srcSpec.wildcard,
    destination: dstSpec.ip,
    destWildcard: dstSpec.wildcard,
    destPort,
  };
}

function executeExtAclConfig(
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const acl = dev.selectedAclId ? dev.acls[dev.selectedAclId] : undefined;
  if (!acl) return [{ text: '% No ACL selected', kind: 'error' }];
  const action = tokens[0].toLowerCase();
  if (action !== 'permit' && action !== 'deny') {
    return [{ text: '% Use permit or deny', kind: 'error' }];
  }
  const rule = parseExtAclRule(tokens.slice(1), action);
  if ('error' in rule) return [{ text: `% ${rule.error}`, kind: 'error' }];
  acl.rules.push(rule);
  return [];
}

function executeLineConfig(
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const c0 = tokens[0].toLowerCase();
  if (matchKeyword(c0, 'transport') && tokens[1]?.toLowerCase() === 'input') {
    const mode = tokens[2]?.toLowerCase();
    if (mode === 'ssh' || mode === 'telnet' || mode === 'all') {
      dev.vtyTransportInput = mode;
      return [];
    }
    return [{ text: '% Specify ssh, telnet, or all', kind: 'error' }];
  }
  if (matchKeyword(c0, 'login')) {
    return [];
  }
  return [{ text: '% Invalid line configuration command', kind: 'error' }];
}

function executeDhcpConfig(
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const pool = dev.selectedDhcpPool ? dev.dhcpPools[dev.selectedDhcpPool] : undefined;
  if (!pool) return [{ text: '% No DHCP pool selected', kind: 'error' }];
  const c0 = tokens[0].toLowerCase();
  if (matchKeyword(c0, 'network') && tokens[1] && tokens[2] && isValidIp(tokens[1]) && isValidMask(tokens[2])) {
    pool.network = networkAddress(tokens[1], tokens[2]);
    pool.mask = tokens[2];
    return [];
  }
  if (matchKeyword(c0, 'default-router') && tokens[1] && isValidIp(tokens[1])) {
    pool.defaultRouter = tokens[1];
    return [];
  }
  if (matchKeyword(c0, 'dns-server') && tokens[1] && isValidIp(tokens[1])) {
    pool.dnsServer = tokens[1];
    return [];
  }
  return [{ text: '% Invalid DHCP pool command', kind: 'error' }];
}

function executeVlanConfig(
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const vid = dev.selectedVlanId;
  if (!vid || !dev.vlans[vid]) return [{ text: '% No VLAN selected', kind: 'error' }];
  if (matchKeyword(tokens[0].toLowerCase(), 'name') && tokens[1]) {
    dev.vlans[vid].name = tokens[1];
    return [];
  }
  return [{ text: '% Invalid VLAN command (expected "name <vlan-name>")', kind: 'error' }];
}

/**
 * Applies PC/Server Network Settings form by visibly running matching CLI commands
 * inside that device's terminal so learners see GUI -> CLI translation.
 */
export function applyPcSettingsViaCli(
  state: NetworkState,
  deviceId: string,
  settings: {
    ipAddress: string;
    subnetMask: string;
    defaultGateway?: string;
    dnsServer?: string;
  }
): NetworkState {
  let next = cloneNetworkState(state);
  const dev = next.devices[deviceId];
  if (!dev) return next;

  const connectedEth = dev.interfaces['Eth0'] && findPeerEndpoint(state, deviceId, 'Eth0') ? 'Eth0' : undefined;
  const connectedWlan = dev.interfaces['Wlan0'] && findPeerEndpoint(state, deviceId, 'Wlan0') ? 'Wlan0' : undefined;
  const ifaceName =
    connectedWlan && !connectedEth
      ? 'Wlan0'
      : dev.interfaces['Eth0']
        ? 'Eth0'
        : Object.keys(dev.interfaces)[0];
  const cmds: string[] = [];

  if (dev.cliMode !== 'privileged' && dev.cliMode !== 'global-config') {
    cmds.push('enable');
  }
  if (dev.cliMode !== 'global-config') {
    cmds.push('configure terminal');
  }
  cmds.push(`interface ${ifaceName}`);
  cmds.push(`ip address ${settings.ipAddress.trim()} ${settings.subnetMask.trim()}`);
  cmds.push('no shutdown');
  cmds.push('exit');

  if (settings.defaultGateway?.trim()) {
    cmds.push(`ip default-gateway ${settings.defaultGateway.trim()}`);
  } else {
    cmds.push('no ip default-gateway');
  }

  if (settings.dnsServer?.trim()) {
    cmds.push(`ip name-server ${settings.dnsServer.trim()}`);
  } else {
    cmds.push('no ip name-server');
  }
  cmds.push('end');

  for (const c of cmds) {
    next = executeCliCommand(next, deviceId, c).state;
  }

  // Ensure PC returns cleanly to privileged prompt with a concise summary
  const updatedDev = next.devices[deviceId];
  if (updatedDev) {
    updatedDev.terminalLines.push(
      makeTerminalLine(
        `Applied settings via CLI on ${updatedDev.name} (${ifaceName}: ${settings.ipAddress}/${maskToCidr(
          settings.subnetMask
        )})`,
        'success'
      )
    );
  }
  return next;
}

export function getModeBadge(mode: CliMode): string {
  switch (mode) {
    case 'user':
      return 'User EXEC';
    case 'privileged':
      return 'Privileged EXEC';
    case 'global-config':
      return 'Global Config';
    case 'interface-config':
      return 'Interface Config';
    case 'router-ospf':
      return 'OSPF Config';
    case 'std-nacl':
      return 'Standard ACL';
    case 'ext-nacl':
      return 'Extended ACL';
    case 'dhcp-config':
      return 'DHCP Pool';
    case 'vlan-config':
      return 'VLAN Config';
    case 'line-config':
      return 'Line VTY';
    case 'fg-sys-interface':
      return 'FG Interface';
    case 'fg-if-edit':
      return 'FG Interface Edit';
    case 'fg-fw-policy':
      return 'FG Policy';
    case 'fg-policy-edit':
      return 'FG Policy Edit';
  }
}

function isFirewallDevice(dev: DeviceState): boolean {
  return (
    dev.type === 'firewall' ||
    Boolean(dev.catalogId?.startsWith('firewall')) ||
    dev.catalogId === 'waf'
  );
}

function cidrToSubnetMask(cidr: number): string {
  const maskInt = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
  return intToIp(maskInt);
}

function formatShowArp(state: NetworkState, dev: DeviceState): string[] {
  const entries = computeArpTable(state, dev.id);
  const lines = ['Protocol  Address          Age (min)  Hardware Addr   Type   Interface'];
  for (const e of entries) {
    lines.push(
      `Internet  ${e.ip.padEnd(17)}0          ${e.mac.padEnd(16)}ARPA   ${e.interfaceName} (${e.peerDeviceName})`
    );
  }
  if (entries.length === 0) {
    lines.push('(no resolved dynamic ARP entries — ensure interfaces and links are up)');
  }
  return lines;
}

function formatShowMacTable(state: NetworkState, dev: DeviceState): string[] {
  const entries = computeMacAddressTable(state, dev.id);
  const lines = [
    '          Mac Address Table',
    '-------------------------------------------',
    'Vlan    Mac Address       Type        Ports',
    '----    -----------       --------    -----',
  ];
  for (const e of entries) {
    lines.push(
      `${String(e.vlan).padStart(3)}     ${e.mac.padEnd(18)}DYNAMIC     ${e.port} (${e.peerName})`
    );
  }
  if (entries.length === 0) {
    lines.push('(no learned dynamic MAC entries on active ports)');
  }
  return lines;
}

function formatFgInterfaces(state: NetworkState, dev: DeviceState): string[] {
  const lines = ['== [ System Interfaces ] =='];
  for (const iface of Object.values(dev.interfaces)) {
    if (isConsolePort(iface.name)) continue;
    const st = getInterfaceStatus(state, dev.id, iface.name);
    const ipStr =
      iface.ipAddress && iface.subnetMask
        ? `${iface.ipAddress} ${iface.subnetMask}`
        : '0.0.0.0 0.0.0.0';
    lines.push(
      `name: ${iface.name.padEnd(8)} status: ${(iface.adminUp ? 'up' : 'down').padEnd(5)} link: ${st.protocolText.padEnd(5)} ip: ${ipStr.padEnd(30)} zone: ${iface.zone ?? iface.natRole ?? '-'}${iface.allowAccess?.length ? ` allow: ${iface.allowAccess.join(' ')}` : ''}`
    );
  }
  return lines;
}

function formatFirewallPolicies(dev: DeviceState): string[] {
  const policies = dev.firewallPolicies ?? [];
  if (policies.length === 0) {
    return ['config firewall policy', '  (no explicit firewall policies configured)', 'end'];
  }
  const lines: string[] = ['config firewall policy'];
  for (const p of policies) {
    lines.push(`    edit ${p.id}`);
    if (p.name) lines.push(`        set name "${p.name}"`);
    lines.push(`        set srcintf "${p.srcintf}"`);
    lines.push(`        set dstintf "${p.dstintf}"`);
    lines.push(`        set srcaddr "${p.srcaddr}"`);
    lines.push(`        set dstaddr "${p.dstaddr}"`);
    lines.push(`        set action ${p.action}`);
    lines.push(`        set service "${p.service ?? 'ALL'}"`);
    lines.push(`        set nat ${p.nat ? 'enable' : 'disable'}`);
    lines.push(`        set status ${p.enabled === false ? 'disable' : 'enable'}`);
    lines.push('    next');
  }
  lines.push('end');
  return lines;
}

function executeFgSysInterface(
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const c0 = tokens[0].toLowerCase();
  if (c0 === 'show') {
    const lines = ['config system interface'];
    for (const iface of Object.values(dev.interfaces)) {
      if (isConsolePort(iface.name)) continue;
      lines.push(`    edit "${iface.name}"`);
      if (iface.zone) lines.push(`        set alias "${iface.zone}"`);
      if (iface.ipAddress && iface.subnetMask) {
        lines.push(`        set ip ${iface.ipAddress} ${iface.subnetMask}`);
      }
      lines.push(`        set status ${iface.adminUp ? 'up' : 'down'}`);
      if (iface.allowAccess?.length) lines.push(`        set allowaccess ${iface.allowAccess.join(' ')}`);
      lines.push('    next');
    }
    lines.push('end');
    return lines.map((t) => ({ text: t }));
  }
  if (c0 === 'edit' && tokens[1]) {
    const ref = normalizeFirewallInterfaceRef(tokens[1].replace(/^"|"$/g, ''), dev);
    if (!dev.interfaces[ref]) {
      return [{ text: `% Interface '${tokens[1]}' not found`, kind: 'error' }];
    }
    dev.selectedFgInterface = ref;
    dev.cliMode = 'fg-if-edit';
    return [];
  }
  return [{ text: '% Usage: edit <port1|Gi0/0> | show | end', kind: 'error' }];
}

function executeFgIfEdit(
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const ifName = dev.selectedFgInterface;
  const iface = ifName ? dev.interfaces[ifName] : undefined;
  if (!iface) {
    dev.cliMode = 'fg-sys-interface';
    return [{ text: '% Interface no longer selected', kind: 'error' }];
  }
  const c0 = tokens[0].toLowerCase();
  if (c0 === 'next') {
    dev.selectedFgInterface = undefined;
    dev.cliMode = 'fg-sys-interface';
    return [];
  }
  if (c0 === 'show') {
    const out = [`edit "${iface.name}"`];
    if (iface.zone) out.push(`    set alias "${iface.zone}"`);
    if (iface.ipAddress && iface.subnetMask) out.push(`    set ip ${iface.ipAddress} ${iface.subnetMask}`);
    out.push(`    set status ${iface.adminUp ? 'up' : 'down'}`);
    if (iface.allowAccess?.length) out.push(`    set allowaccess ${iface.allowAccess.join(' ')}`);
    out.push('next');
    return out.map((t) => ({ text: t }));
  }
  if (c0 === 'set' && tokens[1]) {
    const key = tokens[1].toLowerCase();
    if (key === 'ip') {
      const arg = tokens[2] ?? '';
      if (arg.includes('/')) {
        const [ip, cidrStr] = arg.split('/');
        const cidr = Number(cidrStr);
        if (!isValidIp(ip) || !Number.isInteger(cidr) || cidr < 0 || cidr > 32) {
          return [{ text: '% Invalid CIDR notation', kind: 'error' }];
        }
        iface.ipAddress = ip;
        iface.subnetMask = cidrToSubnetMask(cidr);
        return [];
      }
      const mask = tokens[3];
      if (!isValidIp(arg) || !mask || !isValidMask(mask)) {
        return [{ text: '% Usage: set ip <ip> <mask> | <ip>/<cidr>', kind: 'error' }];
      }
      iface.ipAddress = arg;
      iface.subnetMask = mask;
      return [];
    }
    if (key === 'status' && (tokens[2]?.toLowerCase() === 'up' || tokens[2]?.toLowerCase() === 'down')) {
      iface.adminUp = tokens[2].toLowerCase() === 'up';
      return [];
    }
    if ((key === 'alias' || key === 'role') && tokens[2]) {
      const cleanVal = tokens.slice(2).join(' ').replace(/^"|"$/g, '');
      iface.zone = cleanVal;
      if (cleanVal.toLowerCase() === 'wan') iface.natRole = 'outside';
      if (cleanVal.toLowerCase() === 'lan' || cleanVal.toLowerCase() === 'internal') iface.natRole = 'inside';
      return [];
    }
    if (key === 'allowaccess') {
      iface.allowAccess = tokens.slice(2).map((t) => t.toLowerCase());
      return [];
    }
  }
  return [{ text: '% Invalid FortiOS interface command (use set ip|status|alias|allowaccess, show, next, end)', kind: 'error' }];
}

function executeFgFwPolicy(
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const c0 = tokens[0].toLowerCase();
  if (c0 === 'show') {
    return formatFirewallPolicies(dev).map((t) => ({ text: t }));
  }
  if (c0 === 'purge') {
    dev.firewallPolicies = [];
    return [{ text: 'All firewall policies purged.', kind: 'info' }];
  }
  if (c0 === 'delete' && tokens[1]) {
    const id = Number(tokens[1]);
    dev.firewallPolicies = dev.firewallPolicies.filter((p) => p.id !== id);
    return [];
  }
  if (c0 === 'edit' && tokens[1]) {
    const id = Number(tokens[1]);
    if (!Number.isInteger(id) || id < 1) {
      return [{ text: '% Policy ID must be a positive integer (e.g. edit 1)', kind: 'error' }];
    }
    if (!dev.firewallPolicies.some((p) => p.id === id)) {
      dev.firewallPolicies.push({
        id,
        srcintf: 'any',
        dstintf: 'any',
        srcaddr: 'all',
        dstaddr: 'all',
        action: 'deny',
        service: 'ALL',
        nat: false,
        enabled: true,
      });
      dev.firewallPolicies.sort((a, b) => a.id - b.id);
    }
    dev.selectedFgPolicyId = id;
    dev.cliMode = 'fg-policy-edit';
    return [];
  }
  return [{ text: '% Usage: edit <id> | delete <id> | purge | show | end', kind: 'error' }];
}

function executeFgPolicyEdit(
  dev: DeviceState,
  tokens: string[]
): Array<{ text: string; kind?: TerminalLine['kind'] }> {
  const pol = dev.firewallPolicies.find((p) => p.id === dev.selectedFgPolicyId);
  if (!pol) {
    dev.cliMode = 'fg-fw-policy';
    return [{ text: '% Policy entry no longer selected', kind: 'error' }];
  }
  const c0 = tokens[0].toLowerCase();
  if (c0 === 'next') {
    dev.selectedFgPolicyId = undefined;
    dev.cliMode = 'fg-fw-policy';
    return [];
  }
  if (c0 === 'show') {
    return [
      { text: `edit ${pol.id}` },
      ...(pol.name ? [{ text: `    set name "${pol.name}"` }] : []),
      { text: `    set srcintf "${pol.srcintf}"` },
      { text: `    set dstintf "${pol.dstintf}"` },
      { text: `    set srcaddr "${pol.srcaddr}"` },
      { text: `    set dstaddr "${pol.dstaddr}"` },
      { text: `    set action ${pol.action}` },
      { text: `    set service "${pol.service ?? 'ALL'}"` },
      { text: `    set nat ${pol.nat ? 'enable' : 'disable'}` },
      { text: `    set status ${pol.enabled === false ? 'disable' : 'enable'}` },
      { text: 'next' },
    ];
  }
  if (c0 === 'set' && tokens[1]) {
    const key = tokens[1].toLowerCase();
    const rawVal = tokens.slice(2).join(' ').replace(/^"|"$/g, '').trim();
    if (!rawVal) return [{ text: `% Missing value for set ${key}`, kind: 'error' }];
    if (key === 'name') {
      pol.name = rawVal;
      return [];
    }
    if (key === 'srcintf') {
      pol.srcintf = normalizeFirewallInterfaceRef(rawVal, dev);
      return [];
    }
    if (key === 'dstintf') {
      pol.dstintf = normalizeFirewallInterfaceRef(rawVal, dev);
      return [];
    }
    if (key === 'srcaddr') {
      pol.srcaddr = rawVal;
      return [];
    }
    if (key === 'dstaddr') {
      pol.dstaddr = rawVal;
      return [];
    }
    if (key === 'action') {
      const act = rawVal.toLowerCase();
      if (act !== 'accept' && act !== 'deny') {
        return [{ text: '% Action must be accept or deny', kind: 'error' }];
      }
      pol.action = act;
      return [];
    }
    if (key === 'service') {
      pol.service = rawVal.toUpperCase();
      return [];
    }
    if (key === 'nat') {
      pol.nat = rawVal.toLowerCase() === 'enable';
      return [];
    }
    if (key === 'status') {
      pol.enabled = rawVal.toLowerCase() !== 'disable';
      return [];
    }
  }
  return [{ text: '% Invalid FortiOS policy command (set name|srcintf|dstintf|srcaddr|dstaddr|action|service|nat|status, show, next, end)', kind: 'error' }];
}
