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
