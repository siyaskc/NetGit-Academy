import { LabDefinition } from '@netgit/engine';
export { buildOfflineLabPack, type OfflineLabPack, parseOfflineLabPack } from './pack';

const labModules = import.meta.glob('../*.json', { eager: true });

export function loadAllLabs(): LabDefinition[] {
  const labs: LabDefinition[] = [];
  for (const mod of Object.values(labModules)) {
    const data = (mod as { default?: LabDefinition }).default ?? (mod as LabDefinition);
    if (data && data.id && data.topology && Array.isArray(data.checks)) {
      labs.push(data);
    }
  }
  return labs.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}
