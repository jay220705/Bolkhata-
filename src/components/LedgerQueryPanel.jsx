import { MessageCircle, Volume2, X, Users } from 'lucide-react';
import {
  buildWhatsAppReminderMessage,
  buildWhatsAppUrl,
  formatInr,
} from '../utils/whatsapp.js';
import { getQuerySpeech, UI_COPY } from '../utils/i18n.js';

export default function LedgerQueryPanel({
  queryResult,
  shopName,
  language,
  onClose,
  onSpeak,
}) {
  if (!queryResult) return null;

  const copy = UI_COPY[language] || UI_COPY.hinglish;
  const spokenText = getQuerySpeech(queryResult, language);

  return (
    <div className="bg-white rounded-3xl border-2 border-sky-600 shadow-lg p-4 animate-slide-up">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-900 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-[19px] font-extrabold text-slate-900 leading-tight">
              Khata Query Result
            </h2>
            <p className="text-[14px] text-slate-600 italic">
              “{queryResult.raw_transcript}”
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSpeak(spokenText)}
            aria-label="Speak query answer"
            className="min-w-[48px] min-h-[48px] rounded-2xl bg-sky-50 text-sky-900 flex items-center justify-center"
          >
            <Volume2 className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close query results"
            className="min-w-[48px] min-h-[48px] rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 p-3 rounded-2xl bg-sky-50 border border-sky-200 text-[17px] font-bold text-sky-950">
        {spokenText}
      </div>

      {queryResult.customers.length === 0 ? (
        <p className="mt-3 text-[16px] text-slate-600 text-center py-3">
          Koi matching udhaar khata nahi mila.
        </p>
      ) : (
        <div className="mt-3 space-y-2.5">
          {queryResult.customers.map((cust) => {
            const msg = buildWhatsAppReminderMessage({
              customer: cust,
              shopName,
              language,
            });
            const url = buildWhatsAppUrl(cust.phone, msg);
            return (
              <div
                key={cust.id}
                className="p-3 rounded-2xl border-2 border-amber-200 bg-amber-50/60 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-[19px] font-extrabold text-slate-950 truncate">
                    {cust.display_name}
                  </p>
                  <p className="text-[14px] text-slate-600">
                    {cust.area} {cust.phone ? `• ${cust.phone}` : ''}
                  </p>
                  <p className="text-[20px] font-extrabold text-amber-900 tabular-nums mt-0.5">
                    Baaki: {formatInr(cust.udhaar_balance)}
                  </p>
                </div>

                {cust.udhaar_balance > 0 && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 min-h-[48px] px-3.5 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-[15px] flex items-center gap-1.5 shadow-sm"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>{copy.sendReminder}</span>
                  </a>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
