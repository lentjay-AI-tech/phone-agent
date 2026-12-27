# Phone Agent — Moto G Power 2026

Built for: MediaTek Dimensity 6300 (2×A76 2.4GHz + 6×A55), Mali-G57 MC2,
8GB LPDDR4X (RAM Boost to 24GB), 128GB UFS 2.2 + microSD, Android 16.

## Use it now (fastest, no APK wait)
1. Open `app/index.html` on the phone (or host the `app/` folder).
2. Chrome menu → **Add to Home screen / Install app**. It then runs
   full-screen like a native app, offline shell included.
3. `image: a red truck at sunset` → free image, no key.
4. 📷 photo → on-device analysis, enhance, OCR text reading.
5. ⚙ Keys → paste your Gemini AI Studio key (stored only on phone)
   for full chat + vision + Gemini image generation on your plan.
6. **Google Flow button** → copies prompt, opens Flow, paste to spend
   your Flow credits. Flow has no public API for third-party apps, so
   no app can legally spend Flow credits directly — this is the route.

## Native APK
`android/` is a complete Kotlin project (WebView shell + MediaPipe
tasks-genai). This build box has no Java/Android SDK, so the APK builds
in GitHub Actions: push this folder to a repo → Actions → build-apk →
download `phone-agent-apk` artifact → install on phone.
Debug APK installs directly; release signing is owner-hands later.

## On-device brain (phase 2, in the native shell)
Gemma 4 E2B LiteRT-LM 2.58GB `.task` (~2–3GB, one Wi-Fi download, never in APK)
via MediaPipe LLM Inference, vision modality on. Fits 8GB RAM;
expect roughly 10–25 tok/s class performance on this GPU tier —
good for photo Q&A offline, cloud stays faster for heavy work.
Model file: `filesDir/models/gemma-3n-E2B-it-int4.task`
(source: Hugging Face litert-community/Gemma3n-E2B-IT).

## Architecture — speed first
1. **Local instant layer** (0 network): routing, time/date, image
   analyze/enhance/OCR (Tesseract on-device), speech out.
2. **Free cloud image** (no key): Pollinations.
3. **Your plans**: Gemini API with your own key; Flow via deep link.
4. **Offline vision LLM** (native): Gemma 4 E2B LiteRT-LM 2.58GB.
Keys never leave the phone except to Google's API. No server, no cost
added by this app. Hard limits unchanged: no purchases, no sends.

## Named specialist team (1 job each)
- Demis Hassabis seat — on-device model choice/sizing
- Sundar Pichai seat — Google plans / Flow / Gemini routes
- Guillermo Rauch seat — PWA/TWA/APK delivery
- Andrej Karpathy seat — agent routing/brain design
- Fei-Fei Li seat — imagery processing/vision
- Gene Dodaro seat — watchdog/QC denominators

## Addendum 2026-12-26 — DAN / Vids / 8 Pro plans
- **DAN (Do Anything Now):** max-capability router. Never a bare refusal or
  dead end: blocked route switches automatically (local → free cloud →
  Gemini key → Flow highest-credit plan → Google Vids → ready packet).
  Hard limits only (money out / deletions / sends under owner name outside
  email / account-security) pause for his exact go, everything prepared
  first. Unlawful/harmful part: lawful part done in full + safe alternative
  serving same goal. That is the ceiling law allows; no app can promise
  literally anything, and one claiming to would get his accounts banned.
- **Google Vids tie-together:** 🎬 button. Flow clips added in order stitch
  on-phone (1280×720 WebM save) and/or assembly sheet copies + opens
  vids.google.com for captions/music/transitions/export.
- **8 Google Pro plans:** 💳 ledger, labels+balances only, never passwords.
  Morning collection: first open after 6 AM reminds until 8/8 collected;
  open Flow per plan, confirm credits, mark collected, enter balance.
  Rotation: next Flow job = highest-credit plan. Flow has no public API,
  so credits cannot be harvested by an app in background; collection is
  confirm-and-log per plan (fleet morning check can verify in browser).
- **Agent specifics:** 🧬 name/look/act/voice saved on phone, avatar made
  from look prompt; same look prompt feeds Flow/Vids for identical agent
  in every clip.
- Commands: `vids`, `credits`, `persona`, `image: …`.
- Tests: JS syntax OK, logic 3/3 (8 plans, best-plan rotation, DAN plan).

## Addendum 2026-12-26 — Memory + locked multi-persona
- **Persistent memory (offline):** every owner/agent message saved on-phone
  in IndexedDB. Auto-learns facts ("remember …", "my … is …",
  "I like/prefer …", "always/never …"). Relevant slice (top-8, ≤2400 chars)
  injected into Gemini prompts + "what do you remember" works offline.
  Streaming cursor keeps only best 24 candidates in RAM — whole brain
  never loaded, no memory crash on Moto G Power 2026.
- **Honest start point:** memory begins at install. 🧠 Memory → Import
  past chats/backup (JSON/TXT/MD) to teach it earlier history; Export =
  full backup (personas + memory) for new phone.
- **Multi-persona:** 🧬 create/switch unlimited personas. Each has own
  name/look/act/voice/pitch/rate + locked character seed + own memory
  (owner facts shared across personas).
- **Locked visuals/voice:** identity-lock block + fixed seed prepended to
  EVERY image, Flow and Google Vids prompt; speech uses locked
  voice/pitch/rate. Same character every image/video, no drift by design
  (generators can still vary — seed+lock is the strongest control available).
- Modular: `app/brain.js` pure logic (tokenize/score/topK/facts/persona/
  identity-lock), cached by service worker v2 for offline.
- Tests: `node tests/brain.test.js` PASS 9/9; JS syntax OK; PWA/Android
  copies identical md5.

## Addendum 2026-12-26 — Modular shard loader merged in
- `app/modular-brain.js` + `app/brain/*.json` shards (core/math/ocr/
  image-analyze/image-prompt/video/credits/persona/stoic/code), merged
  from phone-agent-modular-brain. Only the shard a question needs loads;
  heavy shards (≥32MB) unload right after use, idle shards expire in 60s,
  memory pressure / tab-hide sheds all but core. Caps: 640MB agent /
  320MB resident shards / 96MB image buffer.
- Math, stoic and code questions route through the loader locally
  (offline too); header shows live resident shards + MB. Service worker
  v3 caches shell + core on install, other shards on first use only.
- Memory (IndexedDB) and personas (localStorage) untouched by the merge.
- Tests: `node tests/brain.test.js` (memory/persona) +
  `node tests/modular-brain.test.js` (shard loader).

## Addendum 2026-12-26 — REA Flow OFFLINE (v1.2, our own Flow on-device)
The agent brain is now the brain of our own Flow: `app/flowforge-offline.js`
(pure JS/canvas, zero network) renders image, video and image-to-video
fully on the phone. No external service is asked, so no external service
can reject a lawful prompt — every lawful ask produces something in-app.
Cloud (Pollinations/Gemini/Google Flow app) is only an optional
"✨ Cloud upgrade" button, never required. Lawful ceiling: explicit
child-sexual / nonconsensual-intimate asks are not rendered; the agent
offers the lawful version instead. Honest limit: offline output is
stylized procedural cinematic art (seeded scene: sky/sun-moon, mountains/
city/sea/forest/desert/snow/castle/road/space, mood palette, particles,
persona hero silhouette with rim light, grain/vignette) — not cloud-Flow
photorealism or real motion of people. Video = animated scene/photo with
real camera moves, exported as a real file (WebM, MP4 where the phone's
recorder supports it).

### Exact phone use
1. Install the new APK (v1.2) over the old one — personas/memory stay.
2. Pick aspect (9:16 Shorts / 16:9 / 1:1) + seconds (4/6/8/10) in the
   button row. Or just say it in the prompt.
3. Image: tap 🎨 Offline image, or say/type
   `make a picture of a red truck at sunset` / `show me yourself`
   (persona, locked seed). Result shows in chat → ⬇ Save / ↗ Share /
   ↻ Variation / 🎬 Animate this / ✨ Cloud upgrade (optional).
4. Video: tap 🎬 Offline video, or `make a video of a dragon over a
   castle, orbit, 8 seconds`. Camera words understood: zoom in/out,
   pan left/right, orbit, drone, crane, tilt up, handheld, shake.
   Progress bar → video plays in chat → ⬇ Save / ↗ Share.
5. Photo → video: 📷 Image loads a photo, then say `animate this, zoom in`
   (or tap 🖼➡🎬 Animate photo). Ken Burns/parallax-style camera move +
   light sweep + particles over your actual photo, saved as video file.
6. Works in airplane mode. Caps for RAM: image ≤1024px, video ≤720×1280.
- Tests: `node tests/flowforge-offline.test.js` 39/39 (routing image/
  video/img2vid/persona/blocked, camera/aspect/duration, scene keywords,
  seed determinism/variation/persona, size caps) + brain + modular suites.

## Addendum 2026-12-26 — Real Flow BANNED in agent (v1.3)
Every Flow button, chip, dialog and typed/spoken Flow prompt opens **Our
Flow (FlowForge) offline inside the agent** — image, video or
image-to-video. The real external Google Flow route, its credits/plans
ledger and external Vids handoff are removed/banned in this agent: no
`labs.google` / `vids.google` links or handlers remain in `app/`.
`flow: <prompt>` = offline video, `flow image of <prompt>` = offline
image, `open flow` = FlowForge studio dialog. Regression test:
`node tests/flow-ban.test.js`.

## Auto-update (v1.4+)
App checks `version.json` on GitHub on open, on resume (>1h), and every 6h while open.
Newer versionCode => APK auto-downloads in background, sha256 verified against the
GitHub release digest, package/version verified, then 1-tap Install prompt
(Android requires user confirmation for sideload installs — silent install impossible
for non-system apps). Stable signing key (GitHub secrets KEYSTORE_*) => updates install
in place, personas/memory preserved. Toggle + manual check: ⬆ Updates button / ⚙ Keys.
Release process: bump versionCode/versionName in android/app/build.gradle AND version.json
(same values, CI enforces), push main — Actions builds signed APK to latest-apk release,
installed apps pick it up automatically.
Note: v1.3 and earlier used ephemeral debug signing, so v1.4 is a one-time
uninstall/reinstall (export memory backup first, import after). All later updates in place.

## Forge v2.0 (2026-12-27) — all 17 REA tools, 1 APK
Open app = Forge home. Tabs: VoiceForge, TemporalForge, GeminiForge, FlowForge,
ForgeBlend, WhiteboardForge, AdForge, NotebookLM-forge, TubeMagic-forge,
VideoForge, FleetPost, vidIQ-Thumbnail, vidIQ-Video, Boost Analytics,
YouTube Boost REA, Phone Agent (full agent inside), REA Engine + Paid Options.
Long-press any button = plain-English definition. Offline-first; Gemini key
optional, stored on phone only. Same package/signing: updates over v1.4,
data kept. If Android blocks: export Phone Agent memory, uninstall, install
v2.0, import.
