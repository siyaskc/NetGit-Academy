import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_APPLIANCE_CATALOG,
  DEFAULT_BRIDGE_ENDPOINT,
  RANK_TIERS,
  XP_PER_HARD_LAB,
  XP_PER_MILESTONE,
  XP_PER_STANDARD_LAB,
  addAclRuleVisual,
  addOspfNetworkVisual,
  applyPcSettingsViaCli,
  attachApplianceToDevice,
  bindInterfaceAclVisual,
  buildNetworkStateFromLab,
  computeArpTable,
  computeLabProgress,
  computeMacAddressTable,
  computeXpProgress,
  connectCable,
  createDeviceState,
  detachApplianceFromDevice,
  detectNetworkingGotcha,
  disconnectCable,
  executeCliCommand,
  findNextUnlockedLab,
  getCliPrompt,
  getContextualHelp,
  getInterfaceStatus,
  getLabLockState,
  getTabCompletion,
  gradeLab,
  injectRandomFault,
  isModuleUnlocked,
  parseApplianceManifestJson,
  probeLocalBridge,
  removeDevice,
  resolveNonOverlappingPosition,
  setInterfaceAdmin,
  setInterfaceIpConfig,
  simulateReachability,
  tracePduSimulation,
} from '../packages/engine/src';
import { CURRICULUM_MODULES } from '../packages/labs/src/catalog';
import { buildOfflineLabPack, parseOfflineLabPack } from '../packages/labs/src/pack';
import {
  LOCAL_DEV_OTP_CODE,
  RATE_LIMIT_ERROR_MESSAGE,
  canAccessCloudSync,
  canAccessFullVoiceMentor,
  canAccessGuidedLabs,
  canAccessLabWithTrial,
  canAccessNinetyDayTrack,
  canAccessSandbox,
  createGuestSession,
  getShortEmailPrefix,
  getTrialStatus,
  isOtpRateLimitError,
  isValidEmail,
  isValidOtpToken,
  mapSupabaseOtpRequestError,
  requestEmailOtp,
  signInWithEmail,
  signOutSession,
  verifyEmailOtp,
} from '../apps/web/src/auth/trialGate';
import { buildNinetyDayRoadmap, getActiveSprintWeek } from '../apps/web/src/tracks/ninetyDayTrack';
import { buildMentorScript } from '../apps/web/src/voice/voiceMentor';
import {
  buildClientOfflineTutorReply,
  detectTutorLanguage,
} from '../apps/web/src/voice/aiTutor';
import {
  BILINGUAL_SYSTEM_PROMPT,
  buildOfflineTutorReply,
  onRequest as handleChatRequest,
} from '../functions/api/chat';
import {
  DEVICE_CATALOG,
  inferCatalogIdFromDevice,
  listCatalogDevices,
} from '../apps/web/src/devices/deviceCatalog';
import {
  CORE_DEVICE_ASSET_IDS,
  resolveDeviceAssetUrls,
} from '../apps/web/src/devices/assetResolver';
import {
  buildSandboxPreset,
  parseSandboxTopology,
  serializeSandboxTopology,
} from '../apps/web/src/sandbox/sandboxPresets';
import { LabDefinition, NetworkState } from '../packages/engine/src/types';

function loadLabsFromDisk(): LabDefinition[] {
  const dir = path.resolve('packages/labs');
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json') && f !== 'package.json')
    .sort();
  return files.map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8')) as LabDefinition);
}

function runCmds(state: NetworkState, deviceId: string, cmds: string[]): NetworkState {
  let curr = state;
  for (const cmd of cmds) {
    curr = executeCliCommand(curr, deviceId, cmd).state;
  }
  return curr;
}

type SolverOp =
  | { op: 'connect'; from: [string, string]; to: [string, string]; cable?: 'patch' | 'crossover' | 'fiber' | 'console' | 'wireless' }
  | { op: 'adminUp'; dev: string; iface: string; up: boolean }
  | { op: 'pc'; dev: string; ip: string; mask: string; gw?: string }
  | { op: 'ip'; dev: string; iface: string; ip: string; mask: string; up?: boolean }
  | { op: 'hostname'; dev: string; name: string }
  | { op: 'cli'; dev: string; cmds: string[] };

const solvers = JSON.parse(
  fs.readFileSync(path.resolve('tests/generated-solvers.json'), 'utf-8')
) as Record<string, SolverOp[]>;

function applySolver(initial: NetworkState, ops: SolverOp[]): NetworkState {
  let s = initial;
  for (const op of ops) {
    switch (op.op) {
      case 'connect':
        s = connectCable(s, op.from[0], op.from[1], op.to[0], op.to[1], op.cable);
        break;
      case 'adminUp':
        s = setInterfaceAdmin(s, op.dev, op.iface, op.up);
        break;
      case 'pc':
        s = applyPcSettingsViaCli(s, op.dev, {
          ipAddress: op.ip,
          subnetMask: op.mask,
          defaultGateway: op.gw,
        });
        break;
      case 'ip':
        s = setInterfaceIpConfig(s, op.dev, op.iface, op.ip, op.mask);
        if (op.up) s = setInterfaceAdmin(s, op.dev, op.iface, true);
        break;
      case 'hostname':
        s = runCmds(s, op.dev, ['en', 'conf t', `hostname ${op.name}`, 'end']);
        break;
      case 'cli':
        s = runCmds(s, op.dev, op.cmds);
        break;
    }
  }
  return s;
}

const labs = loadLabsFromDisk();
assert.ok(labs.length >= 156, `Expected audited dynamic pack >= 156 labs, found ${labs.length}`);
const uniqueLabIds = new Set(labs.map((l) => l.id));
assert.equal(uniqueLabIds.size, labs.length, 'Every lab ID must be unique');
const uniqueLabTitles = new Set(labs.map((l) => l.title));
assert.equal(uniqueLabTitles.size, labs.length, 'Every lab title must be unique');
const orderedLabs = [...labs].sort((a, b) => a.order - b.order);
orderedLabs.forEach((lab, idx) => {
  assert.equal(lab.order, idx + 1, `Sequential lab order gap at ${lab.id}`);
});

const expectedTotalFromCatalog = CURRICULUM_MODULES.reduce((sum, mod) => sum + mod.labCount, 0);
assert.equal(
  expectedTotalFromCatalog,
  labs.length,
  `Catalog module counts (${expectedTotalFromCatalog}) must dynamically match labs on disk (${labs.length})`
);
for (const mod of CURRICULUM_MODULES) {
  const modLabs = labs.filter((l) => l.module === mod.module);
  assert.equal(
    modLabs.length,
    mod.labCount,
    `Module ${mod.module} expected ${mod.labCount} labs, found ${modLabs.length}`
  );
}

const byId = new Map(labs.map((l) => [l.id, l]));
function findLabBySlug(slug: string): LabDefinition {
  const found = labs.find((l) => l.id === slug || l.id.replace(/^\d+-/, '') === slug);
  assert.ok(found, `Expected lab with slug "${slug}" in dynamic pack`);
  return found;
}

for (const lab of labs) {
  assert.ok(Array.isArray(lab.walkthrough) && lab.walkthrough.length > 0, `Lab ${lab.id} missing walkthrough`);
  assert.ok(Array.isArray(lab.hints) && lab.hints.length > 0, `Lab ${lab.id} missing hints`);

  // Enforce structured LabBriefing schema across all audited dynamic labs
  assert.ok(lab.briefing, `Lab ${lab.id} missing briefing`);
  assert.ok(
    typeof lab.briefing.scenario === 'string' && lab.briefing.scenario.trim().length >= 90,
    `Lab ${lab.id} briefing.scenario too short`
  );
  assert.ok(
    Array.isArray(lab.briefing.objectives) && lab.briefing.objectives.length >= 2,
    `Lab ${lab.id} briefing.objectives must contain at least 2 items`
  );
  assert.ok(
    Array.isArray(lab.briefing.addressingGuide) && lab.briefing.addressingGuide.length >= lab.topology.devices.length,
    `Lab ${lab.id} briefing.addressingGuide must cover topology devices`
  );
  assert.equal(
    lab.briefing.stepTasks.length,
    lab.checks.length,
    `Lab ${lab.id} briefing.stepTasks must map 1-to-1 to checks`
  );
  for (let idx = 0; idx < lab.checks.length; idx++) {
    const task = lab.briefing.stepTasks[idx];
    assert.equal(task.step, idx + 1);
    assert.equal(task.checkId, lab.checks[idx].id);
    assert.ok(task.instruction.trim().length > 10);
  }
  assert.ok(
    Array.isArray(lab.briefing.prerequisites) && lab.briefing.prerequisites.length >= 1,
    `Lab ${lab.id} missing prerequisites`
  );
  assert.equal(
    lab.briefing.learnModuleLink?.module,
    lab.module,
    `Lab ${lab.id} briefing.learnModuleLink module mismatch`
  );

  const initial = buildNetworkStateFromLab(lab);
  if (lab.module === 18 && lab.faults && lab.faults.length > 0) {
    const baseReport = gradeLab(initial, lab.checks);
    assert.equal(baseReport.passed, true, `Baseline of fault drill ${lab.id} should pass: ${JSON.stringify(baseReport.results)}`);
    for (const f of lab.faults) {
      const broken = injectRandomFault({ ...lab, faults: [f] }).state;
      assert.equal(
        gradeLab(broken, lab.checks).passed,
        false,
        `Fault ${f.id} in ${lab.id} failed to break baseline`
      );
    }
  } else {
    const ops = solvers[lab.id];
    assert.ok(ops && ops.length > 0, `Missing solver actions for ${lab.id}`);
    const initReport = gradeLab(initial, lab.checks);
    assert.equal(initReport.passed, false, `${lab.id} unexpectedly passed initially`);
    const solved = applySolver(initial, ops);
    const solvedReport = gradeLab(solved, lab.checks);
    assert.equal(
      solvedReport.passed,
      true,
      `${lab.id} failed after solver: ${JSON.stringify(solvedReport.results)}`
    );
  }
}

// Verify cabling fixes: prevent duplicate cables, reject media mismatch, release ports cleanly
{
  let s: NetworkState = {
    devices: {
      PC1: createDeviceState('PC1', 'PC1', 'pc', 100, 100),
      SW1: createDeviceState('SW1', 'SW1', 'l2switch', 300, 100),
      LAP1: createDeviceState('LAP1', 'LAP1', 'laptop', 500, 100),
    },
    links: [],
  };
  s = connectCable(s, 'PC1', 'Eth0', 'SW1', 'Fa0/1', 'patch');
  assert.equal(s.links.length, 1);
  // Connecting exact same endpoints again must NOT create duplicate
  s = connectCable(s, 'SW1', 'Fa0/1', 'PC1', 'Eth0', 'patch');
  assert.equal(s.links.length, 1, 'Duplicate port link should be prevented');
  // Console <-> Ethernet media mismatch rejected cleanly
  s = connectCable(s, 'PC1', 'RS232', 'SW1', 'Fa0/2', 'patch');
  assert.equal(s.links.length, 1, 'Console <-> Ethernet mismatch must be rejected');
  // Wireless <-> Ethernet mismatch rejected cleanly
  s = connectCable(s, 'LAP1', 'Wlan0', 'SW1', 'Fa0/2', 'patch');
  assert.equal(s.links.length, 1, 'Wireless <-> Wired mismatch must be rejected');
  // Unplug sets statusText -> notconnect
  s = disconnectCable(s, s.links[0].id);
  assert.equal(s.links.length, 0);
  assert.equal(getInterfaceStatus(s, 'SW1', 'Fa0/1').statusText, 'notconnect');
  // Removing PC1 when connected also cleans up link & releases SW1:Fa0/1 -> notconnect
  s = connectCable(s, 'PC1', 'Eth0', 'SW1', 'Fa0/1', 'patch');
  s = removeDevice(s, 'PC1');
  assert.equal(s.devices['PC1'], undefined);
  assert.equal(s.links.length, 0, 'removeDevice must unlink all attached cables');
  assert.equal(getInterfaceStatus(s, 'SW1', 'Fa0/1').statusText, 'notconnect');

  // Verify Hub hardware + Ethernet / Trunk / Serial cable types & live progress checkpoints
  s.devices['HUB1'] = createDeviceState('HUB1', 'HUB1', 'hub', 150, 220);
  s.devices['R1'] = createDeviceState('R1', 'R1', 'router', 350, 220);
  s = connectCable(s, 'HUB1', 'Eth0', 'SW1', 'Fa0/2', 'ethernet');
  s = connectCable(s, 'R1', 'Gi0/0', 'SW1', 'Fa0/24', 'trunk');
  assert.equal(s.links.length, 2);
  assert.equal(s.links[0].cableType, 'ethernet');
  assert.equal(s.links[1].cableType, 'trunk');
}

// Verify 27-device Hardware Catalog, vendor inference, and local/GitHub asset fallback resolver
{
  assert.equal(DEVICE_CATALOG.length, 27, 'Expected all 27 catalog devices registered');
  assert.equal(listCatalogDevices({ includeLegacy: false }).length, 26, 'Legacy hub hidden by default');
  assert.equal(listCatalogDevices({ includeLegacy: true }).length, 27);
  assert.equal(listCatalogDevices({ query: 'kali' })[0]?.id, 'kali-auditor');
  assert.equal(listCatalogDevices({ category: 'Firewalls & SOC' }).length, 6);

  assert.equal(
    inferCatalogIdFromDevice({ id: 'SIEM1', name: 'SIEM-01', type: 'server' }),
    'siem-node'
  );
  assert.equal(
    inferCatalogIdFromDevice({ id: 'KALI1', name: 'KALI-1', type: 'pc' }),
    'kali-auditor'
  );
  assert.equal(
    inferCatalogIdFromDevice({ id: 'FW1', name: 'FW-EDGE', type: 'firewall' }),
    'firewall-fortigate'
  );

  const localUrls = resolveDeviceAssetUrls('kali-auditor');
  assert.deepEqual(localUrls, [
    '/assets/devices/kali-auditor.webp',
    './assets/devices/kali-auditor.webp',
  ]);
  for (const coreId of CORE_DEVICE_ASSET_IDS) {
    const resolved = resolveDeviceAssetUrls(coreId);
    assert.equal(resolved[0], `/assets/devices/${coreId}.webp`);
  }
  for (const catItem of DEVICE_CATALOG) {
    const resolved = resolveDeviceAssetUrls(catItem.id);
    assert.equal(resolved[0], `/assets/devices/${catItem.id}.webp`);
    assert.equal(
      resolved.some((u) => u.startsWith('http://') || u.startsWith('https://')),
      false,
      `External hotlink forbidden for ${catItem.id}`
    );
  }
}

// Verify TryHackMe-style live lab progress percentage (0% -> 100%), phase breakdown, and Ethernet/Patch compatibility
{
  const firstLab = labs[0];
  const blankProgress = computeLabProgress(firstLab, { devices: {}, links: [] }, {});
  assert.equal(blankProgress.percent, 0);
  assert.equal(blankProgress.phases.length, 3);
  assert.ok(blankProgress.remainingItems.length >= 3, 'Blank canvas lists remaining Topology, Cabling, and Config items');

  const initState = buildNetworkStateFromLab(firstLab);
  const initProgress = computeLabProgress(firstLab, initState, {});
  assert.equal(initProgress.verifiedTasks, 0);
  assert.equal(initProgress.percent, 0, 'Every build lab starts cleanly at 0% completion');

  // Verify ALL non-fault labs start cleanly at 0% on baseline
  for (const lab of labs) {
    if (!lab.faults || lab.faults.length === 0) {
      const p = computeLabProgress(lab, buildNetworkStateFromLab(lab), {});
      assert.equal(p.percent, 0, `Lab ${lab.id} should start at 0%, got ${p.percent}%`);
    }
  }

  // Verify Ethernet (RJ-45) cable satisfies 'patch' link_exists assertion cleanly
  const patchCheckLab = findLabBySlug('console-vs-patch-cables');
  let cs = buildNetworkStateFromLab(patchCheckLab);
  cs = connectCable(cs, 'PC1', 'RS232', 'R1', 'Con0', 'console');
  cs = connectCable(cs, 'PC1', 'Eth0', 'R1', 'Gi0/0', 'ethernet');
  cs = setInterfaceAdmin(cs, 'R1', 'Gi0/0', true);
  assert.equal(gradeLab(cs, patchCheckLab.checks).passed, true, 'Ethernet RJ-45 must satisfy patch link_exists');

  const solvedState = applySolver(initState, solvers[firstLab.id]);
  const fullProgress = computeLabProgress(firstLab, solvedState, {});
  assert.equal(fullProgress.verifiedTasks, firstLab.checks.length);
  assert.equal(fullProgress.percent, 100);
  assert.equal(fullProgress.remainingItems.length, 0);
  for (const check of firstLab.checks) {
    assert.equal(fullProgress.taskStatus[check.id], 'verified');
  }
}

// Verify Live Simulation trace: MAC, IP, TTL, VLAN & exact Drop Categories
{
  const gwLab = findLabBySlug('default-gateway-routing');
  let s = buildNetworkStateFromLab(gwLab);
  s = applySolver(s, solvers[gwLab.id]);
  const trace = tracePduSimulation(s, 'PC1', 'PC2');
  assert.equal(trace.success, true, `PDU trace expected success: ${trace.failureReason ?? ''}`);
  assert.ok(trace.hops.length >= 2);
  assert.ok(trace.hops[0].srcMac.startsWith('0050.'), 'Expected virtual MAC in PDU trace');
  assert.equal(trace.hops[0].ttl, 64, 'Expected initial TTL 64 on first hop');

  // Verify ACL deny drop category
  const aclLab = findLabBySlug('standard-acl-filtering');
  let as = buildNetworkStateFromLab(aclLab);
  as = addAclRuleVisual(as, 'R1', '10', 'standard', {
    action: 'deny',
    protocol: 'ip',
    source: '192.168.10.20',
    wildcard: '0.0.0.0',
  });
  as = addAclRuleVisual(as, 'R1', '10', 'standard', {
    action: 'permit',
    protocol: 'ip',
    source: 'any',
  });
  as = bindInterfaceAclVisual(as, 'R1', 'Gi0/1', 'out', '10');
  const aclTrace = tracePduSimulation(as, 'PC2', 'SRV1');
  assert.equal(aclTrace.success, false);
  assert.ok(
    aclTrace.hops.some((h) => h.status === 'drop' && h.dropCategory === 'ACL deny'),
    'Expected ACL deny dropCategory on blocked PDU'
  );

  // Verify OSPF visual mutator still works cleanly
  const ospfLab = findLabBySlug('ospf-route-verification');
  let os = buildNetworkStateFromLab(ospfLab);
  os = addOspfNetworkVisual(os, 'R3', 1, '10.0.23.0', '0.0.0.3', 0);
  os = addOspfNetworkVisual(os, 'R3', 1, '172.16.30.0', '0.0.0.255', 0);
  assert.equal(gradeLab(os, ospfLab.checks).passed, true);
}

// Verify progressive locking (sequential unlock + Review Mode) & Offline Lab Pack serialization
{
  const lockInitial = getLabLockState(labs, [], false);
  assert.equal(lockInitial[labs[0].id].unlocked, true, 'Lab 001 must always start unlocked');
  assert.equal(lockInitial[labs[1].id].unlocked, false, 'Lab 002 must lock until Lab 001 passes');
  assert.equal(lockInitial[labs[1].id].prerequisiteLab?.id, labs[0].id);
  assert.equal(isModuleUnlocked(labs, 1, lockInitial), true);
  assert.equal(isModuleUnlocked(labs, 2, lockInitial), false);
  assert.equal(findNextUnlockedLab(labs, [], lockInitial)?.id, labs[0].id);

  // Completing Lab 1 unlocks Lab 2 but leaves Lab 3 locked
  const lockAfterFirst = getLabLockState(labs, [labs[0].id], false);
  assert.equal(lockAfterFirst[labs[1].id].unlocked, true);
  assert.equal(lockAfterFirst[labs[2].id].unlocked, false);
  assert.equal(findNextUnlockedLab(labs, [labs[0].id], lockAfterFirst)?.id, labs[1].id);

  // Completing all labs of Module 1 unlocks Module 2
  const mod1Ids = labs.filter((l) => l.module === 1).map((l) => l.id);
  const lockAfterMod1 = getLabLockState(labs, mod1Ids, false);
  assert.equal(isModuleUnlocked(labs, 2, lockAfterMod1), true);
  assert.equal(isModuleUnlocked(labs, 3, lockAfterMod1), false);

  // Review Mode unlocks every lab and every module immediately
  const lockReview = getLabLockState(labs, [], true);
  assert.equal(lockReview[labs[labs.length - 1].id].unlocked, true);
  assert.equal(isModuleUnlocked(labs, 18, lockReview), true);

  // Offline Lab Pack build + roundtrip parse + bad JSON rejection
  const pack = buildOfflineLabPack(labs, 'test-sha256');
  assert.equal(pack.format, 'netgit-academy-offline-pack');
  assert.equal(pack.moduleCount, CURRICULUM_MODULES.length);
  assert.equal(pack.labCount, labs.length);
  const roundtrip = parseOfflineLabPack(JSON.stringify(pack));
  assert.equal(roundtrip.ok, true);
  if (roundtrip.ok) {
    assert.equal(roundtrip.pack.labCount, labs.length);
    assert.equal(roundtrip.pack.sha256, 'test-sha256');
  }
  const bad = parseOfflineLabPack('{"format":"wrong","labs":[]}');
  assert.equal(bad.ok, false);
}

// Verify Open Sandbox vs Email-OTP Gated Guided Labs & 90-Day Track, XP Ranks, Gotcha Detection, and Voice Mentor
{
  const guest = createGuestSession();
  assert.equal(guest.signedIn, false);
  assert.equal(canAccessSandbox(), true, 'Sandbox must remain open without sign-in');
  assert.equal(canAccessGuidedLabs(guest), false, 'Guided Labs require email OTP sign-in');
  assert.equal(canAccessNinetyDayTrack(guest), false, '90-Day Track requires email OTP sign-in');
  assert.equal(canAccessLabWithTrial(labs[0], guest).allowed, false, 'Lab 001 gated for unsigned guest');
  assert.equal(canAccessLabWithTrial(labs[0], guest).reason, 'auth_required');
  assert.equal(canAccessFullVoiceMentor(guest), false);
  assert.equal(canAccessCloudSync(guest), false);

  const guestStatus = getTrialStatus(labs, [], guest);
  assert.equal(guestStatus.label, 'Sign In (OTP)');
  assert.equal(guestStatus.remainingFreeLabs, 0);

  // Email + 6-digit OTP validation & local session sync unlock
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isValidEmail('learner@netgit.dev'), true);
  assert.equal(getShortEmailPrefix('learner@netgit.dev'), 'learner');
  assert.equal(isValidOtpToken('12345'), false);
  assert.equal(isValidOtpToken(LOCAL_DEV_OTP_CODE), true);

  const signedIn = signInWithEmail('Learner@NetGit.dev');
  assert.equal(signedIn.signedIn, true);
  assert.equal(signedIn.email, 'learner@netgit.dev');
  assert.equal(signedIn.displayName, 'learner');
  assert.equal(getTrialStatus(labs, [], signedIn).label, 'learner');
  assert.equal(canAccessGuidedLabs(signedIn), true);
  assert.equal(canAccessNinetyDayTrack(signedIn), true);
  assert.equal(canAccessLabWithTrial(labs[0], signedIn).allowed, true);
  assert.equal(canAccessLabWithTrial(labs[labs.length - 1], signedIn).allowed, true);
  assert.equal(canAccessFullVoiceMentor(signedIn), true);
  assert.equal(canAccessCloudSync(signedIn), true);

  const signedOut = signOutSession();
  assert.equal(signedOut.signedIn, false);
  assert.equal(canAccessLabWithTrial(labs[0], signedOut).allowed, false);
  assert.equal(canAccessSandbox(), true);

  // Verify 90-Day Track maps all dynamic labs uniquely across 12 weekly sprints
  const roadmap = buildNinetyDayRoadmap(labs);
  assert.equal(roadmap.length, 12, '90-Day track must contain 12 weekly sprints');
  const seenOrders = new Set<number>();
  for (const week of roadmap) {
    assert.ok(week.labs.length >= 12, `Sprint week ${week.week} too small (${week.labs.length})`);
    for (const lab of week.labs) {
      assert.equal(seenOrders.has(lab.order), false, `Duplicate lab ${lab.order} in roadmap`);
      seenOrders.add(lab.order);
    }
  }
  assert.equal(seenOrders.size, labs.length, 'Roadmap must map all dynamic labs uniquely');
  assert.equal(getActiveSprintWeek(roadmap, []), 1);

  // Verify XP & Rank progression across tiers
  assert.equal(RANK_TIERS.length, 5);
  const xpZero = computeXpProgress(labs, [], 0);
  assert.equal(xpZero.level, 1);
  assert.equal(xpZero.rank, 'Packet Rookie');

  const twoStandard = labs.filter((l) => l.track === 'ZERO').slice(0, 2).map((l) => l.id);
  const xpRank2 = computeXpProgress(labs, twoStandard, 0);
  assert.equal(xpRank2.totalXp, 2 * XP_PER_STANDARD_LAB);
  assert.equal(xpRank2.level, 2);
  assert.equal(xpRank2.rank, 'Frame Wrangler');

  const mixedSix = labs.slice(0, 6).map((l) => l.id);
  const xpWithMilestones = computeXpProgress(labs, mixedSix, 4);
  assert.ok(xpWithMilestones.totalXp >= 6 * XP_PER_STANDARD_LAB + 4 * XP_PER_MILESTONE);
  assert.equal(xpWithMilestones.level, 3);
  assert.equal(xpWithMilestones.rank, 'Route Surgeon');

  const secLabs = labs.filter((l) => l.track === 'SECURITY').slice(0, 22).map((l) => l.id);
  const xpMax = computeXpProgress(labs, secLabs, 0);
  assert.equal(xpMax.totalXp, 22 * XP_PER_HARD_LAB);
  assert.equal(xpMax.level, 5);
  assert.equal(xpMax.rank, 'NetGit Pro');

  // Verify Gotcha detections across classic networking mistakes
  // 1) Cable mismatch (console vs ethernet)
  const cableBase: NetworkState = {
    devices: {
      PC1: createDeviceState('PC1', 'PC1', 'pc', 100, 100),
      SW1: createDeviceState('SW1', 'SW1', 'l2switch', 300, 100),
    },
    links: [],
  };
  const cableSame = connectCable(cableBase, 'PC1', 'RS232', 'SW1', 'Fa0/1', 'patch');
  const gotchaCable = detectNetworkingGotcha(cableBase, cableSame, { action: 'cable' });
  assert.equal(gotchaCable?.category, 'cable-mismatch');

  // 2) Shadowed ACL rule
  let aclState: NetworkState = {
    devices: {
      R1: createDeviceState('R1', 'R1', 'router', 150, 150),
    },
    links: [],
  };
  aclState = addAclRuleVisual(aclState, 'R1', '100', 'extended', {
    action: 'deny',
    protocol: 'ip',
    source: 'any',
    wildcard: '255.255.255.255',
    destination: 'any',
    destinationWildcard: '255.255.255.255',
  });
  aclState = addAclRuleVisual(aclState, 'R1', '100', 'extended', {
    action: 'permit',
    protocol: 'ip',
    source: '10.0.0.0',
    wildcard: '0.0.0.255',
    destination: 'any',
    destinationWildcard: '255.255.255.255',
  });
  const gotchaAcl = detectNetworkingGotcha(aclState, aclState, { deviceId: 'R1', action: 'config' });
  assert.equal(gotchaAcl?.category, 'shadowed-acl');

  // 3) Off-subnet default gateway
  let gwState: NetworkState = {
    devices: {
      PC1: createDeviceState('PC1', 'PC1', 'pc', 100, 100),
    },
    links: [],
  };
  gwState = applyPcSettingsViaCli(gwState, 'PC1', {
    ipAddress: '192.168.10.10',
    subnetMask: '255.255.255.0',
    defaultGateway: '192.168.20.1',
  });
  const gotchaGw = detectNetworkingGotcha(gwState, gwState, { deviceId: 'PC1', action: 'config' });
  assert.equal(gotchaGw?.category, 'wrong-gateway');

  // 4) Peer subnet mismatch
  let subState: NetworkState = {
    devices: {
      R1: createDeviceState('R1', 'R1', 'router', 100, 100),
      R2: createDeviceState('R2', 'R2', 'router', 300, 100),
    },
    links: [],
  };
  subState = connectCable(subState, 'R1', 'Gi0/0', 'R2', 'Gi0/0', 'patch');
  subState = setInterfaceIpConfig(subState, 'R1', 'Gi0/0', '10.0.0.1', '255.255.255.252');
  subState = setInterfaceIpConfig(subState, 'R2', 'Gi0/0', '10.0.1.2', '255.255.255.252');
  const gotchaSubnet = detectNetworkingGotcha(subState, subState, { action: 'config' });
  assert.equal(gotchaSubnet?.category, 'subnet-mismatch');

  // 5) Missing VLAN in switchport access
  let vlanErrState: NetworkState = {
    devices: {
      SW1: createDeviceState('SW1', 'SW1', 'l2switch', 200, 100),
    },
    links: [],
  };
  vlanErrState.devices.SW1.interfaces['Fa0/1'].switchportMode = 'access';
  vlanErrState.devices.SW1.interfaces['Fa0/1'].accessVlan = 99;
  const gotchaVlan = detectNetworkingGotcha(vlanErrState, vlanErrState, { deviceId: 'SW1', action: 'config' });
  assert.equal(gotchaVlan?.category, 'vlan-mismatch');

  // 6) Admin down port blocking ping
  let downState: NetworkState = {
    devices: {
      PC1: createDeviceState('PC1', 'PC1', 'pc', 100, 100),
      R1: createDeviceState('R1', 'R1', 'router', 300, 100),
    },
    links: [],
  };
  downState = connectCable(downState, 'PC1', 'Eth0', 'R1', 'Gi0/0', 'patch');
  downState = applyPcSettingsViaCli(downState, 'PC1', {
    ipAddress: '192.168.1.10',
    subnetMask: '255.255.255.0',
    defaultGateway: '192.168.1.1',
  });
  downState = setInterfaceIpConfig(downState, 'R1', 'Gi0/0', '192.168.1.1', '255.255.255.0');
  const pingBlocked = executeCliCommand(downState, 'PC1', 'ping 192.168.1.1');
  const gotchaDown = detectNetworkingGotcha(downState, pingBlocked.state, {
    deviceId: 'PC1',
    command: 'ping 192.168.1.1',
    action: 'cli',
  });
  assert.equal(gotchaDown?.category, 'admin-down');

  // Verify Voice Mentor generates 3 coaching segments per lab cleanly
  for (const lab of labs) {
    const script = buildMentorScript(lab, lab.faults?.[0] ?? null);
    assert.equal(script.segments.length, 3);
    assert.equal(script.segments[0].key, 'scenario');
    assert.equal(script.segments[0].requiresFullAccess, false);
    assert.equal(script.segments[1].key, 'mistake');
    assert.equal(script.segments[1].requiresFullAccess, true);
    assert.equal(script.segments[2].key, 'verify');
    assert.equal(script.segments[2].requiresFullAccess, true);
  }

  // Verify Custom Sandbox Presets, Reachability, Policy Blocking & JSON Save/Import Roundtrip
  const emptyPreset = buildSandboxPreset('empty');
  assert.equal(Object.keys(emptyPreset.devices).length, 0);
  assert.equal(emptyPreset.links.length, 0);

  const edgePreset = buildSandboxPreset('branch-fortigate');
  assert.equal(Object.keys(edgePreset.devices).length, 4);
  const edgeTrace = tracePduSimulation(edgePreset, 'PC1', 'ISP1');
  assert.equal(edgeTrace.success, true, `FortiGate Edge reachability failed: ${edgeTrace.failureReason ?? ''}`);

  const vlanPreset = buildSandboxPreset('vlan-core-switch');
  const vlanTrace = tracePduSimulation(vlanPreset, 'PC1', 'SRV1');
  assert.equal(vlanTrace.success, true, `VLAN + Core Switch routing failed: ${vlanTrace.failureReason ?? ''}`);

  const socPreset = buildSandboxPreset('soc-siem-lab');
  assert.equal(tracePduSimulation(socPreset, 'KALI1', 'SIEM1').success, true, 'Kali -> SIEM telemetry allowed');
  const blockedSoc = tracePduSimulation(socPreset, 'KALI1', 'DC1');
  assert.equal(blockedSoc.success, false, 'NGFW policy must block Kali -> DC-01');
  assert.ok(blockedSoc.hops.some((h) => h.dropCategory === 'ACL deny'));

  const exportedSandbox = serializeSandboxTopology(socPreset, 'Test SOC Topo');
  const importedSandbox = parseSandboxTopology(exportedSandbox);
  assert.equal(importedSandbox.ok, true);
  if (importedSandbox.ok) {
    assert.equal(importedSandbox.name, 'Test SOC Topo');
    assert.equal(Object.keys(importedSandbox.state.devices).length, 5);
  }
  assert.equal(parseSandboxTopology('{"bad":true}').ok, false);

  // Verify Bilingual AI Tutor (English + Malayalam) prompt, offline rules, and /api/chat handler
  assert.ok(BILINGUAL_SYSTEM_PROMPT.includes('Malayalam'));
  assert.ok(BILINGUAL_SYSTEM_PROMPT.includes('English'));
  assert.equal(detectTutorLanguage('VLAN എന്താണ്?', 'auto'), 'ml');
  assert.equal(detectTutorLanguage('Why is Gi0/0 down?', 'auto'), 'en');
  assert.equal(detectTutorLanguage('Explain OSPF', 'ml'), 'ml');

  const mlOffline = buildOfflineTutorReply({
    message: 'VLAN ട്രങ്ക് എങ്ങനെ ചെക്ക് ചെയ്യാം?',
    labTitle: 'VLANs & 802.1Q Trunks',
  });
  assert.equal(mlOffline.language, 'ml');
  assert.ok(/[\u0D00-\u0D7F]/.test(mlOffline.reply), 'Malayalam reply must contain Malayalam script');
  assert.ok(mlOffline.reply.includes('`show vlan brief`'), 'Malayalam reply must keep CLI command accurate');

  const enOffline = buildOfflineTutorReply({
    message: 'Interface is shutdown, what command brings it up?',
    labTitle: 'First Interface Bring-Up',
  });
  assert.equal(enOffline.language, 'en');
  assert.ok(enOffline.reply.includes('`no shutdown`'));

  const clientMl = buildClientOfflineTutorReply(
    'ഈ ലാബ് മലയാളത്തിൽ വിശദീകരിക്കാമോ?',
    labs[0],
    null,
    'auto'
  );
  assert.equal(clientMl.language, 'ml');
  assert.ok(/[\u0D00-\u0D7F]/.test(clientMl.reply));

  // Verify Terminal-First FortiGate & Linux commands, Tab autocomplete, and ? contextual help
  const fwSandbox = buildSandboxPreset('branch-fortigate');
  const fwHelp = getContextualHelp(fwSandbox.devices['FW1'], '');
  assert.ok(fwHelp.some((line) => line.includes('diagnose sys status')));
  const fwTab = getTabCompletion(fwSandbox.devices['FW1'], 'diagn');
  assert.equal(fwTab.completed.trim(), 'diagnose sys status');
  const fwDiag = executeCliCommand(fwSandbox, 'FW1', 'diagnose sys status');
  assert.ok(
    fwDiag.state.devices['FW1'].terminalLines.some((l) => l.text.includes('Virtual Firewall')),
    'Firewall must execute diagnose sys status cleanly'
  );
  const fwPing = executeCliCommand(fwSandbox, 'FW1', 'execute ping 203.0.113.1');
  assert.ok(
    fwPing.state.devices['FW1'].terminalLines.some((l) => l.text.includes('Success rate')),
    'Firewall execute ping alias must output ICMP reachability'
  );

  const pcHost = fwSandbox.devices['PC1'];
  assert.ok(getContextualHelp(pcHost, '').some((line) => line.includes('ip addr')));
  const pcIpAddr = executeCliCommand(fwSandbox, 'PC1', 'ip addr');
  assert.ok(
    pcIpAddr.state.devices['PC1'].terminalLines.some((l) => l.text.includes('Host Configuration'))
  );
  const pcRoute = executeCliCommand(fwSandbox, 'PC1', 'route -n');
  assert.ok(
    pcRoute.state.devices['PC1'].terminalLines.some((l) => l.text.includes('Gateway of last resort') || l.text.includes('Codes:'))
  );
}

async function runAsyncEndpointTests() {
  const optRes = await handleChatRequest({
    request: new Request('https://netgit-academy.pages.dev/api/chat', { method: 'OPTIONS' }),
  });
  assert.equal(optRes.status, 204);

  const emptyRes = await handleChatRequest({
    request: new Request('https://netgit-academy.pages.dev/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '   ' }),
    }),
  });
  assert.equal(emptyRes.status, 400);

  const mlRes = await handleChatRequest({
    request: new Request('https://netgit-academy.pages.dev/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'OSPF neighbor FULL ആകുന്നില്ല, എന്തുകൊണ്ട്?',
        labTitle: 'Single-Area OSPF',
      }),
    }),
  });
  assert.equal(mlRes.status, 200);
  const mlJson = (await mlRes.json()) as { reply: string; language: string; mode: string };
  assert.equal(mlJson.language, 'ml');
  assert.equal(mlJson.mode, 'offline-fallback');
  assert.ok(mlJson.reply.includes('`show ip route`'));

  const enRes = await handleChatRequest({
    request: new Request('https://netgit-academy.pages.dev/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Why does ping fail on ACL lab?',
        language: 'en',
        labTitle: 'Standard ACL Filtering',
      }),
    }),
  });
  assert.equal(enRes.status, 200);
  const enJson = (await enRes.json()) as { reply: string; language: string };
  assert.equal(enJson.language, 'en');
  assert.ok(enJson.reply.includes('`show access-lists`'));

  // Verify 2-step 6-digit Email OTP flow (local-dev fallback when Supabase env is unset)
  const reqRes = await requestEmailOtp('student@netgit.dev');
  assert.equal(reqRes.ok, true);
  assert.equal(reqRes.mode, 'local-dev');

  const badOtp = await verifyEmailOtp('student@netgit.dev', '000000');
  assert.equal(badOtp.ok, false);
  if (!badOtp.ok) {
    assert.equal(badOtp.error.includes('123456'), false, 'Error message must not leak dev OTP code');
    assert.equal(
      badOtp.error.toLowerCase().includes('local-dev'),
      false,
      'Error message must not leak local-dev implementation copy'
    );
  }

  const goodOtp = await verifyEmailOtp('student@netgit.dev', LOCAL_DEV_OTP_CODE);
  assert.equal(goodOtp.ok, true);
  assert.equal(goodOtp.session?.signedIn, true);
  assert.equal(goodOtp.session?.email, 'student@netgit.dev');
  assert.equal(canAccessGuidedLabs(goodOtp.session!), true);
  assert.equal(canAccessNinetyDayTrack(goodOtp.session!), true);

  // Verify Supabase 429 / over_email_send_rate_limit graceful mapping without raw leaks
  const rateLimitCases = [
    { status: 429, code: 'over_email_send_rate_limit', message: 'email rate limit exceeded' },
    { status: 429, message: 'Too many requests' },
    { code: 'over_email_send_rate_limit', message: 'For security purposes, you can only request this after 58 seconds.' },
    { message: 'Email rate limit exceeded for project' },
  ];
  for (const rlCase of rateLimitCases) {
    assert.equal(isOtpRateLimitError(rlCase), true);
    const mapped = mapSupabaseOtpRequestError(rlCase);
    assert.equal(mapped.rateLimited, true);
    assert.equal(mapped.message, RATE_LIMIT_ERROR_MESSAGE);
    assert.equal(mapped.message.includes('over_email_send_rate_limit'), false);
    assert.equal(mapped.message.includes('123456'), false);

    const reqRateLimited = await requestEmailOtp('student@netgit.dev', {
      auth: { signInWithOtp: async () => ({ error: rlCase }) },
    });
    assert.equal(reqRateLimited.ok, false);
    if (!reqRateLimited.ok) {
      assert.equal(reqRateLimited.rateLimited, true);
      assert.equal(reqRateLimited.error, RATE_LIMIT_ERROR_MESSAGE);
    }
  }

  const reqThrown429 = await requestEmailOtp('student@netgit.dev', {
    auth: {
      signInWithOtp: async () => {
        throw new Error('HTTP 429: Email rate limit exceeded');
      },
    },
  });
  assert.equal(reqThrown429.ok, false);
  if (!reqThrown429.ok) {
    assert.equal(reqThrown429.rateLimited, true);
    assert.equal(reqThrown429.error, RATE_LIMIT_ERROR_MESSAGE);
  }

  // Verify live stateful FortiGate CLI (`config system interface`, `config firewall policy`, policy allow/deny, MAC/ARP, overlap prevention)
  {
    let liveNet: NetworkState = {
      devices: {
        PC1: createDeviceState('PC1', 'PC1', 'pc', 140, 185),
        SW1: createDeviceState('SW1', 'SW1', 'l2switch', 320, 185),
        FW1: createDeviceState('FW1', 'FW1', 'firewall', 520, 185),
        ISP1: createDeviceState('ISP1', 'ISP1', 'router', 720, 185),
      },
      links: [],
    };
    liveNet = connectCable(liveNet, 'PC1', 'Eth0', 'SW1', 'Fa0/1', 'ethernet');
    liveNet = connectCable(liveNet, 'SW1', 'Fa0/24', 'FW1', 'Gi0/0', 'ethernet');
    liveNet = connectCable(liveNet, 'FW1', 'Gi0/1', 'ISP1', 'Gi0/0', 'ethernet');

    // Configure PC1 & ISP1 via live CLI
    liveNet = runCmds(liveNet, 'PC1', ['ip 192.168.10.10 255.255.255.0 192.168.10.1']);
    liveNet = runCmds(liveNet, 'ISP1', [
      'en',
      'conf t',
      'interface Gi0/0',
      'ip address 203.0.113.2 255.255.255.252',
      'no shutdown',
      'end',
      'conf t',
      'ip route 192.168.10.0 255.255.255.0 203.0.113.1',
      'end',
    ]);

    // Firewall opens directly in privileged FortiOS prompt (`FW1#`) and runs `config system interface`
    assert.equal(getCliPrompt(liveNet.devices['FW1']), 'FW1#');
    liveNet = runCmds(liveNet, 'FW1', [
      'config system interface',
      'edit port1',
      'set alias lan',
      'set ip 192.168.10.1 255.255.255.0',
      'set status up',
      'set allowaccess ping ssh',
      'next',
      'edit port2',
      'set alias wan',
      'set ip 203.0.113.1/30',
      'set status up',
      'next',
      'end',
    ]);
    assert.equal(liveNet.devices['FW1'].interfaces['Gi0/0'].zone, 'lan');
    assert.equal(liveNet.devices['FW1'].interfaces['Gi0/1'].ipAddress, '203.0.113.1');
    assert.equal(liveNet.devices['FW1'].interfaces['Gi0/1'].subnetMask, '255.255.255.252');

    // Check live MAC & ARP tables driven by live links
    assert.ok(computeMacAddressTable(liveNet, 'SW1').some((m) => m.port === 'Fa0/1'));
    assert.ok(computeArpTable(liveNet, 'PC1').some((a) => a.ip === '192.168.10.1'));
    const macCli = executeCliCommand(liveNet, 'SW1', 'show mac address-table');
    assert.ok(macCli.state.devices['SW1'].terminalLines.some((l) => l.text.includes('DYNAMIC')));
    const arpCli = executeCliCommand(liveNet, 'PC1', 'arp -a');
    assert.ok(arpCli.state.devices['PC1'].terminalLines.some((l) => l.text.includes('192.168.10.1')));

    // Add DENY policy first via `config firewall policy` -> Ping & PDU simulation must drop!
    liveNet = runCmds(liveNet, 'FW1', [
      'config firewall policy',
      'edit 1',
      'set name Block-WAN',
      'set srcintf port1',
      'set dstintf port2',
      'set srcaddr all',
      'set dstaddr all',
      'set action deny',
      'set service PING',
      'next',
      'end',
    ]);
    assert.equal(simulateReachability(liveNet, 'PC1', '203.0.113.2').reachable, false);
    const blockedFwTrace = tracePduSimulation(liveNet, 'PC1', 'ISP1');
    assert.equal(blockedFwTrace.success, false);
    assert.ok(blockedFwTrace.hops.some((h) => h.dropCategory === 'ACL deny'));

    // Flip policy #1 to ACCEPT + enable NAT -> stateful Ping & PDU simulation succeed!
    liveNet = runCmds(liveNet, 'FW1', [
      'config firewall policy',
      'edit 1',
      'set action accept',
      'set nat enable',
      'next',
      'end',
    ]);
    assert.equal(simulateReachability(liveNet, 'PC1', '203.0.113.2').reachable, true);
    const allowedFwTrace = tracePduSimulation(liveNet, 'PC1', 'ISP1');
    assert.equal(allowedFwTrace.success, true);

    const policyShow = executeCliCommand(liveNet, 'FW1', 'get firewall policy');
    assert.ok(policyShow.state.devices['FW1'].terminalLines.some((l) => l.text.includes('set action accept')));
  }

  // Verify non-overlapping placement guard (`PC1`, `L3SW1`, `LAP1`)
  {
    const overlapTestDevices = {
      PC1: createDeviceState('PC1', 'PC1', 'pc', 180, 120),
      L3SW1: createDeviceState('L3SW1', 'L3SW1', 'l3switch', 340, 120),
    };
    const placedLap = resolveNonOverlappingPosition(overlapTestDevices, 'LAP1', 185, 125);
    const tooClose =
      Math.abs(placedLap.x - overlapTestDevices.PC1.x) < 114 &&
      Math.abs(placedLap.y - overlapTestDevices.PC1.y) < 104;
    assert.equal(tooClose, false, 'resolveNonOverlappingPosition must separate close nodes');
  }

  // Verify Pluggable Device Image / Appliance Bridge layer (zero-dependency offline fallback)
  {
    assert.ok(DEFAULT_APPLIANCE_CATALOG.length >= 4);
    const manifestCheck = parseApplianceManifestJson(
      JSON.stringify({
        profiles: [
          {
            id: 'custom-fgt',
            vendor: 'Fortinet-compatible VM',
            model: 'FortiGate Custom Lab VM',
            role: 'firewall',
            format: 'qcow2',
            fileName: 'fgt-custom.qcow2',
          },
        ],
      })
    );
    assert.equal(manifestCheck.ok, true);
    const devFw = createDeviceState('FW1', 'FW1', 'firewall', 200, 150);
    const attached = attachApplianceToDevice(devFw, DEFAULT_APPLIANCE_CATALOG[0]);
    assert.equal(attached.applianceProfileId, DEFAULT_APPLIANCE_CATALOG[0].id);
    const detached = detachApplianceFromDevice(attached);
    assert.equal(detached.applianceProfileId, undefined);

    const offlineProbe = await probeLocalBridge(
      { ...DEFAULT_BRIDGE_ENDPOINT, mode: 'local-qemu-bridge' },
      async () => {
        throw new Error('ECONNREFUSED');
      }
    );
    assert.equal(offlineProbe.connected, false);
    assert.ok(offlineProbe.note?.toLowerCase().includes('browser simulator'));
  }

  // Verify Unified Web/Desktop Packaging Versions, Icons & Linux .deb/.AppImage Pipeline
  {
    const rootPkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8')) as { version: string };
    const webPkg = JSON.parse(fs.readFileSync(path.resolve('apps/web/package.json'), 'utf8')) as { version: string };
    const desktopPkg = JSON.parse(fs.readFileSync(path.resolve('desktop/package.json'), 'utf8')) as {
      version: string;
      description?: string;
      homepage?: string;
      repository?: string | { url?: string };
      author?: string | { name?: string; email?: string };
    };
    const enginePkg = JSON.parse(fs.readFileSync(path.resolve('packages/engine/package.json'), 'utf8')) as {
      version: string;
    };
    const labsPkg = JSON.parse(fs.readFileSync(path.resolve('packages/labs/package.json'), 'utf8')) as {
      version: string;
    };
    const manifest = JSON.parse(fs.readFileSync(path.resolve('manifest.json'), 'utf8')) as {
      version: string;
      desktopTargets?: { linux?: string[]; windows?: string[] };
    };
    const expectedVersion = rootPkg.version;
    assert.match(expectedVersion, /^\d+\.\d+\.\d+$/);
    assert.equal(webPkg.version, expectedVersion, 'apps/web/package.json version must match root');
    assert.equal(desktopPkg.version, expectedVersion, 'desktop/package.json version must match root');
    assert.equal(enginePkg.version, expectedVersion, 'packages/engine/package.json version must match root');
    assert.equal(labsPkg.version, expectedVersion, 'packages/labs/package.json version must match root');
    assert.equal(manifest.version, expectedVersion, 'manifest.json version must match root');
    const authorEmail = typeof desktopPkg.author === 'string' ? desktopPkg.author : desktopPkg.author?.email;
    assert.ok(authorEmail && authorEmail.includes('@'), 'desktop/package.json author email required for Linux .deb');
    assert.ok(desktopPkg.homepage && desktopPkg.homepage.startsWith('https://'), 'desktop/package.json homepage required for Linux .deb');
    assert.ok(Boolean(desktopPkg.repository), 'desktop/package.json repository metadata required');
    assert.ok(Boolean(desktopPkg.description), 'desktop/package.json description required for Linux .deb');

    const versionTs = fs.readFileSync(path.resolve('apps/web/src/version.ts'), 'utf8');
    assert.ok(versionTs.includes(`APP_VERSION = '${expectedVersion}'`), 'version.ts must match unified package version');

    const builderYml = fs.readFileSync(path.resolve('desktop/electron-builder.yml'), 'utf8');
    assert.ok(builderYml.includes('- AppImage') && builderYml.includes('- deb') && builderYml.includes('- tar.gz'));
    assert.ok(builderYml.includes('packageName: netgit-academy') && builderYml.includes('executableName: netgit-academy'));
    assert.ok(builderYml.includes('- nsis') && builderYml.includes('- portable'));
    assert.ok(fs.existsSync(path.resolve('desktop/build/icon.png')), 'desktop/build/icon.png must exist');
    assert.ok(fs.existsSync(path.resolve('desktop/build/icon.ico')), 'desktop/build/icon.ico must exist');

    const workflowYml = fs.readFileSync(path.resolve('.github/workflows/release-desktop.yml'), 'utf8');
    assert.ok(workflowYml.includes('build-windows:') && workflowYml.includes('build-linux:'));
    assert.ok(workflowYml.includes('*.deb') && workflowYml.includes('*.AppImage') && workflowYml.includes('*.exe'));

    const sumsPath = path.resolve('desktop/SHA256SUMS.txt');
    assert.ok(fs.existsSync(sumsPath), 'desktop/SHA256SUMS.txt must exist');
    const sumLines = fs.readFileSync(sumsPath, 'utf8').trim().split(/\r?\n/);
    assert.ok(sumLines.length >= 4);
    for (const line of sumLines) {
      assert.match(line, /^[0-9a-f]{64}  \S+$/);
    }
  }

  console.log(
    `✓ All ${labs.length} labs, briefings, 90-Day Track, XP/Gotcha Engine, Stateful IOS/FortiGate CLI + Policies, Appliance Bridge, Email OTP + 429 Guard, Voice Mentor, Bilingual AI Tutor, Offline Pack, Desktop/Linux Packaging Parity, and Live Sim verified!`
  );
}

void runAsyncEndpointTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
