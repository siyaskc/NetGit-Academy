import { CheckResult, LabCheck, LabDefinition, NetworkState } from './types';
import { gradeLab } from './grader';
import { buildNetworkStateFromLab } from './simulator';

export interface LabLockStatus {
  unlocked: boolean;
  prerequisiteLab?: LabDefinition;
}

export type TaskProgressStatus = 'pending' | 'in_progress' | 'verified';

export interface ProgressPhaseBreakdown {
  id: 'topology' | 'cabling' | 'config';
  label: string;
  completed: number;
  total: number;
  percent: number;
}

export interface ProgressChecklistItem {
  id: string;
  phase: 'topology' | 'cabling' | 'config';
  label: string;
  detail: string;
  done: boolean;
  status: TaskProgressStatus;
  targetDeviceId?: string;
  targetInterface?: string;
  peerDeviceId?: string;
  peerInterface?: string;
  checkId?: string;
}

export interface LabLiveProgress {
  percent: number;
  placedDevices: number;
  expectedDevices: number;
  connectedCables: number;
  expectedCables: number;
  verifiedTasks: number;
  totalTasks: number;
  taskStatus: Record<string, TaskProgressStatus>;
  phases: ProgressPhaseBreakdown[];
  completedItems: ProgressChecklistItem[];
  remainingItems: ProgressChecklistItem[];
}

/**
 * Evaluates sequential progressive unlock state for all ordered labs.
 * Lab 1 is always unlocked. Lab N requires Lab N-1 completion unless review mode is active.
 */
export function getLabLockState(
  orderedLabs: LabDefinition[],
  completedLabIds: string[],
  unlockAllReviewMode: boolean
): Record<string, LabLockStatus> {
  const completedSet = new Set(completedLabIds);
  const statusMap: Record<string, LabLockStatus> = {};

  for (let i = 0; i < orderedLabs.length; i++) {
    const lab = orderedLabs[i];
    if (unlockAllReviewMode || i === 0) {
      statusMap[lab.id] = { unlocked: true };
    } else {
      const prev = orderedLabs[i - 1];
      const unlocked = completedSet.has(prev.id);
      statusMap[lab.id] = unlocked ? { unlocked: true } : { unlocked: false, prerequisiteLab: prev };
    }
  }

  return statusMap;
}

export function isModuleUnlocked(
  orderedLabs: LabDefinition[],
  moduleNum: number,
  lockMap: Record<string, LabLockStatus>
): boolean {
  const firstInModule = orderedLabs.find((l) => l.module === moduleNum);
  if (!firstInModule) return false;
  return Boolean(lockMap[firstInModule.id]?.unlocked);
}

export function findNextUnlockedLab(
  orderedLabs: LabDefinition[],
  completedLabIds: string[],
  lockMap: Record<string, LabLockStatus>
): LabDefinition | undefined {
  const completedSet = new Set(completedLabIds);
  const nextIncomplete = orderedLabs.find(
    (l) => lockMap[l.id]?.unlocked && !completedSet.has(l.id)
  );
  if (nextIncomplete) return nextIncomplete;
  const unlockedList = orderedLabs.filter((l) => lockMap[l.id]?.unlocked);
  return unlockedList[unlockedList.length - 1] ?? orderedLabs[0];
}

function getTargetDevicesForCheck(chk: LabCheck): string[] {
  const ids: string[] = [];
  if ('device' in chk && typeof chk.device === 'string') ids.push(chk.device);
  if ('fromDevice' in chk && typeof chk.fromDevice === 'string') ids.push(chk.fromDevice);
  if ('toDevice' in chk && typeof chk.toDevice === 'string') ids.push(chk.toDevice);
  return ids;
}

function getPrimaryTargetForCheck(chk: LabCheck): { deviceId?: string; iface?: string } {
  if ('device' in chk && typeof chk.device === 'string') {
    return {
      deviceId: chk.device,
      iface: 'interface' in chk && typeof chk.interface === 'string' ? chk.interface : undefined,
    };
  }
  if ('fromDevice' in chk && typeof chk.fromDevice === 'string') {
    return {
      deviceId: chk.fromDevice,
      iface:
        'fromInterface' in chk && typeof chk.fromInterface === 'string'
          ? chk.fromInterface
          : undefined,
    };
  }
  return {};
}

interface ExpectedLinkPair {
  a: string;
  aIface?: string;
  b: string;
  bIface?: string;
}

function collectExpectedPairs(lab: LabDefinition): ExpectedLinkPair[] {
  const pairSet = new Set<string>();
  const expectedPairs: ExpectedLinkPair[] = [];
  const registerPair = (a: string, b: string, aIface?: string, bIface?: string) => {
    const key = [a, b].sort().join('--');
    if (!pairSet.has(key)) {
      pairSet.add(key);
      expectedPairs.push({ a, aIface, b, bIface });
    }
  };
  for (const l of lab.topology.links) {
    registerPair(l.from[0], l.to[0], l.from[1], l.to[1]);
  }
  for (const chk of lab.checks) {
    if (chk.type === 'link_exists') {
      registerPair(chk.fromDevice, chk.toDevice, chk.fromInterface, chk.toInterface);
    }
  }
  return expectedPairs;
}

const baselineCheckCache = new Map<
  string,
  { passedIds: Set<string>; placedCount: number; linkCount: number; deviceLinkCounts: Record<string, number> }
>();

function getBaselineSnapshot(lab: LabDefinition) {
  const cached = baselineCheckCache.get(lab.id);
  if (cached) return cached;
  const baseState = buildNetworkStateFromLab(lab);
  const baseReport = gradeLab(baseState, lab.checks);
  const passedIds = new Set(baseReport.results.filter((r) => r.passed).map((r) => r.id));
  const deviceLinkCounts: Record<string, number> = {};
  for (const l of baseState.links) {
    deviceLinkCounts[l.fromDevice] = (deviceLinkCounts[l.fromDevice] ?? 0) + 1;
    deviceLinkCounts[l.toDevice] = (deviceLinkCounts[l.toDevice] ?? 0) + 1;
  }
  const snap = {
    passedIds,
    placedCount: Object.keys(baseState.devices).length,
    linkCount: baseState.links.length,
    deviceLinkCounts,
  };
  baselineCheckCache.set(lab.id, snap);
  return snap;
}

/**
 * Computes TryHackMe-style completion percentage (0..100), phase breakdowns
 * (`Topology`, `Cabling`, `CLI & Security Config`), and Completed vs Remaining checklists.
 */
export function computeLabProgress(
  lab: LabDefinition,
  state: NetworkState,
  taskResults?: Record<string, CheckResult>
): LabLiveProgress {
  const expectedDevices = lab.topology.devices.length;
  const placedList = lab.topology.devices.filter((d) => Boolean(state.devices[d.id]));
  const placedDevices = placedList.length;

  const expectedPairs = collectExpectedPairs(lab);
  const expectedCables = expectedPairs.length;

  const isPairConnected = (pair: ExpectedLinkPair) =>
    state.links.some(
      (l) =>
        (l.fromDevice === pair.a && l.toDevice === pair.b) ||
        (l.fromDevice === pair.b && l.toDevice === pair.a)
    );
  const connectedCables = expectedPairs.filter(isPairConnected).length;

  const liveReport = gradeLab(state, lab.checks);
  const liveById = new Map(liveReport.results.map((r) => [r.id, r]));
  const taskStatus: Record<string, TaskProgressStatus> = {};
  const isFaultLab = Boolean(lab.faults && lab.faults.length > 0);
  const baselineSnap = !isFaultLab ? getBaselineSnapshot(lab) : null;

  let verifiedTasks = 0;
  let progressEarnedUnits = 0;
  let progressTotalUnits = 0;

  // Determine whether canvas currently runs from a blank/empty start vs pre-staged baseline
  const isBlankCanvasMode = placedDevices < expectedDevices;

  // 1) Topology checklist items
  const completedItems: ProgressChecklistItem[] = [];
  const remainingItems: ProgressChecklistItem[] = [];

  for (const tpl of lab.topology.devices) {
    const dev = state.devices[tpl.id];
    const done = Boolean(dev);
    const item: ProgressChecklistItem = {
      id: `topo-${tpl.id}`,
      phase: 'topology',
      label: done ? `${dev.name} placed on canvas` : `Place ${tpl.id} (${tpl.type})`,
      detail: done
        ? `Role: ${tpl.type} · Hostname: ${dev.name}`
        : `Add a ${tpl.type} from Device Palette and set hostname '${tpl.name}'`,
      done,
      status: done ? 'verified' : 'pending',
      targetDeviceId: tpl.id,
    };
    if (done) completedItems.push(item);
    else remainingItems.push(item);
  }

  // 2) Cabling checklist items
  for (const pair of expectedPairs) {
    const connected = isPairConnected(pair);
    const endA = pair.aIface ? `${pair.a}:${pair.aIface}` : pair.a;
    const endB = pair.bIface ? `${pair.b}:${pair.bIface}` : pair.b;
    const item: ProgressChecklistItem = {
      id: `cable-${pair.a}-${pair.b}`,
      phase: 'cabling',
      label: connected ? `Wired ${endA} <-> ${endB}` : `Wire ${endA} <-> ${endB}`,
      detail: connected
        ? 'Physical/link path connected between expected interfaces'
        : `Select Ethernet (RJ-45) and connect ${endA} to ${endB}`,
      done: connected,
      status: connected ? 'verified' : 'pending',
      targetDeviceId: pair.a,
      targetInterface: pair.aIface,
      peerDeviceId: pair.b,
      peerInterface: pair.bIface,
    };
    if (connected) completedItems.push(item);
    else remainingItems.push(item);
  }

  // 3) CLI & Security Config checklist items
  for (const chk of lab.checks) {
    const liveRes = liveById.get(chk.id);
    const manualRes = taskResults?.[chk.id];
    const passed = Boolean(liveRes?.passed || manualRes?.passed);

    let status: TaskProgressStatus = 'pending';
    let inProgressUnit = 0;

    if (passed) {
      status = 'verified';
      verifiedTasks += 1;
    } else {
      const touchedDevice = getTargetDevicesForCheck(chk).some((devId) => {
        const dev = state.devices[devId];
        if (!dev) return false;
        const hasCommands = dev.commandHistory.length > 0;
        const hasManualFail = Boolean(manualRes && !manualRes.passed);
        const devLinksNow = state.links.filter(
          (l) => l.fromDevice === devId || l.toDevice === devId
        ).length;
        const devLinksBase = baselineSnap?.deviceLinkCounts[devId] ?? 0;
        const hasExtraLink = chk.type === 'link_exists' && devLinksNow > devLinksBase;
        return hasCommands || hasManualFail || hasExtraLink;
      });
      if (touchedDevice) {
        status = 'in_progress';
        inProgressUnit = 0.35;
      }
    }

    taskStatus[chk.id] = status;
    const target = getPrimaryTargetForCheck(chk);

    // Exclude baseline-already-passing items from initial free percentage unless solved together
    const startedAlreadyPassed = Boolean(baselineSnap?.passedIds.has(chk.id));
    if (!startedAlreadyPassed) {
      progressTotalUnits += 1;
      progressEarnedUnits += passed ? 1 : inProgressUnit;
    } else if (passed) {
      // Keep neutral baseline checks counted only as bonus if all main checks remain pending
    }

    // Add config item for non-redundant cabling checks
    if (chk.type !== 'link_exists') {
      const item: ProgressChecklistItem = {
        id: `chk-${chk.id}`,
        phase: 'config',
        label: chk.label,
        detail: liveRes?.detail ?? 'Pending CLI or configuration verification',
        done: passed,
        status,
        targetDeviceId: target.deviceId,
        targetInterface: target.iface,
        checkId: chk.id,
      };
      if (passed) completedItems.push(item);
      else remainingItems.push(item);
    }
  }

  // If canvas has missing devices (Blank Canvas / Build workflow), include Topology & Cabling units cleanly in percentage
  if (isBlankCanvasMode && expectedDevices > 0) {
    const topoWeight = expectedDevices;
    const cableWeight = expectedCables;
    progressTotalUnits += topoWeight + cableWeight;
    progressEarnedUnits += placedDevices + connectedCables;
  }

  const totalTasks = lab.checks.length;
  const allChecksVerified = verifiedTasks === totalTasks && totalTasks > 0;
  const topologyComplete = placedDevices >= expectedDevices;
  const cablingComplete = connectedCables >= expectedCables;

  let percent = 0;
  if (allChecksVerified && topologyComplete && cablingComplete) {
    percent = 100;
  } else if (progressTotalUnits > 0) {
    percent = Math.min(99, Math.max(0, Math.round((progressEarnedUnits / progressTotalUnits) * 100)));
  }

  const topoPct = expectedDevices > 0 ? Math.round((placedDevices / expectedDevices) * 100) : 100;
  const cablePct = expectedCables > 0 ? Math.round((connectedCables / expectedCables) * 100) : 100;
  const configPct = totalTasks > 0 ? Math.round((verifiedTasks / totalTasks) * 100) : 100;

  const phases: ProgressPhaseBreakdown[] = [
    {
      id: 'topology',
      label: 'Topology',
      completed: placedDevices,
      total: expectedDevices,
      percent: topoPct,
    },
    {
      id: 'cabling',
      label: 'Cabling',
      completed: connectedCables,
      total: expectedCables,
      percent: cablePct,
    },
    {
      id: 'config',
      label: 'CLI & Security Config',
      completed: verifiedTasks,
      total: totalTasks,
      percent: configPct,
    },
  ];

  return {
    percent,
    placedDevices,
    expectedDevices,
    connectedCables,
    expectedCables,
    verifiedTasks,
    totalTasks,
    taskStatus,
    phases,
    completedItems,
    remainingItems,
  };
}
