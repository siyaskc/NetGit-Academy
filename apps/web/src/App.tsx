import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lock,
  Minimize2,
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
  computeLabProgress,
  connectCable,
  createDeviceState,
  disconnectCable,
  findNextUnlockedLab,
  getLabLockState,
  isConsolePort,
  makeTerminalLine,
  removeAclRuleVisual,
  removeDevice,
  removeOspfNetworkVisual,
  saveDeviceStartupConfig,
  setInterfaceAdmin,
  setInterfaceIpConfig,
  setSwitchportConfig,
  tracePduSimulation,
  upsertVlan,
} from '@netgit/engine';
import { applyPcSettingsViaCli, executeCliCommand } from '@netgit/engine';
import { gradeLab } from '@netgit/engine';
import { injectRandomFault } from '@netgit/engine';
import {
  AclRule,
  CableType,
  CheckResult,
  GradeReport,
  LabDefinition,
  LabFault,
  NetworkState,
  PduSimulationTrace,
  ProgressChecklistItem,
} from '@netgit/engine';
import {
  CatalogDeviceId,
  getCatalogDevice,
} from './devices/deviceCatalog';
import {
  SANDBOX_PRESETS,
  SandboxPresetId,
  buildSandboxPreset,
  loadSandboxFromLocalStorage,
  parseSandboxTopology,
  saveSandboxToLocalStorage,
  serializeSandboxTopology,
} from './sandbox/sandboxPresets';
import { HeaderBar, ThemeMode, WorkspaceSection } from './components/HeaderBar';
import {
  LearningPathSidebar,
  TrackFilter,
} from './components/LearningPathSidebar';
import { LearnPanel } from './components/LearnPanel';
import { NinetyDayTrackPanel } from './components/NinetyDayTrackPanel';
import { TopologyCanvas } from './components/TopologyCanvas';
import { InspectorDrawer, InspectorTab } from './components/InspectorDrawer';
import { CliBottomSheet, CliHeightPreset } from './components/CliBottomSheet';
import { VisualTabMode } from './components/VisualConfigPanel';
import { GradingModal } from './components/GradingModal';
import { SettingsModal, SettingsSectionFocus } from './components/SettingsModal';
import { SignInModal } from './components/SignInModal';
import { SplashOverlay } from './components/SplashOverlay';
import { TourModal } from './components/TourModal';
import { FooterBar } from './components/FooterBar';
import {
  AuthSession,
  FREE_TRIAL_LAB_LIMIT,
  canAccessLabWithTrial,
  getTrialStatus,
  loadSavedAuthSession,
  signInWithEmail,
  signOutSession,
  syncProgressWithProfile,
} from './auth/trialGate';

const PROGRESS_STORAGE_KEY = 'netgit_academy_progress_v1';
const LEARN_STORAGE_KEY = 'netgit_academy_learn_v1';
const TOUR_STORAGE_KEY = 'netgit_academy_tour_seen_v1';
const SETTINGS_STORAGE_KEY = 'netgit_academy_settings_v1';
const THEME_STORAGE_KEY = 'netgit_theme';

function loadSavedTheme(): ThemeMode {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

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

  const [curriculumOpen, setCurriculumOpen] = useState<boolean>(false);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('brief');
  const [visualTab, setVisualTab] = useState<VisualTabMode>('ports');
  const [focusMode, setFocusMode] = useState<boolean>(false);

  const [cliSheetOpen, setCliSheetOpen] = useState<boolean>(true);
  const [cliPoppedOut, setCliPoppedOut] = useState<boolean>(false);
  const [cliHeightPreset, setCliHeightPreset] = useState<CliHeightPreset | null>('comfort');
  const [cliCustomHeightPx, setCliCustomHeightPx] = useState<number>(265);
  const [terminalFocusSignal, setTerminalFocusSignal] = useState<number>(0);
  const [cliVerifiedNotice, setCliVerifiedNotice] = useState<string | null>(null);
  const cliNoticeTimerRef = useRef<number | null>(null);

  const [trackFilter, setTrackFilter] = useState<TrackFilter>('All');
  const [completedLabIds, setCompletedLabIds] = useState<string[]>(() => loadSavedProgress());
  const [solvedQuestionIds, setSolvedQuestionIds] = useState<string[]>(() =>
    loadSavedLearnProgress()
  );
  const [settings, setSettings] = useState<AcademySettings>(() => loadSavedSettings());
  const [theme, setTheme] = useState<ThemeMode>(() => loadSavedTheme());
  const [authSession, setAuthSession] = useState<AuthSession>(() => loadSavedAuthSession());
  const [signInOpen, setSignInOpen] = useState<boolean>(false);
  const [signInReason, setSignInReason] = useState<string | null>(null);
  const [simMode, setSimMode] = useState<'realtime' | 'simulation'>('realtime');
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [settingsFocus, setSettingsFocus] = useState<SettingsSectionFocus>('all');

  const [workspaceSection, setWorkspaceSection] = useState<WorkspaceSection>('lab');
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
    setCliVerifiedNotice(null);
  }, [activeLab]);

  useEffect(() => {
    return () => {
      if (cliNoticeTimerRef.current !== null) {
        window.clearTimeout(cliNoticeTimerRef.current);
      }
    };
  }, []);

  const [sandboxMode, setSandboxMode] = useState<boolean>(false);
  const [activeSandboxPreset, setActiveSandboxPreset] = useState<SandboxPresetId | 'custom'>(() =>
    loadSandboxFromLocalStorage() ? 'custom' : 'empty'
  );
  const [sandboxState, setSandboxState] = useState<NetworkState>(
    () => loadSandboxFromLocalStorage() ?? buildSandboxPreset('empty')
  );
  const [sandboxSelectedId, setSandboxSelectedId] = useState<string>(() => {
    const saved = loadSandboxFromLocalStorage();
    return saved ? Object.keys(saved.devices)[0] ?? '' : '';
  });

  const [pduFrom, setPduFrom] = useState<string>('');
  const [pduTo, setPduTo] = useState<string>('');
  const [pduProto, setPduProto] = useState<'icmp' | 'tcp' | 'udp'>('icmp');
  const [pduTrace, setPduTrace] = useState<PduSimulationTrace | null>(null);
  const [pduStepIdx, setPduStepIdx] = useState<number>(0);
  const [pduPlaying, setPduPlaying] = useState<boolean>(false);
  const [liveLoop, setLiveLoop] = useState<boolean>(false);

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

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore theme storage write errors
    }
  }, [theme]);

  const lessonsMap = customLessons ?? MODULE_LESSONS;

  const trialStatus = useMemo(
    () => getTrialStatus(labs, completedLabIds, authSession),
    [labs, completedLabIds, authSession]
  );

  const lockMap = useMemo(
    () => getLabLockState(labs, completedLabIds, settings.unlockAllReviewMode),
    [labs, completedLabIds, settings.unlockAllReviewMode]
  );

  const nextUnlockedLab = useMemo(
    () => findNextUnlockedLab(labs, completedLabIds, lockMap),
    [labs, completedLabIds, lockMap]
  );

  const activeLockStatus = activeLab ? lockMap[activeLab.id] : undefined;
  const activeTrialAllowed = activeLab ? canAccessLabWithTrial(activeLab, authSession).allowed : true;
  const activeLabUnlocked = Boolean(activeTrialAllowed && (activeLockStatus?.unlocked ?? true));

  const openSignInPrompt = useCallback((reason?: string) => {
    setSignInReason(reason ?? null);
    setSignInOpen(true);
  }, []);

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

  const labProgress = useMemo(() => {
    if (!activeLab) {
      return {
        percent: 0,
        placedDevices: 0,
        expectedDevices: 0,
        connectedCables: 0,
        expectedCables: 0,
        verifiedTasks: 0,
        totalTasks: 0,
        taskStatus: {},
        phases: [],
        completedItems: [],
        remainingItems: [],
      };
    }
    return computeLabProgress(activeLab, currentNetwork, taskResults);
  }, [activeLab, currentNetwork, taskResults]);

  // Exit Focus Mode on Escape
  useEffect(() => {
    if (!focusMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode]);

  // Sync default Live Simulation endpoints when active topology changes
  const deviceKeyList = Object.keys(currentNetwork.devices).join(',');
  useEffect(() => {
    const ids = Object.keys(currentNetwork.devices);
    if (ids.length === 0) return;
    setPduFrom((prev) => (currentNetwork.devices[prev] ? prev : ids[0]));
    setPduTo((prev) =>
      currentNetwork.devices[prev] && prev !== ids[0] ? prev : ids[ids.length - 1] ?? ids[0]
    );
    setPduTrace(null);
    setPduStepIdx(0);
    setPduPlaying(false);
    setLiveLoop(false);
  }, [deviceKeyList]);

  // Auto-advance Live Simulation hops (and loop when Live Stream active)
  useEffect(() => {
    if (!pduPlaying || !pduTrace) return;
    if (pduStepIdx >= pduTrace.hops.length - 1) {
      if (liveLoop && pduFrom && pduTo) {
        const timer = setTimeout(() => {
          const opts =
            pduProto === 'tcp'
              ? { protocol: 'tcp' as const, destPort: 80 }
              : pduProto === 'udp'
                ? { protocol: 'udp' as const, destPort: 53 }
                : { protocol: 'icmp' as const };
          const refreshed = tracePduSimulation(currentNetwork, pduFrom, pduTo, opts);
          setPduTrace(refreshed);
          setPduStepIdx(0);
          setPduPlaying(refreshed.hops.length > 0);
        }, 1200);
        return () => clearTimeout(timer);
      }
      setPduPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      setPduStepIdx((i) => Math.min(pduTrace.hops.length - 1, i + 1));
    }, 850);
    return () => clearTimeout(timer);
  }, [pduPlaying, pduStepIdx, pduTrace, liveLoop, pduFrom, pduTo, pduProto, currentNetwork]);

  const handleStartTrace = () => {
    if (!pduFrom || !pduTo) return;
    const opts =
      pduProto === 'tcp'
        ? { protocol: 'tcp' as const, destPort: 80 }
        : pduProto === 'udp'
          ? { protocol: 'udp' as const, destPort: 53 }
          : { protocol: 'icmp' as const };
    const trace = tracePduSimulation(currentNetwork, pduFrom, pduTo, opts);
    setPduTrace(trace);
    setPduStepIdx(0);
    setPduPlaying(trace.hops.length > 0);
  };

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
    const targetLab = labs.find((l) => l.id === labId);
    if (targetLab && !canAccessLabWithTrial(targetLab, authSession).allowed) {
      openSignInPrompt(
        `Lab ${String(targetLab.order).padStart(3, '0')} (${targetLab.title}) unlocks with a free learner sign-in`
      );
      return;
    }
    setSandboxMode(false);
    setWorkspaceSection('lab');
    setActiveLabId(labId);
    setInspectorTab('brief');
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
    setInspectorTab('brief');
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
    setCliSheetOpen(true);
    setTerminalFocusSignal((n) => n + 1);
    if (portName) {
      setVisualTab('ports');
      setInspectorTab('cli');
      setInspectorOpen(true);
    }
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

  const syncCliVerificationProgress = useCallback(
    (prevNet: NetworkState, nextNet: NetworkState) => {
      if (sandboxMode || !activeLab || !activeLabUnlocked) return;
      const before = computeLabProgress(activeLab, prevNet, taskResults);
      const after = computeLabProgress(activeLab, nextNet, taskResults);
      const liveReport = gradeLab(nextNet, activeLab.checks);

      if (after.verifiedTasks > before.verifiedTasks) {
        const nextMap: Record<string, CheckResult> = { ...taskResults };
        for (const r of liveReport.results) {
          if (r.passed) nextMap[r.id] = r;
        }
        setTaskResults(nextMap);

        if (liveReport.passed) {
          setCompletedLabIds((ids) =>
            ids.includes(activeLab.id) ? ids : [...ids, activeLab.id]
          );
        }

        const gained = after.verifiedTasks - before.verifiedTasks;
        setCliVerifiedNotice(
          gained > 1
            ? `Task verified via CLI (${gained} checks passed)`
            : 'Task verified via CLI'
        );
        if (cliNoticeTimerRef.current !== null) {
          window.clearTimeout(cliNoticeTimerRef.current);
        }
        cliNoticeTimerRef.current = window.setTimeout(() => {
          setCliVerifiedNotice(null);
        }, 3500);
      }
    },
    [sandboxMode, activeLab, activeLabUnlocked, taskResults]
  );

  const handleRunCommand = (deviceId: string, command: string) => {
    const prevNet = currentNetwork;
    const nextNet = executeCliCommand(prevNet, deviceId, command).state;
    if (sandboxMode) {
      setSandboxState(nextNet);
    } else {
      setLabState(nextNet);
    }
    syncCliVerificationProgress(prevNet, nextNet);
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
    const prevNet = currentNetwork;
    const nextNet = applyPcSettingsViaCli(prevNet, deviceId, settings);
    if (sandboxMode) {
      setSandboxState(nextNet);
    } else {
      setLabState(nextNet);
    }
    syncCliVerificationProgress(prevNet, nextNet);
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
      const targetPreset: SandboxPresetId =
        activeSandboxPreset === 'custom' ? 'empty' : activeSandboxPreset;
      handleSelectSandboxPreset(targetPreset);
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
    setPduTrace(null);
    setPduStepIdx(0);
    setPduPlaying(false);
  };

  const handleInjectFault = () => {
    if (!activeLab || sandboxMode) return;
    const injected = injectRandomFault(activeLab, labState, activeFault?.id);
    setLabState(injected.state);
    setActiveFault(injected.fault);
    setTaskResults({});
    setLastGrade(null);
    setGradeModalReport(null);
    setPduTrace(null);
  };

  const handleInspectPath = () => {
    setSimMode('simulation');
    setInspectorTab('packets');
    setInspectorOpen(true);
    handleStartTrace();
  };

  const handleSimulateLinkFlap = () => {
    const net = currentNetwork;
    // Prefer a connected network infrastructure interface, falling back to any connected non-console port
    const devOrder = [
      net.devices[currentSelectedDevice],
      ...Object.values(net.devices),
    ].filter((d): d is NonNullable<typeof d> => Boolean(d));

    let chosenDevId = '';
    let chosenIface = '';
    for (const dev of devOrder) {
      const linkMatch = net.links.find(
        (l) =>
          (l.fromDevice === dev.id && !isConsolePort(l.fromInterface)) ||
          (l.toDevice === dev.id && !isConsolePort(l.toInterface))
      );
      if (linkMatch) {
        chosenDevId = dev.id;
        chosenIface =
          linkMatch.fromDevice === dev.id ? linkMatch.fromInterface : linkMatch.toInterface;
        break;
      }
    }

    if (!chosenDevId) {
      const fallbackDev = devOrder[0];
      const fallbackIface = fallbackDev
        ? Object.keys(fallbackDev.interfaces).find((n) => !isConsolePort(n))
        : undefined;
      if (fallbackDev && fallbackIface) {
        chosenDevId = fallbackDev.id;
        chosenIface = fallbackIface;
      }
    }

    if (!chosenDevId || !chosenIface) return;

    const currAdmin = net.devices[chosenDevId]?.interfaces[chosenIface]?.adminUp ?? true;
    const nextAdmin = !currAdmin;

    updateCurrentNetwork((prev) => {
      const next = setInterfaceAdmin(prev, chosenDevId, chosenIface, nextAdmin);
      const dev = next.devices[chosenDevId];
      if (dev) {
        dev.terminalLines.push(
          makeTerminalLine(
            `[Link Flap] ${dev.name} ${chosenIface} -> ${nextAdmin ? 'UP (no shutdown)' : 'DOWN (simulated fault)'}`,
            nextAdmin ? 'success' : 'error'
          )
        );
      }
      return next;
    });

    handleSelectDeviceInDrawer(chosenDevId, chosenIface);
  };

  const handleToggleSandbox = () => {
    setSandboxMode((prev) => {
      const next = !prev;
      if (next) {
        setWorkspaceSection('sandbox');
        setInspectorTab('brief');
        setVisualTab('ports');
      } else {
        setWorkspaceSection('lab');
        setInspectorTab('brief');
      }
      return next;
    });
  };

  const handleSelectSandboxPreset = (presetId: SandboxPresetId) => {
    const next = buildSandboxPreset(presetId);
    setSandboxState(next);
    setActiveSandboxPreset(presetId);
    const ids = Object.keys(next.devices);
    setSandboxSelectedId(ids[0] ?? '');
    setPduTrace(null);
    setPduStepIdx(0);
    setPduPlaying(false);
  };

  const handleExportSandboxJson = () => {
    const json = serializeSandboxTopology(
      sandboxState,
      SANDBOX_PRESETS.find((p) => p.id === activeSandboxPreset)?.label ?? 'Custom NetGit Sandbox'
    );
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'netgit-sandbox-topology.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSandboxJson = (jsonText: string): { ok: boolean; message: string } => {
    const parsed = parseSandboxTopology(jsonText);
    if (!parsed.ok) return parsed;
    setSandboxState(parsed.state);
    setActiveSandboxPreset('custom');
    const firstId = Object.keys(parsed.state.devices)[0] ?? '';
    setSandboxSelectedId(firstId);
    setPduTrace(null);
    setPduStepIdx(0);
    return {
      ok: true,
      message: `Loaded '${parsed.name}' (${Object.keys(parsed.state.devices).length} nodes, ${parsed.state.links.length} links).`,
    };
  };

  const handleBlankCanvas = () => {
    if (sandboxMode) {
      handleClearSandbox();
      return;
    }
    setLabState({ devices: {}, links: [] });
    setSelectedDeviceId('');
    setSelectedPortName(undefined);
    setTaskResults({});
    setLastGrade(null);
    setGradeModalReport(null);
    setPduTrace(null);
    setPduStepIdx(0);
    setPduPlaying(false);
  };

  const handleFocusChecklistItem = (item: ProgressChecklistItem) => {
    if (item.targetDeviceId && currentNetwork.devices[item.targetDeviceId]) {
      handleSelectDeviceInDrawer(item.targetDeviceId, item.targetInterface);
      if (item.phase === 'cabling') {
        setVisualTab('cables');
        setInspectorTab('cli');
        setInspectorOpen(true);
      } else if (item.phase === 'config') {
        setVisualTab('ip_vlans');
        setInspectorTab('cli');
        setInspectorOpen(true);
        setCliSheetOpen(true);
      }
      return;
    }
    // Missing expected topology device: ensure brief/canvas stays visible
    setInspectorTab('brief');
  };

  const handleAddDevice = (
    catalogId: CatalogDeviceId,
    customHostname?: string,
    dropX?: number,
    dropY?: number
  ) => {
    const spec = getCatalogDevice(catalogId);
    if (!spec) return;
    updateCurrentNetwork((prev) => {
      const expectedMissing =
        !sandboxMode && activeLab
          ? activeLab.topology.devices.find(
              (d) =>
                (d.catalogId === spec.id || d.type === spec.baseType) && !prev.devices[d.id]
            )
          : undefined;
      const prefix = spec.defaultPrefix || 'DEV';
      let num = 1;
      while (prev.devices[`${prefix}${num}`]) num++;
      const id = expectedMissing?.id ?? `${prefix}${num}`;
      const name = customHostname?.trim() || expectedMissing?.name || id;
      const existing = Object.values(prev.devices);
      const freeSlot = SANDBOX_SLOTS.find(
        ([sx, sy]) => !existing.some((d) => Math.hypot(d.x - sx, d.y - sy) < 120)
      );
      const count = existing.length;
      const x =
        typeof dropX === 'number'
          ? dropX
          : expectedMissing?.x ?? (freeSlot ? freeSlot[0] : 150 + ((count * 90) % 600));
      const y =
        typeof dropY === 'number'
          ? dropY
          : expectedMissing?.y ?? (freeSlot ? freeSlot[1] : 275);
      const dev = createDeviceState(id, name, spec.baseType, x, y, {
        explicitInterfaces: expectedMissing?.interfaces ?? spec.defaultPorts,
        catalogId: spec.id,
        vendorVariant: spec.vendorVariant,
      });
      if (sandboxMode) {
        setSandboxSelectedId(id);
      } else {
        setSelectedDeviceId(id);
      }
      return {
        ...prev,
        devices: { ...prev.devices, [id]: dev },
      };
    });
  };

  const handleDeleteDevice = (deviceId: string) => {
    updateCurrentNetwork((prev) => {
      const next = removeDevice(prev, deviceId);
      const remaining = Object.keys(next.devices);
      if (sandboxMode) {
        setSandboxSelectedId(remaining[0] ?? '');
      } else {
        setSelectedDeviceId(remaining[0] ?? '');
      }
      return next;
    });
  };

  const handleClearSandbox = () => {
    setSandboxState({ devices: {}, links: [] });
    setSandboxSelectedId('');
    setActiveSandboxPreset('empty');
    setPduTrace(null);
    setPduStepIdx(0);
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
      <div className="min-h-screen bg-[var(--ng-bg)] text-[var(--ng-text)] flex items-center justify-center p-6">
        No labs found in <code className="mx-1 text-[var(--ng-accent)]">packages/labs/</code>.
      </div>
    );
  }

  const activeLesson = lessonsMap[activeLearnModule] ?? MODULE_LESSONS[1];

  const handleSignOut = () => {
    const guest = signOutSession();
    setAuthSession(guest);
    if (activeLab && activeLab.order > FREE_TRIAL_LAB_LIMIT && labs[0]) {
      setActiveLabId(labs[0].id);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-[var(--ng-bg)] text-[var(--ng-text)] overflow-hidden transition-colors duration-150">
      <SplashOverlay />

      {!focusMode ? (
        <HeaderBar
          curriculumOpen={curriculumOpen}
          onToggleCurriculum={() => setCurriculumOpen((o) => !o)}
          inspectorOpen={inspectorOpen}
          onToggleInspector={() => setInspectorOpen((o) => !o)}
          activeLab={activeLab}
          activeModule={activeLearnModule}
          workspaceSection={workspaceSection}
          onSectionChange={(sec) => {
            if (sec === 'sandbox') {
              setSandboxMode(true);
              setWorkspaceSection('sandbox');
              setInspectorTab('brief');
              setInspectorOpen(true);
              return;
            }
            setSandboxMode(false);
            setWorkspaceSection(sec);
            if (sec === 'learn') {
              setActiveLearnModule(activeLab.module);
            }
          }}
          simMode={simMode}
          onToggleSimMode={() => {
            const next = simMode === 'realtime' ? 'simulation' : 'realtime';
            setSimMode(next);
            if (next === 'simulation') {
              setInspectorTab('packets');
              setInspectorOpen(true);
            } else {
              setPduPlaying(false);
              setLiveLoop(false);
            }
          }}
          sandboxMode={sandboxMode}
          unlockAllReviewMode={settings.unlockAllReviewMode}
          activeFault={activeFault}
          session={authSession}
          trialStatus={trialStatus}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onOpenSignIn={() => openSignInPrompt()}
          onSignOut={handleSignOut}
          onOpenDesktop={() => {
            setSettingsFocus('desktop');
            setSettingsOpen(true);
          }}
          onCheckLab={handleCheckLab}
          onToggleFocusMode={() => setFocusMode(true)}
          onOpenSettings={() => {
            setSettingsFocus('all');
            setSettingsOpen(true);
          }}
        />
      ) : (
        <button
          type="button"
          onClick={() => setFocusMode(false)}
          className="fixed top-3 right-3 z-40 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--ng-surface)] hover:bg-[var(--ng-surface-elevated)] border border-[var(--ng-accent)] text-xs font-medium text-[var(--ng-text)] shadow-xl backdrop-blur-md transition-colors"
        >
          <Minimize2 className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
          <span>Exit Focus Mode</span>
        </button>
      )}

      {/* Slide-Over Curriculum Drawer (Opened from Module/Lab Selector) */}
      <LearningPathSidebar
        open={curriculumOpen && !focusMode}
        onClose={() => setCurriculumOpen(false)}
        labs={labs}
        activeLabId={activeLab.id}
        activeModule={activeLearnModule}
        workspaceSection={workspaceSection}
        sandboxMode={sandboxMode}
        session={authSession}
        completedLabIds={completedLabIds}
        lockMap={lockMap}
        unlockAllReviewMode={settings.unlockAllReviewMode}
        moduleQuestionCounts={moduleQuestionCounts}
        filter={trackFilter}
        onFilterChange={setTrackFilter}
        onSelectLab={handleSelectLab}
        onSelectLearnModule={handleSelectLearnModule}
        onSelectTrackView={() => {
          setSandboxMode(false);
          setWorkspaceSection('track');
        }}
        onToggleSandbox={handleToggleSandbox}
        onOpenSettings={() => {
          setSettingsFocus('all');
          setSettingsOpen(true);
        }}
      />

      {/* Airy 2-Zone Workspace: Primary Stage + Collapsible Inspector Drawer */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {workspaceSection === 'track' && !sandboxMode ? (
          <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
            <NinetyDayTrackPanel
              labs={labs}
              completedLabIds={completedLabIds}
              lockMap={lockMap}
              session={authSession}
              onSelectLab={handleSelectLab}
              onRequireSignIn={(msg) => openSignInPrompt(msg)}
            />
          </main>
        ) : workspaceSection === 'learn' && !sandboxMode ? (
          <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden p-2 sm:p-4">
            <LearnPanel
              lesson={activeLesson}
              solvedQuestionIds={solvedQuestionIds}
              onSolveQuestion={handleSolveQuestion}
              onStartModuleLabs={handleStartModuleLabs}
            />
          </main>
        ) : !sandboxMode && !activeLabUnlocked ? (
          <main className="flex-1 flex items-center justify-center p-6 bg-[var(--ng-bg)] overflow-y-auto">
            <div className="w-full max-w-lg rounded-xl border border-[var(--ng-border)] bg-[var(--ng-surface)] p-6 space-y-5 shadow-2xl">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5 text-[#F59E0B]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[var(--ng-text-muted)]">
                    <span>Lab {String(activeLab.order).padStart(3, '0')}</span>
                    <span>&middot;</span>
                    <span>Module {activeLab.module}</span>
                    <span>&middot;</span>
                    <span>{activeLab.track}</span>
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-[var(--ng-text)]">{activeLab.title}</h2>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[var(--ng-text-muted)]">
                {!activeTrialAllowed ? (
                  <>
                    Guest Trial includes Labs 1–{FREE_TRIAL_LAB_LIMIT}. Sign in with your email to unlock Lab{' '}
                    {String(activeLab.order).padStart(3, '0')}–150 and full AI Voice Mentor coaching.
                  </>
                ) : (
                  <>
                    Sequential progression is active. Complete the previous lab to unlock this topology, or turn on{' '}
                    <strong className="text-[var(--ng-text)]">Unlock All (Review Mode)</strong> in Settings to inspect any lab directly.
                  </>
                )}
              </p>

              {activeLockStatus?.prerequisiteLab && (
                <div className="rounded-lg border border-[var(--ng-border)] bg-[var(--ng-surface-elevated)] px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ng-text-muted)]">
                      Required Prerequisite
                    </div>
                    <div className="text-xs font-medium text-[var(--ng-text)] truncate mt-0.5">
                      Lab {String(activeLockStatus.prerequisiteLab.order).padStart(3, '0')}:{' '}
                      {activeLockStatus.prerequisiteLab.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectLab(activeLockStatus.prerequisiteLab!.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[var(--ng-surface)] hover:border-[var(--ng-accent)] border border-[var(--ng-border)] text-xs font-medium text-[var(--ng-text)] shrink-0 transition-colors"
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white text-xs font-medium transition-colors"
                  >
                    <span>
                      Go to Next Unlocked (Lab {String(nextUnlockedLab.order).padStart(3, '0')})
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                {!activeTrialAllowed ? (
                  <button
                    type="button"
                    onClick={() => openSignInPrompt(`Unlock Lab ${String(activeLab.order).padStart(3, '0')}–150`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--ng-accent)] hover:bg-[var(--ng-accent-hover)] text-white text-xs font-medium transition-colors"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Sign In to Unlock Labs 5–150</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsFocus('all');
                      setSettingsOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--ng-surface-elevated)] hover:border-[var(--ng-accent)] border border-[var(--ng-border)] text-xs font-medium text-[var(--ng-text)] transition-colors"
                  >
                    <Unlock className="w-3.5 h-3.5 text-[var(--ng-accent)]" />
                    <span>Unlock All (Review Mode)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setActiveLearnModule(activeLab.module);
                    setWorkspaceSection('learn');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--ng-surface-elevated)] hover:border-[#10B981] border border-[var(--ng-border)] text-xs text-[var(--ng-text-muted)] hover:text-[var(--ng-text)] transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>Read Module {activeLab.module} Theory</span>
                </button>
              </div>
            </div>
          </main>
        ) : (
          <>
            {/* Primary Stage (~72% unobstructed canvas + live lab progress bar + bottom CLI sheet) */}
            <main className="flex-1 flex flex-col min-w-0 min-h-0 p-3 sm:p-4 gap-2.5 overflow-hidden">
              {sandboxMode && !focusMode && (
                <div className="rounded-lg border border-[var(--ng-border)] bg-[var(--ng-surface)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-[var(--ng-accent-soft)] border border-[var(--ng-accent)] text-[var(--ng-accent)]">
                      SANDBOX
                    </span>
                    <span className="text-[11px] font-medium text-[var(--ng-muted)] hidden md:inline mr-1">
                      Starters:
                    </span>
                    {SANDBOX_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectSandboxPreset(preset.id)}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                          activeSandboxPreset === preset.id
                            ? 'bg-[var(--ng-accent)] border-[var(--ng-accent)] text-white'
                            : 'bg-[var(--ng-elevated)] border-[var(--ng-border)] text-[var(--ng-text)] hover:border-[var(--ng-accent)]'
                        }`}
                      >
                        {preset.shortLabel}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSimMode('simulation');
                        handleStartTrace();
                        setInspectorTab('brief');
                        setInspectorOpen(true);
                      }}
                      className="px-2.5 py-1 rounded text-[11px] font-semibold bg-[#10B981] hover:bg-[#10B981]/90 text-white"
                    >
                      Run Simulation
                    </button>
                    <button
                      type="button"
                      onClick={handleExportSandboxJson}
                      className="px-2 py-1 rounded text-[11px] font-medium border border-[var(--ng-border)] bg-[var(--ng-elevated)] hover:border-[var(--ng-accent)] text-[var(--ng-text)]"
                    >
                      Export JSON
                    </button>
                  </div>
                </div>
              )}

              {!sandboxMode && !focusMode && (
                <div className="rounded-lg border border-[var(--ng-border)] bg-[var(--ng-surface)] px-3.5 py-2 flex items-center justify-between gap-4 shrink-0">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-[var(--ng-accent-soft)] border border-[var(--ng-accent)] text-[var(--ng-accent)] shrink-0">
                      Lab {String(activeLab.order).padStart(3, '0')}
                    </span>
                    <span className="text-xs font-semibold text-[var(--ng-text)] truncate">
                      {activeLab.title}
                    </span>
                    <span className="hidden xl:inline text-[11px] font-mono text-[var(--ng-text-muted)] shrink-0">
                      · Topo {labProgress.placedDevices}/{labProgress.expectedDevices} · Cables{' '}
                      {labProgress.connectedCables}/{labProgress.expectedCables} · Config{' '}
                      {labProgress.verifiedTasks}/{labProgress.totalTasks}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {cliVerifiedNotice && (
                      <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981]">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{cliVerifiedNotice}</span>
                      </span>
                    )}
                    <div className="w-24 sm:w-32 h-1.5 rounded-full bg-[var(--ng-surface-elevated)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          labProgress.percent === 100 ? 'bg-[#10B981]' : 'bg-[var(--ng-accent)]'
                        }`}
                        style={{ width: `${labProgress.percent}%` }}
                      />
                    </div>
                    <span
                      className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border ${
                        labProgress.percent === 100
                          ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
                          : 'bg-[var(--ng-accent-soft)] border-[var(--ng-accent)]/40 text-[var(--ng-accent)]'
                      }`}
                    >
                      {labProgress.percent}% Complete
                    </span>
                    {labProgress.percent === 100 && nextLab && (
                      <button
                        type="button"
                        onClick={() => handleSelectLab(nextLab.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#10B981] hover:bg-[#10B981]/90 text-white transition-colors"
                      >
                        <span>Next Lab</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              <TopologyCanvas
                state={currentNetwork}
                lab={sandboxMode ? undefined : activeLab}
                progress={sandboxMode ? undefined : labProgress}
                selectedDeviceId={currentSelectedDevice}
                selectedPortName={selectedPortName}
                simMode={simMode}
                sandboxMode={sandboxMode}
                pduFrom={pduFrom}
                pduTo={pduTo}
                pduProto={pduProto}
                pduTrace={pduTrace}
                pduStepIdx={pduStepIdx}
                onStartTrace={handleStartTrace}
                onInspectPath={handleInspectPath}
                onSimulateLinkFlap={handleSimulateLinkFlap}
                onResetFault={handleResetLab}
                onBlankCanvas={handleBlankCanvas}
                onOpenPacketsTab={() => {
                  setInspectorTab('packets');
                  setInspectorOpen(true);
                }}
                onSelectDevice={handleSelectDeviceFromTopology}
                onMoveDevice={handleMoveDevice}
                onSetHostname={handleSetHostname}
                onConnectPorts={handleConnectPorts}
                onDisconnectLink={handleDisconnectLink}
                onAddDevice={handleAddDevice}
                onDeleteDevice={handleDeleteDevice}
                onClearSandbox={handleClearSandbox}
              />

              <CliBottomSheet
                state={currentNetwork}
                selectedDeviceId={currentSelectedDevice}
                open={cliSheetOpen}
                poppedOut={cliPoppedOut}
                heightPreset={cliHeightPreset}
                customHeightPx={cliCustomHeightPx}
                draftCommand={draftCommand}
                focusSignal={terminalFocusSignal}
                quickCommands={sandboxMode ? undefined : activeLab?.commandChips?.map((c) => c.command)}
                cliVerifiedNotice={cliVerifiedNotice}
                onToggleOpen={() => setCliSheetOpen((o) => !o)}
                onSetPoppedOut={setCliPoppedOut}
                onSelectPreset={(preset) => {
                  setCliHeightPreset(preset);
                  setCliSheetOpen(true);
                }}
                onChangeCustomHeight={(px) => {
                  setCliHeightPreset(null);
                  setCliCustomHeightPx(px);
                }}
                onConsumeDraftCommand={() => setDraftCommand(null)}
                onSelectDevice={(devId) => {
                  handleSelectDeviceInDrawer(devId);
                  setTerminalFocusSignal((n) => n + 1);
                }}
                onRunCommand={handleRunCommand}
                onApplyPcSettings={handleApplyPcSettings}
                onAppendInfoLines={handleAppendInfoLines}
              />
            </main>

            {/* Collapsible Right Docked Inspector Drawer: Lab Brief | CLI | Packets | Hints */}
            {!focusMode && (
              <InspectorDrawer
                open={inspectorOpen}
                activeTab={inspectorTab}
                onChangeTab={setInspectorTab}
                onClose={() => setInspectorOpen(false)}
                lab={activeLab}
                sandboxMode={sandboxMode}
                activeFault={activeFault}
                lastGrade={lastGrade}
                taskResults={taskResults}
                progress={labProgress}
                session={authSession}
                hasNextLab={Boolean(nextLab)}
                onNextLab={() => {
                  if (nextLab) handleSelectLab(nextLab.id);
                }}
                onFocusChecklistItem={handleFocusChecklistItem}
                activeSandboxPreset={activeSandboxPreset}
                onSelectSandboxPreset={handleSelectSandboxPreset}
                onClearSandbox={handleClearSandbox}
                onSaveSandboxLocal={() => saveSandboxToLocalStorage(sandboxState)}
                onExportSandboxJson={handleExportSandboxJson}
                onImportSandboxJson={handleImportSandboxJson}
                onSyncSandboxProfile={() => {
                  saveSandboxToLocalStorage(sandboxState);
                  void syncProgressWithProfile(authSession, completedLabIds);
                }}
                onRequireSignIn={(msg) => openSignInPrompt(msg)}
                onCheckTask={handleCheckTask}
                onCheckAll={handleCheckLab}
                onOpenLearn={() => {
                  setActiveLearnModule(activeLab.module);
                  setWorkspaceSection('learn');
                }}
                state={currentNetwork}
                selectedDeviceId={currentSelectedDevice}
                selectedPortName={selectedPortName}
                visualTab={visualTab}
                onChangeVisualTab={setVisualTab}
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
                onOpenBottomCli={() => {
                  setCliPoppedOut(false);
                  setCliSheetOpen(true);
                }}
                onPopOutCli={() => setCliPoppedOut(true)}
                onInsertCommand={(cmd) => {
                  setDraftCommand(cmd);
                  setCliPoppedOut(false);
                  setCliSheetOpen(true);
                }}
                simMode={simMode}
                onSimModeChange={(mode) => {
                  setSimMode(mode);
                  if (mode === 'realtime') {
                    setPduPlaying(false);
                    setLiveLoop(false);
                  }
                }}
                pduFrom={pduFrom}
                pduTo={pduTo}
                pduProto={pduProto}
                onChangePduFrom={setPduFrom}
                onChangePduTo={setPduTo}
                onChangePduProto={setPduProto}
                pduTrace={pduTrace}
                pduStepIdx={pduStepIdx}
                pduPlaying={pduPlaying}
                liveLoop={liveLoop}
                onStartTrace={handleStartTrace}
                onTogglePlaying={() => setPduPlaying((p) => !p)}
                onStepForward={() => {
                  if (!pduTrace) return;
                  setPduPlaying(false);
                  setPduStepIdx((i) => Math.min(pduTrace.hops.length - 1, i + 1));
                }}
                onResetTrace={() => {
                  setPduPlaying(false);
                  setPduStepIdx(0);
                }}
                onToggleLiveLoop={() => {
                  const next = !liveLoop;
                  setLiveLoop(next);
                  if (next && !pduTrace) {
                    handleStartTrace();
                  } else if (next && pduTrace && pduTrace.hops.length > 0) {
                    setPduPlaying(true);
                  }
                }}
                onSelectHop={(idx) => {
                  setPduPlaying(false);
                  setPduStepIdx(idx);
                }}
              />
            )}
          </>
        )}
      </div>

      {!focusMode && <FooterBar />}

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
        initialFocus={settingsFocus}
        onClose={() => setSettingsOpen(false)}
        session={authSession}
        trialStatus={trialStatus}
        onOpenSignIn={() => openSignInPrompt()}
        onSyncNow={() => syncProgressWithProfile(authSession, completedLabIds)}
        unlockAllReviewMode={settings.unlockAllReviewMode}
        onToggleReviewMode={(val) =>
          setSettings((prev) => ({ ...prev, unlockAllReviewMode: val }))
        }
        offlinePackMode={settings.offlinePackMode}
        onToggleOfflinePackMode={(val) =>
          setSettings((prev) => ({ ...prev, offlinePackMode: val }))
        }
        sandboxMode={sandboxMode}
        onToggleSandbox={handleToggleSandbox}
        onResetLab={handleResetLab}
        onInjectFault={handleInjectFault}
        onOpenTour={() => setTourOpen(true)}
        completedCount={completedLabIds.length}
        totalLabs={labs.length}
        simMode={simMode}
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

      <SignInModal
        open={signInOpen}
        reason={signInReason}
        session={authSession}
        trialStatus={trialStatus}
        onClose={() => setSignInOpen(false)}
        onContinueWithEmail={(email) => {
          const next = signInWithEmail(email);
          setAuthSession(next);
          setSignInReason(null);
        }}
        onSignOut={handleSignOut}
      />

      <TourModal open={tourOpen} onClose={handleCloseTour} />
    </div>
  );
}

export default App;
