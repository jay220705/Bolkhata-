# BolKhata

BolKhata is a mobile-first voice ledger prototype for kirana stores and neighbourhood merchants. It follows the supplied Stitch direction: bold figures, clear cash/UPI/udhaar states, a large voice action and quick one-hand customer and stock workflows.

## Start the app

The app has no required environment variables, API keys, account setup or backend service.

```sh
npm install
npm run dev
```

Open the local URL Vite prints. For the container setup:

```sh
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000). Docker builds a static React app and serves it from Nginx.

## Prototype flows

- **Bol:** Hold the centre microphone and speak a sale or khata query. The app uses browser speech recognition when available, speaks confirmation through browser text-to-speech, and never changes the ledger until the green confirmation button is pressed.
- **No microphone?** Tap **Try a phrase** and choose a ready-made example or enter a phrase. The same parser, review card and confirmation path are used.
- **Review and correction:** Confirm cards show the matched customer, line items, total, amount received and balance due. Amounts can be edited in place or corrected with a follow-up phrase such as “Nahi, total 230 rupaye hai”.
- **Duplicate names:** “Ramesh bhai” finds both demo Ramesh customers and asks which khata to use.
- **Khata:** Search and filter customers, expand a ledger, create a customer, record a confirmed payment, or open a prefilled WhatsApp reminder. Seed customer phone numbers are blank; add a real number before sending.
- **Stock & GST:** Adjust stock, see reorder warnings and export a daily CSV or browser-printable PDF. GST is clearly marked as a blended 5% planning estimate, not a filing calculation.
- **Offline:** Customer, stock and transaction records live in IndexedDB. A service worker caches the app shell. New entries are saved locally with a sync-queue status; the prototype's sync adapter marks them locally synced because there is no server configured.

## Voice and service boundaries

The prototype uses the browser Web Speech API for no-key capture and the browser speech synthesizer for spoken confirmation. Browser speech recognition availability depends on the browser, device, language pack and microphone permission. If unavailable, the sample phrase flow remains usable.

Wispr Flow can dictate into the phrase field from the user's device when installed. A production Wispr Flow service connection should be added through a secure server-side adapter if an approved API or integration is available; provider secrets should not be placed in browser code. The deterministic local parser currently covers the included Hindi/Hinglish product aliases, quantities and colloquial amounts.

All customer and transaction data in the first-run experience is illustrative demo data. Clearing this site's browser storage resets it.

## Stack

- React 18 and Vite
- Tailwind CSS with a small design-token extension and handcrafted responsive component styles
- IndexedDB for local customer, inventory, transaction, summary and sync-queue stores
- Service worker for app-shell caching
- Nginx container, exposed at port 3000 through Docker Compose

No server, AI model, or secret key is needed to open the main screen.

## Submission materials

The public repository also retains `BolKhata_Pitch_Deck.pdf` and `DEMO_VIDEO_SCRIPT.md` for the hackathon handoff. The script matches the prototype flows above.
