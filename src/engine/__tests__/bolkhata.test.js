import { describe, expect, it } from 'vitest';
import { normalizeColloquialNumbers } from '../numberParser.js';
import { parseVoiceInput } from '../voiceParser.js';
import { createSeedCustomers, createSeedInventory } from '../../db/seedData.js';
import { createLedgerDb } from '../../db/indexedDb.js';

describe('BolKhata Indian Number & Script Parser', () => {
  it('parses colloquial fractions and scales across Hindi/Gujarati/Devanagari', () => {
    expect(normalizeColloquialNumbers('dedh sau rupaye')).toContain('150 rupaye');
    expect(normalizeColloquialNumbers('paune do sau')).toBe('175');
    expect(normalizeColloquialNumbers('dhai kilo lot')).toBe('2.5 kilo lot');
    expect(normalizeColloquialNumbers('saade teen sau')).toBe('350');
    expect(normalizeColloquialNumbers('२ किलो चीनी और २३० रुपये')).toContain('2 kg cheeni');
    expect(normalizeColloquialNumbers('દોઢ કિલો સાકર')).toContain('1.5 kg sakkar');
  });
});

describe('BolKhata Voice Extraction, Disambiguation & In-Place Corrections', () => {
  const customers = createSeedCustomers();
  const inventory = createSeedInventory();

  it('parses Sharma ji udhaar entry with items and credit', () => {
    const res = parseVoiceInput({
      transcript: 'Aaj Sharma ji ne 5 kg aata aur 2 packet chai li, 340 rupaye udhaar likh do.',
      confidence: 0.95,
      customers,
      inventory,
    });
    expect(res.intent).toBe('TRANSACTION');
    expect(res.draft.customer_id).toBe('cust_sharma_ji');
    expect(res.draft.items).toHaveLength(2);
    expect(res.draft.items[0]).toMatchObject({ sku_id: 'sku_aata', qty: 5, unit: 'kg' });
    expect(res.draft.items[1]).toMatchObject({ sku_id: 'sku_chai', qty: 2, unit: 'packet' });
    expect(res.draft.total_amount).toBe(340);
    expect(res.draft.amount_paid).toBe(0);
    expect(res.draft.balance_due).toBe(340);
    expect(res.draft.payment_mode).toBe('credit');
  });

  it('triggers duplicate customer disambiguation for Ramesh bhai and resolves on Patel', () => {
    const res = parseVoiceInput({
      transcript:
        'Ramesh bhai ke khate mein 2 kg cheeni aur 1 litre tel likho, total 330 rupaye, 100 cash mila, baaki udhaar.',
      confidence: 0.94,
      customers,
      inventory,
    });
    expect(res.intent).toBe('TRANSACTION');
    expect(res.draft.ambiguous_customers.map((c) => c.display_name)).toEqual([
      'Ramesh Patel',
      'Ramesh Sharma',
    ]);
    expect(res.draft.total_amount).toBe(330);
    expect(res.draft.amount_paid).toBe(100);
    expect(res.draft.balance_due).toBe(230);

    // Step 2: Disambiguate by saying "Patel"
    const disambig = parseVoiceInput({
      transcript: 'Patel',
      confidence: 0.97,
      customers,
      inventory,
      pendingDraft: res.draft,
    });
    expect(disambig.intent).toBe('UPDATE_DRAFT');
    expect(disambig.draft.customer_id).toBe('cust_ramesh_patel');
    expect(disambig.draft.ambiguous_customers).toHaveLength(0);

    // Step 3: In-place correction "Nahi, total 230 rupaye hai"
    const fixed = parseVoiceInput({
      transcript: 'Nahi, total 230 rupaye hai',
      confidence: 0.96,
      customers,
      inventory,
      pendingDraft: disambig.draft,
    });
    expect(fixed.intent).toBe('UPDATE_DRAFT');
    expect(fixed.draft.total_amount).toBe(230);
    expect(fixed.draft.amount_paid).toBe(100);
    expect(fixed.draft.balance_due).toBe(130);
    expect(fixed.draft.items).toHaveLength(2);
  });

  it('maps Gujarati regional synonyms and colloquial numbers', () => {
    const res = parseVoiceInput({
      transcript: 'Meena ben ne dedh kilo sakkar aur dhai kilo lot liya, paune do sau rupaye UPI kiya',
      confidence: 0.93,
      customers,
      inventory,
    });
    expect(res.draft.customer_id).toBe('cust_meena_ben');
    expect(res.draft.items[0]).toMatchObject({ sku_id: 'sku_sugar', qty: 1.5, unit: 'kg' });
    expect(res.draft.items[1]).toMatchObject({ sku_id: 'sku_aata', qty: 2.5, unit: 'kg' });
    expect(res.draft.total_amount).toBe(175);
    expect(res.draft.amount_paid).toBe(175);
    expect(res.draft.balance_due).toBe(0);
    expect(res.draft.payment_mode).toBe('upi');
  });

  it('flags low confidence / noise without allowing commit', () => {
    const res = parseVoiceInput({
      transcript: 'Suresh bhai 2 kg cheeni ...',
      confidence: 0.48,
      customers,
      inventory,
    });
    expect(res.intent).toBe('NOISE_ERROR');
    expect(res.draft.missing_fields).toContain('total_amount');
  });

  it('handles voice ledger queries for customer balance and >500 threshold', () => {
    const q1 = parseVoiceInput({
      transcript: 'Jinka 500 se zyada udhaar hai unki list dikhao',
      confidence: 0.96,
      customers,
      inventory,
    });
    expect(q1.intent).toBe('LEDGER_QUERY');
    expect(q1.queryType).toBe('threshold_list');
    expect(q1.customers.every((c) => c.udhaar_balance > 500)).toBe(true);
    expect(q1.customers.length).toBeGreaterThanOrEqual(3);

    const q2 = parseVoiceInput({
      transcript: 'Ramesh bhai ka kitna baaki hai?',
      confidence: 0.95,
      customers,
      inventory,
    });
    expect(q2.intent).toBe('LEDGER_QUERY');
    expect(q2.ambiguous).toBe(true);
    expect(q2.customers).toHaveLength(2);
  });
});

describe('Atomic Ledger Commit & Offline Sync', () => {
  it('atomically updates customer balance, inventory stock, daily summary, and offline queue', async () => {
    const db = createLedgerDb(true);
    const initial = await db.loadFullState();
    const sugarBefore = initial.inventory.find((i) => i.sku_id === 'sku_sugar').stock_qty;
    const oilBefore = initial.inventory.find((i) => i.sku_id === 'sku_oil').stock_qty;
    const rameshBefore = initial.customers.find((c) => c.id === 'cust_ramesh_patel').udhaar_balance;

    const commitRes = await db.commitTransactionAtomic(
      {
        customer_id: 'cust_ramesh_patel',
        customer_name: 'Ramesh Patel',
        items: [
          { sku_id: 'sku_sugar', name: 'Cheeni', qty: 2, unit: 'kg', gst_rate: 5, line_total: 90 },
          { sku_id: 'sku_oil', name: 'Tel', qty: 1, unit: 'L', gst_rate: 5, line_total: 140 },
        ],
        total_amount: 230,
        amount_paid: 100,
        balance_due: 130,
        payment_mode: 'mixed',
        transaction_type: 'sale_credit',
        raw_transcript: 'Ramesh Patel 2 kg cheeni 1 L tel',
      },
      { isOffline: true },
    );

    expect(commitRes.txnRecord.sync_status).toBe('offline_pending');

    const afterOffline = await db.loadFullState();
    expect(afterOffline.inventory.find((i) => i.sku_id === 'sku_sugar').stock_qty).toBe(sugarBefore - 2);
    expect(afterOffline.inventory.find((i) => i.sku_id === 'sku_oil').stock_qty).toBe(oilBefore - 1);
    expect(afterOffline.customers.find((c) => c.id === 'cust_ramesh_patel').udhaar_balance).toBe(
      rameshBefore + 130,
    );
    expect(afterOffline.daily_summary.cash_today).toBe(initial.daily_summary.cash_today + 100);
    expect(afterOffline.offline_queue.filter((q) => q.status === 'pending')).toHaveLength(1);

    const syncedCount = await db.syncOfflineQueue();
    expect(syncedCount).toBe(1);

    const afterSync = await db.loadFullState();
    expect(afterSync.offline_queue.filter((q) => q.status === 'pending')).toHaveLength(0);
    expect(afterSync.transactions.find((t) => t.id === commitRes.txnRecord.id).sync_status).toBe(
      'synced',
    );
  });
});
