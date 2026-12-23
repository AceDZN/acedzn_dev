# Product Requirements Document (PRD)
# Alex's 3D Engineering Lab — `acedzn.dev` Redesign

| Field | Value |
| :--- | :--- |
| **Product Name** | Alex's 3D Engineering Lab (`acedzn.dev`) |
| **Owner** | Alex Sindalovsky (AceDZN) — UI/UX Developer, Context Engineer & VP R&D, Tel Aviv, Israel |
| **Document Version** | 1.0 (Build-Ready) |
| **Date** | December 18, 2026 |
| **Status** | Approved Concept — Ready for Phase 1 Implementation |
| **Existing Production Site** | `https://www.acedzn.dev/en` & `https://www.acedzn.dev/he` (Bilingual EN / HE) |

---

## 1. Executive Summary & Product Vision

### 1.1 Vision & Positioning
`acedzn.dev` is the personal developer portfolio and interactive engineering showcase of **Alex Sindalovsky (AceDZN)** — a hands-on R&D leader with 20+ years in software engineering, 10+ years leading teams, currently **VP R&D at TinyTap (GoEddy)** and **Founder & Developer of Workbook (החוברת)**.

- **Current Brand Tagline (preserved):** *"Building things that make learning fun."*
- **Current Bio Subline (preserved):** *"I lead engineering teams and build digital products at the intersection of education, technology, and meaningful play."*
- **Four Core Pillars:** **Web Developer**, **Tech Leader**, **EdTech Builder**, **AI Tinkerer**.

The redesigned `acedzn.dev` transforms this identity into **"Alex's 3D Engineering Lab"**: a clean, museum-grade, well-lit 3D workbench starring a **stylized, procedural-IK 3D character of Alex**. Every section of the portfolio lives as a tactile, physical desk station that visitors can inspect, toggle, plug in, or play with—demonstrating real-time 3D engineering, inverse kinematics, custom shaders, physics, and WebAudio synthesis directly in the browser, while keeping a crisp, senior, effortless path for recruiters.

### 1.2 Product Goals
1. **Unmistakable Technical Craft:** Showcase genuinely hard-to-build frontend & creative engineering (real-time procedural IK, custom GLSL/WGSL/TSL shaders, rigid-body physics, procedural WebAudio, smooth camera choreography) that immediately signals senior/staff/VP-level taste and execution.
2. **Sub-10-Second Recruiter Usability:** A hiring manager or recruiter must be able to scan Alex's role, impact, career timeline, featured projects, and download `/Alex_Sindalovsky_CV.pdf` in under 10 seconds—either via the always-on top HUD or the one-click **Plain Resume** mode.
3. **Playful, Memorable Storytelling:** Honor Alex's "meaningful play" philosophy—from plugging physical project cartridges into a console to booting a 2014-era CRT/VHS deck of his early freelance showcase videos, to flipping a guarded red switch to "Break Production."
4. **Zero-Friction Content Maintainability:** Adding a new side project, case study, blog note, or archive video must require editing only a JSON/MDX content file—zero 3D modeling or Blender re-exports.
5. **Bilingual & AI-Discoverable Continuity:** Preserve `acedzn.dev`'s existing English (`/en`) and Hebrew RTL (`/he`) support and add agent-first discoverability (`/llms.txt`, structured JSON-LD) aligned with Alex's Context Engineering specialty.

### 1.3 Explicit Non-Goals (Anti-Cliché Guardrails)
To keep the experience fresh, senior, and genuinely impressive, the redesign will **explicitly avoid**:
- **No drivable 3D cars/jeeps** navigating a barren terrain (overdone Bruno Simon cliché).
- **No generic retro Windows 95 / macOS desktop OS** full of draggable fake windows.
- **No basic 2D side-scrolling platformer** or Mario-style resume game.
- **No dark-neon "cyberpunk hacker" clutter** or noisy, low-taste cartoon visuals.
- **No mandatory 3D gatekeeping:** Users on mobile, screen readers, low-power laptops, or in a rush must never be trapped waiting for WebGL to load just to read Alex's CV or contact him.

### 1.4 Target Personas

| Persona | Primary Need | Key User Journey | Success Metric |
| :--- | :--- | :--- | :--- |
| **A. Technical Hiring Manager / Recruiter / Executive** | Verify seniority, leadership scope (VP R&D, ~50-person AI transformation, 0-to-1 founder), stack depth, and contact info fast. | Lands on site -> scans hero + top HUD -> clicks `Resume` or toggles **Plain Resume** -> downloads PDF or clicks `web@acedzn.com` / LinkedIn. | Time-to-CV < 5s; PDF download or contact click within 30s; zero WebGL friction. |
| **B. Fellow Engineer / Founder / Curious Visitor** | Inspect real technical craft, test interactive toys, explore Workbook/FuzzBox/Tapecut/GoEddy architecture, and have fun. | Watches 3D Alex track cursor -> flips the 4 Pillars switches -> drags a cartridge into the console -> watches CRT archive -> hits "Break Production" red button. | Avg. session > 90s; >= 3 station interactions; high shareability on X/LinkedIn. |

### 1.5 Success Criteria (Launch Readiness)
- **Performance:** Sustained 60 FPS on modern desktop (M-series / mid-range GPU), >= 30 FPS on mobile hero or graceful static fallback; LCP < 2.0s for HUD + shell.
- **Accessibility:** Full keyboard navigation across all 6 stations, `prefers-reduced-motion` support, WCAG AA contrast on all UI overlays and Plain Resume mode.
- **Reliability:** Clean WebGL context-loss recovery and automatic fallback to Plain Resume mode on unsupported devices.
- **Parity:** 100% of verified projects, CV entries, social links, and EN/HE copy from current `acedzn.dev` preserved and upgraded.

---

## 2. Visual Direction & Audio Identity

### 2.1 Visual Aesthetic: "Museum-Grade Tactile Workbench"
The lab should feel like an expensive physical industrial-design diorama—inspired by Teenage Engineering hardware, Dieter Rams / Braun tactile switches, and high-craft matte vinyl / refined papercraft miniatures.

- **Material Language:**
  - **Matte Vinyl / Soft-Touch Polymer** for 3D Alex, switches, and cartridges (high roughness `0.65–0.85`, subtle subsurface-like rim lighting, beveled edges that catch soft specular highlights).
  - **Brushed Anodized Aluminum & Warm Birch/Walnut Wood** for the desk surface, console faceplate, and clipboard clip.
  - **Subtle Micro-Grain / Paper Texture** on the corkboard index cards, clipboard sheet, and thermal receipt paper.
- **Lighting & Atmosphere:**
  - Warm studio / golden-hour key light casting soft contact shadows (`PCFSoftShadowMap` or baked AO + dynamic soft shadow on moving objects).
  - Cool skylight fill + subtle rim light to separate 3D Alex cleanly from the backdrop.
  - Post-processing kept ultra-restrained: subtle SSAO/N8AO for contact grounding and whisper-quiet selective bloom (only on LEDs, CRT phosphor, and Red Alert strobe).
- **Color Palette (Base + Pillar Accent Shifts):**
  - **Lab Neutral Base:** Warm off-white/stone backdrop (`#F4F1EA`), natural desk wood (`#D8C3A5`), matte charcoal hardware (`#1F2328`), crisp ink typography (`#111315`).
  - **Dynamic Pillar Accent Lighting (subtle desk lamp & LED tint shift):**
    - *Web Developer:* Crisp Cobalt / Cyan (`#2563EB`)
    - *Tech Leader:* Warm Amber / Brass (`#D97706`)
    - *EdTech Builder:* Playful Emerald / Mint (`#059669`)
    - *AI Tinkerer:* Electric Violet / Indigo (`#7C3AED`)
  - **Alert State ("Break Production"):** Crimson strobe (`#DC2626`) transitioning to Build-Green (`#16A34A`) on recovery.

### 2.2 Procedural WebAudio Micro-SFX Identity
All sound effects are synthesized client-side using the **Web Audio API** (zero external MP3 audio bloat, instant latency, dynamic pitch variation):
- **Default State:** **Muted by default** (or subtle opt-in banner/pill in Top HUD: `Sound: Off / On`) to respect browser autoplay policies and office/recruiter environments. One click enables/mutes globally and persists in `localStorage`.
- **Sound Palette:**
  - *Pillar Toggle Switch:* Crisp mechanical click (short filtered noise burst + 1.8kHz pitched transient).
  - *Cartridge Hover / Drop / Slot:* Hollow plastic clunk + low-pass thud + subtle spring latch click.
  - *Console Power On:* Warm analog synth startup chime (3-note major-9th arpeggio).
  - *CRT Power On / Off:* Classic high-voltage degauss hum + soft static crackle + tube collapse chirp.
  - *Thermal Printer:* Stepper-motor rhythmic whir + crisp paper tear noise burst.
  - *Break Production Alarm:* Playful low-fi klaxon pulse (not harsh) + rapid keyboard/wrench clicks during patch + cheerful green-build chime.

---

## 3. Information Architecture, Routing & Always-On Top HUD

### 3.1 Always-On Top HUD (Minimal, Persistent)
A clean, translucent floating top bar (`height: 52px`, `backdrop-filter: blur(12px)`) remains accessible at all times above the 3D canvas:

- **Left:** Brand mark — `AceDZN` (click resets camera to Overview / Station 1).
- **Center (Quick-Jump Station Pills):**
  1. `About` (Station 1 — 3D Alex & 4 Pillars)
  2. `Projects` (Station 2 — Cartridge Console & Side Projects)
  3. `Archive` (Station 3 — Retro CRT / VHS Deck)
  4. `Resume` (Station 4 — Clipboard & Thermal Printer)
  5. `Notes` (Station 5 — Corkboard / Field Notebook)
  6. `Contact` (Station 6 — Comms Terminal & Lanyard)
- **Right (Utility Controls):**
  - **Sound Toggle** (Mute / Unmute icon + subtle active equalizer bar).
  - **Language Toggle** (`EN` / `HE` — switches locale and `dir="ltr"` / `dir="rtl"` for HUD, drawers, and Plain Resume).
  - **Plain Resume Toggle** (High-contrast pill button: `Plain Resume` <-> `3D Lab`) — instantly switches to full semantic HTML view with zero WebGL overhead.

### 3.2 Deep-Link Routing & URL Architecture
Every station, project, and mode must have a clean, shareable, SEO-indexable URL. Existing `acedzn.dev` routes should redirect or map cleanly so no inbound links break:

| Route | Behavior |
| :--- | :--- |
| `/[locale]` (`/en`, `/he`) | Loads 3D Lab Overview (Station 1 framed) with SSR metadata & semantic fallback. |
| `/[locale]/projects` or `/[locale]#projects` | Flies camera to Station 2 (Cartridge Console) and opens Projects overview. |
| `/[locale]/projects/[slug]` (e.g. `/en/projects/workbook`, `fuzzbox`, `tapecut`, `goeddy`, plus Workbook sub-apps) | Flies camera to Station 2, auto-inserts matching cartridge, and opens the case-study drawer (also renders full SSR HTML for SEO/crawlers). |
| `/[locale]/archive` or `/[locale]#archive` | Flies camera to Station 3 (Retro CRT) and opens the VHS Time Capsule. |
| `/[locale]/cv` or `/[locale]/resume` | Opens Plain Resume mode directly (preserving existing `/en/cv` & `/he/cv` URLs!) with an option to "Enter 3D Lab". |
| `/[locale]/notes` or `/[locale]/notes/[slug]` | Flies camera to Station 5 (Corkboard) and opens the selected note/post. |
| `/[locale]#contact` | Flies camera to Station 6 (Comms Terminal & Lanyard). |
| `/Alex_Sindalovsky_CV.pdf` | Direct static download of the PDF resume (already live on `acedzn.dev`). |
| `/llms.txt` | Machine-readable Markdown summary of Alex's bio, CV, projects, and links for AI agents. |

---

## 4. Detailed Functional Specs for the 6 Interactive Desk Stations

### Station 1: Centerpiece — Procedural-IK 3D Alex & "4 Pillars" Switchboard (About)
**Position on Desk:** Center-stage behind the main workbench mat.

- **Stylized 3D Character of Alex:**
  - Modeled as a clean, matte-vinyl / designer-toy stylized representation of Alex (referencing `https://www.acedzn.dev/alex-profile.jpeg` — friendly, approachable, senior creative-tech vibe).
  - **Real-Time Procedural Inverse Kinematics (IK) — Not Static Canned Loops:**
    - *Eye & Head Cursor Tracking:* Smooth damped quaternion slerp on neck/head bones and eye targets toward the user's 3D-projected mouse cursor (clamped to natural anatomical limits so it never breaks/twists unnaturally).
    - *Hand Reach & Grab IK:* 2-bone analytical IK solver on left and right arms allowing Alex's hands to physically reach toward active desk props, flip switches, grab cartridges, or wave at the visitor.
    - *Idle Micro-Behaviors:* Procedural breathing (subtle chest/shoulder oscillation), periodic natural blinks, occasional glance down at his current prop, and weight shifting.
    - *Smooth State Blending:* Finite State Machine (FSM) blending between `IDLE`, `INSPECT_PILLAR`, `WALK_TO_CONSOLE`, `FLIP_SWITCH`, `WAVE_CONTACT`, and `PANIC_FIX_BUG`.
- **The "4 Pillars" Physical Switchboard:**
  - Mounted on the front-left of the workbench mat: 4 tactile toggle switches with engraved labels and status LEDs.
  - Clicking any switch physically animates the toggle lever, triggers a mechanical click SFX, smoothly shifts the lab's accent lighting, swaps the 3D prop in Alex's hands, and displays a concise, non-intrusive floating About card:

| Pillar Switch | EN / HE Copy (Verified from `acedzn.dev`) | 3D Prop in Alex's Hands | Accent Tint |
| :--- | :--- | :--- | :--- |
| **1. Web Developer** | *"Building fast, scalable interfaces with clean and maintainable code."* (`מפתח ווב`) | Miniature glowing translucent UI wireframe / ergonomic split keyboard | Cobalt `#2563EB` |
| **2. Tech Leader** | *"Leading teams and shipping products that make an impact."* (`מוביל טכנולוגיה`) | Mini architectural roadmap board / conductor baton & team nodes | Amber `#D97706` |
| **3. EdTech Builder** | *"Creating playful learning experiences that empower kids."* (`בונה EdTech`) | Playful geometric puzzle blocks / mini interactive globe | Emerald `#059669` |
| **4. AI Tinkerer** | *"Exploring AI-augmented workflows and building real-world tools."* (`חוקר AI`) | Glowing multi-agent node cube / MCP connector module | Violet `#7C3AED` |

---

### Station 2: The Cartridge Console (Featured Projects & Side Projects)
**Position on Desk:** Mid-left workbench zone.

- **Hardware Design:** A sleek, matte-charcoal/off-white desktop cartridge console with a slanted top slot, a physical power toggle, a crisp mini status screen, and 4 standing tactile cartridges beside it—plus an expandable **Side Projects Tray** next to the console.
- **Interaction Flow:**
  1. **Hover:** Cartridge gently lifts `1.5cm` with a subtle shadow shift and displays a floating tooltip (Project name + 1-line hook).
  2. **Select (Click or Drag-and-Drop into Slot):**
     - Cartridge arcs smoothly into the console slot with a satisfying latch clunk SFX.
     - **3D Alex Choreography:** Alex turns/steps toward the console, reaches out via hand IK, and flips the console's physical power switch.
     - **Camera & Drawer:** Camera smoothly eases to frame the console on the left ~40% of the viewport while a crisp, readable **Slide-Over Case Study Drawer** opens on the right ~60% (with overview, problem/solution, tech stack badges, key features, architecture highlights, screenshots/demo, and live URL button).
  3. **Eject:** Clicking "Eject" or closing the drawer pops the cartridge back to its rack and returns the camera to overview.

- **The 4 Featured Cartridges (Verified Data from `acedzn.dev`):**
  1. **Workbook (`החוברת`)** — `https://www.workbook.co.il`
     - *Cartridge Visual:* Emerald/white cartridge with embossed Hebrew/book motif and a glowing "MCP Hub" pin badge.
     - *Summary:* Hebrew learning network aligned with the Israeli Ministry of Education curriculum (grades 7–9), featuring ~1,100 interactive lesson modules, 800+ practice pages, AI practice/dictation generators, an `eve`-based multi-agent practice creator, federated MCP servers (23 tools), a ChatGPT plugin, WebMCP tools, and paid subscriptions.
     - *Stack:* Turborepo, Next.js, TypeScript, OpenAI, Google Gemini, `eve`, OpenAI Agents SDK, Vercel AI Gateway, MCP / WebMCP, Convex, Clerk, Three.js, PostHog LLM Analytics.
     - *Sub-Network Drawer Section:* Expandable "Part of the Network" mini-cards inside the Workbook drawer linking to its 9 sub-apps already on `acedzn.dev`: **Touch Typing**, **Dictation**, **Game Generators**, **Practice Pages**, **Subject Games** (**Math Games**, **Geography Games**, **Science Games**, **English Games**).
  2. **FuzzBox** — `https://fuzzbox.acedzn.dev/`
     - *Cartridge Visual:* Matte charcoal audio cartridge with a **mini live GPU/canvas FFT audio visualizer strip** embedded on its label.
     - *Summary:* Native Android music player built with Kotlin & Jetpack Compose for folder-first listening, featuring a custom 10-band EQ/DSP pipeline, OpenGL ES 3 & AGSL shader visualizers (Winamp-inspired preset engine with beat-driven Autopilot), synced lyrics (LRC/LRCLIB), MP3/FLAC tag editing with optional AI-assisted corrections, Android Auto, and link downloads (SoundCloud, YouTube, X, Facebook). Zero ads, zero account required.
     - *Stack:* Kotlin, Jetpack Compose, Media3 / ExoPlayer, Coroutines & Flow, Room, DataStore, WorkManager, OpenGL ES 3, AGSL Shaders, Custom DSP & FFT, Storage Access Framework.
  3. **Tapecut** — `https://tapecut.acedzn.dev/`
     - *Cartridge Visual:* Retro-modern cassette/tape-reel cartridge with animated dual mini-reels and a crisp waveform label.
     - *Summary:* Browser-based audio studio for sampling, multitrack clip editing (trim, split, duplicate, fades, per-clip gain), and 16-bit WAV / 128–320 kbps MP3 export via Web Workers (`lamejs`), with IndexedDB auto-save, a shared Web Audio / `OfflineAudioContext` scheduler, and optional link imports.
     - *Stack:* Next.js, TypeScript, Zustand, Web Audio API, `OfflineAudioContext`, Web Workers, `lamejs`, IndexedDB, Canvas 2D, Clerk.
  4. **GoEddy** — `https://www.goeddy.com`
     - *Cartridge Visual:* Friendly violet/blue cartridge with an animated real-time voice-waveform badge.
     - *Summary:* TinyTap's flagship AI-powered digital tutor (led end-to-end by Alex as VP R&D) — an adaptive AI avatar named Eddy teaching languages, homework, and hobbies through real-time voice conversations, games, role-plays, and stories on a CEFR-based curriculum.
     - *Stack:* AI/ML, Voice AI, AI Avatars, Real-time Agents, Adaptive Learning, EdTech.

- **Side Projects Tray (Data-Driven Expandable Slot):**
  - A sleek flat desk tray adjacent to the console holding low-profile "mini-chips" / SD-card modules.
  - Clicking the tray opens a clean grid overlay of smaller experiments, open-source tools, and future additions.
  - **Zero-3D-Re-Export Rule:** Driven purely by `content/side-projects.json` (or MDX). The 3D tray procedurally instances up to `N` generic chip meshes based on array length and applies canvas-generated labels dynamically.

---

### Station 3: The Retro CRT / VHS Deck (15-Year Freelance YouTube Archive)
**Position on Desk:** Back-left corner of the workbench (gives visual depth and nostalgic contrast against the modern console).

- **Hardware Design:** A compact, tasteful vintage Sony-PVM-style mini-CRT monitor stacked atop a slim VHS tape deck with a small rack of labeled mini-VHS tapes beside it.
- **Custom CRT Shader:** Clicking the CRT powers it on with a realistic warm-up flash (horizontal line expanding to full frame), subtle RGB phosphor subpixel grille, gentle barrel curvature, and animated scanlines.
- **Content & Framing — "Time Capsule / Origin Story":**
  - **Verified Channel:** **AceDesigns - אלכס סינדלובסקי תיק עבודות** (`https://youtube.com/@acedzn`, 22 public videos).
  - **Narrative Framing:** Positions the archive as proof of **20+ years of longevity and craft**—from building websites in 11th grade (surviving the 2002 dot-com bust) and running his own Israeli freelance web studio (*AceDesigns*) in the early 2010s, to leading white-label global loyalty storefronts (*Initial Rewards*), all the way to architecting multi-agent AI platforms today.
  - **Curated VHS "Tapes" (Real Verified Videos from `youtube.com/@acedzn`):**
    - **Tape 01 — *AceDesigns Freelance Era (~2013–2014)*:** Brand & Web Promotion Reel (*אלכס סינדלובסקי | קידום ומיתוג עסקים ברשת*), HLC Video Intro (*אינטרו - פתיח וידאו לחברת HLC*), and Israeli client web showcases (*Coral Island*, *Raygler Group*, *SirTermi*, *Infinity Music*, *Einav De-Levi Interior Design*, *Bonei Binyan*, *Sterile*, *Aviadogs*, *AquaDepot*, *Perek-B*, *Studio Limor Ben Yosef*).
    - **Tape 02 — *Global Loyalty & E-Commerce Era (~2014–2016)*:** *Initial Rewards* Lottery Site, promotional & affiliate stores for *Mecca Bingo*, *GameSparks*, *Middlesex University*, *GiocoDigitale*, *GMS*, and customer coupon platforms for *Virgin Casino*, *Gala Bingo*, and *Mansion*.
  - **Interaction:** Selecting a VHS tape plays a quick tape-insert animation, switches the CRT channel with brief static, and opens a clean modal with a lazy-loaded YouTube embed (`youtube-nocookie.com`), original era year badge, short retrospective caption ("What I learned / Then vs. Now"), and a direct link to `https://youtube.com/@acedzn`.
  - *(Note: Exact YouTube video IDs for the curated subset of the 22 videos will be fetched via YouTube Data API / `yt-dlp` or selected by Alex prior to Phase 4.)*

---

### Station 4: Desk Clipboard & Thermal Printer (Resume / CV)
**Position on Desk:** Mid-right workbench zone.

- **Physical Clipboard:**
  - Brushed-aluminum clip holding crisp paper sheets with a subtly rendered typographic texture.
  - Clicking frames the clipboard and opens a clean, scannable **Resume Overlay** (sharing the exact same data model as **Plain Resume** mode) featuring verified career data from `https://acedzn.dev/en/cv`:
    - **Professional Summary:** 20+ years software engineering, 10+ years team leadership, VP R&D at TinyTap (GoEddy), ~50-person AI adoption, Founder of Workbook (~1,100 lesson modules).
    - **Structured Career Timeline:**
      1. **TinyTap (GoEddy)** — VP R&D (`05/2025 – Present`) & Web Development Team Lead (`08/2020 – Present`, promoted from Senior Frontend Developer).
      2. **Workbook (החוברת)** — Founder & Developer (`12/2025 – Present`).
      3. **Wibbitz** — Senior Frontend Developer (`05/2019 – 07/2020`, Tel Aviv).
      4. **Magisto** — Web Developer (`07/2016 – 04/2019`, Ness Ziona).
      5. **Initial Rewards** — Lead Frontend Developer (`05/2014 – 06/2016`, Tel Aviv).
      6. **Modlin Online Services** — Lead Frontend Developer (`11/2011 – 04/2014`, Ramat Gan).
    - **Categorized Skills Matrix:** Leadership, AI & Agents, AI Platforms, Engineering.
    - **Education & Languages:** Multi-Agent Systems course, iOS/Android App Development (HackerU 2014–2015), Hadassim High School (Photography & Video Editing major); Hebrew (Native), English (Professional).
- **Mini Thermal Receipt / PDF Printer:**
  - Sits directly beside the clipboard with a glowing green "Ready" LED and a physical "PRINT CV" button.
  - **Interaction:** Clicking "Print Resume" (either in 3D or inside the Resume overlay) triggers a 1.2-second stepper-motor whir SFX, extrudes a curved stylized receipt paper out of the 3D printer slot ("ALEX SINDALOVSKY // CV.PDF // READY"), and immediately triggers a clean browser download of `/Alex_Sindalovsky_CV.pdf`.

---

### Station 5: Field Notebook / Corkboard (Blog & Social Highlights)
**Position on Desk:** Wall-mounted minimalist corkboard / pegboard directly behind the workbench (visible in overview without crowding the desk).

- **Design:** A refined framed cork/felt pinboard displaying 3–6 pinned tactile index cards (with slight natural rotation and brass pushpins). Designed to look intentionally curated and rich even with just 3–6 items.
- **Content Types (MDX/JSON-backed):**
  - Short technical deep-dives (e.g., Context Engineering, Federated MCP architectures, building `eve`-based multi-agent pipelines, procedural IK in R3F).
  - Curated social post highlights (linking out to X `@AceDZN` or LinkedIn posts with a concise takeaway card).
- **Interaction:**
  - Hovering a pinned card gently lifts its bottom corner.
  - Clicking zooms toward the pinboard and opens a clean, distraction-free reader drawer (MDX rendered with syntax highlighting, reading time, tags, and share link).
  - Adding a new `.mdx` file automatically pins a new card to the board up to the configured grid slots, with an "All Notes" archive button for overflow.

---

### Station 6: Comms Terminal, Physics Lanyard & "Break Production" Easter Egg (Contact, Socials & Fun)
**Position on Desk:** Front-right corner of the workbench (Comms Terminal + Red Button) and hanging from the right edge of the desk/board (Physics Lanyard).

- **Swinging Physics Lanyard Badge:**
  - A realistic ID badge ("ALEX SINDALOVSKY // AceDZN // VP R&D & Context Engineer // Tel Aviv") suspended on a woven strap simulated via a `@react-three/rapier` revolute/spherical joint chain.
  - Users can **flick, drag, or toss** the badge with their cursor/finger and watch it swing and settle naturally with damping.
- **Mini Comms Terminal:**
  - Compact hardware communicator with one-click actions (all verified from `acedzn.dev`):
    - **Copy Email:** `web@acedzn.com` (with instant "Copied!" LED flash + toast; optional `alex@acedzn.com` on CV).
    - **Social Links:**
      - LinkedIn: `https://www.linkedin.com/in/alexsindalovsky/`
      - GitHub: `https://github.com/AceDZN`
      - X: `https://x.com/AceDZN`
      - YouTube: `https://youtube.com/@acedzn`
    - **Lightweight Contact Form:** Inside the drawer (Name, Email, Message) with honeypot spam protection and serverless delivery (e.g., Resend / Formspree — `[TBD — Alex to choose provider]`).
- **"Break Production" Guarded Red Button (Signature Easter Egg):**
  - A tactile **flip-top transparent safety cover** protecting a glossy crimson arcade button labeled `DO NOT PUSH (PROD)`.
  - **Step 1 (Flip Cover):** Clicking the safety guard flips it open with a crisp hinge click.
  - **Step 2 (Press Button):**
    - Lab lighting snaps to **Red Alert** pulsing strobe; console LEDs flicker amber/red.
    - **Physics Chaos:** 6–10 floating/bouncing wireframe "BUG" rigid-body cubes (`404`, `NaN`, `OOM`, `CORS`) spawn above the desk via Rapier physics and scatter across the workbench.
    - **3D Alex Response:** Alex enters `PANIC_FIX_BUG` state, grabs a mini wrench/laptop, and actively pathfinds/reaches toward the nearest bug cubes to "patch" them (each patched cube pops into green confetti particles).
    - **Optional "Scale Up (Spawn Clones)" Toggle:** A small secondary switch beside the red button (`x1` / `x4 AGENTS`) spawns **2–3 mini rigged 3D Alex clones** using lightweight **boids/steering pathfinding** (seek nearest bug + separation force so clones don't overlap) to swarm and fix production together—a playful nod to Alex's multi-agent work!
    - **Resolution:** Once all bugs are patched (~6–8 seconds), lab lighting returns smoothly to warm studio lighting with a **Green Build (`200 OK`)** flash, a celebratory chime, and Alex wiping his brow / giving a thumbs-up. Includes a manual "Reset Lab" button if the user wants to stop early.

---

## 5. Dual-Mode Architecture: Plain Resume, Mobile, & Accessibility

### 5.1 Plain Resume Mode (Zero-WebGL Fast Path)
- Accessible in one click from the Top HUD (`Plain Resume`), directly at `/en/cv` or `/he/cv`, or via query param `?mode=plain`.
- **Implementation:** Completely unmounts (or never initializes) the WebGL canvas when active. Renders clean, editorial-grade semantic HTML (`<main>`, `<article>`, `<section>`) with Tailwind typography.
- **Content Included:** Bio & 4 Pillars, Featured Projects (with live links & stacks), Full Career Timeline & Skills Matrix, YouTube Archive summary, Notes list, Contact links, and a prominent **Download PDF (`/Alex_Sindalovsky_CV.pdf`)** + **Print (`window.print()` with `@media print` CSS)** button.
- **Preference Persistence:** Respects URL route first; remembers user toggle during session.

### 5.2 Mobile Responsive Strategy
3D workbenches with 6 spatial stations are frustrating to pinch-pan on small touchscreens. Therefore, mobile (`< 768px` or low-tier GPU detection) uses a **Hybrid Native-Scroll Architecture**:
- **Top Hero Card:** A lightweight, compact 3D viewport (`height: 300px–360px`) showcasing **3D Alex + the 4 Pillars switcher** (touch-interactive, capped DPR `1.5`, simplified lighting, no heavy post-processing).
  - *Low-Power / WebGL-Unavailable Fallback:* Automatically swaps the hero to a crisp, pre-rendered high-res WebP/AVIF portrait of 3D Alex in the lab.
- **Below the Fold:** Fast, native-scroll tappable cards for Featured Projects (with cartridge-styled headers), Side Projects, Retro Archive videos, Career Timeline + Print/Download CV, Notes, and Contact—giving mobile visitors 100% of the content at 60fps native scroll speed.

### 5.3 Accessibility & Resilience
- **`prefers-reduced-motion: reduce`:** Disables camera fly-throughs (uses instant crossfades), pauses idle bobbing/strobes, and defaults "Break Production" to a static fun badge instead of flashing lights.
- **Keyboard Navigation:** All 6 stations are exposed in an accessible DOM overlay (`sr-only` / focusable station nav + Top HUD) with logical `Tab` order, `Enter`/`Space` activation, and `Esc` to close any drawer and return focus.
- **ARIA & Screen Readers:** The `<canvas>` carries `aria-hidden="true"` while semantic HTML controls and drawers mirror 100% of interactive state and content.
- **WebGL Context-Loss Recovery:** Listen for `webglcontextlost` on the canvas; show a subtle non-blocking banner offering instant reload or one-click switch to **Plain Resume** mode.

---

## 6. Technical Architecture & Stack Recommendation

### 6.1 Recommended Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | **Next.js 15+ (App Router) + TypeScript** | Matches Alex's daily stack (`Workbook`, `Tapecut`), enables SSR/SSG for SEO & Plain Resume, seamless i18n (`/en`, `/he`). |
| **Styling & UI** | **Tailwind CSS v4 + Radix UI / shadcn primitives** | Accessible drawers, modals, focus traps, RTL (`dir="rtl"`) logical properties (`ps-`, `pe-`, `ms-`). |
| **3D Engine** | **Three.js + React Three Fiber (`@react-three/fiber`) + `@react-three/drei`** | Declarative scene graph, huge ecosystem, clean React state integration. *Optional progressive upgrade path:* Three.js `WebGPURenderer` with automatic WebGL2 fallback once R3F WebGPU stability is verified in Phase 2. |
| **Physics** | **`@react-three/rapier`** (WASM Rapier3D) | Rock-solid rigid bodies and joints for the swinging lanyard badge, cartridge drop feel, and "Break Production" bug cubes. |
| **Procedural IK** | **Custom 2-Bone Analytical IK + Damped Look-At Solver** (in `useFrame`) | Zero-bloat, deterministic, 60fps-safe, easy to tune for stylized proportions (head/eyes/arms) without fighting heavy generic IK libraries. |
| **Animation & Camera** | **GSAP** (or `maath` damp + Framer Motion for UI drawers) | Silky-smooth camera target/position splines between the 6 stations and crisp drawer transitions. |
| **Audio** | **Native Web Audio API** (custom lightweight synth module) | Zero audio asset downloads, procedural pitch variation, instant response. |
| **Content Layer** | **Typed JSON + MDX** (`content/` directory validated with **Zod**) | Zero-CMS overhead, Git-versioned, strictly typed, adding projects/notes requires zero 3D work. |
| **i18n** | `next-intl` (or lightweight dictionary router matching current `acedzn.dev`) | Clean EN/HE parity and RTL layout mirroring. |
| **Hosting** | **Vercel** | Native Next.js edge caching, instant previews, matches Alex's existing infra. |

### 6.2 Core Data Schemas (TypeScript / Zod)

```ts
// content/schemas.ts

export type Locale = 'en' | 'he';
export type LocalizedString = { en: string; he: string };

export interface ProjectItem {
  slug: string;
  title: LocalizedString;
  tagline: LocalizedString;
  summary: LocalizedString;
  problemSolution?: LocalizedString;
  featured: boolean;                // true = physical Cartridge; false = Side Projects Tray
  cartridgeTheme: {
    baseColor: string;              // hex for matte cartridge shell
    accentColor: string;            // LED / label accent
    labelWidget?: 'none' | 'fft-visualizer' | 'tape-reels' | 'voice-wave' | 'mcp-nodes';
  };
  liveUrl?: string;
  repoUrl?: string;
  technologies: string[];
  features: LocalizedString[];
  subApps?: Array<{
    slug: string;
    title: LocalizedString;
    description?: LocalizedString;
    url?: string;
  }>;
  media: Array<{ type: 'image' | 'video'; src: string; alt: LocalizedString }>;
}

export interface ArchiveTape {
  id: string;
  tapeLabel: LocalizedString;       // e.g. "TAPE 01: AceDesigns (2013-2014)"
  era: string;
  videos: Array<{
    youtubeId: string;              // e.g. "dQw4w9WgXcQ"
    title: LocalizedString;
    year: number;
    clientOrDomain?: string;
    retrospectiveNote: LocalizedString;
  }>;
}

export interface ResumeData {
  summary: LocalizedString;
  pdfUrl: string;                   // "/Alex_Sindalovsky_CV.pdf"
  skills: Array<{ category: LocalizedString; items: string[] }>;
  experience: Array<{
    company: string;
    location: LocalizedString;
    period: string;
    companyNote?: LocalizedString;
    roles: Array<{
      title: LocalizedString;
      period: string;
      highlights: LocalizedString[];
    }>;
    technologies?: string[];
  }>;
  education: Array<{ title: LocalizedString; detail?: LocalizedString }>;
  languages: Array<{ name: LocalizedString; level: LocalizedString }>;
}

export interface NoteCard {
  slug: string;
  title: LocalizedString;
  excerpt: LocalizedString;
  date: string;                     // ISO YYYY-MM-DD
  tags: string[];
  sourceType: 'mdx' | 'external-social';
  externalUrl?: string;             // optional X or LinkedIn link
  pinColor: string;                 // visual pushpin color on corkboard
}
```

### 6.3 Scene State Architecture (Zustand)
A single lightweight Zustand store (`useLabStore`) coordinates the 3D scene, camera, HUD, and drawers cleanly without React re-render storms in `useFrame`:
- `activeStation`: `'overview' | 'about' | 'projects' | 'archive' | 'resume' | 'notes' | 'contact'`
- `activePillar`: `'web' | 'leader' | 'edtech' | 'ai'`
- `activeCartridgeSlug`: `string | null`
- `viewMode`: `'3d' | 'plain'`
- `soundEnabled`: `boolean`
- `prodBroken`: `boolean` + `cloneScaleUp`: `boolean`

---

## 7. 3D Character & Asset Production Pipeline

### 7.1 Creating & Rigging 3D Alex
- **Visual Reference:** `https://www.acedzn.dev/alex-profile.jpeg` (plus any additional side/front photos Alex provides).
- **Recommended Production Paths (Pick One Before Phase 3):**
  - **Option A — Custom Blender Stylized Character (Recommended for Highest Craft):** Commission a 3D artist (or sculpt in Blender) a clean, low-poly matte-vinyl figurine of Alex (~8,000–12,000 triangles) with clean quad topology, stylized glasses/hair/hoodie or smart-casual tech attire, and baked AO texture map.
  - **Option B — AI-Assisted Base Mesh + Manual Retopo & Rig in Blender (Fastest Solo Path):** Generate a stylized vinyl-toy base mesh (e.g., Meshy/Tripo/Rodin from Alex's photo), clean/retopologize in Blender to <12k tris, bake clean UVs, and rig manually or via Mixamo + custom eye/hand bones.
- **Rigging Contract (Required Named Bones for Procedural IK):**
  - `Root`, `Hips`, `Spine`, `Chest`, `Neck`, `Head`, `Eye_L`, `Eye_R`
  - `Shoulder_L/R`, `UpperArm_L/R`, `LowerArm_L/R`, `Hand_L/R` (with `PropSocket_R` empty node for swapping the 4 Pillar props + wrench)
  - `UpperLeg_L/R`, `LowerLeg_L/R`, `Foot_L/R`
  - **Morph Targets / Blendshapes:** `Blink_L`, `Blink_R`, `Smile`, `Surprised` (for Break Production alert).
- **Optimization Pipeline:** Export as `.glb` -> compress geometry with **Draco** or **Meshopt** (`gltf-transform`) -> compress textures as **KTX2 (Basis Universal)** or **WebP** (`<= 1024px` max per atlas).

### 7.2 Desk & Prop Asset Checklist with Budgets

| Asset Group | Triangle Budget | Texture Budget | Notes |
| :--- | :--- | :--- | :--- |
| **3D Alex (Rigged + 4 Props)** | 10,000–14,000 tris | 1× 1024px KTX2/WebP | Shared material palette; clones in Easter Egg reuse instanced/cloned low-LOD mesh (<3k tris). |
| **Workbench, Mat & Backdrop** | 2,000–4,000 tris | 1× 1024px baked AO + wood | Static baked contact shadows for ultra-fast rendering. |
| **4 Pillars Switchboard** | 1,500 tris | Procedural / Vertex colors | Animated lever meshes + emissive LED materials. |
| **Cartridge Console + 4 Cartridges + Tray** | 5,000–7,000 tris | Dynamic CanvasTextures | Cartridges share 1 base mesh + per-project CanvasTexture labels (zero re-exports). |
| **Retro CRT Monitor + VHS Deck + Tapes** | 3,500 tris | 512px + Custom GLSL CRT | CRT screen uses live shader material (no heavy video texture on idle). |
| **Clipboard + Thermal Printer** | 2,500 tris | 512px | Animated extruded paper ribbon mesh. |
| **Corkboard + Pinned Cards** | 1,500 tris | Dynamic CanvasTextures | Cards generated procedurally from MDX metadata. |
| **Comms Terminal + Lanyard + Red Button** | 3,000 tris | 512px | Lanyard badge uses Rapier joint chain; safety cover uses hinge animation. |
| **Total Scene Budget** | **~30,000–36,000 tris** | **< 3.5 MB total compressed** | Easily holds 60 FPS on integrated GPUs & modern laptops. |

---

## 8. Performance Budgets, SEO, AI Discoverability & Analytics

### 8.1 Concrete Performance Targets
- **Initial Shell + Top HUD LCP:** `< 1.8s` (SSR HTML + lightweight CSS loads immediately; 3D canvas streams asynchronously with a clean minimal progress indicator—never blocking the `Plain Resume` button).
- **Initial JS Bundle (non-3D route / Plain Resume):** `< 120 KB` gzipped.
- **3D Runtime + Assets Payload:** `< 4.5 MB` total transferred (lazy-loaded chunk for Three.js/R3F/Rapier + Draco/KTX2 `.glb` assets).
- **Frame Rate:** `60 FPS` on desktop (DPR clamped to `[1, 2]`), `>= 30 FPS` on mobile hero (DPR clamped to `[1, 1.5]`), with `frameloop="demand"` or idle-throttling when a full-screen drawer/Plain Resume is open to save battery.
- **Draw Calls:** Target `< 45` draw calls across the entire lab via material sharing and instancing.

### 8.2 SEO & AI Discoverability
- **Full SSR Parity:** All routes (`/en`, `/he`, `/en/projects/[slug]`, `/en/cv`, `/en/notes/[slug]`) emit complete semantic HTML, OpenGraph images (`/og-image.png`, `/projects/*.webp`), canonical URLs, and `hreflang` tags (`en` / `he`).
- **Structured Data (JSON-LD):** `Person` schema (Alex Sindalovsky, VP R&D at TinyTap, Founder of Workbook, Tel Aviv, `sameAs` links to LinkedIn, GitHub, X, YouTube) + `SoftwareApplication` / `CreativeWork` schemas for featured projects.
- **Agent-First `/llms.txt`:** Serve a clean, auto-generated `/llms.txt` at the root summarizing Alex's bio, CV, featured projects, MCP expertise, and direct contact info—directly echoing his Context Engineering and AI Discoverability work.

### 8.3 Privacy-Friendly Analytics
- Lightweight, cookie-free analytics (**PostHog** — already used by Alex in Workbook — or **Plausible / Vercel Analytics**).
- **Custom Events Tracked:**
  - `station_visited` (`station_id`, `source: hud | 3d_click | url`)
  - `pillar_toggled` (`pillar_id`)
  - `cartridge_inserted` (`project_slug`, `method: click | drag`)
  - `crt_video_played` (`tape_id`, `video_id`)
  - `resume_printed` / `plain_resume_toggled`
  - `easter_egg_break_prod` (`clones_enabled: boolean`)
  - `contact_action` (`type: copy_email | linkedin | github | x | youtube | form_submit`)

---

## 9. Phased Implementation Roadmap & Milestones

### Phase 1: Foundation, Content Schema & Plain Resume Mode
- **Deliverables:**
  - Scaffold Next.js App Router + TypeScript + Tailwind v4 + `en`/`he` i18n routing.
  - Implement Zod-validated `content/` files populated with 100% of verified `acedzn.dev` data (projects, Workbook sub-apps, CV timeline, skills, socials, `/Alex_Sindalovsky_CV.pdf`, `/llms.txt`).
  - Build the Always-On Top HUD and complete **Plain Resume** mode (`/en/cv`, `/he/cv`, print CSS, mobile layout).
- **Exit Criteria:** Site is already shippable as a fast, bilingual, SEO-complete portfolio with zero regressions vs. current `acedzn.dev`.

### Phase 2: 3D Lab Environment, Lighting, Camera Choreography & HUD Wiring
- **Deliverables:**
  - Integrate R3F, studio/golden-hour lighting rig, baked/soft shadows, and workbench geometry (greybox -> final matte-vinyl/wood materials).
  - Build GSAP/damped camera preset system smoothly transitioning between Overview and all 6 stations, synced with URL routes/hashes.
  - Implement progressive async 3D loader, WebGL context-loss fallback, and mobile hybrid hero layout.
- **Exit Criteria:** Smooth 60 FPS navigation between all 6 station camera views via both Top HUD and direct 3D clicks.

### Phase 3: 3D Alex Character Rig, Procedural IK & 4 Pillars Switchboard
- **Deliverables:**
  - Import optimized, rigged `alex.glb` character model.
  - Implement custom procedural IK module: damped cursor eye/head look-at, 2-bone arm reach/grab solver, idle breathing/blinking, and FSM state blending.
  - Build Station 1 (4 Pillars Switchboard): physical toggle levers, dynamic lab accent lighting shifts, prop swapping in Alex's hands, and floating About card.
- **Exit Criteria:** 3D Alex feels alive, responsive, and anatomically natural; flipping each pillar physically updates prop, lighting, and copy.

### Phase 4: Interactive Desk Stations (Stations 2, 3, 4, 5 & 6 Base)
- **Deliverables:**
  - **Station 2:** Cartridge Console, click + drag-and-drop cartridge insertion, Alex walk-and-flip-power choreography, slide-over Case Study Drawer (including Workbook's 9 sub-apps & FuzzBox live mini-visualizer label), and data-driven Side Projects Tray.
  - **Station 3:** Retro CRT + custom scanline/phosphor shader, VHS tape selector, and lazy-loaded YouTube Time Capsule modal (`@acedzn`).
  - **Station 4:** Desk Clipboard overlay + Thermal Printer paper-extrude animation wired to `/Alex_Sindalovsky_CV.pdf`.
  - **Station 5:** Wall Corkboard with procedural pinned index cards + MDX reader drawer.
  - **Station 6 (Base):** Comms Terminal (copy email, socials, contact form) + Rapier physics swinging lanyard badge.
- **Exit Criteria:** All 6 stations are end-to-end functional, keyboard-accessible, and deep-linkable.

### Phase 5: "Break Production" Easter Egg, WebAudio SFX, Polish & Optimization
- **Deliverables:**
  - Implement the guarded Red Button (`DO NOT PUSH`), Red Alert strobe, Rapier bug-cube spawning, Alex's `PANIC_FIX_BUG` patching loop, and the optional `x4 AGENTS` boids/steering mini-clone toggle + Green Build celebration.
  - Build procedural WebAudio micro-SFX synth for all mechanical interactions + global mute toggle.
  - Run full performance audit (Draco/KTX2 compression, draw call check, Lighthouse, mobile testing, `prefers-reduced-motion` & RTL Hebrew QA).
- **Exit Criteria:** Meets all Section 8 performance budgets and Section 1.5 launch criteria; ready for production cutover on `acedzn.dev`.

---

## 10. Open Questions & Assets Needed from Alex

### Already Verified from `acedzn.dev` & YouTube (No Action Needed)
- Bilingual EN/HE copy, tagline, and 4 Pillars descriptions (`https://www.acedzn.dev/en` & `/he`).
- Featured projects, tech stacks, features, and live URLs: Workbook (`workbook.co.il` + 9 sub-apps), FuzzBox (`fuzzbox.acedzn.dev`), Tapecut (`tapecut.acedzn.dev`), GoEddy (`goeddy.com`).
- Full career timeline, skills, education, languages, and existing PDF CV (`/Alex_Sindalovsky_CV.pdf`).
- Verified socials & contact: `web@acedzn.com`, LinkedIn (`alexsindalovsky`), GitHub (`AceDZN`), X (`AceDZN`), YouTube (`https://youtube.com/@acedzn` — 22 archive videos).
- Profile photo reference: `https://www.acedzn.dev/alex-profile.jpeg`.

### Inputs & Decisions Needed Before Phase 1 Kickoff
1. **3D Character Visual Style & Production Path:** Confirm preference between **Matte Vinyl Designer Toy** vs. **Refined Papercraft**, and whether to commission a custom Blender rig (Option A) or use an AI-assisted base mesh + manual Blender retopo/rig (Option B). *(Optional: share 1–2 extra front/side reference photos or preferred outfit—e.g., glasses, hoodie, t-shirt).*
2. **Retro CRT Curated Video Selection:** Confirm which 4–8 standout videos from the 22 public uploads on `https://youtube.com/@acedzn` to highlight on Tape 01 & Tape 02 (and confirm if you want short 1-sentence "Then vs. Now" retrospective notes on each).
3. **Side Projects Tray & Corkboard Initial Seed Content:** Provide 2–5 initial Side Projects (if any beyond the 4 featured cartridges) and 3–6 initial Blog Notes / X or LinkedIn post URLs to pin on the Corkboard at launch.
4. **Contact Form Delivery Provider:** Confirm preferred backend for the Comms Terminal contact form (e.g., **Resend** API route, **Formspree**, or mailto-only with one-click copy).
5. **Bilingual Scope for New Copy:** Confirm whether **Hebrew (`/he`)** should have full parity on all new 3D Lab HUD labels, drawer headers, and Easter Egg text at launch, or launch EN-first for new interactive copy while keeping `/he` CV & core pages intact.
6. **Analytics Preference:** Confirm **PostHog** (matching Workbook) vs. **Vercel Analytics / Plausible** for tracking station interactions.
7. **Hosting & Repo Setup:** Confirm target GitHub repository (`github.com/AceDZN/...`) and Vercel project for staging previews before cutting over `acedzn.dev`.
