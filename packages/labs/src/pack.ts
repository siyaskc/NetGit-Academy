import { LabDefinition } from '@netgit/engine';
import { CURRICULUM_MODULES, ModuleMeta } from './catalog';
import { MODULE_LESSONS, ModuleLesson } from './lessons';

export interface OfflineLabPack {
  format: 'netgit-academy-offline-pack';
  version: number;
  generatedAt: string;
  moduleCount: number;
  labCount: number;
  sha256?: string;
  modules: ModuleMeta[];
  lessons: Record<number, ModuleLesson>;
  labs: LabDefinition[];
}

export function buildOfflineLabPack(labs: LabDefinition[], sha256?: string): OfflineLabPack {
  return {
    format: 'netgit-academy-offline-pack',
    version: 2,
    generatedAt: new Date().toISOString(),
    moduleCount: CURRICULUM_MODULES.length,
    labCount: labs.length,
    sha256,
    modules: CURRICULUM_MODULES,
    lessons: MODULE_LESSONS,
    labs: [...labs].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
  };
}

export function parseOfflineLabPack(
  jsonText: string
): { ok: true; pack: OfflineLabPack } | { ok: false; message: string } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<OfflineLabPack>;
    if (
      !parsed ||
      parsed.format !== 'netgit-academy-offline-pack' ||
      !Array.isArray(parsed.labs)
    ) {
      return { ok: false, message: 'Invalid file: expected NetGit Offline Lab Pack JSON.' };
    }
    const validLabs = parsed.labs.filter(
      (l): l is LabDefinition => Boolean(l && l.id && l.topology && Array.isArray(l.checks))
    );
    if (validLabs.length === 0) {
      return { ok: false, message: 'Offline Lab Pack contained 0 valid labs.' };
    }
    return {
      ok: true,
      pack: {
        format: 'netgit-academy-offline-pack',
        version: parsed.version ?? 2,
        generatedAt: parsed.generatedAt ?? new Date().toISOString(),
        moduleCount: parsed.moduleCount ?? CURRICULUM_MODULES.length,
        labCount: validLabs.length,
        sha256: parsed.sha256,
        modules: Array.isArray(parsed.modules) ? parsed.modules : CURRICULUM_MODULES,
        lessons: parsed.lessons ?? MODULE_LESSONS,
        labs: validLabs.sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
      },
    };
  } catch {
    return { ok: false, message: 'Could not parse Offline Lab Pack JSON.' };
  }
}
