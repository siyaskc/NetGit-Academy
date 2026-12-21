import { LabDefinition } from './types';

export interface LabLockStatus {
  unlocked: boolean;
  prerequisiteLab?: LabDefinition;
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
