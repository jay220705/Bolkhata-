import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, WifiOff, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { ledgerDb } from './db/indexedDb.js';
import { parseVoiceInput } from './engine/voiceParser.js';
import {
  createVoiceCaptureSession,
  speakText,
  stopSpeaking,
} from './services/wisprFlow.js';
import { getConfirmSpeech, getQuerySpeech } from './utils/i18n.js';
import { formatInr, formatItemsList } from './utils/whatsapp.js';
import TopHeader from './components/TopHeader.jsx';
import DashboardCards from './components/DashboardCards.jsx';
import VoiceCaptureBar from './components/VoiceCaptureBar.jsx';
import ConfirmationSheet from './components/ConfirmationSheet.jsx';
import LedgerQueryPanel from './components/LedgerQueryPanel.jsx';
import KhataTab from './components/KhataTab.jsx';
import StockGstTab from './components/StockGstTab.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import BottomNav from './components/BottomNav.jsx';

export default function App() {
  const [state, setState] = useState(null);
  const [activeTab, setActiveTab] = useState('bol');
  const [voiceState, setVoiceState] = useState('idle'); // 'idle' | 'listening' | 'processing'
  const [interimText, setInterimText] = useState('');
  const [pendingDraft, setPendingDraft] = useState(null);
  const [committedResult, setCommittedResult] = useState(null);
  const [queryResult, setQueryResult] = useState(null);
  const [toast, setToast] = useState(null);
  const [navigatorOnline, setNavigatorOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const sessionRef = useRef(null);
  const stateRef = useRef(null);
  const pendingDraftRef = useRef(null);

  useEffect(() => {
    stateRef.current = state;
    pendingDraftRef.current = pendingDraft;
  }, [state, pendingDraft]);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3400 ? null : prev));
    }, 3500);
  }, []);

  const refreshState = useCallback(async () => {
    const loaded = await ledgerDb.loadFullState();
    setState(loaded);
    return loaded;
  }, []);

  useEffect(() => {
    let active = true;
    ledgerDb.loadFullState().then((loaded) => {
      if (active) setState(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  // Real browser connectivity listener
  useEffect(() => {
    const handleOnline = () => setNavigatorOnline(true);
    const handleOffline = () => setNavigatorOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const isOffline =
    !navigatorOnline || Boolean(state?.settings?.simulated_offline);

  const pendingSyncCount = (state?.offline_queue || []).filter(
    (q) => q.status === 'pending' || q.status === 'syncing',
  ).length;

  // Auto-sync sequential offline queue when returning online
  useEffect(() => {
    if (!state || isOffline || pendingSyncCount === 0 || isSyncing) return;
    let cancelled = false;

    const runSync = async () => {
      setIsSyncing(true);
      try {
        const count = await ledgerDb.syncOfflineQueue(({ current, total }) => {
          if (!cancelled) {
            showToast(`Syncing offline entries (${current}/${total})...`, 'amber');
          }
        });
        if (!cancelled && count > 0) {
          await refreshState();
          showToast(`${count} offline khata ${count === 1 ? 'entry' : 'entries'} synced!`, 'green');
        }
      } finally {
        if (!cancelled) setIsSyncing(false);
      }
    };
    runSync();
    return () => {
      cancelled = true;
    };
  }, [isOffline, pendingSyncCount, isSyncing, refreshState, showToast, state]);

  const commitDraft = useCallback(
    async (draftToCommit) => {
      if (!draftToCommit) return;
      if (
        draftToCommit.ambiguous_customers?.length > 1 ||
        draftToCommit.missing_fields?.length > 0 ||
        !(draftToCommit.total_amount > 0)
      ) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(200);
        }
        const msg = getConfirmSpeech(draftToCommit, stateRef.current?.settings?.language);
        speakText(msg, stateRef.current?.settings?.language);
        showToast('Confirm blocked: resolve highlighted field first', 'amber');
        return;
      }

      const offlineNow =
        !navigatorOnline || Boolean(stateRef.current?.settings?.simulated_offline);

      const res = await ledgerDb.commitTransactionAtomic(draftToCommit, {
        isOffline: offlineNow,
        audioBlobBase64: draftToCommit.audioBase64 || null,
      });

      await refreshState();
      setPendingDraft(null);
      setCommittedResult(res);

      const lang = stateRef.current?.settings?.language || 'hinglish';
      speakText(
        offlineNow
          ? 'Offline save ho gaya. Network aane par sync hoga.'
          : `${res.txnRecord.customer_name} ka khata update ho gaya.`,
        lang,
      );
      showToast(
        offlineNow ? 'Saved Offline to IndexedDB queue' : 'Khata & Stock updated!',
        offlineNow ? 'amber' : 'green',
      );
    },
    [navigatorOnline, refreshState, showToast],
  );

  const handleParsedTranscript = useCallback(
    async ({ transcript, confidence = 0.95, audioBase64 = null }) => {
      const current = stateRef.current;
      if (!current) return;
      const lang = current.settings?.language || 'hinglish';

      const parsed = parseVoiceInput({
        transcript,
        confidence,
        customers: current.customers,
        inventory: current.inventory,
        pendingDraft: pendingDraftRef.current,
        language: lang,
      });

      if (parsed.intent === 'CONFIRM_ACTION') {
        await commitDraft(pendingDraftRef.current);
        return;
      }

      if (parsed.intent === 'CANCEL_ACTION') {
        setPendingDraft(null);
        setCommittedResult(null);
        stopSpeaking();
        showToast('Entry cancelled', 'info');
        return;
      }

      if (parsed.intent === 'LEDGER_QUERY') {
        setPendingDraft(null);
        setCommittedResult(null);
        setQueryResult(parsed);
        setActiveTab('bol');
        const answerSpeech = getQuerySpeech(parsed, lang);
        speakText(answerSpeech, lang);
        return;
      }

      if (parsed.intent === 'NOISE_ERROR') {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(200);
        }
        setCommittedResult(null);
        setQueryResult(null);
        setPendingDraft({ ...parsed.draft, audioBase64 });
        setActiveTab('bol');
        const errSpeech = getConfirmSpeech(parsed.draft, lang);
        speakText(errSpeech, lang);
        return;
      }

      if (parsed.intent === 'UPDATE_DRAFT' || parsed.intent === 'TRANSACTION') {
        const nextDraft = { ...parsed.draft, audioBase64 };
        setCommittedResult(null);
        setQueryResult(null);
        setPendingDraft(nextDraft);
        setActiveTab('bol');

        if (nextDraft.missing_fields?.length > 0 && typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(200);
        }

        const speech = getConfirmSpeech(nextDraft, lang);
        speakText(speech, lang);
      }
    },
    [commitDraft, showToast],
  );

  const startVoiceCapture = useCallback(async () => {
    if (!stateRef.current) return;
    setInterimText('');
    const settings = stateRef.current.settings || {};

    const session = createVoiceCaptureSession({
      apiKey: settings.wispr_api_key,
      endpoint: settings.wispr_endpoint,
      language: settings.language || 'hinglish',
      isOffline,
      continuous: Boolean(settings.hands_free_mode),
      onInterim: (txt) => setInterimText(txt),
      onResult: async (res) => {
        setInterimText('');
        await handleParsedTranscript(res);
      },
      onError: (err) => {
        setVoiceState('idle');
        setInterimText('');
        showToast(String(err), 'amber');
      },
      onStateChange: (st) => setVoiceState(st),
    });

    sessionRef.current = session;
    await session.start();
  }, [handleParsedTranscript, isOffline, showToast]);

  const stopVoiceCapture = useCallback(async () => {
    if (sessionRef.current) {
      await sessionRef.current.stop();
      sessionRef.current = null;
    }
    setInterimText('');
  }, []);

  const handleLanguageChange = async (langCode) => {
    await ledgerDb.saveSetting('language', langCode);
    await refreshState();
  };

  const handleToggleHandsFree = async () => {
    if (voiceState === 'listening') {
      await stopVoiceCapture();
    }
    const next = !state?.settings?.hands_free_mode;
    await ledgerDb.saveSetting('hands_free_mode', next);
    await refreshState();
    showToast(next ? 'Hands-Free Continuous Mode ON' : 'Hold-to-Speak Mode ON', 'info');
  };

  const handleToggleOfflineSim = async () => {
    const next = !state?.settings?.simulated_offline;
    await ledgerDb.saveSetting('simulated_offline', next);
    await refreshState();
    showToast(
      next ? 'Offline Mode simulated — entries queue in IndexedDB' : 'Back Online!',
      next ? 'amber' : 'green',
    );
  };

  const handleSelectDisambiguatedCustomer = (customer) => {
    if (!pendingDraft) return;
    const updated = {
      ...pendingDraft,
      customer_id: customer.id,
      customer_name: customer.display_name,
      ambiguous_customers: [],
      missing_fields: (pendingDraft.missing_fields || []).filter((f) => f !== 'customer_name'),
    };
    setPendingDraft(updated);
    const lang = state?.settings?.language || 'hinglish';
    speakText(getConfirmSpeech(updated, lang), lang);
  };

  const handleAdjustStock = async (skuId, delta) => {
    await ledgerDb.updateStockItem(skuId, delta, false);
    await refreshState();
  };

  const handleSaveSettings = async (updates) => {
    for (const [k, v] of Object.entries(updates)) {
      await ledgerDb.saveSetting(k, v);
    }
    await refreshState();
    showToast('Settings saved', 'green');
  };

  const handleResetDemo = async () => {
    setPendingDraft(null);
    setCommittedResult(null);
    setQueryResult(null);
    await ledgerDb.resetDemoData();
    await refreshState();
    showToast('Demo Khata & Stock reset!', 'info');
  };

  if (!state) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#F6F4EF] text-[#0F5132] font-extrabold text-[22px]">
        BolKhata Loading...
      </div>
    );
  }

  const language = state.settings?.language || 'hinglish';
  const shopName = state.settings?.shop_name || 'Shree Ganesh Kirana Store';
  const gstin = state.settings?.gstin || '24AABCU9603R1ZM';
  const handsFreeMode = Boolean(state.settings?.hands_free_mode);
  const lowStockCount = state.inventory.filter(
    (i) => i.stock_qty <= i.low_stock_threshold,
  ).length;

  return (
    <div className="min-h-dvh bg-[#E8E4DA] flex justify-center">
      <div className="w-full max-w-md min-h-dvh bg-[#F6F4EF] shadow-2xl flex flex-col relative">
        <TopHeader
          shopName={shopName}
          language={language}
          onLanguageChange={handleLanguageChange}
          isOffline={isOffline}
          pendingSyncCount={pendingSyncCount}
          isSyncing={isSyncing}
          onToggleOfflineSim={handleToggleOfflineSim}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Toast Notification */}
        {toast && (
          <div className="px-3 pt-2 sticky top-[118px] z-20">
            <div
              className={`px-4 py-2.5 rounded-2xl shadow-md font-bold text-[15px] flex items-center gap-2 ${
                toast.tone === 'green'
                  ? 'bg-emerald-900 text-white'
                  : toast.tone === 'amber'
                    ? 'bg-amber-400 text-[#111827]'
                    : 'bg-slate-900 text-white'
              }`}
            >
              {toast.tone === 'green' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <Sparkles className="w-5 h-5 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
          </div>
        )}

        {/* Main Scrollable Content (padded above floating mic + bottom nav) */}
        <main className="flex-1 px-3.5 pt-3.5 pb-[185px] space-y-4">
          {/* Top 3 Summary Cards always visible on Bol Home */}
          {activeTab === 'bol' && (
            <>
              <DashboardCards
                summary={state.daily_summary}
                totalUdhaar={state.total_udhaar}
                language={language}
              />

              {/* Active Confirmation / Receipt Sheet */}
              <ConfirmationSheet
                draft={pendingDraft}
                committedResult={committedResult}
                inventory={state.inventory}
                shopName={shopName}
                language={language}
                isOffline={isOffline}
                onSelectDisambiguatedCustomer={handleSelectDisambiguatedCustomer}
                onConfirm={() => commitDraft(pendingDraft)}
                onCancel={() => {
                  setPendingDraft(null);
                  setCommittedResult(null);
                  stopSpeaking();
                }}
                onReplayVoice={() => {
                  if (pendingDraft) {
                    speakText(getConfirmSpeech(pendingDraft, language), language);
                  }
                }}
                onQuickSimulateVoice={(phrase) =>
                  handleParsedTranscript({ transcript: phrase, confidence: 0.96 })
                }
              />

              {/* Voice Ledger Query Results */}
              <LedgerQueryPanel
                queryResult={queryResult}
                shopName={shopName}
                language={language}
                onClose={() => setQueryResult(null)}
                onSpeak={(txt) => speakText(txt, language)}
              />

              {/* Voice Counter Hint when idle */}
              {!pendingDraft && !committedResult && !queryResult && (
                <div className="bg-white rounded-3xl border-2 border-emerald-700/15 p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[19px] font-extrabold text-[#0F5132]">
                      Boliye, Khata Likhein
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          'Button dabakar bolein: Ramesh bhai ke khate mein 2 kg cheeni, 230 rupaye likho.',
                          language,
                        )
                      }
                      aria-label="Play voice example"
                      className="min-w-[48px] min-h-[48px] rounded-2xl bg-emerald-50 text-emerald-900 flex items-center justify-center"
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="mt-1 text-[16px] text-slate-700 leading-snug">
                    Hold mic below &amp; speak naturally in Hindi, Gujarati, Marathi, Tamil, or Hinglish:
                  </p>
                  <p className="mt-2 p-2.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-[15px] font-semibold text-emerald-950">
                    “Ramesh bhai ke khate mein 2 kg cheeni aur 1 litre tel likho, total 230 rupaye, 100 cash mila, baaki udhaar.”
                  </p>
                </div>
              )}

              {/* Recent Counter Transactions */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-[18px] font-extrabold text-slate-900">
                    Aaj ke Entries ({state.transactions.length})
                  </h2>
                  {pendingSyncCount > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-950 text-[13px] font-extrabold border border-amber-300">
                      {pendingSyncCount} Offline Pending
                    </span>
                  )}
                </div>

                {state.transactions.slice(0, 8).map((txn) => {
                  const isUdhaar = (txn.balance_due || 0) > 0;
                  const isOfflineEntry = txn.sync_status === 'offline_pending';
                  return (
                    <div
                      key={txn.id}
                      className="bg-white rounded-3xl border-2 border-slate-200 p-3.5 shadow-sm flex items-start justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-[19px] font-extrabold text-slate-950">
                            {txn.customer_name}
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[13px] font-extrabold ${
                              isUdhaar
                                ? 'bg-amber-100 text-amber-950'
                                : 'bg-emerald-100 text-emerald-900'
                            }`}
                          >
                            {isUdhaar
                              ? `Udhaar ${formatInr(txn.balance_due)}`
                              : txn.payment_mode === 'upi'
                                ? 'Paid UPI'
                                : 'Paid Cash'}
                          </span>
                          {isOfflineEntry && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200 text-amber-950 text-[12px] font-extrabold">
                              <WifiOff className="w-3 h-3" />
                              Saved Offline
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[16px] text-slate-700 font-medium">
                          {txn.transaction_type === 'payment_received'
                            ? 'Udhaar Jama Payment'
                            : formatItemsList(txn.items)}
                        </p>
                        <p className="mt-0.5 text-[13px] text-slate-500 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(txn.timestamp).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-[21px] font-extrabold text-slate-950 tabular-nums">
                          {formatInr(txn.total_amount)}
                        </p>
                        {txn.amount_paid > 0 && isUdhaar && (
                          <p className="text-[14px] font-bold text-emerald-800 tabular-nums">
                            Paid {formatInr(txn.amount_paid)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </section>
            </>
          )}

          {activeTab === 'khata' && (
            <KhataTab
              customers={state.customers}
              transactions={state.transactions}
              shopName={shopName}
              language={language}
              onVoiceCollectPrompt={(cust) => {
                setActiveTab('bol');
                speakText(
                  `${cust.display_name} ka ${cust.udhaar_balance} rupaye baaki hai. Jama amount bolein.`,
                  language,
                );
                showToast(
                  `Hold Mic & say: "${cust.display_name} ne 200 rupaye jama kiye"`,
                  'info',
                );
              }}
            />
          )}

          {activeTab === 'stock' && (
            <StockGstTab
              inventory={state.inventory}
              transactions={state.transactions}
              summary={state.daily_summary}
              shopName={shopName}
              gstin={gstin}
              onAdjustStock={handleAdjustStock}
            />
          )}
        </main>

        {/* Anchored 80px Hold-to-Speak Thumb Button */}
        <VoiceCaptureBar
          language={language}
          voiceState={voiceState}
          interimText={interimText}
          handsFreeMode={handsFreeMode}
          onToggleHandsFree={handleToggleHandsFree}
          onStartHold={startVoiceCapture}
          onStopHold={stopVoiceCapture}
          onRunPreset={(preset) =>
            handleParsedTranscript({
              transcript: preset.transcript,
              confidence: preset.confidence,
            })
          }
          hasPendingDraft={Boolean(pendingDraft)}
        />

        {/* Three Bottom Tabs: Bol | Khata | Stock & GST */}
        <BottomNav
          activeTab={activeTab}
          onTabChange={setActiveTab}
          language={language}
          lowStockCount={lowStockCount}
        />

        <SettingsModal
          isOpen={settingsOpen}
          settings={state.settings}
          onClose={() => setSettingsOpen(false)}
          onSaveSettings={handleSaveSettings}
          onResetDemoData={handleResetDemo}
        />
      </div>
    </div>
  );
}
