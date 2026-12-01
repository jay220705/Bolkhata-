# BolKhata — YouTube Demo Video Script (Target: 2 min 30 sec)

> **Recording tip:** Open `http://localhost:3000` (or `npm run dev`) in Chrome DevTools Mobile View (`iPhone 14 Pro / 390×844`) with system audio/mic enabled so viewers hear the Text-to-Speech confirmations.

---

### 0:00 – 0:25 | The Problem & Launch (Hook)
- **Visual:** Show the **Bol** home screen with **Cash Today**, **UPI Today**, **Total Udhaar**, and the **80px Hold to Speak** button.
- **Narration:**
  *"Over 12 million kirana store owners across India still write udhaar on paper slips because typing on tiny English keyboards during busy counter hours takes 40 seconds and breaks their flow. This is BolKhata—a voice-first AI ledger powered by Wispr Flow. No typing, no secret keys needed."*

### 0:25 – 1:10 | Step 1–3: Natural Speech -> Disambiguation -> In-Place Fix -> WhatsApp Receipt
- **Visual:** Hold the **80px Mic** (or tap **Try Voice -> Ramesh bhai**).
- **Action 1:** Speak/trigger: *"Ramesh bhai ke khate mein 2 kg cheeni aur 1 litre tel likho, total 330 rupaye, 100 cash mila, baaki udhaar."*
- **Visual:** Show **Ramesh Patel vs. Ramesh Sharma** disambiguation cards (`"Kaunse Ramesh bhai?"`). Tap **Ramesh Patel**.
- **Action 2 (In-Place Fix):** Say/tap *"Nahi, total 230 rupaye hai"* — highlight that **only Total updates to ₹230 and Udhaar recalculates to ₹130** without re-recording!
- **Action 3 (Confirm & Receipt):** Tap **Confirm Karein** (or say *"Haan, confirm"*). Show **Cash Today** and **Total Udhaar** update atomically, and point out the **Send WhatsApp Receipt** button with the pre-filled Hinglish receipt.

### 1:10 – 1:40 | Regional Languages & Market Edge Cases
- **Visual:** Switch the top language pill to **ગુજરાતી** (or **हिन्दी**), trigger **Meena ben (Dedh kilo sakkar, Paune do sau)** -> show `1.5 kg Cheeni` + `2.5 kg Aata` + `₹175 UPI`.
- **Action:** Trigger **Traffic Noise / Missing Amount** preset -> show amber highlight, disabled Confirm button, and spoken retry prompt (*"Never saves partial or garbled entries"*).
- **Action:** Tap the **Online** pill in the top header to simulate **Offline Mode**, confirm an entry to show the **Saved Offline** badge in IndexedDB, then tap back **Online** to show automatic sequential sync!

### 1:40 – 2:10 | Voice Ledger Queries & Bulk Reminders
- **Visual:** Trigger *"Jinka 500 se zyada udhaar hai unki list dikhao"*.
- **Narration:** *"Shopkeepers can also query their khata by voice—BolKhata speaks the answer aloud and lists every customer above ₹500 with one-tap WhatsApp payment reminders."*
- **Visual:** Switch briefly to the **Khata** tab and **Stock & GST** tab. Point out red **Low Stock** alerts (`Toor Dal`, `Biscuit`), the daily **GST Slab table**, and tap **Export CSV** / **Export PDF**.

### 2:10 – 2:30 | Closing
- **Narration:** *"BolKhata cuts counter logging from 40 seconds to under 5 seconds, eliminates nightly reconciliation, and runs offline-first with Docker on port 3000. Thank you!"*

---

## Pre-Submission Checklist

- [ ] **GitHub (Public Repo):**
  ```bash
  git init
  git add .
  git commit -m "feat: BolKhata voice-first ledger prototype with Docker & pitch deck"
  # Push to your public GitHub repository
  ```
- [ ] **Verify Docker (`docker-compose.yml` on port 3000):**
  ```bash
  docker compose up --build
  # Open http://localhost:3000 and confirm BolKhata loads with zero .env / secret keys
  ```
- [ ] **YouTube Demo Video:** Upload recording (Public or Unlisted, <= 3 minutes).
- [ ] **Pitch Deck PDF:** Attach `BolKhata_Pitch_Deck.pdf` from the project root.
