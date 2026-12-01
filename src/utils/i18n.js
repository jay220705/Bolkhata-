export const LANGUAGES = [
  { code: 'hinglish', label: 'Hinglish', bcp47: 'hi-IN', short: 'EN/HI' },
  { code: 'hi', label: 'हिन्दी', bcp47: 'hi-IN', short: 'हिन्दी' },
  { code: 'gu', label: 'ગુજરાતી', bcp47: 'gu-IN', short: 'ગુજ' },
  { code: 'mr', label: 'मराठी', bcp47: 'mr-IN', short: 'मरा' },
  { code: 'ta', label: 'தமிழ்', bcp47: 'ta-IN', short: 'தமிழ்' },
];

export const UI_COPY = {
  hinglish: {
    cashToday: 'Cash Today',
    upiToday: 'UPI Today',
    totalUdhaar: 'Total Udhaar',
    holdToSpeak: 'Hold to Speak',
    listening: 'Sun raha hoon...',
    handsFreeOn: 'Hands-Free: ON',
    handsFreeOff: 'Hands-Free: OFF',
    tapConfirm: 'Confirm Karein',
    cancel: 'Cancel',
    sendWhatsapp: 'Send WhatsApp Receipt',
    sendReminder: 'WhatsApp Reminder',
    savedOffline: 'Saved Offline',
    onlineSynced: 'Online • Synced',
    tabBol: 'Bol',
    tabKhata: 'Khata',
    tabStock: 'Stock & GST',
  },
  hi: {
    cashToday: 'आज का कैश',
    upiToday: 'आज का UPI',
    totalUdhaar: 'कुल उधार',
    holdToSpeak: 'बोलने के लिए दबाएं',
    listening: 'सुन रहा हूँ...',
    handsFreeOn: 'हैंड्स-फ्री: चालू',
    handsFreeOff: 'हैंड्स-फ्री: बंद',
    tapConfirm: 'पक्का करें (Confirm)',
    cancel: 'रद्द करें',
    sendWhatsapp: 'WhatsApp रसीद भेजें',
    sendReminder: 'WhatsApp रिमाइंडर',
    savedOffline: 'ऑफलाइन सेव',
    onlineSynced: 'ऑनलाइन • सिंक',
    tabBol: 'बोल',
    tabKhata: 'खाता',
    tabStock: 'स्टॉक व GST',
  },
  gu: {
    cashToday: 'આજનું રોકડ',
    upiToday: 'આજનું UPI',
    totalUdhaar: 'કુલ ઉધાર',
    holdToSpeak: 'બોલવા માટે દબાવો',
    listening: 'સાંભળું છું...',
    handsFreeOn: 'હેન્ડ્સ-ફ્રી: ચાલુ',
    handsFreeOff: 'હેન્ડ્સ-ફ્રી: બંધ',
    tapConfirm: 'કન્ફર્મ કરો',
    cancel: 'રદ કરો',
    sendWhatsapp: 'WhatsApp રસીદ મોકલો',
    sendReminder: 'WhatsApp રિમાઇન્ડર',
    savedOffline: 'ઓફલાઇન સેવ',
    onlineSynced: 'ઓનલાઇન • સિંક',
    tabBol: 'બોલ',
    tabKhata: 'ખાતું',
    tabStock: 'સ્ટોક અને GST',
  },
  mr: {
    cashToday: 'आजची रोख',
    upiToday: 'आजचे UPI',
    totalUdhaar: 'एकूण उधार',
    holdToSpeak: 'बोलण्यासाठी दाबून ठेवा',
    listening: 'ऐकत आहे...',
    handsFreeOn: 'हँड्स-फ्री: चालू',
    handsFreeOff: 'हँड्स-फ्री: बंद',
    tapConfirm: 'पक्के करा',
    cancel: 'रद्द करा',
    sendWhatsapp: 'WhatsApp पावती पाठवा',
    sendReminder: 'WhatsApp स्मरणपत्र',
    savedOffline: 'ऑफलाइन सेव्ह',
    onlineSynced: 'ऑनलाइन • सिंक',
    tabBol: 'बोल',
    tabKhata: 'खाते',
    tabStock: 'स्टॉक व GST',
  },
  ta: {
    cashToday: 'இன்றைய ரொக்கம்',
    upiToday: 'இன்றைய UPI',
    totalUdhaar: 'மொத்த கடன்',
    holdToSpeak: 'பேச அழுத்தவும்',
    listening: 'கேட்கிறேன்...',
    handsFreeOn: 'ஹேண்ட்ஸ்-ஃப்ரீ: ஆன்',
    handsFreeOff: 'ஹேண்ட்ஸ்-ஃப்ரீ: ஆஃப்',
    tapConfirm: 'உறுதி செய்',
    cancel: 'ரத்து செய்',
    sendWhatsapp: 'WhatsApp ரசீது அனுப்பு',
    sendReminder: 'WhatsApp நினைவூட்டல்',
    savedOffline: 'ஆஃப்லைன் சேமிப்பு',
    onlineSynced: 'ஆன்லைன் • சிங்க்',
    tabBol: 'பேசு',
    tabKhata: 'கணக்கு',
    tabStock: 'ஸ்டாக் & GST',
  },
};

export function getConfirmSpeech(draft, lang = 'hinglish') {
  const name = draft.customer_name || 'Grahak';
  const total = draft.total_amount ?? 0;
  const paid = draft.amount_paid ?? 0;
  const due = draft.balance_due ?? 0;
  const modeLabel = draft.payment_mode === 'upi' ? 'UPI' : 'cash';

  if (draft.missing_fields?.length > 0) {
    if (lang === 'gu') return 'અવાજ સ્પષ્ટ નથી અથવા રકમ ખૂટે છે — કૃપા કરીને ટોટલ રકમ ફરીથી બોલો.';
    if (lang === 'mr') return 'आवाज स्पष्ट आला नाही किंवा रक्कम राहिली आहे — कृपया एकूण रक्कम पुन्हा बोला.';
    if (lang === 'ta') return 'குரல் தெளிவாக இல்லை அல்லது தொகை விடுபட்டுள்ளது — மொத்த தொகையை மீண்டும் சொல்லவும்.';
    return 'Awaaz saaf nahi aayi ya raqam miss ho gayi—kripya total amount dobara bolein.';
  }

  if (draft.ambiguous_customers?.length > 1) {
    const surnames = draft.ambiguous_customers.map((c) => c.display_name.split(' ').slice(-1)[0]).join(' ya ');
    return `Kaunse ${name}? ${surnames}?`;
  }

  if (draft.transaction_type === 'payment_received') {
    if (lang === 'gu') return `${name} ના ખાતામાં ${paid} રૂપિયા જમા લખ્યા છે. કન્ફર્મ કરીએ?`;
    if (lang === 'mr') return `${name} यांच्या खात्यात ${paid} रुपये जमा लिहिले आहेत. कन्फर्म करायचे?`;
    if (lang === 'ta') return `${name} கணக்கில் ${paid} ரூபாய் வரவு வைக்கப்பட்டுள்ளது. உறுதி செய்யவா?`;
    return `${name} ke khate mein ${paid} rupaye jama likhe hain. Confirm karein?`;
  }

  if (due > 0 && paid > 0) {
    if (lang === 'gu') return `${name} ના નામે ${due} રૂપિયા ઉધાર અને ${paid} રૂપિયા ${modeLabel} લખ્યા છે. કન્ફર્મ કરીએ?`;
    if (lang === 'mr') return `${name} यांच्या नावावर ${due} रुपये उधार आणि ${paid} रुपये ${modeLabel} लिहिले आहेत. पक्के करू?`;
    if (lang === 'ta') return `${name} பெயரில் ${due} ரூபாய் கடன் மற்றும் ${paid} ரூபாய் ${modeLabel} பதியப்பட்டுள்ளது. உறுதி செய்யவா?`;
    return `${name} ke naam ${due} rupaye udhaar aur ${paid} rupaye ${modeLabel} likha hai. Confirm karein?`;
  }

  if (due > 0) {
    if (lang === 'gu') return `${name} ના નામે ${due} રૂપિયા ઉધાર લખ્યા છે. કન્ફર્મ કરીએ?`;
    if (lang === 'mr') return `${name} यांच्या नावावर ${due} रुपये उधार लिहिले आहेत. पक्के करू?`;
    if (lang === 'ta') return `${name} பெயரில் ${due} ரூபாய் கடன் எழுதப்பட்டுள்ளது. உறுதி செய்யவா?`;
    return `${name} ke naam ${due} rupaye udhaar likha hai. Confirm karein?`;
  }

  if (lang === 'gu') return `${name} ના ${total} રૂપિયા ${modeLabel} માં લખ્યા છે. કન્ફર્મ કરીએ?`;
  if (lang === 'mr') return `${name} यांचे ${total} रुपये ${modeLabel} मध्ये लिहिले आहेत. पक्के करू?`;
  if (lang === 'ta') return `${name} க்கு ${total} ரூபாய் ${modeLabel} ஆக பதியப்பட்டுள்ளது. உறுதி செய்யவா?`;
  return `${name} ke ${total} rupaye ${modeLabel} mein likha hai. Confirm karein?`;
}

export function getQuerySpeech(queryResult, lang = 'hinglish') {
  if (!queryResult) return '';
  if (queryResult.queryType === 'threshold_list') {
    const count = queryResult.customers.length;
    const min = queryResult.minBalance;
    if (count === 0) {
      return `${min} rupaye se zyada udhaar kisi ka bhi nahi hai.`;
    }
    const topNames = queryResult.customers
      .slice(0, 3)
      .map((c) => `${c.display_name} ke ${c.udhaar_balance}`)
      .join(', ');
    if (lang === 'gu') return `${min} રૂપિયાથી વધુ ઉધાર ${count} ગ્રાહકોના છે: ${topNames} રૂપિયા.`;
    if (lang === 'mr') return `${min} रुपयांपेक्षा जास्त उधार ${count} ग्राहकांचे आहे: ${topNames} रुपये.`;
    if (lang === 'ta') return `${min} ரூபாய்க்கு மேல் ${count} வாடிக்கையாளர்களுக்கு கடன் உள்ளது.`;
    return `${count} grahakon ka ${min} rupaye se zyada udhaar hai: ${topNames} rupaye.`;
  }

  if (queryResult.ambiguous && queryResult.customers.length > 1) {
    const summary = queryResult.customers
      .map((c) => `${c.display_name} ka ${c.udhaar_balance} rupaye`)
      .join(', aur ');
    return `${queryResult.customers.length} naam mile: ${summary} baaki hai.`;
  }

  if (queryResult.customers.length === 1) {
    const c = queryResult.customers[0];
    if (lang === 'gu') return `${c.display_name} ના ${c.udhaar_balance} રૂપિયા બાકી છે.`;
    if (lang === 'mr') return `${c.display_name} यांचे ${c.udhaar_balance} रुपये बाकी आहेत.`;
    if (lang === 'ta') return `${c.display_name} கணக்கில் ${c.udhaar_balance} ரூபாய் பாக்கி உள்ளது.`;
    return `${c.display_name} ka total ${c.udhaar_balance} rupaye udhaar baaki hai.`;
  }

  return `${queryResult.customers.length} grahakon ka udhaar baaki hai.`;
}
