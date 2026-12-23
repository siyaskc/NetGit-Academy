import { CheckResult, GradeReport, LabCheck, NetworkState } from './types';
import {
  computeOspfNeighbors,
  computeStpSummary,
  getInterfaceStatus,
  getRoutingTable,
  isInterfaceUp,
  normalizeInterfaceName,
  simulateReachability,
} from './simulator';
import { ipInNetwork, networkAddress } from './ip';

function evaluateCheck(state: NetworkState, check: LabCheck): CheckResult {
  switch (check.type) {
    case 'interface_up': {
      const dev = state.devices[check.device];
      const ifaceName = normalizeInterfaceName(check.interface);
      if (!dev) {
        return {
          id: check.id,
          label: check.label,
          passed: false,
          detail: `Device '${check.device}' not found.`,
        };
      }
      const st = getInterfaceStatus(state, check.device, ifaceName);
      const up = isInterfaceUp(state, check.device, ifaceName);
      return {
        id: check.id,
        label: check.label,
        passed: up,
        detail: up
          ? `${dev.name} ${ifaceName} is up/up.`
          : `${dev.name} ${ifaceName} is ${st.statusText}/${st.protocolText}.`,
      };
    }

    case 'admin_down': {
      const dev = state.devices[check.device];
      const ifaceName = normalizeInterfaceName(check.interface);
      const iface = dev?.interfaces[ifaceName];
      if (!dev || !iface) {
        return {
          id: check.id,
          label: check.label,
          passed: false,
          detail: `Interface ${ifaceName} not found on ${dev?.name ?? check.device}.`,
        };
      }
      const passed = !iface.adminUp;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${dev.name} ${ifaceName} is shut down (administratively down).`
          : `Expected ${dev.name} ${ifaceName} to be shut down ("shutdown").`,
      };
    }

    case 'native_vlan': {
      const dev = state.devices[check.device];
      const ifaceName = normalizeInterfaceName(check.interface);
      const iface = dev?.interfaces[ifaceName];
      if (!dev || !iface) {
        return {
          id: check.id,
          label: check.label,
          passed: false,
          detail: `Interface ${ifaceName} not found on ${dev?.name ?? check.device}.`,
        };
      }
      const cur = iface.nativeVlan ?? 1;
      const passed = iface.switchportMode === 'trunk' && cur === check.vlanId;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${dev.name} ${ifaceName} trunk native VLAN is ${check.vlanId}.`
          : `Expected trunk native VLAN ${check.vlanId} on ${dev.name} ${ifaceName} (found ${cur}).`,
      };
    }

    case 'port_security': {
      const dev = state.devices[check.device];
      const ifaceName = normalizeInterfaceName(check.interface);
      const ps = dev?.interfaces[ifaceName]?.portSecurity;
      const maxOk = check.maxMac === undefined || (ps?.maxMac ?? 1) <= check.maxMac;
      const passed = Boolean(ps?.enabled) && maxOk;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${dev?.name} ${ifaceName} port-security active (max ${ps?.maxMac ?? 1}).`
          : `Enable 'switchport port-security'${check.maxMac ? ` (max ${check.maxMac})` : ''} on ${dev?.name ?? check.device} ${ifaceName}.`,
      };
    }

    case 'ip_matches': {
      const dev = state.devices[check.device];
      if (!dev) {
        return {
          id: check.id,
          label: check.label,
          passed: false,
          detail: `Device '${check.device}' not found.`,
        };
      }

      if (check.field === 'defaultGateway') {
        const passed = dev.defaultGateway === check.ip;
        return {
          id: check.id,
          label: check.label,
          passed,
          detail: passed
            ? `${dev.name} default gateway is ${check.ip}.`
            : `Expected default gateway ${check.ip}, found ${dev.defaultGateway ?? 'unset'}.`,
        };
      }

      const ifaceName = normalizeInterfaceName(check.interface ?? 'Eth0');
      const iface = dev.interfaces[ifaceName];
      if (!iface) {
        return {
          id: check.id,
          label: check.label,
          passed: false,
          detail: `Interface ${ifaceName} not found on ${dev.name}.`,
        };
      }
      const ipOk = iface.ipAddress === check.ip;
      const maskOk = !check.mask || iface.subnetMask === check.mask;
      const passed = ipOk && maskOk;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${dev.name} ${ifaceName} configured as ${iface.ipAddress}${iface.subnetMask ? ` ${iface.subnetMask}` : ''}.`
          : `Expected ${check.ip}${check.mask ? ` ${check.mask}` : ''}, found ${
              iface.ipAddress ?? 'unassigned'
            }${iface.subnetMask ? ` ${iface.subnetMask}` : ''}.`,
      };
    }

    case 'vlan_exists': {
      const dev = state.devices[check.device];
      const vlan = dev?.vlans[check.vlanId];
      if (!dev || !vlan) {
        return {
          id: check.id,
          label: check.label,
          passed: false,
          detail: `VLAN ${check.vlanId} does not exist on ${dev?.name ?? check.device}.`,
        };
      }
      const nameOk = !check.name || vlan.name.toLowerCase() === check.name.toLowerCase();
      return {
        id: check.id,
        label: check.label,
        passed: nameOk,
        detail: nameOk
          ? `VLAN ${check.vlanId} (${vlan.name}) is active on ${dev.name}.`
          : `VLAN ${check.vlanId} exists, expected name '${check.name}', found '${vlan.name}'.`,
      };
    }

    case 'switchport_vlan': {
      const dev = state.devices[check.device];
      const ifaceName = normalizeInterfaceName(check.interface);
      const iface = dev?.interfaces[ifaceName];
      if (!dev || !iface) {
        return {
          id: check.id,
          label: check.label,
          passed: false,
          detail: `Interface ${ifaceName} not found on ${dev?.name ?? check.device}.`,
        };
      }
      const modeOk = !check.mode || iface.switchportMode === check.mode;
      const vlanOk = check.vlanId === undefined || iface.accessVlan === check.vlanId;
      const passed = modeOk && vlanOk;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${dev.name} ${ifaceName} is ${iface.switchportMode}${
              iface.switchportMode === 'access' ? ` (VLAN ${iface.accessVlan ?? 1})` : ''
            }.`
          : `Expected ${check.mode ?? 'switchport'}${
              check.vlanId !== undefined ? ` VLAN ${check.vlanId}` : ''
            }, found ${iface.switchportMode} VLAN ${iface.accessVlan ?? 1}.`,
      };
    }

    case 'trunk_allows_vlan': {
      const dev = state.devices[check.device];
      const ifaceName = normalizeInterfaceName(check.interface);
      const iface = dev?.interfaces[ifaceName];
      if (!dev || !iface) {
        return {
          id: check.id,
          label: check.label,
          passed: false,
          detail: `Interface ${ifaceName} not found on ${dev?.name ?? check.device}.`,
        };
      }
      const isTrunk = iface.switchportMode === 'trunk';
      const allows = !iface.trunkAllowedVlans || iface.trunkAllowedVlans.includes(check.vlanId);
      const passed = isTrunk && allows;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${dev.name} ${ifaceName} trunks VLAN ${check.vlanId}.`
          : isTrunk
            ? `${dev.name} ${ifaceName} trunk does not allow VLAN ${check.vlanId}.`
            : `${dev.name} ${ifaceName} is in ${iface.switchportMode} mode (expected trunk).`,
      };
    }

    case 'must_reach': {
      const reach = simulateReachability(state, check.fromDevice, check.toTarget, {
        protocol: check.protocol,
        destPort: check.destPort,
      });
      return {
        id: check.id,
        label: check.label,
        passed: reach.reachable,
        detail: reach.reachable
          ? `${check.fromDevice} successfully reached ${reach.targetIp} (bidirectional OK).`
          : reach.reason ?? `${check.fromDevice} could not reach ${check.toTarget}.`,
      };
    }

    case 'must_not_reach': {
      const reach = simulateReachability(state, check.fromDevice, check.toTarget, {
        protocol: check.protocol,
        destPort: check.destPort,
      });
      return {
        id: check.id,
        label: check.label,
        passed: !reach.reachable,
        detail: !reach.reachable
          ? `Traffic blocked as expected (${reach.reason ?? 'unreachable'}).`
          : `${check.fromDevice} unexpectedly reached ${reach.targetIp}.`,
      };
    }

    case 'route_exists': {
      const dev = state.devices[check.device];
      if (!dev) {
        return {
          id: check.id,
          label: check.label,
          passed: false,
          detail: `Device '${check.device}' not found.`,
        };
      }
      const targetNet = networkAddress(check.prefix, check.mask);
      const routes = getRoutingTable(state, check.device);
      const match = routes.find(
        (r) =>
          r.prefix === targetNet &&
          r.mask === check.mask &&
          (!check.protocol || r.protocol === check.protocol) &&
          (!check.nextHop || r.nextHop === check.nextHop)
      );
      return {
        id: check.id,
        label: check.label,
        passed: Boolean(match),
        detail: match
          ? `${dev.name} has ${match.protocol} route to ${targetNet}/${match.cidr}${
              match.nextHop ? ` via ${match.nextHop}` : ''
            }.`
          : `${dev.name} is missing ${check.protocol ? `${check.protocol} ` : ''}route to ${targetNet} (${check.mask})${
              check.nextHop ? ` via ${check.nextHop}` : ''
            }.`,
      };
    }

    case 'ospf_neighbor': {
      const dev = state.devices[check.device];
      if (!dev) {
        return {
          id: check.id,
          label: check.label,
          passed: false,
          detail: `Device '${check.device}' not found.`,
        };
      }
      const nbrs = computeOspfNeighbors(state, check.device);
      const min = check.minNeighbors ?? 1;
      const hasSpecific =
        !check.neighborDevice || nbrs.some((n) => n.neighborDeviceId === check.neighborDevice);
      const passed = nbrs.length >= min && hasSpecific;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${dev.name} formed ${nbrs.length} FULL OSPF neighbor adjacency(ies).`
          : `${dev.name} has ${nbrs.length} OSPF neighbor(s) (expected ${
              check.neighborDevice ?? `>= ${min}`
            }).`,
      };
    }

    case 'ospf_passive': {
      const dev = state.devices[check.device];
      const norm = normalizeInterfaceName(check.interface);
      const passed = Boolean(dev?.ospf?.passiveInterfaces.includes(norm));
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${dev?.name} ${norm} is configured as OSPF passive-interface.`
          : `Expected passive-interface ${norm} under router ospf on ${dev?.name ?? check.device}.`,
      };
    }

    case 'hostname_matches': {
      const dev = state.devices[check.device];
      const passed = dev?.name === check.hostname;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `Hostname is '${check.hostname}'.`
          : `Expected hostname '${check.hostname}', found '${dev?.name ?? 'unknown'}'.`,
      };
    }

    case 'link_exists': {
      const fIface = check.fromInterface ? normalizeInterfaceName(check.fromInterface) : undefined;
      const tIface = check.toInterface ? normalizeInterfaceName(check.toInterface) : undefined;
      const match = state.links.find((l) => {
        const direct =
          l.fromDevice === check.fromDevice &&
          l.toDevice === check.toDevice &&
          (!fIface || l.fromInterface === fIface) &&
          (!tIface || l.toInterface === tIface);
        const reverse =
          l.fromDevice === check.toDevice &&
          l.toDevice === check.fromDevice &&
          (!fIface || l.toInterface === fIface) &&
          (!tIface || l.fromInterface === tIface);
        const cableOk =
          !check.cableType ||
          l.cableType === check.cableType ||
          (check.cableType === 'patch' && l.cableType === 'ethernet') ||
          (check.cableType === 'ethernet' && l.cableType === 'patch');
        return (direct || reverse) && cableOk;
      });
      return {
        id: check.id,
        label: check.label,
        passed: Boolean(match),
        detail: match
          ? `Cable connected: ${match.fromDevice}:${match.fromInterface} <-> ${match.toDevice}:${match.toInterface} (${match.cableType ?? 'patch'}).`
          : `No ${check.cableType ?? ''} cable found connecting ${check.fromDevice}${
              fIface ? `:${fIface}` : ''
            } and ${check.toDevice}${tIface ? `:${tIface}` : ''}.`,
      };
    }

    case 'interface_description': {
      const dev = state.devices[check.device];
      const ifaceName = normalizeInterfaceName(check.interface);
      const desc = dev?.interfaces[ifaceName]?.description ?? '';
      const passed = check.contains
        ? desc.toLowerCase().includes(check.contains.toLowerCase())
        : desc.trim().length > 0;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${dev?.name} ${ifaceName} description: "${desc}".`
          : `Expected description${check.contains ? ` containing "${check.contains}"` : ''} on ${
              dev?.name ?? check.device
            } ${ifaceName}.`,
      };
    }

    case 'config_saved': {
      const dev = state.devices[check.device];
      const passed = Boolean(dev?.startupConfigSaved);
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${dev?.name} running-config saved to startup-config.`
          : `Run "copy running-config startup-config" or "write memory" on ${dev?.name ?? check.device}.`,
      };
    }

    case 'stp_root': {
      const stp = computeStpSummary(state);
      const passed = stp.rootBridgeId === check.device;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `${state.devices[check.device]?.name ?? check.device} is the STP Root Bridge.`
          : `Current STP Root Bridge is ${state.devices[stp.rootBridgeId]?.name ?? stp.rootBridgeId} (expected ${check.device}).`,
      };
    }

    case 'portfast_enabled': {
      const dev = state.devices[check.device];
      const ifaceName = normalizeInterfaceName(check.interface);
      const passed = Boolean(dev?.interfaces[ifaceName]?.portfast);
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `PortFast enabled on ${dev?.name} ${ifaceName}.`
          : `Enable 'spanning-tree portfast' on ${dev?.name ?? check.device} ${ifaceName}.`,
      };
    }

    case 'port_channel_up': {
      const dev = state.devices[check.device];
      if (!dev) {
        return { id: check.id, label: check.label, passed: false, detail: `Device '${check.device}' not found.` };
      }
      const members = Object.values(dev.interfaces).filter(
        (i) => i.channelGroup === check.groupId && isInterfaceUp(state, dev.id, i.name)
      );
      const min = check.minMembers ?? 2;
      const passed = members.length >= min;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `Port-channel${check.groupId} up with ${members.length} active member(s) (${members.map((m) => m.name).join(', ')}).`
          : `Port-channel${check.groupId} has ${members.length} active member(s), expected >= ${min}.`,
      };
    }

    case 'ssh_configured': {
      const dev = state.devices[check.device];
      if (!dev) {
        return { id: check.id, label: check.label, passed: false, detail: `Device '${check.device}' not found.` };
      }
      const ok =
        Boolean(dev.domainName) &&
        Boolean(dev.sshEnabled) &&
        dev.sshUsers.length > 0 &&
        dev.vtyTransportInput === 'ssh';
      return {
        id: check.id,
        label: check.label,
        passed: ok,
        detail: ok
          ? `SSHv2 enabled on ${dev.name} (${dev.domainName}, ${dev.sshUsers.length} local user(s), VTY ssh).`
          : `Configure ip domain-name, username, crypto key generate rsa, and line vty transport input ssh on ${dev.name}.`,
      };
    }

    case 'dhcp_lease': {
      const dev = state.devices[check.device];
      const ifaceName = normalizeInterfaceName(check.interface ?? 'Eth0');
      const iface = dev?.interfaces[ifaceName];
      const ok = Boolean(
        iface?.dhcpClient &&
          iface.ipAddress &&
          ipInNetwork(iface.ipAddress, check.network, check.mask)
      );
      return {
        id: check.id,
        label: check.label,
        passed: ok,
        detail: ok
          ? `${dev?.name} ${ifaceName} leased ${iface?.ipAddress} via DHCP.`
          : `Expected ${dev?.name ?? check.device} ${ifaceName} to receive a DHCP lease in ${check.network}.`,
      };
    }

    case 'nat_configured': {
      const dev = state.devices[check.device];
      if (!dev) {
        return { id: check.id, label: check.label, passed: false, detail: `Device '${check.device}' not found.` };
      }
      const inName = normalizeInterfaceName(check.insideInterface);
      const outName = normalizeInterfaceName(check.outsideInterface);
      const inOk = dev.interfaces[inName]?.natRole === 'inside';
      const outOk = dev.interfaces[outName]?.natRole === 'outside';
      const ruleOk = dev.natStatic.length > 0 || dev.natOverload.length > 0;
      const passed = inOk && outOk && ruleOk;
      return {
        id: check.id,
        label: check.label,
        passed,
        detail: passed
          ? `NAT active on ${dev.name} (${inName} inside -> ${outName} outside).`
          : `Configure ip nat inside (${inName}), ip nat outside (${outName}), and ip nat inside source rule on ${dev.name}.`,
      };
    }
  }
}

export function gradeLab(state: NetworkState, checks: LabCheck[]): GradeReport {
  const results = checks.map((c) => evaluateCheck(state, c));
  const score = results.filter((r) => r.passed).length;
  return {
    passed: results.length > 0 && score === results.length,
    score,
    total: results.length,
    results,
  };
}
