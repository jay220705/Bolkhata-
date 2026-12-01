import { Settings, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { LANGUAGES, UI_COPY } from '../utils/i18n.js';

export default function TopHeader({
  shopName,
  language,
  onLanguageChange,
  isOffline,
  pendingSyncCount,
  isSyncing,
  onToggleOfflineSim,
  onOpenSettings,
}) {
  const copy = UI_COPY[language] || UI_COPY.hinglish;

  return (
    <header className="sticky top-0 z-30 bg-[#0F5132] text-white px-4 pt-3 pb-3 shadow-md">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#F59E0B] text-[#111827] font-extrabold text-[20px] shrink-0">
              बो
            </span>
            <div className="truncate">
              <h1 className="text-[20px] font-extrabold leading-tight tracking-tight truncate">
                BolKhata
              </h1>
              <p className="text-[14px] text-emerald-100/90 truncate">{shopName}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleOfflineSim}
            aria-label={isOffline ? 'Offline mode active, tap to go online' : 'Online mode active, tap to simulate offline'}
            className={`min-h-[48px] px-3 rounded-xl font-bold text-[14px] flex items-center gap-1.5 border transition-colors ${
              isOffline
                ? 'bg-amber-400 text-[#111827] border-amber-300'
                : 'bg-emerald-800/80 text-emerald-50 border-emerald-600/60 hover:bg-emerald-700'
            }`}
          >
            {isSyncing ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : isOffline ? (
              <WifiOff className="w-4 h-4" />
            ) : (
              <Wifi className="w-4 h-4" />
            )}
            <span>
              {isSyncing
                ? 'Syncing...'
                : isOffline
                  ? `${copy.savedOffline}${pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}`
                  : pendingSyncCount > 0
                    ? `Sync (${pendingSyncCount})`
                    : 'Online'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Wispr Flow & Shop Settings"
            className="min-w-[48px] min-h-[48px] rounded-xl bg-emerald-800/80 border border-emerald-600/60 flex items-center justify-center hover:bg-emerald-700"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Language selector pills (48px touch height) */}
      <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        {LANGUAGES.map((lang) => {
          const active = language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => onLanguageChange(lang.code)}
              className={`min-h-[44px] px-3.5 rounded-full text-[15px] font-bold whitespace-nowrap transition-all ${
                active
                  ? 'bg-white text-[#0F5132] shadow-sm'
                  : 'bg-emerald-900/60 text-emerald-100 hover:bg-emerald-800'
              }`}
            >
              {lang.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
