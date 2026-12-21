import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Cable,
  Columns2,
  Cpu,
  Lock,
  Route as RouteIcon,
  Shield,
  Sliders,
  Terminal as TerminalIcon,
  Unlock,
} from 'lucide-react';
import {
  buildOfflineLabPack,
  loadAllLabs,
  MODULE_LESSONS,
  ModuleLesson,
  parseOfflineLabPack,
} from '@netgit/labs';
import {
  addAclRuleVisual,
  addOspfNetworkVisual,
  bindInterfaceAclVisual,
  buildNetworkStateFromLab,
  cloneNetworkState,
  connectCable,
  createDeviceState,
  disconnectCable,
  findNextUnlockedLab,
  getLabLockState,
  makeTerminalLine,
  removeAclRuleVisual,
  removeDevice,
  removeOspfNetworkVisual,
  saveDeviceStartupConfig,
  setInterfaceAdmin,
  setInterfaceIpConfig,
  setSwitchportConfig,
  upsertVlan,
} from '@netgit/engine';
import { applyPcSettingsViaCli, executeCliCommand } from '@netgit/engine';
import { gradeLab } from '@netgit/engine';
import { injectRandomFault } from '@netgit/engine';
import {
  AclRule,
  CableType,
  CheckResult,
  DeviceType,
  GradeReport,
  LabDefinition,
  LabFault,
  NetworkState,
} from '@netgit/engine';
import { HeaderBar } from './components/HeaderBar';
import {
  LearningPathSidebar,
  TrackFilter,
} from './components/LearningPathSidebar';
import { LearnPanel } from './components/LearnPanel';
import { TopologyCanvas } from './components/TopologyCanvas';
import { GuidePanel } from './components/GuidePanel';
import { VisualConfigPanel } from './components/VisualConfigPanel';
import { TerminalPanel } from './components/TerminalPanel';
import { GradingModal } from './components/GradingModal';
import { SettingsModal } from './components/SettingsModal';
import { DownloadModal } from './components/DownloadModal';
import { TourModal } from './components/TourModal';
import { FooterBar } from './components/FooterBar';

const PROGRESS_STORAGE_KEY = 'netgit_academy_progress_v1';
const LEARN_STORAGE_KEY = 'netgit_academy_learn_v1';
const TOUR_STORAGE_KEY = 'netgit_academy_tour_seen_v1';
const SETTINGS_STORAGE_KEY = 'netgit_academy_settings_v1';

interface AcademySettings {
  unlockAllReviewMode: boolean;
  offlinePackMode: boolean;
}

function loadSavedSettings(): AcademySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AcademySettings>;
      return {
        unlockAllReviewMode: Boolean(parsed.unlockAllReviewMode),
        offlinePackMode: Boolean(parsed.offlinePackMode),
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return { unlockAllReviewMode: false, offlinePackMode: false };
}

async function computeSha256Hex(text: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return 'webcrypto-unavailable';
}

type DrawerTab =
  | 'guide'
  | 'ports'
  | 'ip_vlans'
  | 'firewall'
  | 'routing'
  | 'cables'
  | 'terminal';

interface ProgressPayload {
  version: number;
  completedLabIds: string[];
  solvedQuestionIds?: string[];
  updatedAt: string;
}

function loadSavedProgress(): string[] {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<ProgressPayload>;
    if (Array.isArray(parsed.completedLabIds)) {
      return parsed.completedLabIds.filter((id): id is string => typeof id === 'string');
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

function loadSavedLearnProgress(): string[] {
  try {
    const raw = localStorage.getItem(LEARN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

const SANDBOX_SLOTS: Array<[number, number]> = [
  [170, 105],
  [450, 105],
  [730, 105],
  [170, 275],
  [450, 275],
  [730, 275],
  [310, 195],
  [590, 195],
];

function createInitialSandboxState(): NetworkState {
  const r1 = createDeviceState('R1', 'R1', 'router', 170, 105);
  const sw1 = createDeviceState('SW1', 'SW1', 'l2switch', 450, 105);
  const pc1 = createDeviceState('PC1', 'PC1', 'pc', 730, 105);
  return {
    devices: { R1: r1, SW1: sw1, PC1: pc1 },
    links: [
      {
        id: 'sb-1',
        fromDevice: 'R1',
        fromInterface: 'Gi0/0',
        toDevice: 'SW1',
        toInterface: 'Fa0/24',
        cableType: 'patch',
      },
      {
        id: 'sb-2',
        fromDevice: 'SW1',
        fromInterface: 'Fa0/1',
        toDevice: 'PC1',
        toInterface: 'Eth0',
        cableType: 'patch',
      },
    ],
  };
}

function initLabSession(lab: LabDefinition): {
  state: NetworkState;
  fault: LabFault | null;
  selectedDeviceId: string;
} {
  const firstDevId = lab.topology.devices[0]?.id ?? '';
  if (lab.faults && lab.faults.length > 0) {
    const injected = injectRandomFault(lab);
    return {
      state: injected.state,
      fault: injected.fault,
      selectedDeviceId: firstDevId,
    };
  }
  return {
    state: buildNetworkStateFromLab(lab),
    fault: null,
    selectedDeviceId: firstDevId,
  };
}

export function App() {
  const defaultLabs = useMemo(() => loadAllLabs(), []);
  const [customLabs, setCustomLabs] = useState<LabDefinition[] | null>(null);
  const [customLessons, setCustomLessons] = useState<Record<number, ModuleLesson> | null>(null);
  const labs = useMemo(() => customLabs ?? defaultLabs, [customLabs, defaultLabs]);

  const [activeLabId, setActiveLabId] = useState<string>(() => labs[0]?.id ?? '');
  const activeLab = useMemo(
    () => labs.find((l) => l.id === activeLabId) ?? labs[0],
    [labs, activeLabId]
  );

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [trackFilter, setTrackFilter] = useState<TrackFilter>('All');
  const [completedLabIds, setCompletedLabIds] = useState<string[]>(() => loadSavedProgress());
  const [solvedQuestionIds, setSolvedQuestionIds] = useState<string[]>(() =>
    loadSavedLearnProgress()
  );
  const [settings, setSettings] = useState<AcademySettings>(() => loadSavedSettings());
  const [simMode, setSimMode] = useState<'realtime' | 'simulation'>('realtime');
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [downloadOpen, setDownloadOpen] = useState<boolean>(false);

  const [workspaceSection, setWorkspaceSection] = useState<'learn' | 'lab'>('lab');
  const [activeLearnModule, setActiveLearnModule] = useState<number>(
    () => activeLab?.module ?? 1
  );

  const [labState, setLabState] = useState<NetworkState>(() =>
    activeLab ? buildNetworkStateFromLab(activeLab) : { devices: {}, links: [] }
  );
  const [activeFault, setActiveFault] = useState<LabFault | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(
    () => activeLab?.topology.devices[0]?.id ?? ''
  );
  const [selectedPortName, setSelectedPortName] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!activeLab) return;
    const session = initLabSession(activeLab);
    setLabState(session.state);
    setActiveFault(session.fault);
    setSelectedDeviceId(session.selectedDeviceId);
    setSelectedPortName(undefined);
    setActiveLearnModule(activeLab.module);
    setTaskResults({});
    setLastGrade(null);
    setGradeModalReport(null);
  }, [activeLab]);

  const [sandboxMode, setSandboxMode] = useState<boolean>(false);
  const [sandboxState, setSandboxState] = useState<NetworkState>(() =>
    createInitialSandboxState()
  );
  const [sandboxSelectedId, setSandboxSelectedId] = useState<string>('R1');

  // Split guide keeps Guide visible alongside Visual Config / CLI drawer on desktop/laptop screens
  const [splitGuide, setSplitGuide] = useState<boolean>(true);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('ports');
  const [taskResults, setTaskResults] = useState<Record<string, CheckResult>>({});
  const [draftCommand, setDraftCommand] = useState<string | null>(null);

  const [lastGrade, setLastGrade] = useState<GradeReport | null>(null);
  const [gradeModalReport, setGradeModalReport] = useState<GradeReport | null>(null);

  const [tourOpen, setTourOpen] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(TOUR_STORAGE_KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      const payload: ProgressPayload = {
        version: 1,
        completedLabIds,
        solvedQuestionIds,
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage write errors
    }
  }, [completedLabIds, solvedQuestionIds]);

  useEffect(() => {
    try {
      localStorage.setItem(LEARN_STORAGE_KEY, JSON.stringify(solvedQuestionIds));
    } catch {
      // Ignore storage write errors
    }
  }, [solvedQuestionIds]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage write errors
    }
  }, [settings]);

  const lessonsMap = customLessons ?? MODULE_LESSONS;

  const lockMap = useMemo(
    () => getLabLockState(labs, completedLabIds, settings.unlockAllReviewMode),
    [labs, completedLabIds, settings.unlockAllReviewMode]
  );

  const nextUnlockedLab = useMemo(
    () => findNextUnlockedLab(labs, completedLabIds, lockMap),
    [labs, completedLabIds, lockMap]
  );

  const activeLockStatus = activeLab ? lockMap[activeLab.id] : undefined;
  const activeLabUnlocked = Boolean(activeLockStatus?.unlocked ?? true);

  const moduleQuestionCounts = useMemo(() => {
    const counts: Record<number, { solved: number; total: number }> = {};
    for (const [modStr, lesson] of Object.entries(lessonsMap)) {
      const modNum = Number(modStr);
      counts[modNum] = {
        solved: lesson.questions.filter((q) => solvedQuestionIds.includes(q.id)).length,
        total: lesson.questions.length,
      };
    }
    return counts;
  }, [lessonsMap, solvedQuestionIds]);

  const handleCloseTour = () => {
    setTourOpen(false);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, '1');
    } catch {
      // Ignore
    }
  };

  const currentNetwork = sandboxMode ? sandboxState : labState;
  const currentSelectedDevice = sandboxMode ? sandboxSelectedId : selectedDeviceId;

  const updateCurrentNetwork = useCallback(
    (updater: (prev: NetworkState) => NetworkState) => {
      if (sandboxMode) {
        setSandboxState((prev) => updater(prev));
      } else {
        setLabState((prev) => updater(prev));
      }
    },
    [sandboxMode]
  );

  const handleSelectLab = (labId: string) => {
    setSandboxMode(false);
    setWorkspaceSection('lab');
    setActiveLabId(labId);
    setDrawerTab((prev) => (prev === 'guide' ? 'guide' : 'ports'));
  };

  const handleSelectLearnModule = (moduleNum: number) => {
    setSandboxMode(false);
    setActiveLearnModule(moduleNum);
    setWorkspaceSection('learn');
    const firstModLab = labs.find((l) => l.module === moduleNum);
    if (firstModLab && activeLab?.module !== moduleNum) {
      setActiveLabId(firstModLab.id);
    }
  };

  const handleStartModuleLabs = () => {
    const firstModLab = labs.find((l) => l.module === activeLearnModule);
    if (firstModLab && activeLab?.module !== activeLearnModule) {
      setActiveLabId(firstModLab.id);
    }
    setSandboxMode(false);
    setWorkspaceSection('lab');
  };

  const handleSolveQuestion = (questionId: string) => {
    setSolvedQuestionIds((prev) => (prev.includes(questionId) ? prev : [...prev, questionId]));
  };

  const handleSelectDeviceFromTopology = (deviceId: string, portName?: string) => {
    if (sandboxMode) {
      setSandboxSelectedId(deviceId);
    } else {
      setSelectedDeviceId(deviceId);
    }
    setSelectedPortName(portName);
    // Clicking a device opens visual config tabs first (Ports) rather than forcing CLI
    setDrawerTab((prev) => (prev === 'guide' || portName ? 'ports' : prev));
  };

  const handleSelectDeviceInDrawer = (deviceId: string, portName?: string) => {
    if (sandboxMode) {
      setSandboxSelectedId(deviceId);
    } else {
      setSelectedDeviceId(deviceId);
    }
    setSelectedPortName(portName);
  };

  const handleMoveDevice = (deviceId: string, x: number, y: number) => {
    updateCurrentNetwork((prev) => {
      const dev = prev.devices[deviceId];
      if (!dev) return prev;
      return {
        ...prev,
        devices: {
          ...prev.devices,
          [deviceId]: { ...dev, x, y },
        },
      };
    });
  };

  const handleConnectPorts = (
    fromDevice: string,
    fromInterface: string,
    toDevice: string,
    toInterface: string,
    cableType?: CableType
  ) => {
    updateCurrentNetwork((prev) =>
      connectCable(prev, fromDevice, fromInterface, toDevice, toInterface, cableType)
    );
  };

  const handleDisconnectLink = (linkId: string) => {
    updateCurrentNetwork((prev) => disconnectCable(prev, linkId));
  };

  const handleRunCommand = (deviceId: string, command: string) => {
    updateCurrentNetwork((prev) => executeCliCommand(prev, deviceId, command).state);
  };

  const handleAppendInfoLines = (deviceId: string, lines: string[]) => {
    updateCurrentNetwork((prev) => {
      const next = cloneNetworkState(prev);
      const dev = next.devices[deviceId];
      if (!dev) return prev;
      for (const l of lines) {
        dev.terminalLines.push(makeTerminalLine(l, 'info'));
      }
      return next;
    });
  };

  const handleApplyPcSettings = (
    deviceId: string,
    settings: {
      ipAddress: string;
      subnetMask: string;
      defaultGateway?: string;
      dnsServer?: string;
    }
  ) => {
    updateCurrentNetwork((prev) => applyPcSettingsViaCli(prev, deviceId, settings));
  };

  // Visual Config Drawer callbacks
  const handleTogglePortAdmin = (deviceId: string, ifaceName: string, adminUp: boolean) => {
    updateCurrentNetwork((prev) => setInterfaceAdmin(prev, deviceId, ifaceName, adminUp));
  };

  const handleUpdatePortDescription = (
    deviceId: string,
    ifaceName: string,
    description: string
  ) => {
    updateCurrentNetwork((prev) => {
      const next = cloneNetworkState(prev);
      const dev = next.devices[deviceId];
      const iface = dev?.interfaces[ifaceName];
      if (!dev || !iface) return prev;
      iface.description = description.trim() || undefined;
      dev.terminalLines.push(
        makeTerminalLine(
          `[GUI -> CLI] interface ${ifaceName} -> description ${iface.description ?? ''}`,
          'success'
        )
      );
      return next;
    });
  };

  const handleUpdateSwitchport = (
    deviceId: string,
    ifaceName: string,
    opts: {
      mode: 'access' | 'trunk';
      accessVlan?: number;
      trunkAllowedVlans?: number[];
      portfast?: boolean;
    }
  ) => {
    updateCurrentNetwork((prev) => setSwitchportConfig(prev, deviceId, ifaceName, opts));
  };

  const handleUpdateInterfaceIp = (
    deviceId: string,
    ifaceName: string,
    ip: string,
    mask: string
  ) => {
    updateCurrentNetwork((prev) => setInterfaceIpConfig(prev, deviceId, ifaceName, ip, mask));
  };

  const handleUpsertVlan = (deviceId: string, vlanId: number, name: string) => {
    updateCurrentNetwork((prev) => upsertVlan(prev, deviceId, vlanId, name));
  };

  const handleSetHostname = (deviceId: string, hostname: string) => {
    updateCurrentNetwork((prev) => {
      const next = cloneNetworkState(prev);
      const dev = next.devices[deviceId];
      if (!dev) return prev;
      dev.name = hostname;
      dev.terminalLines.push(makeTerminalLine(`[GUI -> CLI] hostname ${hostname}`, 'success'));
      return next;
    });
  };

  const handleToggleIpRouting = (deviceId: string, enabled: boolean) => {
    updateCurrentNetwork((prev) => {
      const next = cloneNetworkState(prev);
      const dev = next.devices[deviceId];
      if (!dev) return prev;
      dev.ipRouting = enabled;
      dev.terminalLines.push(
        makeTerminalLine(`[GUI -> CLI] ${enabled ? 'ip routing' : 'no ip routing'}`, 'success')
      );
      return next;
    });
  };

  const handleSaveConfig = (deviceId: string) => {
    updateCurrentNetwork((prev) => saveDeviceStartupConfig(prev, deviceId));
  };

  const handleAddStaticRoute = (
    deviceId: string,
    prefix: string,
    mask: string,
    nextHop: string
  ) => {
    updateCurrentNetwork((prev) => {
      let next = cloneNetworkState(prev);
      const dev = next.devices[deviceId];
      if (!dev) return prev;
      const savedMode = dev.cliMode;
      dev.cliMode = 'global-config';
      next = executeCliCommand(next, deviceId, `ip route ${prefix} ${mask} ${nextHop}`).state;
      if (next.devices[deviceId]) next.devices[deviceId].cliMode = savedMode;
      return next;
    });
  };

  const handleRemoveStaticRoute = (deviceId: string, prefix: string, mask: string) => {
    updateCurrentNetwork((prev) => {
      const next = cloneNetworkState(prev);
      const dev = next.devices[deviceId];
      if (!dev) return prev;
      dev.staticRoutes = dev.staticRoutes.filter(
        (r) => !(r.prefix === prefix && r.mask === mask)
      );
      dev.terminalLines.push(
        makeTerminalLine(`[GUI -> CLI] no ip route ${prefix} ${mask}`, 'info')
      );
      return next;
    });
  };

  const handleAddOspfNetwork = (
    deviceId: string,
    processId: number,
    network: string,
    wildcard: string,
    area: number,
    routerId?: string
  ) => {
    updateCurrentNetwork((prev) =>
      addOspfNetworkVisual(prev, deviceId, processId, network, wildcard, area, routerId)
    );
  };

  const handleRemoveOspfNetwork = (deviceId: string, index: number) => {
    updateCurrentNetwork((prev) => removeOspfNetworkVisual(prev, deviceId, index));
  };

  const handleAddAclRule = (
    deviceId: string,
    aclId: string,
    aclType: 'standard' | 'extended',
    rule: AclRule
  ) => {
    updateCurrentNetwork((prev) => addAclRuleVisual(prev, deviceId, aclId, aclType, rule));
  };

  const handleRemoveAclRule = (deviceId: string, aclId: string, index: number) => {
    updateCurrentNetwork((prev) => removeAclRuleVisual(prev, deviceId, aclId, index));
  };

  const handleBindInterfaceAcl = (
    deviceId: string,
    ifaceName: string,
    direction: 'in' | 'out',
    aclId?: string
  ) => {
    updateCurrentNetwork((prev) =>
      bindInterfaceAclVisual(prev, deviceId, ifaceName, direction, aclId)
    );
  };

  const handleCheckTask = (checkId: string) => {
    if (!activeLab || sandboxMode || !activeLabUnlocked) return;
    const check = activeLab.checks.find((c) => c.id === checkId);
    if (!check) return;
    const report = gradeLab(labState, [check]);
    const res = report.results[0];
    if (!res) return;
    setTaskResults((prev) => {
      const next = { ...prev, [checkId]: res };
      const allPassed = activeLab.checks.every((c) => next[c.id]?.passed);
      if (allPassed) {
        setCompletedLabIds((ids) => (ids.includes(activeLab.id) ? ids : [...ids, activeLab.id]));
      }
      return next;
    });
  };

  const handleCheckLab = () => {
    if (!activeLab || sandboxMode || !activeLabUnlocked) return;
    const report = gradeLab(labState, activeLab.checks);
    const nextMap: Record<string, CheckResult> = {};
    for (const r of report.results) {
      nextMap[r.id] = r;
    }
    setTaskResults(nextMap);
    setLastGrade(report);
    setGradeModalReport(report);
    if (report.passed) {
      setCompletedLabIds((prev) =>
        prev.includes(activeLab.id) ? prev : [...prev, activeLab.id]
      );
    }
  };

  const handleResetLab = () => {
    if (sandboxMode) {
      setSandboxState(createInitialSandboxState());
      setSandboxSelectedId('R1');
      return;
    }
    if (!activeLab) return;
    if (activeLab.faults && activeLab.faults.length > 0) {
      const injected = injectRandomFault(activeLab, undefined, activeFault?.id);
      setLabState(injected.state);
      setActiveFault(injected.fault);
    } else {
      setLabState(buildNetworkStateFromLab(activeLab));
      setActiveFault(null);
    }
    setTaskResults({});
    setLastGrade(null);
    setGradeModalReport(null);
  };

  const handleInjectFault = () => {
    if (!activeLab || sandboxMode) return;
    const injected = injectRandomFault(activeLab, labState, activeFault?.id);
    setLabState(injected.state);
    setActiveFault(injected.fault);
    setTaskResults({});
    setLastGrade(null);
    setGradeModalReport(null);
  };

  const handleToggleSandbox = () => {
    setSandboxMode((prev) => {
      const next = !prev;
      if (next) setDrawerTab('ports');
      return next;
    });
  };

  const handleAddSandboxDevice = (type: DeviceType, dropX?: number, dropY?: number) => {
    setSandboxState((prev) => {
      const prefixMap: Record<DeviceType, string> = {
        router: 'R',
        l2switch: 'SW',
        l3switch: 'L3SW',
        firewall: 'FW',
        pc: 'PC',
        laptop: 'LAP',
        server: 'SRV',
        ap: 'AP',
      };
      const prefix = prefixMap[type];
      let num = 1;
      while (prev.devices[`${prefix}${num}`]) num++;
      const id = `${prefix}${num}`;
      const existing = Object.values(prev.devices);
      const freeSlot = SANDBOX_SLOTS.find(
        ([sx, sy]) => !existing.some((d) => Math.hypot(d.x - sx, d.y - sy) < 120)
      );
      const count = existing.length;
      const x = typeof dropX === 'number' ? dropX : freeSlot ? freeSlot[0] : 150 + ((count * 90) % 600);
      const y = typeof dropY === 'number' ? dropY : freeSlot ? freeSlot[1] : 275;
      const dev = createDeviceState(id, id, type, x, y);
      setSandboxSelectedId(id);
      return {
        ...prev,
        devices: { ...prev.devices, [id]: dev },
      };
    });
  };

  const handleDeleteSandboxDevice = (deviceId: string) => {
    setSandboxState((prev) => {
      const next = removeDevice(prev, deviceId);
      const remaining = Object.keys(next.devices);
      setSandboxSelectedId(remaining[0] ?? '');
      return next;
    });
  };

  const handleClearSandbox = () => {
    setSandboxState({ devices: {}, links: [] });
    setSandboxSelectedId('');
  };

  const handleExportProgress = () => {
    const payload: ProgressPayload = {
      version: 1,
      completedLabIds,
      solvedQuestionIds,
      updatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'netgit-academy-progress.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportProgress = (jsonText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<ProgressPayload>;
      if (!parsed || !Array.isArray(parsed.completedLabIds)) {
        return { ok: false, message: 'Invalid JSON: missing completedLabIds array.' };
      }
      const validIds = new Set(labs.map((l) => l.id));
      const imported = parsed.completedLabIds.filter(
        (id): id is string => typeof id === 'string' && validIds.has(id)
      );
      setCompletedLabIds(Array.from(new Set(imported)));
      if (Array.isArray(parsed.solvedQuestionIds)) {
        const solved = parsed.solvedQuestionIds.filter(
          (id): id is string => typeof id === 'string'
        );
        setSolvedQuestionIds(Array.from(new Set(solved)));
      }
      return {
        ok: true,
        message: `Imported ${imported.length} completed lab(s).`,
      };
    } catch {
      return { ok: false, message: 'Could not parse JSON file.' };
    }
  };

  const handleExportOfflinePack = async (): Promise<string> => {
    const basePack = buildOfflineLabPack(labs);
    const canonicalPayload = JSON.stringify({
      ...basePack,
      sha256: undefined,
    });
    const sha256 = await computeSha256Hex(canonicalPayload);
    const signedPack = { ...basePack, sha256 };
    const blob = new Blob([JSON.stringify(signedPack, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'netgit-academy-offline-pack.json';
    a.click();
    URL.revokeObjectURL(url);
    return sha256;
  };

  const handleImportOfflinePack = (jsonText: string): { ok: boolean; message: string } => {
    const parsed = parseOfflineLabPack(jsonText);
    if (!parsed.ok) return parsed;
    setCustomLabs(parsed.pack.labs);
    setCustomLessons(parsed.pack.lessons);
    setSettings((prev) => ({ ...prev, offlinePackMode: true }));
    if (parsed.pack.labs.length > 0 && !parsed.pack.labs.some((l) => l.id === activeLabId)) {
      setActiveLabId(parsed.pack.labs[0].id);
    }
    return {
      ok: true,
      message: `Loaded ${parsed.pack.labCount} labs (${parsed.pack.moduleCount} modules) for offline execution.`,
    };
  };

  const handleResetAllProgress = () => {
    setCompletedLabIds([]);
    setSolvedQuestionIds([]);
    try {
      localStorage.removeItem(PROGRESS_STORAGE_KEY);
      localStorage.removeItem(LEARN_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
    setSandboxMode(false);
    if (labs[0]) {
      setActiveLabId(labs[0].id);
    }
  };

  const activeIndex = labs.findIndex((l) => l.id === activeLab?.id);
  const nextLab = activeIndex >= 0 && activeIndex < labs.length - 1 ? labs[activeIndex + 1] : null;

  if (!activeLab) {
    return (
      <div className="min-h-screen bg-[#0E0E12] text-[#F4F4F5] flex items-center justify-center p-6">
        No labs found in <code className="mx-1 text-[#8B5CF6]">packages/labs/</code>.
      </div>
    );
  }

  const activeLesson = lessonsMap[activeLearnModule] ?? MODULE_LESSONS[1];

  return (
    <div className="h-screen flex flex-col bg-[#0E0E12] text-[#F4F4F5] overflow-hidden">
      <HeaderBar
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        activeLab={activeLab}
        activeModule={activeLearnModule}
        workspaceSection={workspaceSection}
        onSectionChange={(sec) => {
          setSandboxMode(false);
          setWorkspaceSection(sec);
          if (sec === 'learn') {
            setActiveLearnModule(activeLab.module);
          }
        }}
        simMode={simMode}
        onToggleSimMode={() =>
          setSimMode((prev) => (prev === 'realtime' ? 'simulation' : 'realtime'))
        }
        sandboxMode={sandboxMode}
        unlockAllReviewMode={settings.unlockAllReviewMode}
        activeFault={activeFault}
        onCheckLab={handleCheckLab}
        onResetLab={handleResetLab}
        onInjectFault={handleInjectFault}
        onToggleSandbox={handleToggleSandbox}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenDownload={() => setDownloadOpen(true)}
        onOpenTour={() => setTourOpen(true)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LearningPathSidebar
          open={sidebarOpen}
          labs={labs}
          activeLabId={activeLab.id}
          activeModule={activeLearnModule}
          workspaceSection={workspaceSection}
          completedLabIds={completedLabIds}
          lockMap={lockMap}
          unlockAllReviewMode={settings.unlockAllReviewMode}
          moduleQuestionCounts={moduleQuestionCounts}
          filter={trackFilter}
          onFilterChange={setTrackFilter}
          onSelectLab={handleSelectLab}
          onSelectLearnModule={handleSelectLearnModule}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenDownload={() => setDownloadOpen(true)}
          onExportProgress={handleExportProgress}
          onImportProgress={handleImportProgress}
        />

        {/* Workspace Main: Learn (Info), Locked Lab Guard, or Packet Tracer Lab Workspace */}
        {workspaceSection === 'learn' && !sandboxMode ? (
          <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
            <LearnPanel
              lesson={activeLesson}
              solvedQuestionIds={solvedQuestionIds}
              onSolveQuestion={handleSolveQuestion}
              onStartModuleLabs={handleStartModuleLabs}
            />
          </main>
        ) : !sandboxMode && !activeLabUnlocked ? (
          <main className="flex-1 flex items-center justify-center p-6 bg-[#0E0E12] overflow-y-auto">
            <div className="w-full max-w-lg rounded-xl border border-white/[0.08] bg-[#14141B] p-6 space-y-5 shadow-2xl">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5 text-[#F59E0B]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                    <span>Lab {String(activeLab.order).padStart(3, '0')}</span>
                    <span>&middot;</span>
                    <span>Module {activeLab.module}</span>
                    <span>&middot;</span>
                    <span>{activeLab.track}</span>
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-[#F4F4F5]">{activeLab.title}</h2>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#A1A1AA]">
                Sequential progression is active. Complete the previous lab to unlock this
                topology, or turn on <strong className="text-[#F4F4F5]">Unlock All (Review Mode)</strong> in Settings to inspect any lab directly.
              </p>

              {activeLockStatus?.prerequisiteLab && (
                <div className="rounded-lg border border-white/[0.08] bg-[#0E0E12] px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#71717A]">
                      Required Prerequisite
                    </div>
                    <div className="text-xs font-medium text-[#E4E4E7] truncate mt-0.5">
                      Lab {String(activeLockStatus.prerequisiteLab.order).padStart(3, '0')}:{' '}
                      {activeLockStatus.prerequisiteLab.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectLab(activeLockStatus.prerequisiteLab!.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-medium text-[#F4F4F5] shrink-0 transition-colors"
                  >
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {nextUnlockedLab && (
                  <button
                    type="button"
                    onClick={() => handleSelectLab(nextUnlockedLab.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-medium transition-colors"
                  >
                    <span>
                      Go to Next Unlocked (Lab {String(nextUnlockedLab.order).padStart(3, '0')})
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-medium text-[#E4E4E7] transition-colors"
                >
                  <Unlock className="w-3.5 h-3.5 text-[#8B5CF6]" />
                  <span>Unlock All (Review Mode)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveLearnModule(activeLab.module);
                    setWorkspaceSection('learn');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] text-xs text-[#A1A1AA] hover:text-[#F4F4F5] transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>Read Module {activeLab.module} Theory</span>
                </button>
              </div>
            </div>
          </main>
        ) : (
          <main className="flex-1 flex flex-col min-w-0 min-h-0 p-2.5 sm:p-3 gap-2.5 overflow-hidden">
            <TopologyCanvas
              state={currentNetwork}
              selectedDeviceId={currentSelectedDevice}
              selectedPortName={selectedPortName}
              sandboxMode={sandboxMode}
              simMode={simMode}
              onSimModeChange={setSimMode}
              onSelectDevice={handleSelectDeviceFromTopology}
              onMoveDevice={handleMoveDevice}
              onConnectPorts={handleConnectPorts}
              onDisconnectLink={handleDisconnectLink}
              onAddDevice={handleAddSandboxDevice}
              onDeleteDevice={handleDeleteSandboxDevice}
              onClearSandbox={handleClearSandbox}
            />

            {/* Bottom Device Drawer: Visual Config Tabs First + Optional CLI Terminal */}
            <section className="flex-1 min-h-0 glass-surface rounded-xl overflow-hidden flex flex-col">
              <div className="px-3 py-1.5 border-b border-white/[0.08] bg-[#14141B] flex items-center justify-between gap-2 shrink-0 overflow-x-auto">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDrawerTab('guide')}
                    className={`${
                      splitGuide ? 'lg:hidden ' : ''
                    }inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ${
                      drawerTab === 'guide'
                        ? 'bg-[#7C3AED]/20 text-[#F4F4F5] border border-[#8B5CF6]/50'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5] border border-transparent'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#8B5CF6]" />
                    <span>Tasks</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawerTab('ports')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ${
                      drawerTab === 'ports'
                        ? 'bg-[#7C3AED]/20 text-[#F4F4F5] border border-[#8B5CF6]/50'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5] border border-transparent'
                    }`}
                  >
                    <Cpu className="w-3.5 h-3.5 text-[#10B981]" />
                    <span>Ports</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawerTab('ip_vlans')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ${
                      drawerTab === 'ip_vlans'
                        ? 'bg-[#7C3AED]/20 text-[#F4F4F5] border border-[#8B5CF6]/50'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5] border border-transparent'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5 text-[#8B5CF6]" />
                    <span>IP &amp; VLANs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawerTab('firewall')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ${
                      drawerTab === 'firewall'
                        ? 'bg-[#7C3AED]/20 text-[#F4F4F5] border border-[#8B5CF6]/50'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5] border border-transparent'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5 text-[#EF4444]" />
                    <span>Firewall</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawerTab('routing')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ${
                      drawerTab === 'routing'
                        ? 'bg-[#7C3AED]/20 text-[#F4F4F5] border border-[#8B5CF6]/50'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5] border border-transparent'
                    }`}
                  >
                    <RouteIcon className="w-3.5 h-3.5 text-[#F59E0B]" />
                    <span>Routing</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDrawerTab('cables')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ${
                      drawerTab === 'cables'
                        ? 'bg-[#7C3AED]/20 text-[#F4F4F5] border border-[#8B5CF6]/50'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5] border border-transparent'
                    }`}
                  >
                    <Cable className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>Cables</span>
                  </button>

                  <span className="h-4 w-px bg-white/[0.08] mx-1" />

                  <button
                    type="button"
                    onClick={() => setDrawerTab('terminal')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ${
                      drawerTab === 'terminal'
                        ? 'bg-[#7C3AED]/20 text-[#F4F4F5] border border-[#8B5CF6]/50'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5] border border-transparent'
                    }`}
                  >
                    <TerminalIcon className="w-3.5 h-3.5 text-[#A1A1AA]" />
                    <span>CLI Terminal</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSplitGuide((s) => {
                      const next = !s;
                      if (next && drawerTab === 'guide') setDrawerTab('ports');
                      return next;
                    });
                  }}
                  className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors shrink-0 ${
                    splitGuide
                      ? 'bg-[#7C3AED]/15 border-[#8B5CF6]/50 text-[#F4F4F5]'
                      : 'bg-white/[0.03] border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5]'
                  }`}
                  title="Pin Lab Tasks alongside visual hardware tabs"
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  <span>Pin Guide</span>
                </button>
              </div>

              <div className="flex-1 min-h-0 flex overflow-hidden">
                {(splitGuide || drawerTab === 'guide') && (
                  <div
                    className={`${
                      splitGuide
                        ? 'hidden lg:block lg:w-[42%] border-r border-white/[0.08]'
                        : 'w-full'
                    } h-full min-h-0 overflow-hidden`}
                  >
                    <GuidePanel
                      lab={activeLab}
                      sandboxMode={sandboxMode}
                      activeFault={activeFault}
                      lastGrade={lastGrade}
                      taskResults={taskResults}
                      onCheckTask={handleCheckTask}
                      onCheckAll={handleCheckLab}
                      onInsertCommand={(cmd) => {
                        setDraftCommand(cmd);
                        setDrawerTab('terminal');
                      }}
                      onOpenLearn={() => {
                        setActiveLearnModule(activeLab.module);
                        setWorkspaceSection('learn');
                      }}
                    />
                  </div>
                )}

                {/* When splitGuide is enabled on <lg screens, allow toggling to Guide on small viewports too */}
                {(drawerTab !== 'guide' || splitGuide) && (
                  <div
                    className={`${
                      splitGuide ? 'w-full lg:w-[58%]' : 'w-full'
                    } h-full min-h-0 overflow-hidden`}
                  >
                    {drawerTab === 'terminal' ? (
                      <TerminalPanel
                        state={currentNetwork}
                        selectedDeviceId={currentSelectedDevice}
                        draftCommand={draftCommand}
                        onConsumeDraftCommand={() => setDraftCommand(null)}
                        onSelectDevice={handleSelectDeviceInDrawer}
                        onRunCommand={handleRunCommand}
                        onApplyPcSettings={handleApplyPcSettings}
                        onAppendInfoLines={handleAppendInfoLines}
                      />
                    ) : drawerTab === 'guide' ? (
                      <GuidePanel
                        lab={activeLab}
                        sandboxMode={sandboxMode}
                        activeFault={activeFault}
                        lastGrade={lastGrade}
                        taskResults={taskResults}
                        onCheckTask={handleCheckTask}
                        onCheckAll={handleCheckLab}
                        onInsertCommand={(cmd) => {
                          setDraftCommand(cmd);
                          setDrawerTab('terminal');
                        }}
                        onOpenLearn={() => {
                          setActiveLearnModule(activeLab.module);
                          setWorkspaceSection('learn');
                        }}
                      />
                    ) : (
                      <VisualConfigPanel
                        mode={drawerTab}
                        state={currentNetwork}
                        selectedDeviceId={currentSelectedDevice}
                        selectedPortName={selectedPortName}
                        onSelectDevice={handleSelectDeviceInDrawer}
                        onTogglePortAdmin={handleTogglePortAdmin}
                        onUpdatePortDescription={handleUpdatePortDescription}
                        onUpdateSwitchport={handleUpdateSwitchport}
                        onUpdateInterfaceIp={handleUpdateInterfaceIp}
                        onApplyPcSettings={handleApplyPcSettings}
                        onRequestDhcp={(devId) => handleRunCommand(devId, 'ip dhcp')}
                        onUpsertVlan={handleUpsertVlan}
                        onSetHostname={handleSetHostname}
                        onToggleIpRouting={handleToggleIpRouting}
                        onSaveConfig={handleSaveConfig}
                        onAddStaticRoute={handleAddStaticRoute}
                        onRemoveStaticRoute={handleRemoveStaticRoute}
                        onAddOspfNetwork={handleAddOspfNetwork}
                        onRemoveOspfNetwork={handleRemoveOspfNetwork}
                        onAddAclRule={handleAddAclRule}
                        onRemoveAclRule={handleRemoveAclRule}
                        onBindInterfaceAcl={handleBindInterfaceAcl}
                        onConnectPorts={handleConnectPorts}
                        onDisconnectLink={handleDisconnectLink}
                      />
                    )}
                  </div>
                )}
              </div>
            </section>
          </main>
        )}
      </div>

      <FooterBar />

      <GradingModal
        report={gradeModalReport}
        activeFault={activeFault}
        labTitle={activeLab.title}
        onClose={() => setGradeModalReport(null)}
        hasNextLab={Boolean(nextLab)}
        onNextLab={() => {
          if (nextLab) {
            setGradeModalReport(null);
            handleSelectLab(nextLab.id);
          }
        }}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        unlockAllReviewMode={settings.unlockAllReviewMode}
        onToggleReviewMode={(val) =>
          setSettings((prev) => ({ ...prev, unlockAllReviewMode: val }))
        }
        offlinePackMode={settings.offlinePackMode}
        onToggleOfflinePackMode={(val) =>
          setSettings((prev) => ({ ...prev, offlinePackMode: val }))
        }
        completedCount={completedLabIds.length}
        totalLabs={labs.length}
        nextUnlockedLab={nextUnlockedLab}
        onJumpToNextUnlocked={() => {
          if (nextUnlockedLab) {
            handleSelectLab(nextUnlockedLab.id);
          }
        }}
        onExportProgress={handleExportProgress}
        onImportProgress={handleImportProgress}
        onExportOfflinePack={handleExportOfflinePack}
        onImportOfflinePack={handleImportOfflinePack}
        onResetAllProgress={handleResetAllProgress}
      />

      <DownloadModal
        open={downloadOpen}
        onClose={() => setDownloadOpen(false)}
        labCount={labs.length}
        moduleCount={Object.keys(lessonsMap).length}
        onExportOfflinePack={handleExportOfflinePack}
      />

      <TourModal open={tourOpen} onClose={handleCloseTour} />
    </div>
  );
}

export default App;
