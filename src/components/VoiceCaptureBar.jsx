import { useState } from 'react';
import { Mic, MicOff, Sparkles, ChevronUp, ChevronDown, Radio } from 'lucide-react';
import { VOICE_PRESETS } from '../services/wisprFlow.js';
import { UI_COPY } from '../utils/i18n.js';

export default function VoiceCaptureBar({
  language,
  voiceState,
  interimText,
  handsFreeMode,
  onToggleHandsFree,
  onStartHold,
  onStopHold,
  onRunPreset,
  hasPendingDraft,
}) {
  const [showPresets, setShowPresets] = useState(false);
  const copy = UI_COPY[language] || UI_COPY.hinglish;
  const isListening = voiceState === 'listening';

  const handlePointerDown = (e) => {
    if (handsFreeMode) return;
    e.preventDefault();
    onStartHold();
  };

  const handlePointerUp = (e) => {
    if (handsFreeMode) return;
    e.preventDefault();
    if (isListening) onStopHold();
  };

  const handleClick = () => {
    if (!handsFreeMode) return;
    if (isListening) onStopHold();
    else onStartHold();
  };

  return (
    <div className="fixed bottom-[72px] left-0 right-0 z-30 pointer-events-none">
      <div className="max-w-md mx-auto px-3 pb-2 flex flex-col items-center">
        {/* Quick Counter Voice Demos Drawer */}
        {showPresets && (
          <div className="pointer-events-auto w-full mb-2 bg-white border-2 border-emerald-700/20 rounded-2xl shadow-xl p-3 max-h-[42vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[15px] font-extrabold text-[#0F5132] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Wispr Flow Counter Voice Demos
              </span>
              <button
                type="button"
                onClick={() => setShowPresets(false)}
                className="min-h-[40px] px-3 rounded-lg bg-slate-100 text-[14px] font-bold text-slate-700"
              >
                Close
              </button>
            </div>
            <p className="text-[14px] text-slate-600 mb-2">
              Tap any phrase to test parsing, duplicate names, in-place fixes, or queries:
            </p>
            <div className="grid grid-cols-1 gap-2">
              {VOICE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onRunPreset(preset);
                    setShowPresets(false);
                  }}
                  className="min-h-[48px] text-left px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold text-slate-900 truncate">
                      {preset.label}
                    </div>
                    <div className="text-[13px] text-slate-600 truncate">
                      “{preset.transcript}”
                    </div>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full text-[12px] font-bold bg-emerald-100 text-emerald-900">
                    {preset.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live Transcript Ticker */}
        {(isListening || interimText) && (
          <div className="pointer-events-auto w-full mb-2 px-4 py-2.5 rounded-2xl bg-[#111827] text-white shadow-lg border border-emerald-500/40 flex items-center gap-3">
            <div className="flex items-end gap-1 h-5 shrink-0">
              <span className="w-1 h-full bg-emerald-400 rounded-full animate-wave-1" />
              <span className="w-1 h-full bg-emerald-400 rounded-full animate-wave-2" />
              <span className="w-1 h-full bg-emerald-400 rounded-full animate-wave-3" />
              <span className="w-1 h-full bg-emerald-400 rounded-full animate-wave-4" />
            </div>
            <p className="text-[16px] font-medium truncate">
              {interimText || copy.listening}
            </p>
          </div>
        )}

        {/* Controls Row: Hands-Free Toggle | 80px Hold-to-Speak | Quick Demo Chips */}
        <div className="pointer-events-auto w-full flex items-center justify-between gap-2 bg-white/95 backdrop-blur-md border-2 border-slate-200 rounded-3xl px-3 py-2 shadow-lg">
          <button
            type="button"
            onClick={onToggleHandsFree}
            className={`min-h-[48px] px-3 rounded-2xl text-[14px] font-bold flex items-center gap-1.5 border transition-colors ${
              handsFreeMode
                ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                : 'bg-slate-100 text-slate-800 border-slate-200'
            }`}
          >
            <Radio className={`w-4 h-4 ${handsFreeMode ? 'text-emerald-700 animate-pulse' : 'text-slate-500'}`} />
            <span className="leading-tight text-left">
              {handsFreeMode ? copy.handsFreeOn : copy.handsFreeOff}
            </span>
          </button>

          {/* 80px Thumb-Friendly Hold to Speak Button */}
          <div className="relative -mt-6 flex flex-col items-center">
            {isListening && (
              <span className="absolute inset-0 w-20 h-20 rounded-full bg-emerald-500/40 animate-pulse-ring pointer-events-none" />
            )}
            <button
              type="button"
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onClick={handleClick}
              aria-label={copy.holdToSpeak}
              className={`relative w-20 h-20 rounded-full flex flex-col items-center justify-center shadow-xl border-4 border-white transition-transform active:scale-95 select-none touch-none ${
                isListening
                  ? 'bg-red-600 text-white'
                  : hasPendingDraft
                    ? 'bg-amber-500 text-[#111827]'
                    : 'bg-[#0F5132] text-white'
              }`}
            >
              {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
            </button>
            <span className="mt-1 text-[13px] font-extrabold text-slate-900 whitespace-nowrap">
              {isListening
                ? copy.listening
                : hasPendingDraft
                  ? 'Speak Fix / Confirm'
                  : handsFreeMode
                    ? 'Tap Mic'
                    : copy.holdToSpeak}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowPresets((v) => !v)}
            className="min-h-[48px] px-3 rounded-2xl text-[14px] font-bold bg-amber-100 text-amber-950 border border-amber-300 flex items-center gap-1"
          >
            <Sparkles className="w-4 h-4 text-amber-700" />
            <span>Try Voice</span>
            {showPresets ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
