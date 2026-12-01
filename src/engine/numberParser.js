const INDIC_DIGITS_MAP = {
  // Devanagari
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
  // Gujarati
  '૦': '0', '૧': '1', '૨': '2', '૩': '3', '૪': '4',
  '૫': '5', '૬': '6', '૭': '7', '૮': '8', '૯': '9',
  // Tamil
  '௦': '0', '௧': '1', '௨': '2', '௩': '3', '௪': '4',
  '௫': '5', '௬': '6', '௭': '7', '௮': '8', '௯': '9',
};

export function normalizeIndicDigits(text = '') {
  return String(text).replace(/[०-९૦-૯௦-௯]/g, (ch) => INDIC_DIGITS_MAP[ch] ?? ch);
}

// Basic native script phrase normalization for Web Speech API outputs (hi-IN, gu-IN, mr-IN, ta-IN)
const NATIVE_PHRASE_REPLACEMENTS = [
  // Hindi / Marathi Devanagari common words
  [/रमेश/g, 'ramesh'],
  [/पटेल/g, 'patel'],
  [/शर्मा/g, 'sharma'],
  [/सुरेश/g, 'suresh'],
  [/मीना/g, 'meena'],
  [/कमलेश/g, 'kamlesh'],
  [/भाई/g, 'bhai'],
  [/जी/g, 'ji'],
  [/बेन/g, 'ben'],
  [/खाते में|खाता में|ख़ाते में/g, 'ke khate mein'],
  [/के नाम/g, 'ke naam'],
  [/लिखो|लिख दो|लिखिए|लिहा/g, 'likho'],
  [/किलो|किग्रा|केजी/g, 'kg'],
  [/ग्राम/g, 'gram'],
  [/लीटर|लिटर/g, 'litre'],
  [/पैकेट/g, 'packet'],
  [/पीस/g, 'piece'],
  [/चीनी|शक्कर|साखर/g, 'cheeni'],
  [/आटा|कणिक/g, 'aata'],
  [/तेल/g, 'tel'],
  [/चाय|चहा/g, 'chai'],
  [/चावल|तांदूळ/g, 'chawal'],
  [/दाल|तूर डाळ/g, 'dal'],
  [/दूध/g, 'doodh'],
  [/नमक|मीठ/g, 'namak'],
  [/बिस्कुट|बिस्किट/g, 'biscuit'],
  [/साबुन|साबू/g, 'sabun'],
  [/रुपये|रुपए|रुपया|रुपे|रुपये/g, 'rupaye'],
  [/टोटल|कुल/g, 'total'],
  [/कैश|नकद|रोकड/g, 'cash'],
  [/मिला|मिले|दिया|दिए|जमा/g, 'mila'],
  [/बाकी|बकाया|शिल्लक/g, 'baaki'],
  [/उधार|उधारी/g, 'udhaar'],
  [/यूपीआई/g, 'upi'],
  [/नहीं|नाही/g, 'nahi'],
  [/हाँ|हां|हो|जी हां/g, 'haan'],
  [/कन्फर्म|पक्का/g, 'confirm'],
  [/कितना|कितने|किती/g, 'kitna'],
  [/से ज़्यादा|से ज्यादा|पेक्षा जास्त/g, 'se zyada'],
  [/लिस्ट|यादी/g, 'list'],
  [/दिखाओ|बताओ|दाखवा/g, 'dikhao'],
  [/डेढ़/g, 'dedh'],
  [/ढाई|अडीच/g, 'dhai'],
  [/सवा/g, 'sawa'],
  [/पौने|पावणे/g, 'paune'],
  [/साढ़े|साडे/g, 'saade'],
  [/आधा/g, 'aadha'],
  [/पाव/g, 'paav'],
  [/सौ|शंभर|शे/g, 'sau'],
  [/हज़ार|हजार/g, 'hazaar'],
  [/एक/g, 'ek'],
  [/दो|दोन/g, 'do'],
  [/तीन/g, 'teen'],
  [/चार/g, 'chaar'],
  [/पाँच|पांच/g, 'paanch'],
  [/और|आणि/g, 'aur'],

  // Gujarati common words
  [/રમેશ/g, 'ramesh'],
  [/પટેલ/g, 'patel'],
  [/શર્મા/g, 'sharma'],
  [/ભાઈ/g, 'bhai'],
  [/ખાતામાં/g, 'ke khate mein'],
  [/લખો/g, 'likho'],
  [/કિલો/g, 'kg'],
  [/લીટર/g, 'litre'],
  [/પેકેટ/g, 'packet'],
  [/ખાંડ|સાકર/g, 'sakkar'],
  [/લોટ/g, 'lot'],
  [/તેલ/g, 'tel'],
  [/ચા/g, 'chai'],
  [/ચોખા/g, 'chawal'],
  [/દાળ/g, 'dal'],
  [/દૂધ/g, 'doodh'],
  [/મીઠું/g, 'namak'],
  [/રૂપિયા/g, 'rupaye'],
  [/રોકડા/g, 'cash'],
  [/ઉધાર|બાકી/g, 'udhaar'],
  [/કેટલા/g, 'kitna'],
  [/થી વધુ/g, 'se zyada'],
  [/બતાવો/g, 'dikhao'],
  [/દોઢ/g, 'dedh'],
  [/અઢી/g, 'dhai'],
  [/સવા/g, 'sawa'],
  [/પોણા/g, 'paune'],
  [/સો/g, 'sau'],
  [/હજાર/g, 'hazaar'],
  [/હા/g, 'haan'],
  [/ના/g, 'nahi'],

  // Tamil common words
  [/ரமேஷ்/g, 'ramesh'],
  [/படேல்/g, 'patel'],
  [/சர்மா/g, 'sharma'],
  [/சர்க்கரை/g, 'sakkar'],
  [/மாவு/g, 'aata'],
  [/எண்ணெய்/g, 'tel'],
  [/டீ|தேயிலை/g, 'chai'],
  [/அரிசி/g, 'chawal'],
  [/பருப்பு/g, 'dal'],
  [/பால்/g, 'doodh'],
  [/உப்பு/g, 'namak'],
  [/கிலோ/g, 'kg'],
  [/லிட்டர்/g, 'litre'],
  [/பாக்கெட்/g, 'packet'],
  [/ரூபாய்/g, 'rupaye'],
  [/கடன்|பாக்கி/g, 'udhaar'],
  [/எவ்வளவு/g, 'kitna'],
  [/ஆம்/g, 'haan'],
  [/இல்லை/g, 'nahi'],
];

export function normalizeScriptText(input = '') {
  let text = normalizeIndicDigits(input).toLowerCase();
  for (const [pattern, replacement] of NATIVE_PHRASE_REPLACEMENTS) {
    text = text.replace(pattern, ` ${replacement} `);
  }
  return text.replace(/\s+/g, ' ').trim();
}

const BASE_UNITS = {
  ek: 1, one: 1, onnu: 1, ok: 1,
  do: 2, two: 2, be: 2, don: 2, rendu: 2,
  teen: 3, three: 3, tran: 3, moonu: 3,
  chaar: 4, char: 4, four: 4, naalu: 4,
  paanch: 5, panch: 5, five: 5, anja: 5,
  chhe: 6, che: 6, chha: 6, six: 6, aaru: 6,
  saat: 7, sat: 7, seven: 7, ezhu: 7,
  aath: 8, ath: 8, eight: 8, ettu: 8,
  nau: 9, nav: 9, nine: 9, onbathu: 9,
  das: 10, ten: 10, pathu: 10,
  gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15,
  solah: 16, satrah: 17, atharah: 18, unnis: 19,
  bees: 20, bis: 20,
  pachees: 25, pachis: 25,
  tees: 30, tis: 30,
  chaalees: 40, chalis: 40,
  pachaas: 50, pachas: 50,
  saath: 60, sath: 60,
  sattar: 70,
  assi: 80,
  nabbe: 90,
};

const SCALE_WORDS = {
  sau: 100, so: 100, she: 100, nooru: 100, hundred: 100,
  hazaar: 1000, hajar: 1000, aayiram: 1000, thousand: 1000,
};

/**
 * Replaces Indian colloquial number phrases inside text with canonical numeric strings,
 * preserving surrounding words (e.g., "dedh sau rupaye" -> "150 rupaye",
 * "paune do sau" -> "175", "dhai kg" -> "2.5 kg").
 */
export function normalizeColloquialNumbers(rawText = '') {
  let text = normalizeScriptText(rawText);
  // Normalize decimal/comma numbers like "1,500" -> "1500"
  text = text.replace(/(\d),(\d{3})/g, '$1$2');

  const tokens = text.split(/\s+/);
  const out = [];
  let i = 0;

  const readBase = (tok) => {
    if (!tok) return null;
    if (/^\d+(\.\d+)?$/.test(tok)) return parseFloat(tok);
    if (Object.prototype.hasOwnProperty.call(BASE_UNITS, tok)) return BASE_UNITS[tok];
    return null;
  };

  while (i < tokens.length) {
    const t0 = tokens[i];
    const t1 = tokens[i + 1];
    const t2 = tokens[i + 2];

    // 1. Colloquial fraction prefixes: dedh (1.5), dhai/adhai/adhi/adich (2.5), dodh/diid (1.5)
    if (t0 === 'dedh' || t0 === 'dodh' || t0 === 'diid') {
      const scale = SCALE_WORDS[t1];
      if (scale) {
        out.push(String(1.5 * scale));
        i += 2;
        continue;
      }
      out.push('1.5');
      i += 1;
      continue;
    }

    if (t0 === 'dhai' || t0 === 'adhai' || t0 === 'adhi' || t0 === 'adich') {
      const scale = SCALE_WORDS[t1];
      if (scale) {
        out.push(String(2.5 * scale));
        i += 2;
        continue;
      }
      out.push('2.5');
      i += 1;
      continue;
    }

    // 2. "pauna" / "paune" / "pona" / "pavne" -> X - 0.25 (or 75 if "paune sau")
    if (t0 === 'paune' || t0 === 'pauna' || t0 === 'pona' || t0 === 'pavne') {
      if (SCALE_WORDS[t1]) {
        out.push(String(0.75 * SCALE_WORDS[t1]));
        i += 2;
        continue;
      }
      const n1 = readBase(t1);
      if (n1 !== null) {
        const val = n1 - 0.25;
        if (SCALE_WORDS[t2]) {
          out.push(String(val * SCALE_WORDS[t2]));
          i += 3;
          continue;
        }
        out.push(String(val));
        i += 2;
        continue;
      }
    }

    // 3. "sawa" -> +0.25 (or 1.25 if followed by scale or unit)
    if (t0 === 'sawa') {
      if (SCALE_WORDS[t1]) {
        out.push(String(1.25 * SCALE_WORDS[t1]));
        i += 2;
        continue;
      }
      const n1 = readBase(t1);
      if (n1 !== null) {
        const val = n1 + 0.25;
        if (SCALE_WORDS[t2]) {
          out.push(String(val * SCALE_WORDS[t2]));
          i += 3;
          continue;
        }
        out.push(String(val));
        i += 2;
        continue;
      }
      out.push('1.25');
      i += 1;
      continue;
    }

    // 4. "saade" / "saadhe" / "saada" -> +0.5
    if (t0 === 'saade' || t0 === 'saadhe' || t0 === 'saada') {
      const n1 = readBase(t1);
      if (n1 !== null) {
        const val = n1 + 0.5;
        if (SCALE_WORDS[t2]) {
          out.push(String(val * SCALE_WORDS[t2]));
          i += 3;
          continue;
        }
        out.push(String(val));
        i += 2;
        continue;
      }
    }

    // 5. "aadha" / "arai" -> 0.5, "paav" / "pao" / "kaal" -> 0.25
    if (t0 === 'aadha' || t0 === 'aadhe' || t0 === 'adha' || t0 === 'arai') {
      out.push('0.5');
      i += 1;
      continue;
    }
    if (t0 === 'paav' || t0 === 'pao' || t0 === 'kaal') {
      out.push('0.25');
      i += 1;
      continue;
    }

    // 6. Base number + scale ("do sau" = 200, "do sau tees" = 230, "ek hazaar" = 1000)
    const b0 = readBase(t0);
    if (b0 !== null) {
      if (SCALE_WORDS[t1]) {
        let total = b0 * SCALE_WORDS[t1];
        const b2 = readBase(t2);
        if (b2 !== null && b2 < SCALE_WORDS[t1]) {
          total += b2;
          i += 3;
        } else {
          i += 2;
        }
        out.push(String(total));
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(BASE_UNITS, t0)) {
        out.push(String(b0));
        i += 1;
        continue;
      }
    }

    // Standalone "sau" or "hazaar"
    if (SCALE_WORDS[t0]) {
      out.push(String(SCALE_WORDS[t0]));
      i += 1;
      continue;
    }

    out.push(t0);
    i += 1;
  }

  return out.join(' ');
}
