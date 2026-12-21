import { FaultMutation, LabDefinition, LabFault, NetworkState } from './types';
import {
  buildNetworkStateFromLab,
  cloneNetworkState,
  makeTerminalLine,
  normalizeInterfaceName,
} from './simulator';

function applyFaultMutation(state: NetworkState, mutation: FaultMutation) {
  const dev = state.devices[mutation.device];
  if (!dev) return;

  switch (mutation.type) {
    case 'shutdown_interface': {
      const iface = dev.interfaces[normalizeInterfaceName(mutation.interface)];
      if (iface) iface.adminUp = false;
      break;
    }
    case 'set_interface_ip': {
      const iface = dev.interfaces[normalizeInterfaceName(mutation.interface)];
      if (iface) {
        iface.ipAddress = mutation.ip;
        iface.subnetMask = mutation.mask;
      }
      break;
    }
    case 'set_default_gateway': {
      dev.defaultGateway = mutation.gateway;
      break;
    }
    case 'set_switchport_vlan': {
      const iface = dev.interfaces[normalizeInterfaceName(mutation.interface)];
      if (iface) {
        iface.switchportMode = 'access';
        iface.accessVlan = mutation.vlanId;
        if (!dev.vlans[mutation.vlanId]) {
          dev.vlans[mutation.vlanId] = {
            id: mutation.vlanId,
            name: `VLAN${String(mutation.vlanId).padStart(4, '0')}`,
          };
        }
      }
      break;
    }
    case 'set_switchport_mode': {
      const iface = dev.interfaces[normalizeInterfaceName(mutation.interface)];
      if (iface) {
        iface.switchportMode = mutation.mode;
      }
      break;
    }
    case 'remove_static_route': {
      dev.staticRoutes = dev.staticRoutes.filter(
        (r) => !(r.prefix === mutation.prefix && r.mask === mutation.mask)
      );
      break;
    }
    case 'set_static_route': {
      dev.staticRoutes = dev.staticRoutes.filter(
        (r) => !(r.prefix === mutation.prefix && r.mask === mutation.mask)
      );
      dev.staticRoutes.push({
        prefix: mutation.prefix,
        mask: mutation.mask,
        nextHop: mutation.nextHop,
      });
      break;
    }
    case 'set_ospf_area': {
      if (dev.ospf) {
        for (const n of dev.ospf.networks) {
          if (n.network === mutation.network) {
            n.area = mutation.area;
          }
        }
      }
      break;
    }
    case 'add_acl_rule': {
      if (!dev.acls[mutation.aclId]) {
        dev.acls[mutation.aclId] = { id: mutation.aclId, type: 'standard', rules: [] };
      }
      const rule = {
        action: mutation.action,
        source: mutation.source,
        wildcard: mutation.wildcard,
      };
      if (mutation.prepend) {
        dev.acls[mutation.aclId].rules.unshift(rule);
      } else {
        dev.acls[mutation.aclId].rules.push(rule);
      }
      break;
    }
  }
}

/**
 * Generates fallback faults automatically for any lab that does not declare explicit `faults`,
 * or when the learner clicks "Inject Fault" on a standard guided lab.
 */
function buildFallbackFaults(state: NetworkState): LabFault[] {
  const faults: LabFault[] = [];
  const devices = Object.values(state.devices);

  // 1. Find an up interface with an IP on a router/switch/PC
  for (const dev of devices) {
    for (const iface of Object.values(dev.interfaces)) {
      if (iface.adminUp && iface.ipAddress && iface.subnetMask) {
        if (dev.type === 'router' || dev.type === 'l3switch' || dev.type === 'firewall') {
          faults.push({
            id: `auto-shutdown-${dev.id}-${iface.name}`,
            title: `Link Down on ${dev.name}`,
            difficulty: 'CCENT',
            symptom: `End-to-end connectivity fails across ${dev.name}; users report unreachable resources.`,
            rootCause: `Interface ${iface.name} on ${dev.name} was administratively shut down ("shutdown").`,
            fixHint: `Run "show ip interface brief" on ${dev.name} and bring up any administratively down port with "no shutdown".`,
            mutations: [{ type: 'shutdown_interface', device: dev.id, interface: iface.name }],
          });
        } else if (dev.type === 'pc' || dev.type === 'server') {
          faults.push({
            id: `auto-mask-${dev.id}`,
            title: `Subnet Mask Mismatch on ${dev.name}`,
            difficulty: 'CCENT',
            symptom: `${dev.name} cannot communicate with its gateway or peer subnet.`,
            rootCause: `${dev.name} ${iface.name} had a /28 subnet mask (255.255.255.240) instead of ${iface.subnetMask}, isolating it from the gateway.`,
            fixHint: `Inspect ${dev.name} IP/Subnet Mask in the PC Network Settings form or "ipconfig".`,
            mutations: [
              {
                type: 'set_interface_ip',
                device: dev.id,
                interface: iface.name,
                ip: iface.ipAddress,
                mask: '255.255.255.240',
              },
            ],
          });
        }
      }
      if (dev.type === 'l2switch' && iface.switchportMode === 'access' && iface.adminUp) {
        faults.push({
          id: `auto-vlan-${dev.id}-${iface.name}`,
          title: `Mismatched Access VLAN on ${dev.name}`,
          difficulty: 'CCNA',
          symptom: `Host connected to ${dev.name} ${iface.name} cannot reach its subnet peers or gateway.`,
          rootCause: `Switchport ${iface.name} on ${dev.name} was moved into isolated VLAN 99 instead of VLAN ${iface.accessVlan ?? 1}.`,
          fixHint: `Check "show vlan brief" on ${dev.name} and verify every active access port belongs to the right VLAN.`,
          mutations: [
            { type: 'set_switchport_vlan', device: dev.id, interface: iface.name, vlanId: 99 },
          ],
        });
      }
    }

    if (dev.staticRoutes.length > 0) {
      const sr = dev.staticRoutes[0];
      faults.push({
        id: `auto-route-${dev.id}-${sr.prefix}`,
        title: `Missing Static Route on ${dev.name}`,
        difficulty: 'CCNA',
        symptom: `Packets leave the source network but timeout before returning end-to-end.`,
        rootCause: `The static route to ${sr.prefix} (${sr.mask}) was removed from ${dev.name}.`,
        fixHint: `Inspect "show ip route" on ${dev.name} and verify both forward and return routes exist.`,
        mutations: [{ type: 'remove_static_route', device: dev.id, prefix: sr.prefix, mask: sr.mask }],
      });
    }
  }

  return faults;
}

export function injectRandomFault(
  lab: LabDefinition,
  currentState?: NetworkState,
  excludeFaultId?: string
): { state: NetworkState; fault: LabFault | null } {
  const baseState = currentState
    ? cloneNetworkState(currentState)
    : buildNetworkStateFromLab(lab);

  const pool =
    lab.faults && lab.faults.length > 0 ? lab.faults : buildFallbackFaults(baseState);

  if (pool.length === 0) {
    return { state: baseState, fault: null };
  }

  const candidates =
    pool.length > 1 && excludeFaultId
      ? pool.filter((f) => f.id !== excludeFaultId)
      : pool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];

  for (const m of chosen.mutations) {
    applyFaultMutation(baseState, m);
  }

  // Add subtle console log note on affected devices without giving away the root cause
  const touchedDevices = new Set(chosen.mutations.map((m) => m.device));
  for (const devId of touchedDevices) {
    const d = baseState.devices[devId];
    if (d) {
      d.terminalLines.push(
        makeTerminalLine(
          `[Fault Drill Active] Symptom: ${chosen.symptom}`,
          'info'
        )
      );
    }
  }

  return { state: baseState, fault: chosen };
}
