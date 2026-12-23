import { ipInNetwork } from './ip';
import { findPeerEndpoint, isConsolePort } from './simulator';
import { LabDefinition, NetworkState } from './types';

export type NetworkRankName =
  | 'Packet Rookie'
  | 'Frame Wrangler'
  | 'Route Surgeon'
  | 'Edge Defender'
  | 'NetGit Pro';

export interface XpRankTier {
  level: number;
  name: NetworkRankName;
  minXp: number;
}

export interface XpProgressSummary {
  totalXp: number;
  level: number;
  rank: NetworkRankName;
  nextRank: NetworkRankName | null;
  nextRankAtXp: number | null;
  progressToNextPercent: number;
}

export interface GotchaNotice {
  id: string;
  category:
    | 'cable-mismatch'
    | 'shadowed-acl'
    | 'subnet-mismatch'
    | 'wrong-gateway'
    | 'admin-down'
    | 'vlan-mismatch';
  title: string;
  explanation: string;
}

export const RANK_TIERS: XpRankTier[] = [
  { level: 1, name: 'Packet Rookie', minXp: 0 },
  { level: 2, name: 'Frame Wrangler', minXp: 200 },
  { level: 3, name: 'Route Surgeon', minXp: 600 },
  { level: 4, name: 'Edge Defender', minXp: 1400 },
  { level: 5, name: 'NetGit Pro', minXp: 2600 },
];

export const XP_PER_MILESTONE = 15;
export const XP_PER_STANDARD_LAB = 100;
export const XP_PER_HARD_LAB = 125;

export function getLabCompletionXp(lab: Pick<LabDefinition, 'track' | 'faults'>): number {
  return lab.track === 'SECURITY' || Boolean(lab.faults && lab.faults.length > 0)
    ? XP_PER_HARD_LAB
    : XP_PER_STANDARD_LAB;
}

export function getRankForXp(totalXp: number): {
  current: XpRankTier;
  next: XpRankTier | null;
  progressToNextPercent: number;
} {
  let current = RANK_TIERS[0];
  let next: XpRankTier | null = RANK_TIERS[1] ?? null;

  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (totalXp >= RANK_TIERS[i].minXp) {
      current = RANK_TIERS[i];
      next = RANK_TIERS[i + 1] ?? null;
    }
  }

  if (!next) {
    return { current, next: null, progressToNextPercent: 100 };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const earnedInTier = Math.max(0, totalXp - current.minXp);
  return {
    current,
    next,
    progressToNextPercent: Math.min(99, Math.round((earnedInTier / span) * 100)),
  };
}

export function computeXpProgress(
  labs: LabDefinition[],
  completedLabIds: string[],
  milestoneCount = 0
): XpProgressSummary {
  const labById = new Map(labs.map((l) => [l.id, l]));
  const seen = new Set<string>();
  let totalXp = Math.max(0, milestoneCount) * XP_PER_MILESTONE;

  for (const id of completedLabIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const lab = labById.get(id);
    totalXp += lab ? getLabCompletionXp(lab) : XP_PER_STANDARD_LAB;
  }

  const { current, next, progressToNextPercent } = getRankForXp(totalXp);
  return {
    totalXp,
    level: current.level,
    rank: current.name,
    nextRank: next ? next.name : null,
    nextRankAtXp: next ? next.minXp : null,
    progressToNextPercent,
  };
}

/**
 * Inspects network transitions for classic networking mistakes ("Gotchas")
 * so learners get concise, accurate feedback explaining why a setup broke.
 */
export function detectNetworkingGotcha(
  prevState: NetworkState,
  nextState: NetworkState,
  context?: { deviceId?: string; command?: string; action?: 'cli' | 'cable' | 'config' }
): GotchaNotice | null {
  const cmd = (context?.command ?? '').trim().toLowerCase();
  const focusDevice = context?.deviceId ? nextState.devices[context.deviceId] : undefined;

  // 1. Cable / Media Mismatch (console vs ethernet or wireless vs wired failed to attach)
  if (context?.action === 'cable' && nextState.links.length === prevState.links.length) {
    return {
      id: 'gotcha-cable-mismatch',
      category: 'cable-mismatch',
      title: 'Gotcha! Cable Media Mismatch',
      explanation:
        'RS-232 console ports only link with console cables, and Wi-Fi radios only connect to Access Points. Standard Ethernet pairs wired data ports.',
    };
  }

  // 2. Shadowed ACL Rule (broad deny ip/any before any permit statement)
  const devicesToInspect = focusDevice ? [focusDevice] : Object.values(nextState.devices);
  for (const dev of devicesToInspect) {
    for (const acl of Object.values(dev.acls)) {
      let broadDenyIdx = -1;
      for (let i = 0; i < acl.rules.length; i++) {
        const r = acl.rules[i];
        const isBroadAny =
          r.source.toLowerCase() === 'any' || r.wildcard === '255.255.255.255';
        const isAnyProto = !r.protocol || r.protocol === 'ip';
        if (r.action === 'deny' && isBroadAny && isAnyProto && (!r.destination || r.destination === 'any')) {
          if (broadDenyIdx === -1) broadDenyIdx = i;
        } else if (r.action === 'permit' && broadDenyIdx !== -1 && i > broadDenyIdx) {
          return {
            id: `gotcha-shadow-acl-${dev.id}-${acl.id}`,
            category: 'shadowed-acl',
            title: 'Gotcha! Shadowed ACL Rule',
            explanation: `On ${dev.name}, ACL ${acl.id} matches a broad "deny" rule before a "permit" below it. ACLs read top-down and stop at the first match.`,
          };
        }
      }
    }
  }

  // 3. Wrong Default Gateway (host gateway outside its own local IPv4 subnet)
  for (const dev of devicesToInspect) {
    if (
      (dev.type === 'pc' || dev.type === 'laptop' || dev.type === 'server') &&
      dev.defaultGateway
    ) {
      const dataIfaces = Object.values(dev.interfaces).filter(
        (i) => !isConsolePort(i.name) && i.ipAddress && i.subnetMask
      );
      if (dataIfaces.length > 0) {
        const matchesAnyLocalSubnet = dataIfaces.some((i) =>
          ipInNetwork(dev.defaultGateway!, i.ipAddress!, i.subnetMask!)
        );
        if (!matchesAnyLocalSubnet) {
          const primary = dataIfaces[0];
          return {
            id: `gotcha-wrong-gw-${dev.id}-${dev.defaultGateway}`,
            category: 'wrong-gateway',
            title: 'Gotcha! Off-Subnet Default Gateway',
            explanation: `${dev.name} gateway ${dev.defaultGateway} is outside its ${primary.ipAddress}/${primary.subnetMask} subnet, so off-segment packets cannot reach Layer 3 exit.`,
          };
        }
      }
    }
  }

  // 4. Subnet Mask / Prefix Mismatch Across Directly Connected L3 Peers
  for (const link of nextState.links) {
    const devA = nextState.devices[link.fromDevice];
    const devB = nextState.devices[link.toDevice];
    if (!devA || !devB) continue;
    const ifA = devA.interfaces[link.fromInterface];
    const ifB = devB.interfaces[link.toInterface];
    if (!ifA?.ipAddress || !ifA.subnetMask || !ifB?.ipAddress || !ifB.subnetMask) continue;
    if (isConsolePort(ifA.name) || isConsolePort(ifB.name)) continue;

    if (ifA.subnetMask !== ifB.subnetMask || !ipInNetwork(ifB.ipAddress, ifA.ipAddress, ifA.subnetMask)) {
      return {
        id: `gotcha-subnet-mismatch-${devA.id}-${devB.id}`,
        category: 'subnet-mismatch',
        title: 'Gotcha! Peer Subnet Mismatch',
        explanation: `${devA.name} (${ifA.ipAddress} / ${ifA.subnetMask}) and connected peer ${devB.name} (${ifB.ipAddress} / ${ifB.subnetMask}) do not share the same IPv4 network and mask.`,
      };
    }
  }

  // 5. Missing Access VLAN or Switchport VLAN mismatch during host/switch edit or ping failure
  for (const dev of Object.values(nextState.devices)) {
    if (dev.type !== 'l2switch' && dev.type !== 'l3switch') continue;
    for (const iface of Object.values(dev.interfaces)) {
      if (iface.switchportMode === 'access' && iface.accessVlan && iface.accessVlan > 1 && !dev.vlans[iface.accessVlan]) {
        return {
          id: `gotcha-missing-vlan-${dev.id}-${iface.accessVlan}`,
          category: 'vlan-mismatch',
          title: `Gotcha! VLAN ${iface.accessVlan} Does Not Exist`,
          explanation: `${dev.name}:${iface.name} was assigned to VLAN ${iface.accessVlan}, which has not been created in the switch VLAN database ("vlan ${iface.accessVlan}").`,
        };
      }
    }
  }

  // 6. Administratively Down Port blocking ping / configured L3 interface
  if (focusDevice && (cmd.startsWith('ping ') || cmd.startsWith('traceroute ') || cmd.startsWith('execute ping'))) {
    const failedRecently = focusDevice.terminalLines
      .slice(-3)
      .some((l) => l.kind === 'error');
    if (failedRecently) {
      for (const dev of Object.values(nextState.devices)) {
        for (const iface of Object.values(dev.interfaces)) {
          if (isConsolePort(iface.name)) continue;
          const peer = findPeerEndpoint(nextState, dev.id, iface.name);
          if (peer && !iface.adminUp && (dev.type === 'router' || dev.type === 'l3switch' || dev.type === 'firewall')) {
            return {
              id: `gotcha-admin-down-${dev.id}-${iface.name}`,
              category: 'admin-down',
              title: `Gotcha! ${dev.name}:${iface.name} Is Shutdown`,
              explanation: `Traffic stops because ${dev.name}:${iface.name} is still administratively down. Enter config mode and run "no shutdown".`,
            };
          }
        }
      }
    }
  }

  return null;
}
