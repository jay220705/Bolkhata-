import { normalizeColloquialNumbers } from './numberParser.js';
import { matchCustomer, matchSku, normalizeUnit } from './skuMatcher.js';

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

const CONFIRM_RE = /\b(haan|ha|yes|confirm|theek hai|thik hai|pakka|save karo|likh do|ok|okay|sahi hai|barabar)\b/i;
const CANCEL_RE = /\b(cancel|radd|mat likho|chhodo|hatao|band karo|galat sab)\b/i;

function extractItems(normalizedText, inventory) {
  const items = [];
  const usedSpans = [];

  // Pattern: <qty> <optional unit> <1-2 word item>
  // e.g. "2 kg cheeni", "1 litre tel", "2 packet chai", "3 biscuit", "1.5 kg sakkar"
  const itemRegex = /(\d+(?:\.\d+)?)\s*(kg|kilo|kgs|kilogram|g|gm|gms|gram|grams|l|ltr|ltrs|litre|litres|liter|liters|ml|packet|packets|pkt|pkts|pack|pouch|piece|pieces|pcs|pc|nag|bottle|bottles|bag|bags|dozen|darjan)?\s+([a-z]+(?:\s+[a-z]+)?)/gi;

  let m;
  while ((m = itemRegex.exec(normalizedText)) !== null) {
    const qty = parseFloat(m[1]);
    const rawUnit = m[2] || '';
    const rawPhrase = (m[3] || '').trim();
    const words = rawPhrase.split(/\s+/);

    // Ignore currency amounts like "230 rupaye", "100 cash", "500 se"
    if (
      ['rupaye', 'rupee', 'rupees', 'rs', 'cash', 'upi', 'udhaar', 'udhar', 'baaki', 'baki', 'total', 'mila', 'mile', 'diya', 'diye', 'se', 'ka', 'ke', 'ki', 'jama'].includes(words[0])
    ) {
      continue;
    }

    // Try 2-word SKU first ("chai patti", "toor dal"), then 1-word SKU
    let sku = words.length > 1 ? matchSku(`${words[0]} ${words[1]}`, inventory) : null;
    if (!sku) {
      sku = matchSku(words[0], inventory);
    }

    if (sku && qty > 0 && qty < 1000) {
      const unit = normalizeUnit(rawUnit) || sku.unit;
      items.push({
        sku_id: sku.sku_id,
        name: sku.short_name || sku.name,
        qty,
        unit,
        gst_rate: sku.gst_rate ?? 5,
        line_total: round2(qty * (sku.unit_price || 0)),
      });
      usedSpans.push(m[0]);
    }
  }

  return items;
}

function extractCustomerCandidate(rawText, normalizedText, customers) {
  // Look for "<name> ke khate mein", "<name> ke naam", "<name> ne", "<name> ko", "<name> ka"
  const phrasePatterns = [
    /^([a-z\s]{2,32}?)\s+(?:ke khate|khate|ke naam|ne|ko|ka|ki)\b/i,
    /\b(?:naam|khata)\s+([a-z\s]{2,28}?)\s+(?:ka|ke|mein)\b/i,
  ];

  for (const pat of phrasePatterns) {
    const match = normalizedText.match(pat);
    if (match && match[1]) {
      const candidate = match[1]
        .replace(/^(aaj|abhi|kal|bhai)\s+/i, '')
        .trim();
      if (candidate && !/^\d+$/.test(candidate)) {
        const res = matchCustomer(candidate, customers);
        return { rawCandidate: toTitleCase(candidate), ...res };
      }
    }
  }

  // Fallback: scan full normalized text against customer names/tokens
  const words = normalizedText.split(/\s+/);
  for (let len = 2; len >= 1; len -= 1) {
    for (let i = 0; i <= words.length - len; i += 1) {
      const slice = words.slice(i, i + len).join(' ');
      if (['bhai', 'ji', 'ben', 'tel', 'aata', 'chai', 'total', 'cash', 'upi', 'udhaar'].includes(slice)) {
        continue;
      }
      const res = matchCustomer(slice, customers);
      if (res.matchedCustomer || res.ambiguousCustomers.length > 0) {
        return { rawCandidate: toTitleCase(slice), ...res };
      }
    }
  }

  return { rawCandidate: '', matchedCustomer: null, ambiguousCustomers: [], confidence: 0 };
}

function toTitleCase(str = '') {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function extractAmountsAndPayment(normalizedText, items) {
  // Explicit total
  let totalAmount = null;
  const totalMatch =
    normalizedText.match(/\btotal\s+(?:bill\s+|amount\s+)?(\d+(?:\.\d+)?)/i) ||
    normalizedText.match(/(\d+(?:\.\d+)?)\s*(?:rupaye|rupees|rs)\s*(?:ka\s+bill|total|udhaar|likh|hua|huye)?/i);

  // Careful: distinguish partial cash/upi from total when multiple amounts exist
  const cashMatch =
    normalizedText.match(/(\d+(?:\.\d+)?)\s*(?:rupaye|rs)?\s*(?:cash|nakad|rokad)\s*(?:mila|mile|diya|diye|aaya|jama)?/i) ||
    normalizedText.match(/\bcash\s*(\d+(?:\.\d+)?)/i);

  const upiMatch =
    normalizedText.match(/(\d+(?:\.\d+)?)\s*(?:rupaye|rs)?\s*(?:upi|gpay|phonepe|paytm|online)\s*(?:mila|mile|diya|diye|kiya|bheja|aaya)?/i) ||
    normalizedText.match(/\b(?:upi|gpay|phonepe|paytm|online)\s*(?:se\s*)?(\d+(?:\.\d+)?)/i);

  const paidGenericMatch = normalizedText.match(/(\d+(?:\.\d+)?)\s*(?:rupaye|rs)?\s*(?:mila|mile|diya|diye|jama|paid)/i);

  const udhaarExplicitMatch =
    normalizedText.match(/(\d+(?:\.\d+)?)\s*(?:rupaye|rs)?\s*(?:udhaar|udhar|baaki|baki)/i) ||
    normalizedText.match(/\b(?:udhaar|udhar)\s*(\d+(?:\.\d+)?)/i);

  const hasUpiKeyword = /\b(upi|gpay|phonepe|paytm|online)\b/i.test(normalizedText);
  const hasCashKeyword = /\b(cash|nakad|rokad)\b/i.test(normalizedText);
  const hasUdhaarKeyword = /\b(udhaar|udhar|baaki|baki|khate|khata)\b/i.test(normalizedText);
  const hasJamaKeyword = /\b(jama|vasool|wapas|recover|udhaar diya|baaki diya)\b/i.test(normalizedText) && items.length === 0;

  const explicitTotalMatch = normalizedText.match(/\btotal\s+(?:bill\s+|amount\s+)?(\d+(?:\.\d+)?)/i);
  if (explicitTotalMatch) {
    totalAmount = parseFloat(explicitTotalMatch[1]);
  } else if (totalMatch) {
    const candidate = parseFloat(totalMatch[1]);
    // Don't confuse cashMatch with totalAmount unless no other amount exists
    if (!cashMatch || parseFloat(cashMatch[1]) !== candidate || (!udhaarExplicitMatch && !hasUdhaarKeyword)) {
      totalAmount = candidate;
    }
  }

  let cashPaid = cashMatch ? parseFloat(cashMatch[1]) : 0;
  let upiPaid = upiMatch ? parseFloat(upiMatch[1]) : 0;
  let amountPaid = round2(cashPaid + upiPaid);

  if (amountPaid === 0 && paidGenericMatch && !hasUdhaarKeyword) {
    amountPaid = parseFloat(paidGenericMatch[1]);
  } else if (amountPaid === 0 && paidGenericMatch && totalAmount !== null) {
    const g = parseFloat(paidGenericMatch[1]);
    if (g !== totalAmount) amountPaid = g;
  }

  // Pure udhaar e.g. "340 rupaye udhaar likh do"
  if (totalAmount === null && udhaarExplicitMatch) {
    totalAmount = parseFloat(udhaarExplicitMatch[1]);
  }

  // If still no totalAmount, fallback to sum of item unit prices ONLY if user didn't speak noise/miss amount?
  // Prompt Rule: "If street traffic, mixer noise, or background chatter causes low transcription confidence or missing amounts/items... highlight the missing field in amber... Never save partial or garbled entries."
  // So if totalAmount is missing, we keep it null so the missing field warning triggers cleanly!
  // Exception: if only udhaar_explicit wasn't found AND paidGeneric was found with no udhaar keyword -> total = amountPaid
  if (totalAmount === null && amountPaid > 0 && !hasUdhaarKeyword) {
    totalAmount = amountPaid;
  }

  // Payment recovery ("Ramesh bhai ne 200 rupaye jama kiye")
  if (hasJamaKeyword && items.length === 0) {
    const amt = amountPaid || totalAmount || 0;
    const mode = hasUpiKeyword ? 'upi' : 'cash';
    return {
      totalAmount: amt,
      amountPaid: amt,
      balanceDue: 0,
      paymentMode: mode,
      transactionType: 'payment_received',
    };
  }

  // If paid all by UPI or cash with no udhaar mentioned
  if (totalAmount !== null && amountPaid === 0 && !hasUdhaarKeyword && (hasUpiKeyword || hasCashKeyword)) {
    amountPaid = totalAmount;
  }

  // Ensure amountPaid <= totalAmount when totalAmount is known
  if (totalAmount !== null && amountPaid > totalAmount) {
    amountPaid = totalAmount;
  }

  const balanceDue =
    totalAmount !== null ? Math.max(0, round2(totalAmount - amountPaid)) : null;

  let paymentMode = 'cash';
  if (totalAmount !== null) {
    if (amountPaid === 0 && balanceDue > 0) paymentMode = 'credit';
    else if (amountPaid > 0 && balanceDue > 0) paymentMode = hasUpiKeyword && !hasCashKeyword ? 'mixed' : 'mixed';
    else if (hasUpiKeyword && !hasCashKeyword) paymentMode = 'upi';
    else paymentMode = 'cash';
  }

  const transactionType =
    balanceDue !== null && balanceDue > 0 ? 'sale_credit' : 'sale_paid';

  return {
    totalAmount,
    amountPaid,
    balanceDue,
    paymentMode,
    transactionType,
  };
}

/**
 * Main Voice Intent & Extraction Engine.
 */
export function parseVoiceInput({
  transcript = '',
  confidence = 0.95,
  customers = [],
  inventory = [],
  pendingDraft = null,
  language = 'hinglish',
}) {
  const raw = String(transcript || '').trim();
  const normalized = normalizeColloquialNumbers(raw);

  // 0. Check if awaiting customer disambiguation on an existing pendingDraft
  if (pendingDraft && pendingDraft.ambiguous_customers?.length > 0) {
    // Allow cancel anytime
    if (CANCEL_RE.test(normalized)) {
      return { intent: 'CANCEL_ACTION', raw_transcript: raw };
    }
    const disambig = matchCustomer(normalized, pendingDraft.ambiguous_customers);
    if (disambig.matchedCustomer) {
      const updated = {
        ...pendingDraft,
        customer_id: disambig.matchedCustomer.id,
        customer_name: disambig.matchedCustomer.display_name,
        ambiguous_customers: [],
        missing_fields: (pendingDraft.missing_fields || []).filter((f) => f !== 'customer_name'),
      };
      return { intent: 'UPDATE_DRAFT', draft: updated, updatedField: 'customer_name', raw_transcript: raw };
    }
  }

  // 1. If a Confirmation Card is currently open, check Confirm / Cancel / In-Place Correction first!
  if (pendingDraft) {
    if (CANCEL_RE.test(normalized) && !/\b(total|cash|upi|rupaye|kg|litre|packet)\b/i.test(normalized)) {
      return { intent: 'CANCEL_ACTION', raw_transcript: raw };
    }

    // Check if it's an in-place correction (e.g., "Nahi, total 230 rupaye hai", "Cash 150 mila", "Cheeni 3 kg kar do", "230")
    const isCorrectionCue =
      /\b(nahi|naa|no|galat|change|badlo|kar do|kardo|karo|sahi|total|cash|upi)\b/i.test(normalized) ||
      (pendingDraft.missing_fields?.length > 0 && /\d+/.test(normalized));

    if (isCorrectionCue && !CONFIRM_RE.test(normalized.replace(/\bkar do\b/i, ''))) {
      return applyInPlaceCorrection(pendingDraft, raw, normalized, customers, inventory);
    }

    if (CONFIRM_RE.test(normalized)) {
      return { intent: 'CONFIRM_ACTION', raw_transcript: raw };
    }
  }

  // 2. Check noise / garbled / low confidence BEFORE committing anything
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;
  if (!raw || confidence < 0.65 || wordCount < 2) {
    const missing = ['low_confidence'];
    if (pendingDraft) {
      return {
        intent: 'NOISE_ERROR',
        draft: {
          ...pendingDraft,
          confidence,
          missing_fields: Array.from(new Set([...(pendingDraft.missing_fields || []), 'total_amount'])),
        },
        raw_transcript: raw,
      };
    }
    return {
      intent: 'NOISE_ERROR',
      draft: {
        customer_id: null,
        customer_name: '',
        items: [],
        total_amount: null,
        amount_paid: 0,
        balance_due: null,
        payment_mode: 'credit',
        transaction_type: 'sale_credit',
        confidence,
        missing_fields: ['total_amount', ...missing],
        ambiguous_customers: [],
        raw_transcript: raw,
        language,
      },
      raw_transcript: raw,
    };
  }

  // 3. Check Ledger Queries ("Ramesh bhai ka kitna baaki hai?", "Jinka 500 se zyada udhaar hai unki list dikhao")
  const isQuery =
    /\b(kitna baaki|kitne baaki|hisab|dikhao|batao|list|se zyada|zyada udhaar|ketla|kitti|evvalavu)\b/i.test(normalized) &&
    !/\b(likho|likh do|liya|li|diya|mila)\b/i.test(normalized);

  if (isQuery) {
    const thresholdMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(?:rupaye|rs)?\s*(?:se\s*)?(?:zyada|jyada|upar|above|more|vadhare)/i);
    if (thresholdMatch) {
      const minBalance = parseFloat(thresholdMatch[1]);
      const matched = customers
        .filter((c) => (Number(c.udhaar_balance) || 0) > minBalance)
        .sort((a, b) => b.udhaar_balance - a.udhaar_balance);
      return {
        intent: 'LEDGER_QUERY',
        queryType: 'threshold_list',
        minBalance,
        customers: matched,
        raw_transcript: raw,
      };
    }

    const custMatch = extractCustomerCandidate(raw, normalized, customers);
    if (custMatch.ambiguousCustomers.length > 0) {
      return {
        intent: 'LEDGER_QUERY',
        queryType: 'customer_balance',
        customers: custMatch.ambiguousCustomers,
        ambiguous: true,
        queryName: custMatch.rawCandidate,
        raw_transcript: raw,
      };
    }
    if (custMatch.matchedCustomer) {
      return {
        intent: 'LEDGER_QUERY',
        queryType: 'customer_balance',
        customers: [custMatch.matchedCustomer],
        ambiguous: false,
        raw_transcript: raw,
      };
    }

    // Fallback query: show all customers with udhaar > 0
    const allDue = customers
      .filter((c) => (Number(c.udhaar_balance) || 0) > 0)
      .sort((a, b) => b.udhaar_balance - a.udhaar_balance);
    return {
      intent: 'LEDGER_QUERY',
      queryType: 'all_udhaar',
      customers: allDue,
      raw_transcript: raw,
    };
  }

  // 4. Transaction extraction
  const items = extractItems(normalized, inventory);
  const custInfo = extractCustomerCandidate(raw, normalized, customers);
  const amounts = extractAmountsAndPayment(normalized, items);

  const missingFields = [];
  if (amounts.totalAmount === null || amounts.totalAmount <= 0) {
    missingFields.push('total_amount');
  }
  if (amounts.transactionType !== 'payment_received' && items.length === 0 && missingFields.length > 0) {
    missingFields.push('items');
  }
  if (!custInfo.matchedCustomer && custInfo.ambiguousCustomers.length === 0 && !custInfo.rawCandidate) {
    if (amounts.balanceDue > 0) {
      missingFields.push('customer_name');
    }
  }

  const draft = {
    customer_id: custInfo.matchedCustomer ? custInfo.matchedCustomer.id : null,
    customer_name: custInfo.matchedCustomer
      ? custInfo.matchedCustomer.display_name
      : custInfo.rawCandidate || (amounts.balanceDue === 0 ? 'Walk-in Customer' : ''),
    items,
    total_amount: amounts.totalAmount,
    amount_paid: amounts.amountPaid,
    balance_due: amounts.balanceDue,
    payment_mode: amounts.paymentMode,
    transaction_type: amounts.transactionType,
    confidence,
    missing_fields: missingFields,
    ambiguous_customers: custInfo.ambiguousCustomers,
    raw_transcript: raw,
    language,
  };

  return {
    intent: 'TRANSACTION',
    draft,
    raw_transcript: raw,
  };
}

/**
 * Applies an in-place single/multi-field correction onto an existing Confirmation Card draft
 * without discarding unaffected fields.
 */
export function applyInPlaceCorrection(pendingDraft, raw, normalized, customers, inventory) {
  const updated = {
    ...pendingDraft,
    items: [...(pendingDraft.items || [])],
    missing_fields: [...(pendingDraft.missing_fields || [])],
  };
  let updatedField = null;

  // 1. Check item quantity correction: e.g. "Cheeni 3 kg kar do" or "3 kg cheeni"
  const newItems = extractItems(normalized, inventory);
  if (newItems.length > 0) {
    for (const ni of newItems) {
      const idx = updated.items.findIndex((it) => it.sku_id === ni.sku_id);
      if (idx >= 0) {
        updated.items[idx] = ni;
      } else {
        updated.items.push(ni);
      }
    }
    updated.missing_fields = updated.missing_fields.filter((f) => f !== 'items');
    updatedField = 'items';
  }

  // 2. Check cash/UPI amount_paid correction
  const cashFix = normalized.match(/\b(?:cash|nakad)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:rupaye|rs)?\s*(?:cash|nakad)/i);
  const upiFix = normalized.match(/\b(?:upi|gpay|phonepe|paytm)\s*(?:se\s*)?(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:rupaye|rs)?\s*(?:upi|gpay|phonepe|paytm)/i);

  if (cashFix) {
    const val = parseFloat(cashFix[1] || cashFix[2]);
    updated.amount_paid = val;
    updatedField = 'amount_paid';
  } else if (upiFix) {
    const val = parseFloat(upiFix[1] || upiFix[2]);
    updated.amount_paid = val;
    updated.payment_mode = updated.total_amount && val < updated.total_amount ? 'mixed' : 'upi';
    updatedField = 'amount_paid';
  } else if (/\b(upi|gpay|phonepe|paytm)\b/i.test(normalized) && !/\btotal\b/i.test(normalized)) {
    updated.payment_mode = updated.balance_due > 0 ? 'mixed' : 'upi';
    updatedField = 'payment_mode';
  }

  // 3. Check total_amount correction: "Nahi, total 230 rupaye hai" or standalone "230" when total was missing
  const totalFix = normalized.match(/\btotal\s*(?:amount\s*)?(\d+(?:\.\d+)?)/i) ||
    (!cashFix && !upiFix && newItems.length === 0 ? normalized.match(/\b(\d+(?:\.\d+)?)\b/) : null);

  if (totalFix) {
    const val = parseFloat(totalFix[1]);
    if (val > 0) {
      updated.total_amount = val;
      updated.missing_fields = updated.missing_fields.filter((f) => f !== 'total_amount' && f !== 'low_confidence');
      updatedField = 'total_amount';
    }
  }

  // 4. Recalculate balance_due & payment_mode cleanly
  if (updated.total_amount !== null && updated.total_amount > 0) {
    if (updated.amount_paid > updated.total_amount) {
      updated.amount_paid = updated.total_amount;
    }
    updated.balance_due = Math.max(0, round2(updated.total_amount - (updated.amount_paid || 0)));
    if (updated.transaction_type !== 'payment_received') {
      updated.transaction_type = updated.balance_due > 0 ? 'sale_credit' : 'sale_paid';
      if (updated.amount_paid === 0 && updated.balance_due > 0) updated.payment_mode = 'credit';
      else if (updated.amount_paid > 0 && updated.balance_due > 0) updated.payment_mode = 'mixed';
      else if (updated.payment_mode === 'credit' || updated.payment_mode === 'mixed') updated.payment_mode = 'cash';
    }
  }

  // 5. Check customer correction if mentioned
  const custFix = extractCustomerCandidate(raw, normalized, customers);
  if (custFix.matchedCustomer) {
    updated.customer_id = custFix.matchedCustomer.id;
    updated.customer_name = custFix.matchedCustomer.display_name;
    updated.ambiguous_customers = [];
    updated.missing_fields = updated.missing_fields.filter((f) => f !== 'customer_name');
    updatedField = 'customer_name';
  }

  updated.raw_transcript = `${pendingDraft.raw_transcript} → ${raw}`;
  updated.confidence = 0.96;

  return {
    intent: 'UPDATE_DRAFT',
    draft: updated,
    updatedField,
    raw_transcript: raw,
  };
}
