import { useState } from 'react';
import { X, RotateCcw, KeyRound, Store } from 'lucide-react';

export default function SettingsModal({
  isOpen,
  settings,
  onClose,
  onSaveSettings,
  onResetDemoData,
}) {
  const [shopName, setShopName] = useState(settings.shop_name || 'Shree Ganesh Kirana Store');
  const [gstin, setGstin] = useState(settings.gstin || '24AABCU9603R1ZM');
  const [wisprKey, setWisprKey] = useState(settings.wispr_api_key || '');
  const [wisprEndpoint, setWisprEndpoint] = useState(
    settings.wispr_endpoint || 'https://platform-api.wisprflow.ai/api/v1/dash/api',
  );

  if (!isOpen) return null;

  const handleSave = async () => {
    await onSaveSettings({
      shop_name: shopName.trim() || 'Shree Ganesh Kirana Store',
      gstin: gstin.trim() || '24AABCU9603R1ZM',
      wispr_api_key: wisprKey.trim(),
      wispr_endpoint: wisprEndpoint.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl border-2 border-slate-200 max-h-[88vh] overflow-y-auto animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[20px] font-extrabold text-slate-950">
            Wispr Flow &amp; Shop Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[48px] min-h-[48px] rounded-2xl bg-slate-100 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div
            className={`p-3 rounded-2xl border text-[15px] ${
              wisprKey.trim()
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <p className="font-bold flex items-center gap-1.5">
              <KeyRound className="w-4 h-4" />
              {wisprKey.trim()
                ? 'Wispr Flow Cloud Key Configured'
                : 'Wispr Flow Key Not Set (Optional)'}
            </p>
            <p className="mt-1 text-[14px]">
              {wisprKey.trim()
                ? 'Live audio will transcribe via Wispr Flow API with automatic browser fallback offline.'
                : 'Key not set — running cleanly on live Browser Speech Recognition + built-in Counter Presets. Add a Wispr Flow key below anytime.'}
            </p>
          </div>

          <label className="block">
            <span className="text-[15px] font-bold text-slate-800 flex items-center gap-1.5">
              <Store className="w-4 h-4" /> Shop Name
            </span>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="mt-1 w-full min-h-[48px] px-3.5 rounded-xl border-2 border-slate-300 text-[17px] font-medium"
            />
          </label>

          <label className="block">
            <span className="text-[15px] font-bold text-slate-800">GSTIN</span>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              className="mt-1 w-full min-h-[48px] px-3.5 rounded-xl border-2 border-slate-300 text-[17px] font-medium"
            />
          </label>

          <label className="block">
            <span className="text-[15px] font-bold text-slate-800">
              Wispr Flow API Key (Optional)
            </span>
            <input
              type="password"
              placeholder="wf_live_..."
              value={wisprKey}
              onChange={(e) => setWisprKey(e.target.value)}
              className="mt-1 w-full min-h-[48px] px-3.5 rounded-xl border-2 border-slate-300 text-[17px]"
            />
          </label>

          <label className="block">
            <span className="text-[15px] font-bold text-slate-800">
              Wispr Flow Endpoint
            </span>
            <input
              type="url"
              value={wisprEndpoint}
              onChange={(e) => setWisprEndpoint(e.target.value)}
              className="mt-1 w-full min-h-[48px] px-3.5 rounded-xl border-2 border-slate-300 text-[15px]"
            />
          </label>

          <div className="pt-2 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[52px] w-full rounded-2xl bg-[#0F5132] text-white font-extrabold text-[18px]"
            >
              Save Settings
            </button>

            <button
              type="button"
              onClick={async () => {
                await onResetDemoData();
                onClose();
              }}
              className="min-h-[48px] w-full rounded-2xl bg-amber-100 text-amber-950 border border-amber-300 font-bold text-[16px] flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Demo Khata &amp; Stock
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
