export interface TutorContextPayload {
  message: string;
  language?: 'auto' | 'en' | 'ml' | string;
  labId?: string;
  labTitle?: string;
  labSummary?: string;
  labObjective?: string;
  activeFaultSymptom?: string | null;
  verificationCommands?: string[];
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface PagesEnv {
  AI?: {
    run: (
      model: string,
      input: {
        messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
        max_tokens?: number;
        temperature?: number;
      },
    ) => Promise<{ response?: string; result?: { response?: string } }>;
  };
  OPENROUTER_API_KEY?: string;
  GROQ_API_KEY?: string;
  OPENAI_API_KEY?: string;
  AI_MODEL?: string;
}

export const BILINGUAL_SYSTEM_PROMPT = [
  'You are the NetGit Academy AI Networking Tutor.',
  'Answer clearly and concisely in English OR Malayalam (മലയാളം), matching the user question language or requested language preference.',
  'When answering in Malayalam, explain concepts naturally in Malayalam script while keeping all Cisco IOS CLI commands (for example `enable`, `configure terminal`, `interface GigabitEthernet0/0`, `ip address ...`, `no shutdown`, `show ip interface brief`, `show vlan brief`, `show ip route`, `ping`), interface names, protocol acronyms (VLAN, 802.1Q, STP, OSPF, ACL, NAT, DHCP, DNS, SIEM), subnet masks, and IP addresses accurate and inside backticks.',
  'Focus on practical engineering steps: explain why a fault happens, give a `show` verification command before destructive edits, and never invent unsupported syntax.',
].join(' ');

export function detectTutorLanguage(text: string, preferred?: string): 'en' | 'ml' {
  const pref = (preferred ?? '').trim().toLowerCase();
  if (pref === 'ml' || pref === 'malayalam') return 'ml';
  if (pref === 'en' || pref === 'english') return 'en';

  if (/[\u0D00-\u0D7F]/.test(text)) {
    return 'ml';
  }
  if (/\b(malayalam|malayalathil|enthanu|engane|parayamo|paranju|cheyyum)\b/i.test(text)) {
    return 'ml';
  }
  return 'en';
}

export function buildOfflineTutorReply(
  payload: TutorContextPayload,
  forcedLanguage?: 'en' | 'ml',
): { reply: string; language: 'en' | 'ml' } {
  const language = forcedLanguage ?? detectTutorLanguage(payload.message ?? '', payload.language);
  const query = `${payload.message ?? ''} ${payload.labTitle ?? ''} ${payload.activeFaultSymptom ?? ''}`.toLowerCase();
  const labName = payload.labTitle?.trim() || 'current lab';
  const verifyList = (payload.verificationCommands ?? [])
    .map((cmd) => cmd.trim())
    .filter(Boolean)
    .slice(0, 3);
  const defaultVerify = verifyList[0] ?? 'show ip interface brief';

  if (language === 'ml') {
    if (/(vlan|trunk|802\.1q|switchport|svi|inter-vlan)/.test(query)) {
      return {
        language: 'ml',
        reply: [
          `ഈ ലാബിൽ (${labName}) VLAN / Trunk ക്രമീകരണം പരിശോധിക്കാൻ താഴെ കൊടുത്ത ഘട്ടങ്ങൾ പിന്തുടരുക:`,
          `1. സ്വിച്ചിൽ \`show vlan brief\` ഉപയോഗിച്ച് പ്രതീക്ഷിക്കുന്ന VLAN ID സൃഷ്ടിച്ചിട്ടുണ്ടോ എന്നും ശരിയായ പോർട്ടുകൾ \`switchport access vlan <ID>\` വഴി അസൈൻ ചെയ്തിട്ടുണ്ടോ എന്നും പരിശോധിക്കുക.`,
          `2. സ്വിച്ചുകൾക്കോ റൗട്ടറിനോ ഇടയിലുള്ള ലിങ്ക് 802.1Q ട്രങ്ക് ആണെങ്കിൽ \`switchport mode trunk\` ഉം ഒരേ Native VLAN ഉം ഉണ്ടെന്ന് \`show interfaces trunk\` വഴി ഉറപ്പാക്കുക.`,
          payload.activeFaultSymptom
            ? `നിലവിലെ ലക്ഷണം: ${payload.activeFaultSymptom}`
            : `ആദ്യം \`${defaultVerify}\` അല്ലെങ്കിൽ \`show vlan brief\` റൺ ചെയ്ത് പോർട്ട് സ്റ്റാറ്റസ് കാണുക.`,
        ].join('\n\n'),
      };
    }

    if (/(ospf|route|routing|gateway|default route|bgp|neighbor)/.test(query)) {
      return {
        language: 'ml',
        reply: [
          `${labName} ലാബിൽ റൗട്ടിംഗ് പരിശോധിക്കാൻ:`,
          `1. റൗട്ടറുകളിൽ \`show ip route\` പ്രവർത്തിപ്പിച്ച് ഡെസ്റ്റിനേഷൻ സബ്നെറ്റിലേക്കുള്ള റൂട്ട് (Static \`S\` അല്ലെങ്കിൽ OSPF \`O\`) ഉണ്ടോ എന്ന് നോക്കുക. ഇരുവശത്തേക്കുമുള്ള return path ഉണ്ടായിരിക്കണം.`,
          `2. OSPF ആണെങ്കിൽ \`show ip ospf neighbor\` വഴി neighbor സ്റ്റേറ്റ് \`FULL\` ആണെന്ന് ഉറപ്പാക്കുക; Area ID, Subnet Mask, Hello/Dead timers എന്നിവ പൊരുത്തപ്പെടണം.`,
          `3. PC/Server ഉപകരണങ്ങളിൽ ശരിയായ \`default-gateway\` നൽകിയിട്ടുണ്ടോ എന്നും \`ping\` വഴി ആദ്യം സ്വന്തം ഗേറ്റ്‌വേയിലേക്ക് എത്തുന്നുണ്ടോ എന്നും ടെസ്റ്റ് ചെയ്യുക.`,
        ].join('\n\n'),
      };
    }

    if (/(acl|firewall|nat|pat|ssh|security|siem|port-security|dhcp)/.test(query)) {
      return {
        language: 'ml',
        reply: [
          `${labName} സുരക്ഷാ / സർവീസ് ലാബിൽ ശ്രദ്ധിക്കേണ്ട പ്രധാന കാര്യങ്ങൾ:`,
          `1. ACL-കൾ മുകളിൽ നിന്ന് താഴേക്ക് (top-down) പരിശോധിക്കപ്പെടുന്നു; അവസാനം എപ്പോഴും implicit \`deny any\` ഉണ്ടായിരിക്കും. ആവശ്യമുള്ള ട്രാഫിക് അനുവദിക്കാൻ വ്യക്തമായ \`permit\` നിയമം ചേർക്കുകയും ശരിയായ direction (\`in\` / \`out\`) നൽകുകയും ചെയ്യുക.`,
          `2. Firewall / NAT / DHCP നിയമങ്ങൾ പരിശോധിക്കാൻ \`show access-lists\`, \`show running-config\`, \`show ip nat translations\` എന്നിവ ഉപയോഗിക്കുക.`,
          payload.activeFaultSymptom
            ? `കണ്ടെത്തിയ തകരാർ സൂചന: ${payload.activeFaultSymptom}`
            : `മാറ്റങ്ങൾക്ക് ശേഷം എൻഡ്‌പോയിന്റിൽ നിന്ന് \`ping\` നടത്തി ട്രാഫിക് അനുവദിച്ചോ എന്ന് ഉറപ്പാക്കുക.`,
        ].join('\n\n'),
      };
    }

    if (/(shutdown|down|cable|link|ping|arp|subnet|mask|ip address|interface)/.test(query)) {
      return {
        language: 'ml',
        reply: [
          `${labName} ലാബിലെ ഇന്റർഫേസും കണക്റ്റിവിറ്റിയും പരിശോധിക്കാൻ:`,
          `1. ആദ്യം \`show ip interface brief\` റൺ ചെയ്യുക. പോർട്ട് \`administratively down\` ആണെങ്കിൽ \`configure terminal\` -> \`interface <name>\` -> \`no shutdown\` നൽകുക.`,
          `2. ഒരേ LAN സബ്നെറ്റിലുള്ള ഉപകരണങ്ങൾക്ക് പൊരുത്തപ്പെടുന്ന IP, Subnet Mask, പച്ച ലിങ്ക് ലൈറ്റ് (കേബിൾ കണക്ഷൻ) എന്നിവ ഉണ്ടെന്ന് ഉറപ്പാക്കുക.`,
          `3. ഗേറ്റ്‌വേയിലേക്കും ലക്ഷ്യ IP-യിലേക്കും \`ping <ip>\` പ്രവർത്തിപ്പിച്ച് എവിടെയാണ് പാക്കറ്റ് തടയപ്പെടുന്നത് എന്ന് പരിശോധിക്കുക.`,
        ].join('\n\n'),
      };
    }

    return {
      language: 'ml',
      reply: [
        `${labName} ലാബിനുള്ള സഹായം:`,
        payload.labObjective
          ? `ലക്ഷ്യം: ${payload.labObjective}`
          : payload.labSummary || 'ഉപകരണങ്ങൾ ശരിയായ പോർട്ടുകളുമായി കേബിൾ ചെയ്ത് ഇന്റർഫേസ് IP-യും സ്റ്റാറ്റസും പരിശോധിക്കുക.',
        payload.activeFaultSymptom ? `കാണുന്ന ലക്ഷണം: ${payload.activeFaultSymptom}` : '',
        `ആദ്യം \`${defaultVerify}\` എന്ന കമാൻഡ് ഉപയോഗിച്ച് നിലവിലെ അവസ്ഥ പരിശോധിക്കുക. ആവശ്യമുള്ള മാറ്റങ്ങൾ \`configure terminal\` വഴി ചെയ്ത് വീണ്ടും \`ping\` അല്ലെങ്കിൽ \`Check Lab\` ഉപയോഗിച്ച് ഉറപ്പാക്കുക.`,
      ]
        .filter(Boolean)
        .join('\n\n'),
    };
  }

  // English fallback
  if (/(vlan|trunk|802\.1q|switchport|svi|inter-vlan)/.test(query)) {
    return {
      language: 'en',
      reply: [
        `For switching and VLAN verification in **${labName}**:`,
        `1. Run \`show vlan brief\` to confirm the required VLAN exists and each access port uses \`switchport mode access\` + \`switchport access vlan <ID>\`.`,
        `2. For multi-VLAN uplinks, verify \`show interfaces trunk\` shows \`802.1Q\` encapsulation and matching allowed/native VLANs on both ends.`,
        payload.activeFaultSymptom
          ? `Active fault symptom: ${payload.activeFaultSymptom}`
          : `Start with \`${defaultVerify}\` and test reachability with \`ping\` once ports show up/connected.`,
      ].join('\n\n'),
    };
  }

  if (/(ospf|route|routing|gateway|default route|bgp|neighbor)/.test(query)) {
    return {
      language: 'en',
      reply: [
        `To verify Layer 3 routing in **${labName}**:`,
        `1. Check \`show ip route\` on every router to confirm routes exist in both forward and return directions.`,
        `2. For OSPF, inspect \`show ip ospf neighbor\` to verify \`FULL\` adjacency—check matching Area IDs, subnet masks, and non-passive uplinks.`,
        `3. Confirm endpoints have the right default gateway configured, then test hop-by-hop with \`ping\` and \`traceroute\`.`,
      ].join('\n\n'),
    };
  }

  if (/(acl|firewall|nat|pat|ssh|security|siem|port-security|dhcp)/.test(query)) {
    return {
      language: 'en',
      reply: [
        `For security, ACLs, and services in **${labName}**:`,
        `1. ACLs are evaluated top-down and end with an implicit \`deny any\`. Check rule order and interface direction (\`in\` vs \`out\`) using \`show access-lists\`.`,
        `2. Verify NAT/firewall policies and port assignments in \`show running-config\` and test allowed vs blocked flows explicitly.`,
        payload.activeFaultSymptom
          ? `Current fault clue: ${payload.activeFaultSymptom}`
          : `Run \`${defaultVerify}\` before modifying policies, then re-verify with \`ping\`.`,
      ].join('\n\n'),
    };
  }

  if (/(shutdown|down|cable|link|ping|arp|subnet|mask|ip address|interface)/.test(query)) {
    return {
      language: 'en',
      reply: [
        `To troubleshoot link and IP connectivity in **${labName}**:`,
        `1. Run \`show ip interface brief\`. If an interface reports \`administratively down\`, enter \`configure terminal\` -> \`interface <id>\` -> \`no shutdown\`.`,
        `2. Confirm cables are plugged into the expected ports and that connected peers share a valid subnet mask and non-overlapping IP.`,
        `3. Test local gateway reachability first with \`ping <gateway>\`, then run \`Check Lab\` or **Live Simulation** to inspect drops.`,
      ].join('\n\n'),
    };
  }

  return {
    language: 'en',
    reply: [
      `Guidance for **${labName}**:`,
      payload.labObjective
        ? `Objective: ${payload.labObjective}`
        : payload.labSummary || 'Inspect port states, addressing, and routing/switching rules step by step.',
      payload.activeFaultSymptom ? `Observed symptom: ${payload.activeFaultSymptom}` : '',
      `Run \`${defaultVerify}\` first to establish baseline state, apply fixes in \`configure terminal\`, and validate with \`ping\` or \`Check Lab\`.`,
    ]
      .filter(Boolean)
      .join('\n\n'),
  };
}

function buildContextPrompt(payload: TutorContextPayload, language: 'en' | 'ml'): string {
  const parts = [
    `Active lab: ${payload.labTitle || payload.labId || 'Networking Lab'}`,
    payload.labObjective ? `Objective: ${payload.labObjective}` : '',
    payload.labSummary ? `Summary: ${payload.labSummary}` : '',
    payload.activeFaultSymptom ? `Observed fault symptom: ${payload.activeFaultSymptom}` : '',
    payload.verificationCommands?.length
      ? `Suggested verification commands: ${payload.verificationCommands.join(', ')}`
      : '',
    `Required response language: ${language === 'ml' ? 'Malayalam (മലയാളം) with accurate English CLI commands/terms in backticks' : 'English'}`,
    `Learner question: ${payload.message}`,
  ];
  return parts.filter(Boolean).join('\n');
}

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
  };
}

async function queryOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
): Promise<string | null> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.3,
      max_tokens: 450,
    }),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data?.choices?.[0]?.message?.content?.trim();
  return content || null;
}

export async function onRequest(context: { request: Request; env?: PagesEnv }): Promise<Response> {
  const { request, env = {} } = context;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed. Use POST /api/chat.' }), {
      status: 405,
      headers: corsHeaders(),
    });
  }

  let payload: TutorContextPayload;
  try {
    payload = (await request.json()) as TutorContextPayload;
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
      status: 400,
      headers: corsHeaders(),
    });
  }

  const question = (payload.message ?? '').trim();
  if (!question) {
    return new Response(JSON.stringify({ error: 'Question message cannot be empty.' }), {
      status: 400,
      headers: corsHeaders(),
    });
  }

  const language = detectTutorLanguage(question, payload.language);
  const recentHistory = (payload.history ?? [])
    .slice(-4)
    .filter((entry) => entry && (entry.role === 'user' || entry.role === 'assistant') && entry.content?.trim());

  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: BILINGUAL_SYSTEM_PROMPT },
    ...recentHistory.map((entry) => ({ role: entry.role, content: entry.content.trim() })),
    { role: 'user', content: buildContextPrompt(payload, language) },
  ];

  // 1. Prefer free Cloudflare Workers AI binding when bound on Pages
  if (env.AI && typeof env.AI.run === 'function') {
    try {
      const model = env.AI_MODEL || '@cf/meta/llama-3.1-8b-instruct';
      const result = await env.AI.run(model, { messages, max_tokens: 450, temperature: 0.3 });
      const reply = (result?.response ?? result?.result?.response ?? '').trim();
      if (reply) {
        return new Response(
          JSON.stringify({ reply, language, mode: 'cloud', model }),
          { status: 200, headers: corsHeaders() },
        );
      }
    } catch {
      // Fall through to open-source API key or offline deterministic tutor
    }
  }

  // 2. Optional open-source/compatible inference key configured via Pages secrets
  const providers: Array<{ key?: string; endpoint: string; defaultModel: string }> = [
    {
      key: env.GROQ_API_KEY,
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      defaultModel: 'llama-3.1-8b-instant',
    },
    {
      key: env.OPENROUTER_API_KEY,
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      defaultModel: 'meta-llama/llama-3.1-8b-instruct:free',
    },
    {
      key: env.OPENAI_API_KEY,
      endpoint: 'https://api.openai.com/v1/chat/completions',
      defaultModel: 'gpt-4o-mini',
    },
  ];

  for (const provider of providers) {
    if (!provider.key) continue;
    try {
      const model = env.AI_MODEL || provider.defaultModel;
      const reply = await queryOpenAiCompatible(provider.endpoint, provider.key, model, messages);
      if (reply) {
        return new Response(
          JSON.stringify({ reply, language, mode: 'cloud', model }),
          { status: 200, headers: corsHeaders() },
        );
      }
    } catch {
      // Try next provider or fallback offline reply
    }
  }

  // 3. Deterministic zero-cost bilingual fallback so /api/chat always works out of the box
  const offline = buildOfflineTutorReply(payload, language);
  return new Response(
    JSON.stringify({
      reply: offline.reply,
      language: offline.language,
      mode: 'offline-fallback',
      model: 'netgit-bilingual-rules',
    }),
    { status: 200, headers: corsHeaders() },
  );
}
