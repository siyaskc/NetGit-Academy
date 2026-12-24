import { DeviceState, DeviceType } from './types';

export type ApplianceRuntimeMode = 'builtin-sim' | 'local-qemu-bridge' | 'eve-ng-remote';
export type ApplianceImageFormat = 'qcow2' | 'vmdk' | 'ova' | 'img' | 'docker-tar';
export type ApplianceConsoleProtocol = 'telnet' | 'vnc' | 'serial-pty';

export interface ApplianceImageProfile {
  id: string;
  vendor: string;
  model: string;
  role: DeviceType;
  format: ApplianceImageFormat;
  version: string;
  fileName: string;
  sha256?: string;
  vcpu: number;
  ramMb: number;
  interfacesPrefix: string;
  consoleType: ApplianceConsoleProtocol;
  defaultUsername?: string;
  attachedPath?: string;
  verified?: boolean;
  updatedAt?: string;
}

export interface ApplianceBridgeEndpoint {
  mode: ApplianceRuntimeMode;
  bridgeUrl: string;
  eveHost?: string;
  connected: boolean;
  lastCheckedAt?: string;
  note?: string;
}

export const DEFAULT_BRIDGE_ENDPOINT: ApplianceBridgeEndpoint = {
  mode: 'builtin-sim',
  bridgeUrl: 'http://127.0.0.1:41990',
  connected: false,
  note: 'Zero-dependency browser engine active. Optionally pair with Desktop QEMU / EVE-NG local bridge.',
};

/**
 * Reference descriptor catalog for pluggable local/desktop QEMU & EVE-NG appliances.
 * Binaries/ROMs are supplied locally by the learner; nothing proprietary is bundled.
 */
export const DEFAULT_APPLIANCE_CATALOG: ApplianceImageProfile[] = [
  {
    id: 'fortigate-vm64-74',
    vendor: 'Fortinet-compatible VM',
    model: 'FortiGate KVM 64-bit',
    role: 'firewall',
    format: 'qcow2',
    version: '7.4.x',
    fileName: 'FGT_VM64-KVM.qcow2',
    vcpu: 2,
    ramMb: 2048,
    interfacesPrefix: 'port',
    consoleType: 'serial-pty',
    defaultUsername: 'admin',
  },
  {
    id: 'cisco-vios-router',
    vendor: 'Cisco-compatible VM',
    model: 'IOSv Layer-3 Router',
    role: 'router',
    format: 'qcow2',
    version: '15.9',
    fileName: 'vios-adventerprisek9-m.qcow2',
    vcpu: 1,
    ramMb: 512,
    interfacesPrefix: 'Gi0/',
    consoleType: 'telnet',
  },
  {
    id: 'cisco-viosl2-switch',
    vendor: 'Cisco-compatible VM',
    model: 'IOSvL2 Multilayer Switch',
    role: 'l2switch',
    format: 'qcow2',
    version: '15.2',
    fileName: 'vios_l2-adventerprisek9-m.qcow2',
    vcpu: 1,
    ramMb: 768,
    interfacesPrefix: 'Gi0/',
    consoleType: 'telnet',
  },
  {
    id: 'netgit-audit-linux',
    vendor: 'Linux Security Box',
    model: 'NetGit Security Auditor',
    role: 'pc',
    format: 'qcow2',
    version: '2025.1',
    fileName: 'netgit-security-auditor.qcow2',
    vcpu: 2,
    ramMb: 2048,
    interfacesPrefix: 'eth',
    consoleType: 'vnc',
    defaultUsername: 'auditor',
  },
];

const VALID_FORMATS: ReadonlySet<string> = new Set(['qcow2', 'vmdk', 'ova', 'img', 'docker-tar']);
const VALID_ROLES: ReadonlySet<string> = new Set([
  'router',
  'l2switch',
  'l3switch',
  'firewall',
  'pc',
  'laptop',
  'server',
  'ap',
  'hub',
]);

export function validateApplianceMetadata(
  candidate: unknown
): { ok: true; profile: ApplianceImageProfile } | { ok: false; error: string } {
  if (!candidate || typeof candidate !== 'object') {
    return { ok: false, error: 'Appliance manifest entry must be a JSON object.' };
  }
  const c = candidate as Record<string, unknown>;
  const id = typeof c.id === 'string' ? c.id.trim() : '';
  const vendor = typeof c.vendor === 'string' ? c.vendor.trim() : '';
  const model = typeof c.model === 'string' ? c.model.trim() : '';
  const fileName = typeof c.fileName === 'string' ? c.fileName.trim() : '';
  const role = typeof c.role === 'string' ? c.role : '';
  const format = typeof c.format === 'string' ? c.format : 'qcow2';

  if (!id || !vendor || !model || !fileName) {
    return { ok: false, error: 'Profile requires id, vendor, model, and fileName.' };
  }
  if (!VALID_ROLES.has(role)) {
    return { ok: false, error: `Unsupported device role '${String(role)}'.` };
  }
  if (!VALID_FORMATS.has(format)) {
    return { ok: false, error: `Unsupported image format '${String(format)}'.` };
  }

  return {
    ok: true,
    profile: {
      id,
      vendor,
      model,
      role: role as DeviceType,
      format: format as ApplianceImageFormat,
      version: typeof c.version === 'string' && c.version.trim() ? c.version.trim() : '1.0',
      fileName,
      sha256: typeof c.sha256 === 'string' ? c.sha256.trim() : undefined,
      vcpu: typeof c.vcpu === 'number' && c.vcpu >= 1 ? Math.round(c.vcpu) : 2,
      ramMb: typeof c.ramMb === 'number' && c.ramMb >= 128 ? Math.round(c.ramMb) : 1024,
      interfacesPrefix:
        typeof c.interfacesPrefix === 'string' && c.interfacesPrefix.trim()
          ? c.interfacesPrefix.trim()
          : role === 'firewall'
            ? 'port'
            : 'Gi0/',
      consoleType:
        c.consoleType === 'vnc' || c.consoleType === 'serial-pty' ? c.consoleType : 'telnet',
      defaultUsername: typeof c.defaultUsername === 'string' ? c.defaultUsername : undefined,
      attachedPath: typeof c.attachedPath === 'string' ? c.attachedPath : undefined,
      verified: Boolean(c.sha256 || c.verified),
      updatedAt: typeof c.updatedAt === 'string' ? c.updatedAt : new Date().toISOString(),
    },
  };
}

export function parseApplianceManifestJson(
  jsonText: string
): { ok: true; profiles: ApplianceImageProfile[] } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as unknown;
    const rawList = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { profiles?: unknown[] }).profiles)
        ? (parsed as { profiles: unknown[] }).profiles
        : [parsed];

    const profiles: ApplianceImageProfile[] = [];
    for (const item of rawList) {
      const check = validateApplianceMetadata(item);
      if (!check.ok) return { ok: false, error: check.error };
      profiles.push(check.profile);
    }
    return { ok: true, profiles };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax in appliance profile manifest.' };
  }
}

export function attachApplianceToDevice(
  device: DeviceState,
  profile: ApplianceImageProfile
): DeviceState {
  return {
    ...device,
    applianceProfileId: profile.id,
    vendorVariant: `${profile.model} (${profile.format.toUpperCase()})`,
  };
}

export function detachApplianceFromDevice(device: DeviceState): DeviceState {
  return {
    ...device,
    applianceProfileId: undefined,
  };
}

/**
 * Safely probes an optional local Desktop / QEMU / EVE-NG bridge URL.
 * Always falls back gracefully to built-in zero-dependency browser simulation if unreachable.
 */
export async function probeLocalBridge(
  endpoint: ApplianceBridgeEndpoint,
  fetchImpl?: typeof fetch
): Promise<ApplianceBridgeEndpoint> {
  if (endpoint.mode === 'builtin-sim') {
    return {
      ...endpoint,
      connected: false,
      lastCheckedAt: new Date().toISOString(),
      note: 'Using built-in browser simulator.',
    };
  }

  const doFetch = fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);
  if (!doFetch) {
    return {
      ...endpoint,
      connected: false,
      lastCheckedAt: new Date().toISOString(),
      note: 'Fetch unavailable; keeping built-in simulation mode.',
    };
  }

  try {
    const cleanUrl = endpoint.bridgeUrl.replace(/\/+$/, '');
    const res = await doFetch(`${cleanUrl}/health`, { method: 'GET' });
    if (res.ok) {
      return {
        ...endpoint,
        connected: true,
        lastCheckedAt: new Date().toISOString(),
        note: `Bridge reachable (${endpoint.mode})`,
      };
    }
    return {
      ...endpoint,
      connected: false,
      lastCheckedAt: new Date().toISOString(),
      note: `Bridge responded HTTP ${res.status}; browser simulator remains active.`,
    };
  } catch {
    return {
      ...endpoint,
      connected: false,
      lastCheckedAt: new Date().toISOString(),
      note: 'Local bridge offline — zero-dependency browser simulator remains active.',
    };
  }
}
