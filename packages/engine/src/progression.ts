import { CheckResult, LabCheck, LabDefinition, NetworkState } from './types';
import { gradeLab } from './grader';

export interface LabLockStatus {
  unlocked: boolean;
  prerequisiteLab?: LabDefinition;
}

export type TaskProgressStatus = 'pending' | 'in_progress' | 'verified';

export interface LabLiveProgress {
  percent: number;
  placedDevices: number;
  expectedDevices: number;
  connectedCables: number;
  expectedCables: number;
  verifiedTasks: number;
  totalTasks: number;
  taskStatus: Record<string, TaskProgressStatus>;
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

/**
 * Computes live TryHackMe-style completion percentage (0..100) and per-task statuses
 * from placed topology hardware, wired links, and verified CLI/config checks.
 */
export function computeLabProgress(
  lab: LabDefinition,
  state: NetworkState,
  taskResults?: Record<string, CheckResult>
): LabLiveProgress {
  const expectedDeviceIds = lab.topology.devices.map((d) => d.id);
  const expectedDevices = expectedDeviceIds.length;
  const placedDevices = expectedDeviceIds.filter((id) => Boolean(state.devices[id])).length;

  // Expected cable endpoint pairs from baseline links + link_exists assertions
  const pairSet = new Set<string>();
  const expectedPairs: Array<[string, string]> = [];
  const registerPair = (a: string, b: string) => {
    const key = [a, b].sort().join('--');
    if (!pairSet.has(key)) {
      pairSet.add(key);
      expectedPairs.push([a, b]);
    }
  };
  for (const l of lab.topology.links) {
    registerPair(l.from[0], l.to[0]);
  }
  for (const chk of lab.checks) {
    if (chk.type === 'link_exists') {
      registerPair(chk.fromDevice, chk.toDevice);
    }
  }
  const expectedCables = expectedPairs.length;
  const connectedCables = expectedPairs.filter(([a, b]) =>
    state.links.some(
      (l) => (l.fromDevice === a && l.toDevice === b) || (l.fromDevice === b && l.toDevice === a)
    )
  ).length;

  const liveReport = gradeLab(state, lab.checks);
  const liveById = new Map(liveReport.results.map((r) => [r.id, r]));
  const taskStatus: Record<string, TaskProgressStatus> = {};
  let scoreUnits = 0;
  let verifiedTasks = 0;

  for (const chk of lab.checks) {
    const liveRes = liveById.get(chk.id);
    const manualRes = taskResults?.[chk.id];
    const passed = Boolean(liveRes?.passed || manualRes?.passed);

    if (passed) {
      taskStatus[chk.id] = 'verified';
      verifiedTasks += 1;
      scoreUnits += 1;
      continue;
    }

    const touchedDevice = getTargetDevicesForCheck(chk).some((devId) => {
      const dev = state.devices[devId];
      if (!dev) return false;
      const hasCommands = dev.commandHistory.length > 0;
      const hasManualFail = Boolean(manualRes && !manualRes.passed);
      const hasExtraLink =
        chk.type === 'link_exists' &&
        state.links.some((l) => l.fromDevice === devId || l.toDevice === devId);
      return hasCommands || hasManualFail || hasExtraLink;
    });

    if (touchedDevice) {
      taskStatus[chk.id] = 'in_progress';
      scoreUnits += 0.35;
    } else {
      taskStatus[chk.id] = 'pending';
    }
  }

  const totalTasks = lab.checks.length;
  const deviceRatio = expectedDevices > 0 ? placedDevices / expectedDevices : 1;
  const rawPct =
    totalTasks > 0
      ? Math.round((scoreUnits / totalTasks) * 100 * deviceRatio)
      : expectedDevices > 0
        ? Math.round(deviceRatio * 100)
        : 0;

  const percent =
    verifiedTasks === totalTasks && totalTasks > 0 && placedDevices === expectedDevices
      ? 100
      : Math.min(99, Math.max(0, rawPct));

  return {
    percent,
    placedDevices,
    expectedDevices,
    connectedCables,
    expectedCables,
    verifiedTasks,
    totalTasks,
    taskStatus,
  };
}
