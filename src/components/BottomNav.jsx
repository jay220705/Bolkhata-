import { Mic, BookUser, Boxes } from 'lucide-react';
import { UI_COPY } from '../utils/i18n.js';

export default function BottomNav({ activeTab, onTabChange, language, lowStockCount }) {
  const copy = UI_COPY[language] || UI_COPY.hinglish;

  const tabs = [
    { id: 'bol', label: copy.tabBol, icon: Mic },
    { id: 'khata', label: copy.tabKhata, icon: BookUser },
    { id: 'stock', label: copy.tabStock, icon: Boxes, badge: lowStockCount },
  ];

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t-2 border-slate-200 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]"
    >
      <div className="max-w-md mx-auto grid grid-cols-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`min-h-[64px] py-2 px-2 flex flex-col items-center justify-center gap-0.5 relative transition-colors ${
                active
                  ? 'text-[#0F5132] bg-emerald-50/70 font-extrabold'
                  : 'text-slate-600 font-bold hover:text-slate-900'
              }`}
            >
              <div className="relative">
                <Icon className="w-6 h-6" />
                {tab.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[20px] h-[20px] px-1 rounded-full bg-red-600 text-white text-[12px] font-extrabold flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="text-[15px] leading-tight">{tab.label}</span>
              {active && (
                <span className="absolute top-0 left-4 right-4 h-1 rounded-b-full bg-[#0F5132]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
