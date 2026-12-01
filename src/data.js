const today = new Date();
const ago = (hours) => new Date(today.getTime() - hours * 60 * 60 * 1000).toISOString();

export const seedCustomers = [
  { id: 'cust-ramesh-patel', name: 'Ramesh Patel', phone: '', balance: 2140, lastSeen: ago(2), overdue: true, color: 'sage' },
  { id: 'cust-ramesh-sharma', name: 'Ramesh Sharma', phone: '', balance: 480, lastSeen: ago(5), overdue: false, color: 'rose' },
  { id: 'cust-sunita', name: 'Sunita Devi', phone: '', balance: 3500, lastSeen: ago(23), overdue: true, color: 'gold' },
  { id: 'cust-imran', name: 'Imran Khan', phone: '', balance: 880, lastSeen: ago(26), overdue: false, color: 'blue' },
  { id: 'cust-meena', name: 'Meena Joshi', phone: '', balance: 5290, lastSeen: ago(44), overdue: false, color: 'lilac' },
  { id: 'cust-kishan', name: 'Kishanbhai Patel', phone: '', balance: 1100, lastSeen: ago(70), overdue: true, color: 'sage' },
  { id: 'cust-lakshmi', name: 'Lakshmi Stores', phone: '', balance: 1500, lastSeen: ago(79), overdue: false, color: 'gold' },
  { id: 'cust-suresh', name: 'Suresh Yadav', phone: '', balance: 0, lastSeen: ago(90), overdue: false, color: 'blue' },
];

export const seedInventory = [
  { id: 'SKU_SUGAR_STD', name: 'Cheeni / Sugar', localName: 'चीनी', unit: 'kg', price: 44, stock: 12, reorderAt: 5, category: 'Staples', aliases: ['cheeni', 'sakkar', 'khand', 'sugar'] },
  { id: 'SKU_WHEAT_FLOUR', name: 'Aata / Wheat flour', localName: 'आटा', unit: 'kg', price: 42, stock: 8, reorderAt: 6, category: 'Staples', aliases: ['aata', 'atta', 'lot', 'flour'] },
  { id: 'SKU_COOKING_OIL', name: 'Cooking oil', localName: 'तेल', unit: 'L', price: 142, stock: 3, reorderAt: 5, category: 'Daily needs', aliases: ['tel', 'oil', 'sarson tel'] },
  { id: 'SKU_TEA_LEAF', name: 'Chai patti', localName: 'चाय पत्ती', unit: 'packet', price: 110, stock: 14, reorderAt: 5, category: 'Daily needs', aliases: ['chai patti', 'chai', 'tea'] },
  { id: 'SKU_DAIRY_MILK', name: 'Milk packet', localName: 'दूध', unit: 'packet', price: 28, stock: 6, reorderAt: 8, category: 'Daily needs', aliases: ['doodh', 'milk', 'paal'] },
  { id: 'SKU_RICE', name: 'Basmati rice', localName: 'चावल', unit: 'kg', price: 78, stock: 22, reorderAt: 8, category: 'Staples', aliases: ['rice', 'chawal', 'chaaval'] },
];

export const seedTransactions = [
  { id: 'tx-seed-1', customerId: 'cust-sunita', customerName: 'Sunita Devi', kind: 'sale', createdAt: ago(1), total: 540, paid: 0, due: 540, paymentMode: 'Udhaar', items: [{ name: 'Aata / Wheat flour', qty: 5, unit: 'kg' }] },
  { id: 'tx-seed-2', customerId: 'cust-imran', customerName: 'Imran Khan', kind: 'sale', createdAt: ago(2), total: 420, paid: 420, due: 0, paymentMode: 'UPI', items: [{ name: 'Milk packet', qty: 5, unit: 'packet' }] },
  { id: 'tx-seed-3', customerId: 'cust-ramesh-patel', customerName: 'Ramesh Patel', kind: 'sale', createdAt: ago(3), total: 310, paid: 100, due: 210, paymentMode: 'Partial', items: [{ name: 'Cheeni / Sugar', qty: 2, unit: 'kg' }, { name: 'Cooking oil', qty: 1, unit: 'L' }] },
  { id: 'tx-seed-4', customerId: 'cust-meena', customerName: 'Meena Joshi', kind: 'sale', createdAt: ago(4), total: 890, paid: 890, due: 0, paymentMode: 'Cash', items: [{ name: 'Basmati rice', qty: 8, unit: 'kg' }] },
];

export const seedSummary = {
  key: 'daily_summary',
  date: today.toISOString().slice(0, 10),
  cash: 4850,
  upi: 6240,
  sales: 14890,
  transactions: 31,
  gstEstimate: 528,
};

export const initialSnapshot = () => ({
  customers: seedCustomers,
  inventory: seedInventory,
  transactions: seedTransactions,
  summary: seedSummary,
  syncQueue: [],
});
