const numberWords = {
  zero: 0, ek: 1, eka: 1, one: 1, do: 2, two: 2, teen: 3, three: 3, char: 4, chaar: 4, four: 4,
  paanch: 5, panch: 5, five: 5, chhe: 6, che: 6, six: 6, saat: 7, sat: 7, seven: 7,
  aath: 8, eight: 8, nau: 9, nine: 9, das: 10, ten: 10, aadha: 0.5, ardho: 0.5, dedh: 1.5, dod: 1.5,
  dhai: 2.5, adhadhi: 2.5, sawa: 1.25, savaa: 1.25, pauna: 0.75, pauno: 0.75,
};

const clean = (text) => text.toLowerCase().replace(/[₹,]/g, ' ').replace(/\s+/g, ' ').trim();

export function parseAmount(text) {
  const value = clean(text);
  const colloquial = [
    [/paune\s+do\s+sau|paune\s+200/, 175],
    [/dedh\s+sau|dedh\s+100/, 150],
    [/dhai\s+sau|dhai\s+100/, 250],
    [/sawa\s+sau|savaa\s+sau/, 125],
    [/do\s+sau/, 200], [/teen\s+sau/, 300], [/chaar\s+sau/, 400], [/paanch\s+sau|panch\s+sau/, 500],
  ];
  for (const [pattern, amount] of colloquial) if (pattern.test(value)) return amount;
  const digits = value.match(/(?:₹|rs\.?\s*)?([0-9]+(?:\.[0-9]+)?)(?:\s*(?:rupaye|rupees|rs\.?))?/);
  if (digits) return Math.round(Number(digits[1]));
  const words = Object.keys(numberWords).sort((a, b) => b.length - a.length).find((word) => new RegExp(`\\b${word}\\b`).test(value));
  if (words) {
    const unit = /hazaar|hajar|thousand|\bk\b/.test(value) ? 1000 : /sau|hundred/.test(value) ? 100 : 1;
    return Math.round(numberWords[words] * unit);
  }
  return null;
}

function quantityValue(raw) {
  const value = clean(raw);
  const numeric = value.match(/[0-9]+(?:\.[0-9]+)?/);
  if (numeric) return Number(numeric[0]);
  const word = Object.keys(numberWords).sort((a, b) => b.length - a.length).find((item) => new RegExp(`\\b${item}\\b`).test(value));
  return word ? numberWords[word] : null;
}

function extractItems(text, inventory) {
  const source = clean(text);
  const matches = [];
  const aliases = inventory.flatMap((product) => product.aliases.map((alias) => ({ product, alias }))).sort((a, b) => b.alias.length - a.alias.length);
  const occupied = [];
  for (const { product, alias } of aliases) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'g');
    let found;
    while ((found = regex.exec(source))) {
      const start = found.index;
      const end = start + found[0].length;
      if (occupied.some((range) => start < range.end && end > range.start)) continue;
      const before = source.slice(Math.max(0, start - 40), start);
      const quantityMatch = before.match(/(?:^|\s)([a-z]+|[0-9]+(?:\.[0-9]+)?)(?:\s*(kg|kilo|kilogram|l|litre|liter|packet|packets|pcs|piece))?\s*(?:of)?\s*$/i);
      if (!quantityMatch) continue;
      const qty = quantityValue(quantityMatch[1]);
      if (!qty || qty <= 0) continue;
      const rawUnit = quantityMatch[2]?.toLowerCase();
      const unit = rawUnit ? (['l', 'litre', 'liter'].includes(rawUnit) ? 'L' : ['packet', 'packets', 'pcs', 'piece'].includes(rawUnit) ? 'packet' : 'kg') : product.unit;
      matches.push({ skuId: product.id, name: product.name, rawName: alias, qty, unit, unitPrice: product.price, lineTotal: Math.round(product.price * qty) });
      occupied.push({ start, end });
      regex.lastIndex = end;
    }
  }
  return matches.sort((a, b) => source.indexOf(a.rawName) - source.indexOf(b.rawName));
}

function findCustomerCandidates(text, customers) {
  const source = clean(text).replace(/\b(ji|bhai|ben|tai|ke khate mein|ke khate me|khate mein|khate me|ko)\b/g, ' ');
  const full = customers.filter((customer) => source.includes(clean(customer.name)));
  if (full.length) return full;
  const tokens = source.split(/\W+/).filter(Boolean);
  const matches = customers.filter((customer) => {
    const first = clean(customer.name).split(' ')[0];
    return tokens.includes(first);
  });
  return matches;
}

export function parseTransaction(text, customers, inventory) {
  const source = clean(text);
  const customersFound = findCustomerCandidates(source, customers);
  const items = extractItems(source, inventory);
  const totalMatch = source.match(/(?:total|kul|bill|amount|raqam|raqm)\s*(?:hai|hua|hoya|to|=|of)?\s*(?:rs\.?\s*)?([0-9][0-9.]*(?:\s*(?:sau|hundred|hazaar))?|(?:paune\s+do\s+sau|dedh\s+sau|dhai\s+sau|sawa\s+sau|do\s+sau|teen\s+sau))/i);
  const explicitTotal = totalMatch ? parseAmount(totalMatch[1]) : parseAmount(source.match(/(?:₹|rs\.?\s*)?([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:rupaye|rupees|rs\.?)/i)?.[0] || '');
  const amountPaidMatch = source.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:rupaye?\s*)?(cash|nakad|upi|mila|mili|diye|diya|jama)/i);
  const amountPaid = amountPaidMatch ? Number(amountPaidMatch[1]) : 0;
  const inferredTotal = items.length ? items.reduce((sum, item) => sum + item.lineTotal, 0) : null;
  const total = explicitTotal ?? inferredTotal;
  const missingFields = [];
  if (!customersFound.length) missingFields.push('customer_name');
  if (!items.length && total == null) missingFields.push('items_or_total');
  if (total == null || total <= 0) missingFields.push('total_amount');
  if (total != null && amountPaid > total) missingFields.push('amount_paid');
  const paymentMode = amountPaid === 0 ? 'Udhaar' : amountPaid >= (total || 0) ? (/upi|gpay|phonepe|paytm/i.test(source) ? 'UPI' : 'Cash') : 'Partial';
  return {
    customerName: customersFound[0]?.name || null,
    customerId: customersFound.length === 1 ? customersFound[0].id : null,
    customerCandidates: customersFound,
    items,
    total: total == null ? null : Math.round(total),
    paid: Math.round(amountPaid),
    due: total == null ? null : Math.max(0, Math.round(total - amountPaid)),
    paymentMode,
    transactionType: amountPaid === 0 ? 'credit_sale' : amountPaid >= (total || 0) ? 'paid_sale' : 'partial_sale',
    confidence: customersFound.length && total != null ? 0.94 : 0.42,
    missingFields,
  };
}

export function parseQuery(text, customers) {
  const source = clean(text);
  const thresholdMatch = source.match(/([0-9]+)\s*(?:se\s+)?(?:zyada|upar|above|over)/);
  if (/500\s*(?:se\s*)?(?:zyada|upar)|jinka|customers? with|overdue|remind/i.test(source)) {
    const threshold = thresholdMatch ? Number(thresholdMatch[1]) : 500;
    return { type: 'filter', threshold, customers: customers.filter((customer) => customer.balance > threshold) };
  }
  if (!/kitna\s+baaki|kitna\s+baki|ka\s+baaki|ka\s+baki|how\s+much|outstanding|balance\s+(?:for|of)/i.test(source)) return null;
  const matches = findCustomerCandidates(source, customers);
  if (matches.length === 1) return { type: 'balance', customer: matches[0] };
  if (matches.length > 1) return { type: 'choose', customers: matches };
  return null;
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(amount) || 0);
}
