import { Banknote, Smartphone, BookOpen } from 'lucide-react';
import { UI_COPY } from '../utils/i18n.js';
import { formatInr } from '../utils/whatsapp.js';

export default function DashboardCards({ summary, totalUdhaar, language }) {
  const copy = UI_COPY[language] || UI_COPY.hinglish;

  return (
    <section aria-label="Today Summary" className="grid grid-cols-3 gap-2.5">
      {/* Cash Today */}
      <div className="bg-white rounded-2xl p-3 border-2 border-emerald-200 shadow-sm flex flex-col justify-between">
        <div className="flex items-center gap-1.5 text-emerald-800">
          <Banknote className="w-5 h-5 shrink-0" />
          <span className="text-[14px] font-bold leading-tight">{copy.cashToday}</span>
        </div>
        <p className="mt-2 text-[22px] font-extrabold text-emerald-900 tabular-nums leading-none">
          {formatInr(summary?.cash_today ?? 0)}
        </p>
      </div>

      {/* UPI Today */}
      <div className="bg-white rounded-2xl p-3 border-2 border-sky-200 shadow-sm flex flex-col justify-between">
        <div className="flex items-center gap-1.5 text-sky-800">
          <Smartphone className="w-5 h-5 shrink-0" />
          <span className="text-[14px] font-bold leading-tight">{copy.upiToday}</span>
        </div>
        <p className="mt-2 text-[22px] font-extrabold text-sky-900 tabular-nums leading-none">
          {formatInr(summary?.upi_today ?? 0)}
        </p>
      </div>

      {/* Total Udhaar */}
      <div className="bg-amber-50 rounded-2xl p-3 border-2 border-amber-300 shadow-sm flex flex-col justify-between">
        <div className="flex items-center gap-1.5 text-amber-900">
          <BookOpen className="w-5 h-5 shrink-0" />
          <span className="text-[14px] font-bold leading-tight">{copy.totalUdhaar}</span>
        </div>
        <p className="mt-2 text-[22px] font-extrabold text-amber-950 tabular-nums leading-none">
          {formatInr(totalUdhaar ?? 0)}
        </p>
      </div>
    </section>
  );
}
