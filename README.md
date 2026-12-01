# BolKhata — Voice-First AI Ledger & Inventory Copilot for Bharat

BolKhata is a mobile-first, voice-native digital khata, inventory, and GST copilot built for Indian kirana store owners, street vendors, and micro-merchants. Shopkeepers speak naturally in **Hindi, Gujarati, Marathi, Tamil, or Hinglish**—without touching a keyboard during busy counter hours.

## Quick Start (Docker — One Command)

```bash
docker compose up --build
```

Open **http://localhost:3000** in your browser (recommended: mobile viewport `390x844` or any phone browser).

> **No secret keys required:** BolKhata starts immediately with zero `.env` file or API keys, powered by seeded IndexedDB counter data, browser Web Speech API (`SpeechRecognition`), and built-in **Try Voice** presets.

## Local Development (Without Docker)

```bash
npm install
npm run dev
```

Run automated tests and lint:

```bash
npm test
npm run lint
npm run build
```

## Optional Environment Variables

If you want to connect a live Wispr Flow API key via environment variables, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Or enter your Wispr Flow API key directly inside the in-app **Settings** icon. If no key is set, the app displays a clear **"Wispr Flow key not set — using Browser Speech + Counter Presets"** notice and continues working seamlessly.

## Key Implemented Flows

1. **Voice Capture & Dashboard**: `Cash Today`, `UPI Today`, and `Total Udhaar` summary cards with an `80px` **Hold to Speak** thumb button and **Hands-Free Mode** toggle.
2. **Structured Parsing & Audio/Visual Confirmation**: Parses colloquial Indian numbers (`dedh sau`, `paune do sau`, `dhai kilo`) and regional item synonyms (`cheeni`/`sakkar`, `aata`/`lot`, `tel`/`oil`), renders a high-contrast Confirmation Card, and speaks confirmation via TTS.
3. **Edge-Case Resilience**:
   - **Shop Noise / Missing Amounts**: Vibrates, highlights missing fields in amber, speaks a retry prompt, and blocks partial commits.
   - **Duplicate Customer Disambiguation**: Detects ties (e.g., `Ramesh Patel` vs. `Ramesh Sharma`) and prompts *"Kaunse Ramesh bhai? Patel ya Sharma?"*.
   - **In-Place Voice Corrections**: Updates a single field (e.g., *"Nahi, total 230 rupaye hai"*) without re-recording.
   - **Offline Queue**: Stores offline entries in browser IndexedDB (`Saved Offline`) and sequentially syncs when back online.
4. **Khata & Stock/GST Tabs**: Filterable customer ledgers with one-tap **WhatsApp Receipt / Reminder** (`wa.me`) links, color-coded low-stock alerts, and one-click **CSV & PDF** daily GST summary exports.

## Submission Files

- `docker-compose.yml`, `Dockerfile`, `nginx.conf` — One-command container launch on port `3000`
- `.env.example` — Optional environment variable placeholders
- `BolKhata_Pitch_Deck.pdf` — Text-based pitch deck covering Problem, Solution, Market, Dependencies & Fallback Plan, and Launch Plan
- `DEMO_VIDEO_SCRIPT.md` — Under-3-minute YouTube demo recording script
