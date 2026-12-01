export function formatInr(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function formatItemsList(items = []) {
  if (!items || items.length === 0) return 'Kirana Samaan';
  return items.map((it) => `${it.qty} ${it.unit} ${it.name}`).join(', ');
}

export function buildWhatsAppReceiptMessage({
  customer,
  txn,
  shopName = 'Shree Ganesh Kirana Store',
  language = 'hinglish',
}) {
  const name = customer?.display_name || txn?.customer_name || 'Grahak Ji';
  const itemText = formatItemsList(txn?.items);
  const total = txn?.total_amount ?? 0;
  const paid = txn?.amount_paid ?? 0;
  const due = txn?.balance_due ?? 0;
  const newBalance = customer?.udhaar_balance ?? due;

  if (txn?.transaction_type === 'payment_received') {
    return (
      `Namaste ${name}! 🙏\n` +
      `*${shopName}* se dhanyavaad.\n` +
      `Aapka *${formatInr(paid)}* payment (${txn.payment_mode?.toUpperCase()}) prapt hua.\n` +
      `Ab kul baaki udhaar: *${formatInr(newBalance)}*.\n` +
      `Dhanyavaad!`
    );
  }

  if (language === 'gu') {
    return (
      `નમસ્તે ${name}! 🙏\n` +
      `*${shopName}* બિલ વિગત:\n` +
      `સામાન: ${itemText}\n` +
      `કુલ રકમ: *${formatInr(total)}*\n` +
      `ચૂકવેલ: ${formatInr(paid)} | બાકી ઉધાર: *${formatInr(due)}*\n` +
      `કુલ બાકી ખાતું: *${formatInr(newBalance)}*\n` +
      `આભાર!`
    );
  }

  return (
    `Namaste ${name}! 🙏\n` +
    `*${shopName}* — Digital Parchi:\n` +
    `Samaan: ${itemText}\n` +
    `Total: *${formatInr(total)}*\n` +
    `Paid (${txn?.payment_mode === 'upi' ? 'UPI' : 'Cash'}): ${formatInr(paid)} | Aaj Udhaar: *${formatInr(due)}*\n` +
    `Kul Baaki Khata: *${formatInr(newBalance)}*\n` +
    `Dhanyavaad! Phir padharein.`
  );
}

export function buildWhatsAppReminderMessage({
  customer,
  shopName = 'Shree Ganesh Kirana Store',
  language = 'hinglish',
}) {
  const name = customer?.display_name || 'Grahak Ji';
  const bal = customer?.udhaar_balance ?? 0;

  if (language === 'gu') {
    return (
      `નમસ્તે ${name} 🙏\n` +
      `*${shopName}* તરફથી વિનંતી: આપના ખાતામાં *${formatInr(bal)}* ઉધાર બાકી છે.\n` +
      `સગવડ મુજબ UPI અથવા રોકડ જમા કરાવવા વિનંતી. આભાર!`
    );
  }

  return (
    `Namaste ${name} 🙏\n` +
    `*${shopName}* se vinamra nivedan: Aapke khate mein *${formatInr(bal)}* udhaar baaki hai.\n` +
    `Suvidha anusar UPI ya cash se jama karne ki kripa karein. Dhanyavaad!`
  );
}

export function buildWhatsAppUrl(phone = '', message = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  const indianPhone = digits.length === 10 ? `91${digits}` : digits;
  const encoded = encodeURIComponent(message);
  if (indianPhone.length >= 10) {
    return `https://wa.me/${indianPhone}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}
