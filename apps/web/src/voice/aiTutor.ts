import type { LabDefinition, LabFault } from '@netgit/engine';
import { buildMentorScript } from './voiceMentor';

export type TutorLanguagePref = 'auto' | 'en' | 'ml';

export interface TutorChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language: 'en' | 'ml';
  mode?: 'cloud' | 'offline-fallback';
}

export function detectTutorLanguage(text: string, preferred: TutorLanguagePref = 'auto'): 'en' | 'ml' {
  if (preferred === 'ml') return 'ml';
  if (preferred === 'en') return 'en';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/\b(malayalam|malayalathil|enthanu|engane|parayamo|paranju|cheyyum)\b/i.test(text)) {
    return 'ml';
  }
  return 'en';
}

export function buildClientOfflineTutorReply(
  question: string,
  lab: LabDefinition,
  activeFault: LabFault | null,
  preferred: TutorLanguagePref = 'auto',
): { reply: string; language: 'en' | 'ml' } {
  const language = detectTutorLanguage(question, preferred);
  const query = `${question} ${lab.title} ${lab.moduleTitle} ${activeFault?.symptom ?? ''}`.toLowerCase();
  const verifyHint = buildMentorScript(lab, activeFault).segments.find((s) => s.key === 'verify')?.commandHint;
  const verifyCmd = verifyHint ?? lab.commandChips?.[0]?.command ?? 'show ip interface brief';

  if (language === 'ml') {
    if (/(vlan|trunk|802\.1q|switchport|svi|inter-vlan)/.test(query)) {
      return {
        language: 'ml',
        reply: [
          `ഈ ലാബിൽ (${lab.title}) VLAN / Trunk പരിശോധിക്കാൻ:`,
          `1. \`show vlan brief\` ഉപയോഗിച്ച് ആവശ്യമുള്ള VLAN ID സൃഷ്ടിച്ചിട്ടുണ്ടോ എന്നും പോർട്ടുകൾ \`switchport access vlan <ID>\` വഴി ശരിയായി ചേർത്തിട്ടുണ്ടോ എന്നും നോക്കുക.`,
          `2. അപ്‌ലിങ്ക് ട്രങ്ക് ആണെങ്കിൽ \`show interfaces trunk\` വഴി \`802.1Q\` ഉം Native VLAN ഉം പൊരുത്തപ്പെടുന്നുണ്ടെന്ന് ഉറപ്പാക്കുക.`,
          activeFault ? `നിലവിലെ ലക്ഷണം: ${activeFault.symptom}` : `ആദ്യം \`${verifyCmd}\` റൺ ചെയ്ത് പരിശോധിക്കുക.`,
        ].join('\n\n'),
      };
    }

    if (/(ospf|route|routing|gateway|default route|bgp|neighbor)/.test(query)) {
      return {
        language: 'ml',
        reply: [
          `${lab.title} ലാബിൽ റൗട്ടിംഗ് ഉറപ്പാക്കാൻ:`,
          `1. റൗട്ടറുകളിൽ \`show ip route\` പ്രവർത്തിപ്പിച്ച് ലക്ഷ്യത്തിലേക്കും തിരികെയും (return path) റൂട്ടുകൾ ഉണ്ടോ എന്ന് പരിശോധിക്കുക.`,
          `2. OSPF ആണെങ്കിൽ \`show ip ospf neighbor\` വഴി neighbor \`FULL\` ആണോ എന്നും Area ID, Subnet Mask എന്നിവ പൊരുത്തപ്പെടുന്നുണ്ടോ എന്നും നോക്കുക.`,
          `3. എൻഡ്‌പോയിന്റിൽ \`default-gateway\` ശരിയാണോ എന്ന് നോക്കി \`ping\` ടെസ്റ്റ് ചെയ്യുക.`,
        ].join('\n\n'),
      };
    }

    if (/(acl|firewall|nat|pat|ssh|security|siem|port-security|dhcp)/.test(query)) {
      return {
        language: 'ml',
        reply: [
          `${lab.title} സുരക്ഷാ ലാബിൽ ശ്രദ്ധിക്കേണ്ടത്:`,
          `1. ACL നിയമങ്ങൾ മുകളിൽ നിന്ന് താഴേക്ക് പരിശോധിക്കും; അവസാനം implicit \`deny any\` ഉണ്ടാകും. \`show access-lists\` വഴി rule order ഉം \`in\` / \`out\` direction ഉം പരിശോധിക്കുക.`,
          `2. NAT / Firewall / DHCP പരിശോധിക്കാൻ \`show running-config\` ഉം \`show ip nat translations\` ഉം ഉപയോഗിക്കുക.`,
          activeFault ? `തകരാർ സൂചന: ${activeFault.symptom}` : `മാറ്റങ്ങൾക്ക് ശേഷം \`ping\` വഴി ടെസ്റ്റ് ചെയ്യുക.`,
        ].join('\n\n'),
      };
    }

    if (/(shutdown|down|cable|link|ping|arp|subnet|mask|ip address|interface)/.test(query)) {
      return {
        language: 'ml',
        reply: [
          `${lab.title} ലാബിലെ ലിങ്ക് / IP പ്രശ്നം പരിഹരിക്കാൻ:`,
          `1. ആദ്യം \`show ip interface brief\` കാണുക. പോർട്ട് \`administratively down\` ആണെങ്കിൽ \`configure terminal\` -> \`interface <id>\` -> \`no shutdown\` നൽകുക.`,
          `2. കേബിൾ ശരിയായ പോർട്ടുകളിലാണോ ഘടിപ്പിച്ചിട്ടുള്ളതെന്നും IP, Subnet Mask എന്നിവ ഒരേ സബ്നെറ്റിലാണോ എന്നും ഉറപ്പാക്കുക.`,
          `3. \`ping\` ഉപയോഗിച്ച് ഗേറ്റ്‌വേയിലേക്കും ലക്ഷ്യ ഉപകരണത്തിലേക്കും കണക്ഷൻ പരിശോധിക്കുക.`,
        ].join('\n\n'),
      };
    }

    return {
      language: 'ml',
      reply: [
        `${lab.title} ലാബിലേക്കുള്ള മാർഗ്ഗനിർദ്ദേശം:`,
        lab.briefing?.scenario || lab.summary,
        activeFault ? `ലക്ഷണം: ${activeFault.symptom}` : '',
        `ആദ്യം \`${verifyCmd}\` റൺ ചെയ്ത് അവസ്ഥ പരിശോധിക്കുക; ആവശ്യമായ മാറ്റങ്ങൾക്ക് ശേഷം \`ping\` ഉം \`Check Lab\` ഉം പ്രവർത്തിപ്പിക്കുക.`,
      ]
        .filter(Boolean)
        .join('\n\n'),
    };
  }

  if (/(vlan|trunk|802\.1q|switchport|svi|inter-vlan)/.test(query)) {
    return {
      language: 'en',
      reply: [
        `For switching & VLAN verification in **${lab.title}**:`,
        `1. Run \`show vlan brief\` to confirm VLAN creation and access-port membership (\`switchport access vlan <ID>\`).`,
        `2. On uplinks, check \`show interfaces trunk\` to confirm \`802.1Q\` trunking and matching native/allowed VLANs.`,
        activeFault ? `Observed symptom: ${activeFault.symptom}` : `Start by checking \`${verifyCmd}\` before editing.`,
      ].join('\n\n'),
    };
  }

  if (/(ospf|route|routing|gateway|default route|bgp|neighbor)/.test(query)) {
    return {
      language: 'en',
      reply: [
        `To debug routing in **${lab.title}**:`,
        `1. Run \`show ip route\` on each router and confirm both forward and return paths exist.`,
        `2. If using OSPF, run \`show ip ospf neighbor\` to verify \`FULL\` state, matching Area IDs, and subnet masks.`,
        `3. Confirm endpoint default gateways match the router LAN IP, then test with \`ping\`.`,
      ].join('\n\n'),
    };
  }

  if (/(acl|firewall|nat|pat|ssh|security|siem|port-security|dhcp)/.test(query)) {
    return {
      language: 'en',
      reply: [
        `For security & services in **${lab.title}**:`,
        `1. Remember ACLs evaluate top-down and end with an implicit \`deny any\`. Verify order and direction (\`in\`/\`out\`) via \`show access-lists\`.`,
        `2. Inspect \`show running-config\` for firewall zones, NAT rules, or DHCP bindings.`,
        activeFault ? `Fault clue: ${activeFault.symptom}` : `Validate allowed vs blocked flows with \`ping\` and \`Check Lab\`.`,
      ].join('\n\n'),
    };
  }

  if (/(shutdown|down|cable|link|ping|arp|subnet|mask|ip address|interface)/.test(query)) {
    return {
      language: 'en',
      reply: [
        `To check link & IP connectivity in **${lab.title}**:`,
        `1. Run \`show ip interface brief\`. Bring up any \`administratively down\` port with \`configure terminal\` -> \`interface <id>\` -> \`no shutdown\`.`,
        `2. Ensure cables match the lab topology and peers share matching subnet masks.`,
        `3. Run \`ping\` to verify reachability or toggle **Live Simulation** to inspect packet drops.`,
      ].join('\n\n'),
    };
  }

  return {
    language: 'en',
    reply: [
      `Lab guidance for **${lab.title}**:`,
      lab.briefing?.scenario || lab.summary,
      activeFault ? `Active fault symptom: ${activeFault.symptom}` : '',
      `Start with \`${verifyCmd}\`, apply configuration changes inside \`configure terminal\`, and validate with \`ping\` or \`Check Lab\`.`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
}

export async function askAiTutor(params: {
  question: string;
  lab: LabDefinition;
  activeFault: LabFault | null;
  preferredLanguage: TutorLanguagePref;
  history: TutorChatMessage[];
}): Promise<{ reply: string; language: 'en' | 'ml'; mode: 'cloud' | 'offline-fallback' }> {
  const { question, lab, activeFault, preferredLanguage, history } = params;
  const fallback = buildClientOfflineTutorReply(question, lab, activeFault, preferredLanguage);

  // Desktop Electron file:// protocol cannot call relative /api/chat routes
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    return { ...fallback, mode: 'offline-fallback' };
  }

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: question,
        language: preferredLanguage,
        labId: lab.id,
        labTitle: lab.title,
        labSummary: lab.summary,
        labObjective: lab.briefing?.objectives?.[0] ?? lab.objective ?? lab.summary,
        activeFaultSymptom: activeFault?.symptom ?? null,
        verificationCommands: [
          ...new Set(
            [
              buildMentorScript(lab, activeFault).segments.find((s) => s.key === 'verify')?.commandHint,
              ...(lab.commandChips ?? []).map((c) => c.command),
            ].filter((cmd): cmd is string => Boolean(cmd && cmd.trim()))
          ),
        ].slice(0, 4),
        history: history.slice(-4).map((m) => ({ role: m.role, content: m.content })),
      }),
    });

    if (!response.ok) {
      return { ...fallback, mode: 'offline-fallback' };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ...fallback, mode: 'offline-fallback' };
    }

    const data = (await response.json()) as {
      reply?: string;
      language?: 'en' | 'ml';
      mode?: 'cloud' | 'offline-fallback';
    };

    if (data?.reply?.trim()) {
      return {
        reply: data.reply.trim(),
        language: data.language === 'ml' ? 'ml' : 'en',
        mode: data.mode === 'cloud' ? 'cloud' : 'offline-fallback',
      };
    }
  } catch {
    // Offline or dev Vite server without Pages Functions — fall back cleanly
  }

  return { ...fallback, mode: 'offline-fallback' };
}
