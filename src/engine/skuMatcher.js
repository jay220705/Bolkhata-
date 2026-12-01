export function levenshtein(a = '', b = '') {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  const m = s.length;
  const n = t.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }
  return dp[m][n];
}

export const UNIT_SYNONYMS = {
  kg: 'kg', kilo: 'kg', kgs: 'kg', kilogram: 'kg',
  g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g',
  l: 'L', ltr: 'L', ltrs: 'L', litre: 'L', litres: 'L', liter: 'L', liters: 'L',
  ml: 'ml',
  packet: 'packet', packets: 'packet', pkt: 'packet', pkts: 'packet', pack: 'packet', pouch: 'packet',
  piece: 'piece', pieces: 'piece', pcs: 'piece', pc: 'piece', nag: 'piece',
  bottle: 'bottle', bottles: 'bottle',
  bag: 'bag', bags: 'bag',
  dozen: 'dozen', darjan: 'dozen',
};

export function normalizeUnit(raw = '') {
  const clean = raw.toLowerCase().replace(/[^a-z]/g, '');
  return UNIT_SYNONYMS[clean] || null;
}

/**
 * Matches a spoken item phrase against inventory SKUs (using local_names + Levenshtein fuzzy matching).
 */
export function matchSku(rawToken = '', inventory = []) {
  const cleaned = rawToken.toLowerCase().replace(/[^a-z\s]/g, '').trim();
  if (!cleaned) return null;

  // 1. Exact alias hit
  for (const inv of inventory) {
    const names = [inv.short_name, inv.name, ...(inv.local_names || [])]
      .filter(Boolean)
      .map((s) => s.toLowerCase());
    if (names.includes(cleaned)) {
      return inv;
    }
  }

  // 2. Substring or fuzzy phonetic match
  let best = null;
  let bestDist = Infinity;
  for (const inv of inventory) {
    const names = [inv.short_name, ...(inv.local_names || [])]
      .filter(Boolean)
      .map((s) => s.toLowerCase());
    for (const alias of names) {
      if (cleaned.length >= 3 && (alias === cleaned || (alias.includes(cleaned) && cleaned.length >= alias.length - 2))) {
        return inv;
      }
      const dist = levenshtein(cleaned, alias);
      const maxAllowed = alias.length <= 4 ? 1 : 2;
      if (dist <= maxAllowed && dist < bestDist) {
        bestDist = dist;
        best = inv;
      }
    }
  }
  return best;
}

/**
 * Fuzzy matches spoken customer name against existing customer list.
 * Returns { matchedCustomer, ambiguousCustomers, confidence }.
 */
export function matchCustomer(spokenName = '', customers = []) {
  const preStrip = spokenName
    .toLowerCase()
    .replace(/\b(ka|ke|ki|ko|ne|khate|mein|khata)\b/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const raw = preStrip
    .replace(/\b(bhai|ji|ben|bhau|anna|sir|sahab)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!raw && !preStrip) {
    return { matchedCustomer: null, ambiguousCustomers: [], confidence: 0 };
  }

  const tokens = raw.split(' ').filter(Boolean);
  const scored = [];

  for (const c of customers) {
    const cName = c.display_name.toLowerCase();
    const cTokens = cName.split(/\s+/);
    const aliases = (c.aliases || []).map((a) => a.toLowerCase());

    let score = 0;

    // Exact match including honorifics (e.g. "sharma ji", "suresh bhai")
    if (cName === preStrip || aliases.includes(preStrip)) {
      score = 100;
    } else if (cName === raw || aliases.includes(raw)) {
      score = 98;
    } else if (tokens.length >= 2 && tokens.every((t) => cTokens.some((ct) => levenshtein(t, ct) <= 1))) {
      score = 95;
    } else if (tokens.length === 1) {
      const t = tokens[0];
      // Check first/last name token match
      for (const ct of cTokens) {
        if (ct === t) score = Math.max(score, 85);
        else if (t.length >= 4 && levenshtein(t, ct) <= 1) score = Math.max(score, 78);
      }
      for (const al of aliases) {
        if (al === t) score = Math.max(score, 85);
      }
    } else {
      // Multi-word partial overlap
      let hits = 0;
      for (const t of tokens) {
        if (cTokens.some((ct) => levenshtein(t, ct) <= 1)) hits += 1;
      }
      if (hits > 0) score = 60 + hits * 15;
    }

    if (score >= 70) {
      scored.push({ customer: c, score });
    }
  }

  if (scored.length === 0) {
    return { matchedCustomer: null, ambiguousCustomers: [], confidence: 0 };
  }

  scored.sort((a, b) => b.score - a.score);
  const topScore = scored[0].score;
  const tied = scored
    .filter((s) => (topScore === 100 ? s.score === 100 : topScore - s.score <= 5))
    .map((s) => s.customer);

  if (tied.length > 1) {
    return {
      matchedCustomer: null,
      ambiguousCustomers: tied,
      confidence: topScore / 100,
    };
  }

  return {
    matchedCustomer: scored[0].customer,
    ambiguousCustomers: [],
    confidence: topScore / 100,
  };
}
