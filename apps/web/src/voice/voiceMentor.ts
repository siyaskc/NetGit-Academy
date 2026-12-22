import { LabDefinition, LabFault } from '@netgit/engine';

export type MentorSegmentKey = 'scenario' | 'mistake' | 'verify';

export interface MentorSegment {
  key: MentorSegmentKey;
  label: string;
  requiresFullAccess: boolean;
  text: string;
  commandHint?: string;
}

export interface MentorScript {
  labId: string;
  labTitle: string;
  segments: MentorSegment[];
}

function buildMistakeAlert(lab: LabDefinition, activeFault: LabFault | null): string {
  if (activeFault) {
    return `Mistake alert: avoid changing unrelated ACLs or deleting healthy interfaces before checking the symptom. Start bottom-up from Layer 1 link lights, then inspect VLANs, routes, and firewall filters matching "${activeFault.symptom}".`;
  }

  const checkTypes = new Set(lab.checks.map((c) => c.type));
  if (checkTypes.has('native_vlan') || checkTypes.has('port_security')) {
    return 'Mistake alert: verify both sides of an 802.1Q trunk use matching native VLANs, and bind switchport port-security directly on access ports only.';
  }
  if (checkTypes.has('must_not_reach')) {
    return 'Mistake alert: ACL rules evaluate top-down and stop at the first match. Always test both permitted traffic and blocked ports so the implicit deny does not cause an accidental outage.';
  }
  if (checkTypes.has('nat_configured')) {
    return 'Mistake alert: swapping ip nat inside and ip nat outside interfaces breaks address translation silently even when static or overload NAT rules look valid.';
  }
  if (checkTypes.has('ospf_neighbor') || checkTypes.has('route_exists')) {
    return 'Mistake alert: check subnet masks, OSPF area numbers, and bidirectional return routes—connectivity fails whenever the destination router lacks a return path.';
  }
  if (checkTypes.has('trunk_allows_vlan') || checkTypes.has('switchport_vlan')) {
    return 'Mistake alert: confirm the VLAN actually exists in the switch VLAN database and is allowed across every trunk link along the path.';
  }
  if (checkTypes.has('ssh_configured')) {
    return 'Mistake alert: SSHv2 requires an explicit domain-name and username before transport input ssh on VTY lines will lock down management cleanly.';
  }
  if (checkTypes.has('link_exists')) {
    return 'Mistake alert: verify cable media compatibility—console ports only connect to console/RS232 ports, while wireless laptops connect via Wlan0 to an AP.';
  }
  if (checkTypes.has('interface_up')) {
    return 'Mistake alert: assigning an IP address on a router interface is not enough—make sure administrative state is enabled with no shutdown until both line and protocol show up.';
  }
  return 'Mistake alert: double-check subnet masks, default gateways, and save changes carefully before running Check Lab.';
}

function buildVerificationStep(lab: LabDefinition): { text: string; commandHint: string } {
  const firstChip = lab.commandChips?.[0];
  const checkTypes = new Set(lab.checks.map((c) => c.type));

  let cmd = 'show ip interface brief';
  if (checkTypes.has('vlan_exists') || checkTypes.has('switchport_vlan')) {
    cmd = 'show vlan brief';
  } else if (checkTypes.has('ospf_neighbor')) {
    cmd = 'show ip ospf neighbor';
  } else if (checkTypes.has('route_exists')) {
    cmd = 'show ip route';
  } else if (checkTypes.has('must_not_reach')) {
    cmd = 'show access-lists';
  } else if (firstChip?.example) {
    cmd = firstChip.command;
  }

  return {
    commandHint: cmd,
    text: `Verification check: run "${cmd}" in the CLI Sheet, verify end-to-end hops in Live Simulation Packets, then click Check Lab to lock in your pass.`,
  };
}

export function buildMentorScript(
  lab: LabDefinition,
  activeFault: LabFault | null = null
): MentorScript {
  const scenarioText = activeFault
    ? `Scenario check for ${lab.title}: An incident is active—${activeFault.symptom} Take thirty seconds to read the Topology and Addressing table before touching any configuration.`
    : `Scenario check for ${lab.title}: Your objective is to ${lab.objective} Review the target interfaces in the Addressing table first so every port and subnet lines up on the first attempt.`;

  const mistakeText = buildMistakeAlert(lab, activeFault);
  const verify = buildVerificationStep(lab);

  return {
    labId: lab.id,
    labTitle: lab.title,
    segments: [
      {
        key: 'scenario',
        label: 'Scenario Check',
        requiresFullAccess: false,
        text: scenarioText,
      },
      {
        key: 'mistake',
        label: 'Mistake Alert',
        requiresFullAccess: true,
        text: mistakeText,
      },
      {
        key: 'verify',
        label: 'Verification Command',
        requiresFullAccess: true,
        text: verify.text,
        commandHint: verify.commandHint,
      },
    ],
  };
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopSpeechPlayback(): void {
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser speech errors
    }
  }
}

export function speakMentorSegments(
  segments: MentorSegment[],
  rate: number,
  onSegmentStart: (key: MentorSegmentKey) => void,
  onComplete: () => void
): () => void {
  let cancelled = false;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  const cleanup = () => {
    cancelled = true;
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    stopSpeechPlayback();
  };

  if (segments.length === 0) {
    onComplete();
    return cleanup;
  }

  const runVisualTimerQueue = (index: number) => {
    if (cancelled || index >= segments.length) {
      if (!cancelled) onComplete();
      return;
    }
    const seg = segments[index];
    onSegmentStart(seg.key);
    const words = seg.text.split(/\s+/).length;
    const ms = Math.max(1800, Math.round((words / (2.6 * rate)) * 1000));
    fallbackTimer = setTimeout(() => runVisualTimerQueue(index + 1), ms);
  };

  if (!isSpeechSynthesisSupported()) {
    runVisualTimerQueue(0);
    return cleanup;
  }

  try {
    window.speechSynthesis.cancel();
    const speakNext = (index: number) => {
      if (cancelled || index >= segments.length) {
        if (!cancelled) onComplete();
        return;
      }
      const seg = segments[index];
      onSegmentStart(seg.key);
      const utterance = new SpeechSynthesisUtterance(seg.text);
      utterance.rate = rate;
      utterance.pitch = 1;
      utterance.onend = () => {
        if (!cancelled) speakNext(index + 1);
      };
      utterance.onerror = () => {
        if (!cancelled) runVisualTimerQueue(index);
      };
      window.speechSynthesis.speak(utterance);
    };
    speakNext(0);
  } catch {
    runVisualTimerQueue(0);
  }

  return cleanup;
}
