import { initialSnapshot, seedCustomers, seedInventory, seedSummary, seedTransactions } from './data';

const DB_NAME = 'bolkhata-local';
const DB_VERSION = 1;
let databasePromise;

function openDatabase() {
  if (!('indexedDB' in window)) return Promise.reject(new Error('IndexedDB is not available in this browser.'));
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('customers')) db.createObjectStore('customers', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('inventory')) db.createObjectStore('inventory', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('transactions')) db.createObjectStore('transactions', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      if (!db.objectStoreNames.contains('syncQueue')) db.createObjectStore('syncQueue', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open the local ledger.'));
  });
  return databasePromise;
}

function readAll(store) {
  return new Promise((resolve, reject) => {
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

function readOne(store, key) {
  return new Promise((resolve, reject) => {
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function initializeLedger() {
  const db = await openDatabase();
  const tx = db.transaction(['customers', 'inventory', 'transactions', 'meta'], 'readwrite');
  const meta = tx.objectStore('meta');
  const existing = await readOne(meta, 'daily_summary');
  if (!existing) {
    seedCustomers.forEach((customer) => tx.objectStore('customers').put(customer));
    seedInventory.forEach((product) => tx.objectStore('inventory').put(product));
    seedTransactions.forEach((entry) => tx.objectStore('transactions').put(entry));
    meta.put(seedSummary);
    meta.put({ key: 'store', name: 'Gupta General Store', owner: 'Jay' });
  }
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not set up the local ledger.'));
    tx.onabort = () => reject(tx.error || new Error('Ledger setup was cancelled.'));
  });
}

export async function loadSnapshot() {
  const db = await openDatabase();
  const tx = db.transaction(['customers', 'inventory', 'transactions', 'meta', 'syncQueue'], 'readonly');
  const [customers, inventory, transactions, summary, syncQueue] = await Promise.all([
    readAll(tx.objectStore('customers')),
    readAll(tx.objectStore('inventory')),
    readAll(tx.objectStore('transactions')),
    readOne(tx.objectStore('meta'), 'daily_summary'),
    readAll(tx.objectStore('syncQueue')),
  ]);
  const settled = await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error('Could not read the local ledger.'));
  });
  return settled ? { customers, inventory, transactions, summary: summary || seedSummary, syncQueue } : initialSnapshot();
}

export async function commitSale(draft, isOnline) {
  const db = await openDatabase();
  const tx = db.transaction(['customers', 'inventory', 'transactions', 'meta', 'syncQueue'], 'readwrite');
  const customers = tx.objectStore('customers');
  const inventory = tx.objectStore('inventory');
  const customerRequest = readOne(customers, draft.customerId);
  const productRequests = draft.items.map((item) => readOne(inventory, item.skuId));
  const finished = new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error('The sale was not saved. Please try again.'));
    tx.onabort = () => reject(tx.error || new Error('The sale was not saved. Please try again.'));
  });

  try {
    const [customer, products] = await Promise.all([customerRequest, Promise.all(productRequests)]);
    if (!customer) throw new Error('Choose a customer before saving.');
    products.forEach((product, index) => {
      const item = draft.items[index];
      if (!product) throw new Error(`${item.name} is not in your stock list.`);
      if (product.stock < item.qty) throw new Error(`Only ${product.stock} ${product.unit} of ${product.name} left. Adjust stock before saving.`);
    });

    const now = new Date();
    const id = `tx-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`;
    const entry = {
      id,
      customerId: customer.id,
      customerName: customer.name,
      kind: 'sale',
      createdAt: now.toISOString(),
      total: Number(draft.total),
      paid: Number(draft.paid),
      due: Number(draft.total) - Number(draft.paid),
      paymentMode: Number(draft.paid) === 0 ? 'Udhaar' : Number(draft.paid) < Number(draft.total) ? 'Partial' : (draft.paymentMode || 'Cash'),
      items: draft.items.map((item) => ({ name: item.name, qty: Number(item.qty), unit: item.unit, skuId: item.skuId })),
    };
    customers.put({ ...customer, balance: Math.max(0, customer.balance + entry.due), lastSeen: now.toISOString() });
    products.forEach((product, index) => inventory.put({ ...product, stock: Math.max(0, product.stock - Number(draft.items[index].qty)) }));
    tx.objectStore('transactions').put(entry);
    updateSummary(tx.objectStore('meta'), entry);
    tx.objectStore('syncQueue').put({ id: `sync-${id}`, transactionId: id, createdAt: now.toISOString(), status: isOnline ? 'queued' : 'offline' });
    await finished;
    return entry;
  } catch (error) {
    try { tx.abort(); } catch { /* transaction may already have closed */ }
    throw error;
  }
}

export async function recordPayment(customerId, amount, isOnline) {
  const db = await openDatabase();
  const tx = db.transaction(['customers', 'transactions', 'meta', 'syncQueue'], 'readwrite');
  const customerStore = tx.objectStore('customers');
  const customerRequest = readOne(customerStore, customerId);
  const finished = new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error('Payment was not saved.'));
    tx.onabort = () => reject(tx.error || new Error('Payment was not saved.'));
  });
  try {
    const customer = await customerRequest;
    if (!customer) throw new Error('Customer could not be found.');
    const applied = Math.min(Number(amount), customer.balance);
    if (!applied) throw new Error('There is no outstanding balance to collect.');
    const now = new Date();
    const id = `tx-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`;
    const entry = { id, customerId, customerName: customer.name, kind: 'payment', createdAt: now.toISOString(), total: applied, paid: applied, due: 0, paymentMode: 'Cash', items: [] };
    customerStore.put({ ...customer, balance: customer.balance - applied, lastSeen: now.toISOString(), overdue: customer.balance - applied > 0 ? customer.overdue : false });
    tx.objectStore('transactions').put(entry);
    updateSummary(tx.objectStore('meta'), entry);
    tx.objectStore('syncQueue').put({ id: `sync-${id}`, transactionId: id, createdAt: now.toISOString(), status: isOnline ? 'queued' : 'offline' });
    await finished;
    return entry;
  } catch (error) {
    try { tx.abort(); } catch { /* transaction may already have closed */ }
    throw error;
  }
}

function updateSummary(metaStore, entry) {
  const request = metaStore.get('daily_summary');
  request.onsuccess = () => {
    const summary = request.result || { ...seedSummary, cash: 0, upi: 0, sales: 0, transactions: 0, gstEstimate: 0 };
    const isToday = summary.date === new Date().toISOString().slice(0, 10);
    if (isToday) {
      summary.transactions += 1;
      if (entry.kind === 'payment') summary.cash += entry.paid;
      else if (entry.paymentMode === 'UPI') summary.upi += entry.paid;
      else summary.cash += entry.paid;
      if (entry.kind === 'sale') {
        summary.sales += entry.total;
        summary.gstEstimate = Math.round(summary.sales * 0.05 / 1.05);
      }
    }
    metaStore.put(summary);
  };
}

export async function addCustomer(name, phone = '') {
  const db = await openDatabase();
  const customer = {
    id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim(),
    phone: phone.replace(/\D/g, ''),
    balance: 0,
    lastSeen: new Date().toISOString(),
    overdue: false,
    color: ['sage', 'rose', 'gold', 'blue', 'lilac'][Math.floor(Math.random() * 5)],
  };
  const tx = db.transaction('customers', 'readwrite');
  tx.objectStore('customers').add(customer);
  await new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error('Could not add the customer.'));
  });
  return customer;
}

export async function adjustStock(productId, quantity) {
  const db = await openDatabase();
  const tx = db.transaction('inventory', 'readwrite');
  const store = tx.objectStore('inventory');
  const request = readOne(store, productId);
  const finished = new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error('Stock was not updated.'));
  });
  const product = await request;
  if (!product) throw new Error('Product could not be found.');
  store.put({ ...product, stock: Math.max(0, product.stock + Number(quantity)) });
  await finished;
}

export async function processLocalSyncQueue() {
  const db = await openDatabase();
  const readTx = db.transaction('syncQueue', 'readonly');
  const entries = await readAll(readTx.objectStore('syncQueue'));
  await new Promise((resolve, reject) => {
    readTx.oncomplete = resolve;
    readTx.onerror = () => reject(readTx.error || new Error('Could not read the sync queue.'));
  });
  for (const entry of entries.filter((item) => item.status !== 'synced')) {
    const writeTx = db.transaction('syncQueue', 'readwrite');
    writeTx.objectStore('syncQueue').put({ ...entry, status: 'synced', syncedAt: new Date().toISOString() });
    await new Promise((resolve, reject) => {
      writeTx.oncomplete = resolve;
      writeTx.onerror = () => reject(writeTx.error || new Error('Could not update the local sync queue.'));
    });
  }
}

export async function clearDemoData() {
  const db = await openDatabase();
  const tx = db.transaction(['customers', 'inventory', 'transactions', 'meta', 'syncQueue'], 'readwrite');
  ['customers', 'inventory', 'transactions', 'meta', 'syncQueue'].forEach((name) => tx.objectStore(name).clear());
  seedCustomers.forEach((item) => tx.objectStore('customers').put(item));
  seedInventory.forEach((item) => tx.objectStore('inventory').put(item));
  seedTransactions.forEach((item) => tx.objectStore('transactions').put(item));
  tx.objectStore('meta').put(seedSummary);
  tx.objectStore('meta').put({ key: 'store', name: 'Gupta General Store', owner: 'Jay' });
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error || new Error('Could not reset the demo ledger.'));
  });
}
