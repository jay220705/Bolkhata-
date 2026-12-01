import {
  CheckCircle2,
  AlertTriangle,
  MessageCircle,
  Volume2,
  X,
  UserCheck,
  Package,
  Copy,
  Check,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import {
  buildWhatsAppReceiptMessage,
  buildWhatsAppUrl,
  formatInr,
} from '../utils/whatsapp.js';
import { UI_COPY } from '../utils/i18n.js';

export default function ConfirmationSheet({
  draft,
  committedResult,
  inventory,
  shopName,
  language,
  isOffline,
  onSelectDisambiguatedCustomer,
  onConfirm,
  onCancel,
  onReplayVoice,
  onQuickSimulateVoice,
}) {
  const [copied, setCopied] = useState(false);
  const copy = UI_COPY[language] || UI_COPY.hinglish;

  if (!draft && !committedResult) return null;

  // Post-commit Receipt Card
  if (committedResult) {
    const { txnRecord, customer } = committedResult;
    const msg = buildWhatsAppReceiptMessage({
      customer,
      txn: txnRecord,
      shopName,
      language,
    });
    const waUrl = buildWhatsAppUrl(customer?.phone || '', msg);

    const handleCopy = async () => {
      try {
        await navigator.clipboard.writeText(msg);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // ignore
      }
    };

    return (
      <div className="bg-white rounded-3xl border-2 border-emerald-500 shadow-xl p-4 animate-slide-up">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-[20px] font-extrabold text-emerald-950 leading-tight">
                Khata Updated!
              </h2>
              <p className="text-[15px] text-slate-700">
                {txnRecord.customer_name} • {formatInr(txnRecord.total_amount)}
              </p>
            </div>
          </div>
          {txnRecord.sync_status === 'offline_pending' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-950 border border-amber-300 text-[13px] font-bold">
              <WifiOff className="w-3.5 h-3.5" />
              {copy.savedOffline}
            </span>
          )}
        </div>

        <div className="mt-3 p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-[15px] text-slate-800 whitespace-pre-line leading-snug">
          {msg}
        </div>

        <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[52px] px-4 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-extrabold text-[18px] flex items-center justify-center gap-2 shadow-md"
          >
            <MessageCircle className="w-6 h-6" />
            <span>{copy.sendWhatsapp}</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[52px] px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-[16px] flex items-center justify-center gap-1.5"
          >
            {copied ? <Check className="w-5 h-5 text-emerald-700" /> : <Copy className="w-5 h-5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="min-h-[52px] px-4 rounded-2xl bg-slate-900 text-white font-bold text-[16px]"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  // Active Confirmation / Disambiguation / Error Card
  const hasMissingAmount = draft.missing_fields?.includes('total_amount');
  const hasMissingCustomer = draft.missing_fields?.includes('customer_name');
  const hasNoise = draft.missing_fields?.includes('low_confidence');
  const hasAmbiguity = (draft.ambiguous_customers?.length || 0) > 1;
  const canConfirm =
    !hasAmbiguity &&
    !hasMissingAmount &&
    !hasMissingCustomer &&
    (draft.total_amount ?? 0) > 0;

  // Check if any item will trigger low stock
  const lowStockWarnings = (draft.items || []).filter((it) => {
    const inv = inventory.find((s) => s.sku_id === it.sku_id);
    return inv && inv.stock_qty - it.qty <= inv.low_stock_threshold;
  });

  return (
    <div
      className={`bg-white rounded-3xl border-2 shadow-xl p-4 animate-slide-up ${
        hasMissingAmount || hasNoise
          ? 'border-amber-500 ring-4 ring-amber-200/60'
          : 'border-[#0F5132]'
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[13px] font-extrabold bg-emerald-100 text-emerald-900">
              Wispr Flow Parsed
            </span>
            {isOffline && (
              <span className="px-2.5 py-0.5 rounded-full text-[13px] font-extrabold bg-amber-100 text-amber-950 border border-amber-300">
                Offline Mode
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[15px] text-slate-600 italic">
            “{draft.raw_transcript}”
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onReplayVoice}
            aria-label="Replay spoken confirmation"
            className="min-w-[48px] min-h-[48px] rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center hover:bg-slate-200"
          >
            <Volume2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel entry"
            className="min-w-[48px] min-h-[48px] rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center hover:bg-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Noise / Missing Field Alert */}
      {(hasMissingAmount || hasNoise || hasMissingCustomer) && (
        <div className="mt-3 p-3 rounded-2xl bg-amber-100 border-2 border-amber-400 text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5 text-amber-800" />
          <div>
            <p className="text-[17px] font-extrabold leading-snug">
              Awaaz saaf nahi aayi ya raqam miss ho gayi
            </p>
            <p className="text-[15px] mt-0.5">
              Hold Mic &amp; say total amount (e.g. “Total 230 rupaye”). Partial entries are never saved.
            </p>
          </div>
        </div>
      )}

      {/* Duplicate Customer Disambiguation */}
      {hasAmbiguity ? (
        <div className="mt-3 p-3 rounded-2xl bg-amber-50 border-2 border-amber-400">
          <p className="text-[18px] font-extrabold text-amber-950 flex items-center gap-2">
            <UserCheck className="w-5 h-5" />
            Kaunse {draft.customer_name || 'Customer'}? Tap ya naam bolein:
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2">
            {draft.ambiguous_customers.map((cust) => (
              <button
                key={cust.id}
                type="button"
                onClick={() => onSelectDisambiguatedCustomer(cust)}
                className="min-h-[56px] w-full px-4 py-2.5 rounded-2xl bg-white border-2 border-amber-300 hover:border-[#0F5132] hover:bg-emerald-50 text-left flex items-center justify-between gap-2 shadow-sm"
              >
                <div>
                  <div className="text-[18px] font-extrabold text-slate-900">
                    {cust.display_name}
                  </div>
                  <div className="text-[14px] text-slate-600">{cust.area}</div>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-950 text-[15px] font-bold tabular-nums">
                  Baaki: {formatInr(cust.udhaar_balance)}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          className={`mt-3 p-3 rounded-2xl border-2 flex items-center justify-between ${
            hasMissingCustomer
              ? 'bg-amber-50 border-amber-400'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div>
            <span className="text-[13px] font-bold uppercase tracking-wide text-slate-500">
              Customer
            </span>
            <p className="text-[20px] font-extrabold text-slate-900">
              {draft.customer_name || 'Missing Customer Name'}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[14px] font-extrabold ${
              draft.transaction_type === 'payment_received'
                ? 'bg-emerald-100 text-emerald-900'
                : (draft.balance_due ?? 0) > 0
                  ? 'bg-amber-100 text-amber-950'
                  : 'bg-emerald-100 text-emerald-900'
            }`}
          >
            {draft.transaction_type === 'payment_received'
              ? 'Payment Jama'
              : (draft.balance_due ?? 0) > 0
                ? 'Udhaar Entry'
                : 'Fully Paid'}
          </span>
        </div>
      )}

      {/* Itemized List */}
      {draft.items?.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {draft.items.map((it, idx) => (
            <span
              key={`${it.sku_id || it.name}_${idx}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-[16px] font-bold"
            >
              <Package className="w-4 h-4 text-emerald-700" />
              {it.qty} {it.unit} {it.name}
            </span>
          ))}
        </div>
      )}

      {lowStockWarnings.length > 0 && (
        <div className="mt-2 px-3 py-2 rounded-xl bg-red-50 border border-red-300 text-red-900 text-[14px] font-bold">
          Low Stock Alert after sale: {lowStockWarnings.map((w) => w.name).join(', ')}
        </div>
      )}

      {/* High-Contrast Amount Breakdown */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <div
          className={`p-2.5 rounded-2xl border-2 text-center ${
            hasMissingAmount
              ? 'bg-amber-100 border-amber-500 animate-pulse'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <span className="text-[13px] font-bold text-slate-600 block">Total</span>
          <span className="text-[22px] font-extrabold text-slate-950 tabular-nums">
            {draft.total_amount !== null ? formatInr(draft.total_amount) : '₹ ???'}
          </span>
        </div>

        <div className="p-2.5 rounded-2xl border-2 border-emerald-200 bg-emerald-50 text-center">
          <span className="text-[13px] font-bold text-emerald-800 block">
            {draft.payment_mode === 'upi' ? 'UPI Paid' : 'Cash / Paid'}
          </span>
          <span className="text-[22px] font-extrabold text-emerald-900 tabular-nums">
            {formatInr(draft.amount_paid ?? 0)}
          </span>
        </div>

        <div
          className={`p-2.5 rounded-2xl border-2 text-center ${
            (draft.balance_due ?? 0) > 0
              ? 'bg-amber-50 border-amber-300'
              : 'bg-emerald-50 border-emerald-200'
          }`}
        >
          <span className="text-[13px] font-bold text-amber-900 block">Udhaar</span>
          <span className="text-[22px] font-extrabold text-amber-950 tabular-nums">
            {draft.balance_due !== null ? formatInr(draft.balance_due) : '—'}
          </span>
        </div>
      </div>

      {/* Voice Correction Helper Chips */}
      <div className="mt-3 flex items-center justify-between gap-2 flex-wrap text-[14px] text-slate-600">
        <span>Hold Mic to fix (e.g. “Nahi, total 230 rupaye hai”)</span>
        {onQuickSimulateVoice && (
          <button
            type="button"
            onClick={() => onQuickSimulateVoice('Nahi, total 230 rupaye hai')}
            className="min-h-[36px] px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[13px]"
          >
            Test Fix: ₹230
          </button>
        )}
      </div>

      {/* Action Buttons (56px touch targets) */}
      <div className="mt-3 flex gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-[56px] px-5 rounded-2xl bg-slate-200 hover:bg-slate-300 text-slate-900 font-extrabold text-[18px]"
        >
          {copy.cancel}
        </button>

        <button
          type="button"
          disabled={!canConfirm}
          onClick={onConfirm}
          className={`flex-1 min-h-[56px] px-5 rounded-2xl font-extrabold text-[19px] flex items-center justify-center gap-2 transition-colors ${
            canConfirm
              ? 'bg-[#16A34A] hover:bg-[#15803D] text-white shadow-md'
              : 'bg-slate-300 text-slate-500 cursor-not-allowed'
          }`}
        >
          <CheckCircle2 className="w-6 h-6" />
          <span>{copy.tapConfirm}</span>
        </button>
      </div>
    </div>
  );
}
