# NetGit-Academy

Interactive, zero-backend **Network Lab Simulator and Structured Learning Platform** for Web and Desktop — built in the [NetGit](https://net-git.pages.dev/) engineering design system and progressing from **Zero-to-Basics → CCENT → CCNA → CCNP → Hard Security** across **18 dynamic modules** (continuously audited offline lab pack).

> Parent ecosystem: **[NetGit Desktop](https://net-git.pages.dev/)** ([`siyaskc/NetGit`](https://github.com/siyaskc/NetGit))

---

## Core Architecture (Web + Desktop Parity)

Web and Desktop share the exact same React/TypeScript interface, client-side IOS CLI/packet engine, and JSON lab library:

```text
NetGit-Academy/
├── packages/
│   ├── engine/               # Shared client-side simulator, CLI parser, grader, fault injector, progression lock engine
│   └── labs/                 # 18 Module Lessons (theory + quizzes) & audited JSON labs + Offline Pack serializer
├── apps/
│   └── web/                  # Shared React UI (Topology Canvas, Hardware Chassis, Visual Config, Terminal, Learn Panel)
├── desktop/                  # Offline Electron & Python/PyInstaller desktop wrapper + SHA256SUMS generator
├── tests/                    # Automated dynamic-pack verification suite (initial/fault fail + solver pass + XP/Gotcha + OTP)
├── manifest.json             # 18-module metadata, tracks & theme contract
└── netlify.toml              # Static SPA hosting configuration (dist/ + /* -> /index.html)
```

---

## Curriculum Progression (18 Modules · Dynamic Audited Pack)

| Tier | Track ID | Modules | Focus |
| :--- | :--- | :---: | :--- |
| **Tier 0 · Zero-to-Basics** | `ZERO` | 1 – 3 | Network types (PAN/LAN/MAN/WAN), physical media & LEDs, MACs, IPv4 & binary CIDR |
| **Tier 1 · Foundations** | `CCENT` | 4 – 6 | Subnetting, ARP & gateways, IOS CLI modes, `no shutdown`, DHCP & DNS services |
| **Tier 2 · Switching & Routing** | `CCNA` | 7 – 11 | VLANs, 802.1Q trunks, ROAS/SVIs, STP & LACP, static/default routing, single-area OSPF |
| **Tier 3 · Enterprise & WAN** | `CCNP` | 12 – 14 | Multi-area OSPF ABRs, HSRP/VRRP core transit, Static NAT & PAT overload audits |
| **Tier 4 · Hard Security** | `SECURITY` | 15 – 18 | SSHv2/VTY hardening, inter-VLAN ACLs & zone firewall rule order, SIEM triage, IPsec, multi-fault drills |

Each module includes:
- **Learn (Info & Quiz):** Scannable engineering fundamentals with client-side check-your-answer prompts.
- **Lab (Hands-On + 0–100% Tracker):** 27 categorized DSLR hardware assets (`/assets/devices/<id>.webp`), RJ-45 Ethernet default cabling, custom hostnames, Phase breakdown (`Topology`, `Cabling`, `CLI & Security Config`), XP Ranks & non-intrusive `Gotcha!` / `Congrats!` coaching feedback, interactive IOS CLI (`Tab`, `?`, `↑`/`↓`), and secret hints.
- **Custom Sandbox Mode (Open Access):** Dedicated **Sandbox** workbench accessible immediately without sign-in, with starter presets (`Empty Canvas`, `Branch + FortiGate Edge`, `VLAN + Core Switch`, `SOC + SIEM Lab`), quick IP/VLAN/zone fields, **Ping / Run Simulation** hop-by-hop trace, and local Save / Export / Import JSON.

---

## Key Capabilities

- **Open Sandbox + 6-Digit Email OTP Auth:** Custom **Sandbox Mode** is open to all visitors with no login required. **Guided Labs** and the **90-Day Track** use Supabase **6-Digit Email OTP** (`@supabase/supabase-js`) with resend cooldown and an automatic local-dev OTP fallback (`123456`) when `VITE_SUPABASE_URL` is omitted.
- **XP Ranks, Gotcha! Callouts & Review Unlock:** Earn XP for milestones and solved labs (`Packet Rookie` → `Frame Wrangler` → `Route Surgeon` → `Edge Defender` → `NetGit Pro`), catch classic misconfigurations with targeted `Gotcha!` callouts (toggleable in Settings), or enable **Unlock All (Review Mode)** for instructor review alongside JSON Progress Import/Export.
- **Live Simulation & PDU Inspector:** Switch between **Realtime** and **Live Sim** in the header or topology bar to trace frames/packets hop-by-hop with **Src/Dst MAC, Src/Dst IP, TTL, 802.1Q VLAN tag**, and exact **Drop Categories** (`Admin down`, `VLAN/Trunk mismatch`, `Missing route`, `ACL deny`, `Subnet mismatch`, `Security violation`).
- **Snap-to-Port Cabling Integrity:** Bounded canvas zoom (`75%–200%`) and drag-pan, magnetic snap-to-port rings (`24px` radius), duplicate port-pair prevention, wired/wireless/console media enforcement, automatic link cleanup on device removal, and synchronized port LEDs (`linkup` / `notconnect` / `err-disabled`).
- **Offline Lab Pack & SHA-256 Verification:** Export a self-contained SHA-256 signed `netgit-academy-offline-pack.json` from the UI or CLI for air-gapped desktop study.

---

## UI Design System

- **Background / Surfaces:** Matte Charcoal-Black (`#0E0E12`), structured panels (`#14141B` / `#1A1A23`), `1px` hairline borders (`rgba(255,255,255,0.08)`).
- **Accent Palette:** Electric Violet (`#7C3AED` / `#8B5CF6`) used strictly for active controls/CTAs, Emerald (`#10B981`) for pass/link-up, Amber (`#F59E0B`) for warnings/locks, Red (`#EF4444`) for drops/fail.
- **Typography & Identity:** `Inter` UI + `JetBrains Mono` CLI/IP readouts paired with the minimalist **NetGit three-dot SVG logo** (`public/logo-3dot.svg`).

---

## Local Development, Testing & Builds

### 1. Web App (Development & Production)
```bash
npm install
npm run dev:web        # Start Vite dev server
npm run test:engine    # Verify dynamic lab pack, 90-Day sprints, XP/Gotcha engine, OTP auth, Voice Mentor, cabling & Live Sim
npm run build          # Type-check & build dist/ (also exposed as npm run build:web)
npm run build:web      # Explicit web production bundle into dist/
```

Optional Supabase Email OTP environment variables (see `.env.example`):
- `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`

### 2. Regenerate Dynamic Labs & Build Desktop Offline Pack
```bash
npm run generate:labs  # Deterministically regenerate packages/labs/*.json and solver fixtures
npm run build:desktop  # Build dist/, package desktop/dist-pack/netgit-academy-offline-pack.json, write desktop/SHA256SUMS.txt
```

### 3. Downloadable Desktop App & Attaching GitHub Releases
Build artifacts (`dist/`, `release/`, `release-desktop/`, `desktop/src-tauri/target/`, `.wrangler/`) stay excluded from Git via `.gitignore`.

**Electron wrapper (`desktop/`):**
```bash
npm run build:desktop
cd desktop
npm install
npm run start          # Launch Electron desktop window against local dist/
npm run dist:win       # Output Windows Setup + Portable (.exe) into ../release/
npm run dist:linux     # Output Linux .AppImage + .deb (Ubuntu/Debian/Kali) + .tar.gz into ../release/
```

**Python / PyInstaller standalone launcher (`desktop/launcher.py`):**
```bash
python desktop/launcher.py
# Or bundle standalone executable:
pyinstaller desktop/netgit-academy.spec
```

**Publishing Desktop Installers on GitHub Releases:**
1. Trigger the multi-OS `.github/workflows/release-desktop.yml` pipeline via a version tag push (or manual `workflow_dispatch`):
   ```bash
   git tag v5.4.0 && git push origin v5.4.0
   ```
2. GitHub Actions builds across two runners:
   - `windows-latest`: `NetGit-Academy-5.4.0-win-x64-Setup.exe` and `NetGit-Academy-5.4.0-win-x64-Portable.exe`
   - `ubuntu-latest`: `NetGit-Academy-5.4.0-linux-amd64.deb` (Ubuntu / Debian / Kali), `NetGit-Academy-5.4.0-linux-x86_64.AppImage`, and `NetGit-Academy-5.4.0-linux-x86_64.tar.gz`
   - Both runners + `netgit-academy-offline-pack.json` converge into `publish-release`, generating clean LF `release/SHA256SUMS.txt` and publishing `/releases/latest`.
3. Verify checksums locally:
   - Windows PowerShell (Release installer): `Get-FileHash NetGit-Academy-5.4.0-win-x64-Setup.exe -Algorithm SHA256`
   - Linux / macOS (Release directory): `sha256sum -c SHA256SUMS.txt`
   - Local repo offline pack (`desktop/`): `cd desktop && sha256sum -c SHA256SUMS.txt`

### 4. Cloudflare Pages (GitHub Auto-Deploy) & Static Hosting
Configure **Cloudflare Pages** (Connect to Git -> `siyaskc/NetGit-Academy`) with these exact settings:

- **Framework preset:** `Vite`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Root directory:** `/` *(or `apps/web` if deploying a standalone monorepo web package)*
- **Environment variable:** `NODE_VERSION=20`

`.nvmrc` (`20`), `vite.config.ts` (`base: "/"`), and `public/_redirects` (`/* /index.html 200`) are preconfigured so all SPA routes resolve cleanly on Cloudflare Pages without 404 errors. `netlify.toml` (`command = "npm run build"`, `publish = "dist"`, `/* -> /index.html`) is also preserved for Netlify deployments.

---

## References & Non-Affiliation Disclaimer

Lab topics and workflows are independently authored and grounded in public domain / open networking engineering specifications:
- Public Cisco CCNA (`200-301`) and CCNP ENCOR (`350-401`) exam topic blueprints
- Containerlab declarative topology conventions ([`containerlab.dev`](https://containerlab.dev/))
- Browser simulator interactive learning ergonomics (Packet Tracer & NetDrill patterns)

*Disclaimer: NetGit-Academy is an independent educational simulator. Cisco, CCENT, CCNA, CCNP, IOS, and Packet Tracer are trademarks of Cisco Systems, Inc. This project is not affiliated with, endorsed by, or sponsored by Cisco Systems, Inc.*
