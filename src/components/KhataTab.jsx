import { useState } from 'react';
import { MessageCircle, ChevronDown, ChevronUp, Mic, CheckCircle2 } from 'lucide-react';
import {
  buildWhatsAppReminderMessage,
  buildWhatsAppUrl,
  formatInr,
  formatItemsList,
} from '../utils/whatsapp.js';
import { UI_COPY } from '../utils/i18n.js';

export default function KhataTab({
  customers,
  transactions,
  shopName,
  language,
  onVoiceCollectPrompt,
}) {
  const [filter, setFilter] = useState('all'); // 'all' | 'gt500' | 'settled'
  const [expandedId, setExpandedId] = useState(null);
  const copy = UI_COPY[language] || UI_COPY.hinglish;

  const filtered = [...customers]
    .filter((c) => {
      if (filter === 'gt500') return (c.udhaar_balance || 0) > 500;
      if (filter === 'settled') return (c.udhaar_balance || 0) === 0;
      return true;
    })
    .sort((a, b) => (b.udhaar_balance || 0) - (a.udhaar_balance || 0));

  return (
    <div className="space-y-3">
      {/* Filter Pills (no mandatory typing!) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`min-h-[48px] px-4 rounded-2xl font-bold text-[16px] whitespace-nowrap border-2 ${
            filter === 'all'
              ? 'bg-[#0F5132] text-white border-[#0F5132]'
              : 'bg-white text-slate-800 border-slate-200'
          }`}
        >
          Sabhi ({customers.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('gt500')}
          className={`min-h-[48px] px-4 rounded-2xl font-bold text-[16px] whitespace-nowrap border-2 ${
            filter === 'gt500'
              ? 'bg-amber-600 text-white border-amber-600'
              : 'bg-white text-amber-950 border-amber-300'
          }`}
        >
          Udhaar &gt; ₹500 ({customers.filter((c) => c.udhaar_balance > 500).length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('settled')}
          className={`min-h-[48px] px-4 rounded-2xl font-bold text-[16px] whitespace-nowrap border-2 ${
            filter === 'settled'
              ? 'bg-emerald-700 text-white border-emerald-700'
              : 'bg-white text-emerald-900 border-emerald-200'
          }`}
        >
          Settled ({customers.filter((c) => c.udhaar_balance === 0).length})
        </button>
      </div>

      {/* Customer Cards */}
      <div className="space-y-2.5">
        {filtered.map((cust) => {
          const isExpanded = expandedId === cust.id;
          const custTxns = transactions.filter((t) => t.customer_id === cust.id);
          const hasDue = (cust.udhaar_balance || 0) > 0;
          const reminderMsg = buildWhatsAppReminderMessage({
            customer: cust,
            shopName,
            language,
          });
          const waUrl = buildWhatsAppUrl(cust.phone, reminderMsg);

          return (
            <div
              key={cust.id}
              className={`bg-white rounded-3xl border-2 p-4 shadow-sm ${
                hasDue ? 'border-amber-300' : 'border-emerald-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : cust.id)}
                  className="flex-1 text-left min-h-[48px]"
                >
                  <div className="flex items-center gap-2">
                    <h3 className="text-[20px] font-extrabold text-slate-950">
                      {cust.display_name}
                    </h3>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-500" />
                    )}
                  </div>
                  <p className="text-[14px] text-slate-600">
                    {cust.area} {cust.phone ? `• ${cust.phone}` : ''}
                  </p>
                </button>

                <div className="text-right shrink-0">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-[13px] font-extrabold ${
                      hasDue
                        ? 'bg-amber-100 text-amber-950'
                        : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    {hasDue ? 'Udhaar Baaki' : 'Clear'}
                  </span>
                  <p
                    className={`mt-1 text-[22px] font-extrabold tabular-nums ${
                      hasDue ? 'text-amber-900' : 'text-emerald-800'
                    }`}
                  >
                    {formatInr(cust.udhaar_balance)}
                  </p>
                </div>
              </div>

              {/* Action Row */}
              {hasDue ? (
                <div className="mt-3 flex gap-2">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[48px] px-3.5 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-[16px] flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>{copy.sendReminder}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => onVoiceCollectPrompt(cust)}
                    className="min-h-[48px] px-3.5 rounded-2xl bg-emerald-100 hover:bg-emerald-200 text-emerald-950 font-bold text-[16px] flex items-center gap-1.5"
                  >
                    <Mic className="w-5 h-5" />
                    <span>Jama Bol</span>
                  </button>
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-1.5 text-[15px] font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Lifetime Spend: {formatInr(cust.total_lifetime_spend)}</span>
                </div>
              )}

              {/* Expanded History */}
              {isExpanded && (
                <div className="mt-3 pt-3 border-t border-slate-200 space-y-2">
                  <p className="text-[14px] font-extrabold uppercase tracking-wide text-slate-500">
                    Recent Khata Entries ({custTxns.length})
                  </p>
                  {custTxns.length === 0 ? (
                    <p className="text-[15px] text-slate-600">
                      Previous balance carried forward: {formatInr(cust.udhaar_balance)}
                    </p>
                  ) : (
                    custTxns.slice(0, 6).map((t) => (
                      <div
                        key={t.id}
                        className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[15px] font-bold text-slate-900 truncate">
                            {t.transaction_type === 'payment_received'
                              ? 'Payment Jama'
                              : formatItemsList(t.items)}
                          </p>
                          <p className="text-[13px] text-slate-600">
                            {new Date(t.timestamp).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[16px] font-extrabold text-slate-900 tabular-nums">
                            {formatInr(t.total_amount)}
                          </p>
                          <span
                            className={`text-[12px] font-extrabold px-2 py-0.5 rounded-full ${
                              t.balance_due > 0
                                ? 'bg-amber-100 text-amber-950'
                                : 'bg-emerald-100 text-emerald-900'
                            }`}
                          >
                            {t.balance_due > 0 ? `Udhaar ${formatInr(t.balance_due)}` : 'Paid'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
