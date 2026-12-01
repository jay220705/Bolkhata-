import { jsPDF } from 'jspdf';
import { getTodayDateKey } from '../db/seedData.js';

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function computeGstSlabSummary(transactions = [], dateKey = getTodayDateKey()) {
  const todaySales = transactions.filter(
    (t) => t.date_key === dateKey && t.transaction_type !== 'payment_received',
  );

  const slabs = {
    0: { rate: 0, taxable: 0, cgst: 0, sgst: 0, total: 0 },
    5: { rate: 5, taxable: 0, cgst: 0, sgst: 0, total: 0 },
    12: { rate: 12, taxable: 0, cgst: 0, sgst: 0, total: 0 },
    18: { rate: 18, taxable: 0, cgst: 0, sgst: 0, total: 0 },
  };

  for (const txn of todaySales) {
    const items = txn.items || [];
    if (items.length === 0) {
      const rate = 5;
      const taxable = txn.total_amount / 1.05;
      const tax = txn.total_amount - taxable;
      slabs[rate].taxable += taxable;
      slabs[rate].cgst += tax / 2;
      slabs[rate].sgst += tax / 2;
      slabs[rate].total += txn.total_amount;
      continue;
    }

    const lineSum = items.reduce((s, it) => s + (Number(it.line_total) || 0), 0);
    for (const it of items) {
      const rate = slabs[it.gst_rate] ? it.gst_rate : 5;
      const share =
        lineSum > 0
          ? ((Number(it.line_total) || 0) / lineSum) * txn.total_amount
          : txn.total_amount / items.length;
      const taxable = share / (1 + rate / 100);
      const tax = share - taxable;
      slabs[rate].taxable += taxable;
      slabs[rate].cgst += tax / 2;
      slabs[rate].sgst += tax / 2;
      slabs[rate].total += share;
    }
  }

  return Object.values(slabs).map((s) => ({
    rate: s.rate,
    taxable: round2(s.taxable),
    cgst: round2(s.cgst),
    sgst: round2(s.sgst),
    total: round2(s.total),
  }));
}

function escapeCsv(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportDailyGstCsv({
  transactions = [],
  summary = {},
  shopName = 'Shree Ganesh Kirana Store',
  gstin = '24AABCU9603R1ZM',
}) {
  const dateKey = summary.date_key || getTodayDateKey();
  const slabs = computeGstSlabSummary(transactions, dateKey);
  const todayTxns = transactions.filter((t) => t.date_key === dateKey);

  const rows = [
    ['BolKhata Daily GST & Sales Report'],
    ['Shop Name', shopName, 'GSTIN', gstin, 'Date', dateKey],
    [],
    ['Summary Metric', 'Amount (INR)'],
    ['Cash Today', summary.cash_today ?? 0],
    ['UPI Today', summary.upi_today ?? 0],
    ['Udhaar Added Today', summary.udhaar_added_today ?? 0],
    ['Total Sales', summary.total_sales ?? 0],
    ['Total GST Collected', summary.gst_collected ?? 0],
    [],
    ['GST Slab (%)', 'Taxable Value (INR)', 'CGST (INR)', 'SGST (INR)', 'Gross Total (INR)'],
    ...slabs.map((s) => [`${s.rate}%`, s.taxable, s.cgst, s.sgst, s.total]),
    [],
    ['Transaction ID', 'Time', 'Customer', 'Items', 'Total', 'Paid', 'Udhaar', 'Mode', 'GST', 'Sync Status'],
    ...todayTxns.map((t) => [
      t.id,
      new Date(t.timestamp).toLocaleTimeString('en-IN'),
      t.customer_name,
      (t.items || []).map((i) => `${i.qty} ${i.unit} ${i.name}`).join('; ') || t.transaction_type,
      t.total_amount,
      t.amount_paid,
      t.balance_due,
      t.payment_mode,
      t.gst_amount,
      t.sync_status,
    ]),
  ];

  const csvContent = rows.map((r) => r.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BolKhata_GST_${dateKey}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportDailyGstPdf({
  transactions = [],
  summary = {},
  shopName = 'Shree Ganesh Kirana Store',
  gstin = '24AABCU9603R1ZM',
}) {
  const dateKey = summary.date_key || getTodayDateKey();
  const slabs = computeGstSlabSummary(transactions, dateKey);
  const todayTxns = transactions.filter((t) => t.date_key === dateKey);

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 44;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('BolKhata — Daily GST & Sales Summary', 40, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Shop: ${shopName}   |   GSTIN: ${gstin}   |   Date: ${dateKey}`, 40, y);
  y += 24;

  doc.setDrawColor(200);
  doc.line(40, y, 555, y);
  y += 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(
    `Cash: Rs ${summary.cash_today ?? 0}   |   UPI: Rs ${summary.upi_today ?? 0}   |   Udhaar Added: Rs ${summary.udhaar_added_today ?? 0}   |   Total GST: Rs ${summary.gst_collected ?? 0}`,
    40,
    y,
  );
  y += 26;

  doc.setFontSize(13);
  doc.text('GST Slab Breakdown', 40, y);
  y += 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Slab', 40, y);
  doc.text('Taxable (Rs)', 120, y);
  doc.text('CGST (Rs)', 230, y);
  doc.text('SGST (Rs)', 330, y);
  doc.text('Total (Rs)', 430, y);
  y += 14;
  doc.setFont('helvetica', 'normal');

  for (const s of slabs) {
    doc.text(`${s.rate}%`, 40, y);
    doc.text(String(s.taxable.toFixed(2)), 120, y);
    doc.text(String(s.cgst.toFixed(2)), 230, y);
    doc.text(String(s.sgst.toFixed(2)), 330, y);
    doc.text(String(s.total.toFixed(2)), 430, y);
    y += 16;
  }

  y += 16;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`Transactions (${todayTxns.length})`, 40, y);
  y += 18;

  doc.setFontSize(10);
  doc.text('Customer', 40, y);
  doc.text('Items', 165, y);
  doc.text('Total', 380, y);
  doc.text('Paid', 440, y);
  doc.text('Udhaar', 500, y);
  y += 14;
  doc.setFont('helvetica', 'normal');

  for (const t of todayTxns.slice(0, 22)) {
    const itemsStr =
      (t.items || []).map((i) => `${i.qty}${i.unit} ${i.name}`).join(', ') || t.transaction_type;
    doc.text(String(t.customer_name).slice(0, 20), 40, y);
    doc.text(itemsStr.slice(0, 36), 165, y);
    doc.text(`Rs ${t.total_amount}`, 380, y);
    doc.text(`Rs ${t.amount_paid}`, 440, y);
    doc.text(`Rs ${t.balance_due}`, 500, y);
    y += 16;
    if (y > 770) {
      doc.addPage();
      y = 44;
    }
  }

  doc.save(`BolKhata_GST_${dateKey}.pdf`);
}
