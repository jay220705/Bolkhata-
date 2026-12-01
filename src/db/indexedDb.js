import {
  createDefaultSettings,
  createSeedCustomers,
  createSeedDailySummary,
  createSeedInventory,
  createSeedTransactions,
  getTodayDateKey,
} from './seedData.js';

const DB_NAME = 'bolkhata_db';
const DB_VERSION = 1;
const STORES = [
  'customers',
  'transactions',
  'inventory',
  'daily_summary',
  'offline_queue',
  'settings',
];

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function normalizeDeductQty(itemQty, itemUnit, stockUnit) {
  const q = Number(itemQty) || 0;
  if (!itemUnit || !stockUnit) return q;
  const u1 = itemUnit.toLowerCase();
  const u2 = stockUnit.toLowerCase();
  if (u1 === u2) return q;
  if ((u1 === 'g' || u1 === 'gm' || u1 === 'gram') && u2 === 'kg') return round2(q / 1000);
  if (u1 === 'kg' && (u2 === 'g' || u2 === 'gm' || u2 === 'gram')) return round2(q * 1000);
  if (u1 === 'ml' && u2 === 'l') return round2(q / 1000);
  if (u1 === 'l' && u2 === 'ml') return round2(q * 1000);
  return q;
}

function createMemoryStoreBackend() {
  const tables = {
    customers: new Map(),
    transactions: new Map(),
    inventory: new Map(),
    daily_summary: new Map(),
    offline_queue: new Map(),
    settings: new Map(),
  };
  const keyPathMap = {
    customers: 'id',
    transactions: 'id',
    inventory: 'sku_id',
    daily_summary: 'date_key',
    offline_queue: 'id',
    settings: 'key',
  };

  return {
    isMemory: true,
    async getAll(storeName) {
      return Array.from(tables[storeName].values()).map((x) => structuredClone(x));
    },
    async get(storeName, key) {
      const val = tables[storeName].get(key);
      return val ? structuredClone(val) : undefined;
    },
    async put(storeName, value) {
      const kp = keyPathMap[storeName];
      tables[storeName].set(value[kp], structuredClone(value));
      return value[kp];
    },
    async clearAll() {
      for (const s of STORES) tables[s].clear();
    },
    async runAtomic(storeNames, fn) {
      const txProxy = {
        get: async (storeName, key) => {
          const val = tables[storeName].get(key);
          return val ? structuredClone(val) : undefined;
        },
        getAll: async (storeName) => Array.from(tables[storeName].values()).map((x) => structuredClone(x)),
        put: async (storeName, value) => {
          const kp = keyPathMap[storeName];
          tables[storeName].set(value[kp], structuredClone(value));
          return value[kp];
        },
      };
      return fn(txProxy);
    },
  };
}

function openIdbDatabase() {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('customers')) {
        db.createObjectStore('customers', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('transactions')) {
        const s = db.createObjectStore('transactions', { keyPath: 'id' });
        s.createIndex('date_key', 'date_key', { unique: false });
        s.createIndex('customer_id', 'customer_id', { unique: false });
      }
      if (!db.objectStoreNames.contains('inventory')) {
        db.createObjectStore('inventory', { keyPath: 'sku_id' });
      }
      if (!db.objectStoreNames.contains('daily_summary')) {
        db.createObjectStore('daily_summary', { keyPath: 'date_key' });
      }
      if (!db.objectStoreNames.contains('offline_queue')) {
        db.createObjectStore('offline_queue', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function reqToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function createBrowserIdbBackend() {
  let dbPromise = null;
  const getDb = () => {
    if (!dbPromise) dbPromise = openIdbDatabase();
    return dbPromise;
  };

  return {
    isMemory: false,
    async getAll(storeName) {
      const db = await getDb();
      const tx = db.transaction(storeName, 'readonly');
      return reqToPromise(tx.objectStore(storeName).getAll());
    },
    async get(storeName, key) {
      const db = await getDb();
      const tx = db.transaction(storeName, 'readonly');
      return reqToPromise(tx.objectStore(storeName).get(key));
    },
    async put(storeName, value) {
      const db = await getDb();
      const tx = db.transaction(storeName, 'readwrite');
      return reqToPromise(tx.objectStore(storeName).put(value));
    },
    async clearAll() {
      const db = await getDb();
      const tx = db.transaction(STORES, 'readwrite');
      for (const s of STORES) {
        tx.objectStore(s).clear();
      }
      return new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    },
    async runAtomic(storeNames, fn) {
      const db = await getDb();
      const tx = db.transaction(storeNames, 'readwrite');
      const txProxy = {
        get: (storeName, key) => reqToPromise(tx.objectStore(storeName).get(key)),
        getAll: (storeName) => reqToPromise(tx.objectStore(storeName).getAll()),
        put: (storeName, value) => reqToPromise(tx.objectStore(storeName).put(value)),
      };
      const result = await fn(txProxy);
      await new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('Transaction aborted'));
      });
      return result;
    },
  };
}

export function createLedgerDb(forceMemory = false) {
  const hasIdb = typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  const backend = !forceMemory && hasIdb ? createBrowserIdbBackend() : createMemoryStoreBackend();

  async function seedIfEmpty() {
    const existingCustomers = await backend.getAll('customers');
    if (existingCustomers.length > 0) {
      // Ensure today's summary exists if app is opened on a new day
      const today = getTodayDateKey();
      const todaySummary = await backend.get('daily_summary', today);
      if (!todaySummary) {
        await backend.put('daily_summary', {
          date_key: today,
          cash_today: 0,
          upi_today: 0,
          udhaar_added_today: 0,
          udhaar_recovered_today: 0,
          total_sales: 0,
          gst_collected: 0,
          txn_count: 0,
        });
      }
      return;
    }

    const today = getTodayDateKey();
    await backend.runAtomic(STORES, async (tx) => {
      for (const c of createSeedCustomers()) await tx.put('customers', c);
      for (const inv of createSeedInventory()) await tx.put('inventory', inv);
      for (const t of createSeedTransactions(today)) await tx.put('transactions', t);
      await tx.put('daily_summary', createSeedDailySummary(today));
      for (const s of createDefaultSettings()) await tx.put('settings', s);
    });
  }

  async function resetDemoData() {
    await backend.clearAll();
    await seedIfEmpty();
    return loadFullState();
  }

  async function loadFullState() {
    await seedIfEmpty();
    const today = getTodayDateKey();
    const [customers, transactions, inventory, summary, offlineQueue, settingsList] =
      await Promise.all([
        backend.getAll('customers'),
        backend.getAll('transactions'),
        backend.getAll('inventory'),
        backend.get('daily_summary', today),
        backend.getAll('offline_queue'),
        backend.getAll('settings'),
      ]);

    const settings = {};
    for (const row of settingsList) {
      settings[row.key] = row.value;
    }

    const sortedTxns = [...transactions].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    const totalUdhaar = round2(
      customers.reduce((sum, c) => sum + (Number(c.udhaar_balance) || 0), 0),
    );

    return {
      customers,
      transactions: sortedTxns,
      inventory,
      daily_summary: summary || {
        date_key: today,
        cash_today: 0,
        upi_today: 0,
        udhaar_added_today: 0,
        udhaar_recovered_today: 0,
        total_sales: 0,
        gst_collected: 0,
        txn_count: 0,
      },
      total_udhaar: totalUdhaar,
      offline_queue: offlineQueue.sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      ),
      settings,
    };
  }

  async function saveSetting(key, value) {
    await backend.put('settings', { key, value });
  }

  async function updateStockItem(skuId, deltaOrNewQty, isAbsolute = false) {
    const item = await backend.get('inventory', skuId);
    if (!item) return null;
    item.stock_qty = isAbsolute
      ? Math.max(0, round2(deltaOrNewQty))
      : Math.max(0, round2(item.stock_qty + deltaOrNewQty));
    await backend.put('inventory', item);
    return item;
  }

  async function commitTransactionAtomic(parsedTxn, options = {}) {
    const { isOffline = false, audioBlobBase64 = null } = options;
    const nowIso = new Date().toISOString();
    const dateKey = getTodayDateKey();
    const txnId = `txn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const committed = await backend.runAtomic(
      ['customers', 'transactions', 'inventory', 'daily_summary', 'offline_queue'],
      async (tx) => {
        // 1. Resolve or create customer
        let customer = parsedTxn.customer_id
          ? await tx.get('customers', parsedTxn.customer_id)
          : null;

        if (!customer && parsedTxn.customer_name && parsedTxn.customer_name !== 'Walk-in Customer') {
          const allCust = await tx.getAll('customers');
          customer = allCust.find(
            (c) => c.name.toLowerCase() === parsedTxn.customer_name.toLowerCase(),
          );
          if (!customer) {
            const cleanName = parsedTxn.customer_name.trim();
            customer = {
              id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              name: cleanName,
              display_name: cleanName,
              aliases: [cleanName.toLowerCase()],
              phone: '',
              area: 'Local Market',
              udhaar_balance: 0,
              total_lifetime_spend: 0,
              last_txn_at: nowIso,
              created_at: nowIso,
            };
          }
        }

        const totalAmount = round2(parsedTxn.total_amount || 0);
        const amountPaid = round2(parsedTxn.amount_paid || 0);
        const balanceDue = round2(
          parsedTxn.balance_due !== undefined
            ? parsedTxn.balance_due
            : Math.max(0, totalAmount - amountPaid),
        );
        const isPaymentRecovery = parsedTxn.transaction_type === 'payment_received';

        if (customer) {
          if (isPaymentRecovery) {
            customer.udhaar_balance = Math.max(0, round2(customer.udhaar_balance - amountPaid));
          } else {
            customer.udhaar_balance = round2(customer.udhaar_balance + balanceDue);
            customer.total_lifetime_spend = round2(customer.total_lifetime_spend + totalAmount);
          }
          customer.last_txn_at = nowIso;
          await tx.put('customers', customer);
        }

        // 2. Deduct inventory stock and compute GST
        let gstAmount = 0;
        const enrichedItems = [];
        const inventoryAll = await tx.getAll('inventory');
        const invMap = new Map(inventoryAll.map((i) => [i.sku_id, i]));

        for (const item of parsedTxn.items || []) {
          const inv = item.sku_id ? invMap.get(item.sku_id) : null;
          let gstRate = item.gst_rate ?? 5;
          let lineTotal = item.line_total ?? 0;

          if (inv) {
            gstRate = inv.gst_rate ?? 5;
            const deductQty = normalizeDeductQty(item.qty, item.unit, inv.unit);
            inv.stock_qty = Math.max(0, round2(inv.stock_qty - deductQty));
            await tx.put('inventory', inv);
            if (!lineTotal) {
              lineTotal = round2(deductQty * (inv.unit_price || 0));
            }
          }
          enrichedItems.push({
            sku_id: item.sku_id || null,
            name: item.name,
            qty: item.qty,
            unit: item.unit,
            gst_rate: gstRate,
            line_total: lineTotal,
          });
        }

        if (enrichedItems.length > 0 && !isPaymentRecovery) {
          const sumLines = enrichedItems.reduce((s, i) => s + (i.line_total || 0), 0);
          for (const it of enrichedItems) {
            const share =
              sumLines > 0
                ? (it.line_total / sumLines) * totalAmount
                : totalAmount / enrichedItems.length;
            const rate = Number(it.gst_rate || 0);
            if (rate > 0) {
              gstAmount += share - share / (1 + rate / 100);
            }
          }
        } else if (!isPaymentRecovery && totalAmount > 0) {
          gstAmount = totalAmount - totalAmount / 1.05;
        }
        gstAmount = round2(gstAmount);

        // 3. Create Transaction
        const txnRecord = {
          id: txnId,
          timestamp: nowIso,
          date_key: dateKey,
          customer_id: customer ? customer.id : null,
          customer_name: customer ? customer.display_name : parsedTxn.customer_name || 'Walk-in',
          items: enrichedItems,
          total_amount: totalAmount,
          amount_paid: amountPaid,
          balance_due: balanceDue,
          payment_mode: parsedTxn.payment_mode || (balanceDue > 0 ? 'credit' : 'cash'),
          transaction_type:
            parsedTxn.transaction_type || (balanceDue > 0 ? 'sale_credit' : 'sale_paid'),
          gst_amount: gstAmount,
          raw_transcript: parsedTxn.raw_transcript || '',
          language: parsedTxn.language || 'hinglish',
          confidence: parsedTxn.confidence ?? 0.95,
          sync_status: isOffline ? 'offline_pending' : 'synced',
        };
        await tx.put('transactions', txnRecord);

        // 4. Update Daily Summary
        let summary = await tx.get('daily_summary', dateKey);
        if (!summary) {
          summary = {
            date_key: dateKey,
            cash_today: 0,
            upi_today: 0,
            udhaar_added_today: 0,
            udhaar_recovered_today: 0,
            total_sales: 0,
            gst_collected: 0,
            txn_count: 0,
          };
        }

        const mode = txnRecord.payment_mode;
        const paidCash = mode === 'cash' || mode === 'mixed' ? amountPaid : 0;
        const paidUpi = mode === 'upi' ? amountPaid : 0;

        summary.cash_today = round2(summary.cash_today + paidCash);
        summary.upi_today = round2(summary.upi_today + paidUpi);
        if (isPaymentRecovery) {
          summary.udhaar_recovered_today = round2(summary.udhaar_recovered_today + amountPaid);
        } else {
          summary.udhaar_added_today = round2(summary.udhaar_added_today + balanceDue);
          summary.total_sales = round2(summary.total_sales + totalAmount);
          summary.gst_collected = round2(summary.gst_collected + gstAmount);
        }
        summary.txn_count = (summary.txn_count || 0) + 1;
        await tx.put('daily_summary', summary);

        // 5. Offline queue if offline
        if (isOffline) {
          await tx.put('offline_queue', {
            id: `off_${txnId}`,
            txn_id: txnId,
            created_at: nowIso,
            payload: txnRecord,
            audio_blob_base64: audioBlobBase64,
            status: 'pending',
            retry_count: 0,
          });
        }

        return { txnRecord, customer, summary };
      },
    );

    return committed;
  }

  async function syncOfflineQueue(onProgress) {
    const queue = await backend.getAll('offline_queue');
    const pending = queue
      .filter((q) => q.status === 'pending' || q.status === 'error')
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    let syncedCount = 0;
    for (let i = 0; i < pending.length; i += 1) {
      const entry = pending[i];
      entry.status = 'syncing';
      await backend.put('offline_queue', entry);
      if (onProgress) onProgress({ current: i + 1, total: pending.length, entry });

      // Sequential sync step (simulated short network flush + transaction status update)
      await new Promise((r) => setTimeout(r, 220));
      await backend.runAtomic(['offline_queue', 'transactions'], async (tx) => {
        entry.status = 'synced';
        entry.synced_at = new Date().toISOString();
        await tx.put('offline_queue', entry);
        if (entry.txn_id) {
          const txn = await tx.get('transactions', entry.txn_id);
          if (txn) {
            txn.sync_status = 'synced';
            await tx.put('transactions', txn);
          }
        }
      });
      syncedCount += 1;
    }
    return syncedCount;
  }

  async function updateCustomerPhone(customerId, phone) {
    const cust = await backend.get('customers', customerId);
    if (!cust) return null;
    cust.phone = phone;
    await backend.put('customers', cust);
    return cust;
  }

  return {
    isMemory: backend.isMemory,
    seedIfEmpty,
    resetDemoData,
    loadFullState,
    saveSetting,
    updateStockItem,
    commitTransactionAtomic,
    syncOfflineQueue,
    updateCustomerPhone,
  };
}

export const ledgerDb = createLedgerDb(false);
