import { jsPDF } from 'jspdf';
import fs from 'node:fs';
import path from 'node:path';

const doc = new jsPDF({
  orientation: 'landscape',
  unit: 'pt',
  format: [960, 540],
});

const EMERALD = [15, 81, 50];
const AMBER = [217, 119, 6];
const DARK = [17, 24, 39];
const MUTED = [75, 85, 99];
const BG = [248, 246, 240];
const WHITE = [255, 255, 255];

function drawSlideFrame(slideNum, totalSlides, kicker, title) {
  doc.setFillColor(...BG);
  doc.rect(0, 0, 960, 540, 'F');

  // Top emerald accent bar
  doc.setFillColor(...EMERALD);
  doc.rect(0, 0, 960, 14, 'F');

  // Kicker pill
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...AMBER);
  doc.text(kicker.toUpperCase(), 48, 52);

  // Main slide title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(...DARK);
  doc.text(title, 48, 88);

  // Subtle divider
  doc.setDrawColor(214, 211, 200);
  doc.setLineWidth(1);
  doc.line(48, 106, 912, 106);

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...MUTED);
  doc.text('BolKhata — Voice-First Ledger & Inventory Copilot (Powered by Wispr Flow)', 48, 515);
  doc.text(`Slide ${slideNum} of ${totalSlides}`, 855, 515);
}

function drawCard(x, y, w, h, heading, bullets, accentColor = EMERALD) {
  doc.setFillColor(...WHITE);
  doc.setDrawColor(220, 224, 230);
  doc.setLineWidth(1.2);
  doc.roundedRect(x, y, w, h, 12, 12, 'FD');

  // Left accent strip
  doc.setFillColor(...accentColor);
  doc.rect(x, y + 12, 6, h - 24, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...accentColor);
  doc.text(heading, x + 20, y + 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13.5);
  doc.setTextColor(...DARK);
  let cy = y + 58;
  for (const b of bullets) {
    const lines = doc.splitTextToSize(`• ${b}`, w - 38);
    doc.text(lines, x + 20, cy);
    cy += lines.length * 18 + 8;
  }
}

const TOTAL = 7;

// SLIDE 1: Cover
doc.setFillColor(...EMERALD);
doc.rect(0, 0, 960, 540, 'F');
doc.setFillColor(...AMBER);
doc.rect(48, 90, 88, 8, 'F');

doc.setFont('helvetica', 'bold');
doc.setFontSize(50);
doc.setTextColor(...WHITE);
doc.text('BolKhata', 48, 160);

doc.setFont('helvetica', 'normal');
doc.setFontSize(22);
doc.setTextColor(220, 245, 232);
doc.text('Voice-First AI Ledger, Inventory & Udhaar Copilot for Bharat', 48, 205);

doc.setFillColor(11, 61, 38);
doc.roundedRect(48, 245, 864, 150, 14, 14, 'F');
doc.setFont('helvetica', 'bold');
doc.setFontSize(15);
doc.setTextColor(253, 224, 71);
doc.text('HOW COUNTER BOOKKEEPING CHANGES:', 72, 282);
doc.setFont('helvetica', 'normal');
doc.setFontSize(16);
doc.setTextColor(...WHITE);
const coverQuote = doc.splitTextToSize(
  'Shopkeeper holds one button and speaks naturally in Hindi, Gujarati, Marathi, Tamil, or Hinglish: "Ramesh bhai ke khate mein 2 kg cheeni aur 1 litre tel likho, total 230 rupaye, 100 cash mila, baaki udhaar." In under 4 seconds, BolKhata updates udhaar, deducts stock, logs GST, speaks confirmation, and drafts a 1-tap WhatsApp receipt.',
  816,
);
doc.text(coverQuote, 72, 312);

doc.setFont('helvetica', 'bold');
doc.setFontSize(14);
doc.setTextColor(209, 250, 229);
doc.text('Built with React + Tailwind + IndexedDB + Wispr Flow STT  |  Offline-First  |  Zero Keyboard Required', 48, 465);

// SLIDE 2: Problem & Solution
doc.addPage();
drawSlideFrame(2, TOTAL, 'Problem & Solution', 'Why Digital Khata Apps Fail at Busy Indian Counters');

drawCard(
  48,
  130,
  415,
  350,
  'THE PROBLEM (WHO & WHY)',
  [
    'Who has it: Kirana store owners, street vendors, and small local traders across Tier-1, Tier-2, and Tier-3 India face this multiple times every hour.',
    'Keyboard friction: Existing bookkeeping apps rely on tiny English keyboards and drop-downs. Stopping to type for 40 seconds breaks counter flow while weighing goods or handling cash.',
    'Revenue leakage: Shopkeepers skip recording small Rs. 50-Rs. 300 credit (udhaar) sales or lose paper slips (kachi parchi), directly hurting family take-home income.',
    'Nightly tax: Merchants spend ~60 minutes every night manually reconciling notebooks.',
  ],
  AMBER,
);

drawCard(
  497,
  130,
  415,
  350,
  'THE SOLUTION (BOLKHATA BY VOICE)',
  [
    'Zero-typing voice capture: One 80px Hold-to-Speak button (plus Hands-Free mode) powered by Wispr Flow converts messy counter speech into structured JSON in <2 seconds.',
    'Handles real Bharat speech: Understands colloquial fractions ("dedh sau", "paune do sau", "dhai kilo") and regional synonyms ("cheeni/sakkar", "aata/lot", "tel/oil").',
    'Never saves silent errors: Plays spoken confirmation in the shopkeeper\'s language + slides up a large visual card with in-place voice fixes ("Nahi, total 230 rupaye hai").',
    'Atomic counter workflow: Updates udhaar, deducts inventory, computes GST, and surfaces a 1-tap WhatsApp receipt.',
  ],
  EMERALD,
);

// SLIDE 3: Who It Is For
doc.addPage();
drawSlideFrame(3, TOTAL, 'Who It Is For', 'Target Users & Market Opportunity in India');

drawCard(
  48,
  130,
  415,
  350,
  'PRIMARY USER PERSONA',
  [
    'Kirana store owners, vegetable/fruit vendors, dairy booths, hardware/medical micro-shops, and local service providers (ages 25–60).',
    'Run solo or with 1 family helper for 12–14 hours/day in noisy markets across Tier-1, Tier-2, and Tier-3 towns.',
    'Comfortable using WhatsApp voice notes and UPI QR codes daily, but avoid English-heavy keyboard ledger software.',
    'Languages supported: Hindi, Gujarati, Marathi, Tamil, and code-mixed Hinglish.',
  ],
  EMERALD,
);

drawCard(
  497,
  130,
  415,
  350,
  'MARKET SCALE & IMPACT',
  [
    '12+ million kirana stores, street vendors, and micro-merchants across India.',
    '150+ million neighbourhood households purchasing daily groceries on recurring monthly credit (udhaar).',
    'Counter Speed: Drops transaction logging from ~40 seconds (typing/writing) to under 5 seconds by voice.',
    'Cashflow Recovery: Targets >=20% drop in unrecorded udhaar leaks, 25% faster dues collection via automated 1-tap WhatsApp reminders, and 0-minute nightly reconciliation.',
  ],
  AMBER,
);

// SLIDE 4: Step-by-Step Product Workflow & Edge Cases
doc.addPage();
drawSlideFrame(4, TOTAL, 'Product Architecture', 'Built for Real Indian Market Edge Cases');

drawCard(
  48,
  130,
  275,
  350,
  '1. VOICE TO JSON',
  [
    'Dashboard shows Cash Today, UPI Today, and Total Udhaar.',
    'Wispr Flow STT captures fast counter speech.',
    'Deterministic NLP extracts customer, items[], total, paid, udhaar, and payment mode.',
    'Speaks confirmation aloud via TTS.',
  ],
  EMERALD,
);

drawCard(
  342,
  130,
  275,
  350,
  '2. SAFETY & FIXES',
  [
    'Noise / Low Confidence: Vibrates once, highlights missing field in amber, prompts by voice, and blocks partial saves.',
    'Duplicate Names: "Ramesh bhai" shows Ramesh Patel vs Ramesh Sharma cards and asks by voice.',
    'In-Place Fix: "Nahi, total 230 rupaye hai" patches only total_amount and recalculates balance.',
  ],
  AMBER,
);

drawCard(
  636,
  130,
  276,
  350,
  '3. ATOMIC & OFFLINE',
  [
    'Single IndexedDB commit updates customer udhaar, deducts SKU stock, and logs GST slabs (0%, 5%, 12%, 18%).',
    'Spotty Market Internet: Saves audio + JSON in IndexedDB offline_queue with "Saved Offline" badge and auto-syncs sequentially.',
    '1-Tap WhatsApp receipts & CSV/PDF GST export.',
  ],
  EMERALD,
);

// SLIDE 5: Dependencies & Resilience Plan
doc.addPage();
drawSlideFrame(5, TOTAL, 'Dependencies & Fallback Plan', 'What BolKhata Depends On — And If Services Cost More or Fail');

drawCard(
  48,
  130,
  415,
  350,
  'CORE SERVICES & DEPENDENCIES',
  [
    'Speech-to-Text (Primary): Wispr Flow API for fast, accent-tolerant multilingual transcription.',
    'Speech-to-Text (Built-in Fallback): Browser native Web Speech API (SpeechRecognition hi-IN / gu-IN / mr-IN / ta-IN).',
    'Extraction & Matching Engine: 100% local deterministic JavaScript parser (numberParser, skuMatcher, voiceParser) — zero cloud LLM API calls.',
    'Persistence, Receipts & Export: Browser IndexedDB, WhatsApp wa.me deep links, and client-side jsPDF (no backend DB or paid WhatsApp BSP required).',
  ],
  EMERALD,
);

drawCard(
  497,
  130,
  415,
  350,
  'IF SERVICES GET COSTLY OR STOP WORKING',
  [
    'If Wispr Flow API is costly, rate-limited, or unreachable: BolKhata automatically falls back to free browser Web Speech API + local NLP, keeping unit AI cost at Rs. 0/transaction.',
    'If mobile internet drops in crowded markets: Entries + audio buffer persist locally in IndexedDB offline_queue and sync sequentially later.',
    'If WhatsApp deep-links are unavailable: Built-in 1-tap Copy Receipt lets merchants paste into SMS or WhatsApp anytime.',
    'Zero per-token LLM bill: Deterministic local parsing ensures predictable margins on Rs. 99-Rs. 199/month SaaS plans.',
  ],
  AMBER,
);

// SLIDE 6: Launch Plan
doc.addPage();
drawSlideFrame(6, TOTAL, 'Launch & Growth Plan', 'How We Reach First Users and Scale Across Bharat');

drawCard(
  48,
  130,
  275,
  350,
  'PHASE 1: FIRST 50 SHOPS',
  [
    'Weeks 1–4: Direct counter onboarding across 2–3 dense neighbourhood markets (e.g., Ahmedabad, Surat, Pune).',
    '5-minute live counter demo: Shopkeeper speaks 3 real entries and sends 1 WhatsApp receipt.',
    'Measure real-world entry time (<5s), voice adoption (>85%), and missed-entry recovery.',
  ],
  EMERALD,
);

drawCard(
  342,
  130,
  275,
  350,
  'PHASE 2: CHANNEL SCALE',
  [
    'Months 2–4: Partner with local FMCG wholesalers, grain mandis, and kirana trade associations.',
    'Wholesale sales reps already visit 30–50 kiranas weekly; bundle BolKhata QR onboarding during restock visits.',
    'Local-language video shorts on WhatsApp Status & YouTube Shorts showing 4-second udhaar entry.',
  ],
  AMBER,
);

drawCard(
  636,
  130,
  276,
  350,
  'PHASE 3: VIRAL & REVENUE',
  [
    'Months 5–12: Every WhatsApp receipt and udhaar reminder carries "Sent via BolKhata" — turning 150+ customers/day into organic referrals to nearby shops.',
    'Freemium model: Free voice khata + reminders; paid Rs. 149/mo Pro tier for multi-staff sync, supplier billing & GST exports.',
  ],
  EMERALD,
);

// SLIDE 7: Success Metrics & Prototype Readiness
doc.addPage();
drawSlideFrame(7, TOTAL, 'Prototype & KPIs', 'Working Prototype Today & 30-Day Success Signals');

drawCard(
  48,
  130,
  415,
  350,
  '30-DAY REAL-WORLD SUCCESS METRICS',
  [
    'Counter Speed: <5 seconds per transaction by voice (down from ~40 seconds typing/writing).',
    'Nightly Time Saved: 0 minutes end-of-day reconciliation (down from 60 minutes).',
    'Cashflow Recovery: >=20% reduction in unrecorded udhaar leaks and 25% faster credit collection via 1-tap WhatsApp reminders.',
    'True Voice Adoption: >70% Day-30 daily retention with 85%+ entries logged purely by voice without opening the keyboard.',
  ],
  EMERALD,
);

drawCard(
  497,
  130,
  415,
  350,
  'PROTOTYPE READY TO RUN',
  [
    '1-Command Docker Launch: docker compose up --build serves the full app at http://localhost:3000 with zero secret keys.',
    '3 Complete Tabs: Bol (Voice Home + 80px Hold-to-Speak), Khata (Customer Ledgers & Bulk Reminders), Stock & GST (Low-stock alerts + 1-click CSV & PDF GST export).',
    'Verified Core Engine: Automated Vitest unit suite covering Indian colloquial numbers, regional SKUs, duplicate customer disambiguation, in-place voice fixes, and offline sync.',
  ],
  AMBER,
);

const outPath = path.resolve(process.cwd(), 'BolKhata_Pitch_Deck.pdf');
const buffer = Buffer.from(doc.output('arraybuffer'));
fs.writeFileSync(outPath, buffer);
console.log(`Generated ${outPath} (${buffer.length} bytes, ${doc.getNumberOfPages()} pages)`);
