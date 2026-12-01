import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addCustomer,
  adjustStock,
  clearDemoData,
  commitSale,
  initializeLedger,
  loadSnapshot,
  processLocalSyncQueue,
  recordPayment,
} from './storage';
import { formatCurrency, parseAmount, parseQuery, parseTransaction } from './parser';

const tabs = [
  { id: 'khata', label: 'Khata', icon: 'book' },
  { id: 'bol', label: 'Bol', icon: 'mic' },
  { id: 'stock', label: 'Stock & GST', icon: 'boxes' },
];

const samplePhrases = [
  'Ramesh bhai ke khate mein 2 kg cheeni aur 1 litre tel likho, total 230 rupaye, 100 cash mila',
  'Sunita Devi ko 5 kg aata do, total 210 rupaye udhaar',
  'Ramesh Patel ka kitna baaki hai?',
  'Jinka 500 se zyada udhaar hai unki list dikhao',
];

const languageOptions = [
  { label: 'हिंदी', code: 'hi-IN' },
  { label: 'Hinglish', code: 'en-IN' },
  { label: 'ગુજરાતી', code: 'gu-IN' },
  { label: 'मराठी', code: 'mr-IN' },
  { label: 'தமிழ்', code: 'ta-IN' },
];

function Icon({ name, size = 20, className = '' }) {
  const paths = {
    mic: <><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5.5 10.5a6.5 6.5 0 0 0 13 0M12 17v4m-4 0h8" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" /><path d="M4 5.5V21m4-13h8m-8 4h6" /></>,
    boxes: <><path d="m12 3 8 4.5-8 4.5-8-4.5L12 3Z" /><path d="M4 7.5V17l8 4 8-4V7.5M12 12v9m-4-14 8 4.5" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    spark: <><path d="m12 2 1.7 6.3L20 10l-6.3 1.7L12 18l-1.7-6.3L4 10l6.3-1.7L12 2Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18m-5 5h2" /><path d="M6 5V4a1 1 0 0 1 1-1h11" /></>,
    upi: <><path d="m13 2-3 9h7l-6 11 2-9H6l7-11Z" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    trend: <><path d="m4 16 5-5 4 3 7-8" /><path d="M14 6h6v6" /></>,
    whatsapp: <><path d="M20 11.5a8 8 0 0 1-11.7 7L4 20l1.5-4.1A8 8 0 1 1 20 11.5Z" /><path d="M9 8.5c.7 2.2 2.2 3.7 4.5 4.5l1.3-1.2 2 1c-.2 1.2-.9 2-2.2 2.2-3.8-.2-7.3-3.7-7.5-7.5C7.3 6.2 8.1 5.5 9.3 5.3l1 2L9 8.5Z" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M4 17v4h16v-4" /></>,
    printer: <><path d="M6 8V3h12v5M6 17H4a2 2 0 0 1-2-2v-4a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v4a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v7H6z" /><path d="M18 11h.01" /></>,
    wifi: <><path d="M5 10a11 11 0 0 1 14 0M8 13a6.5 6.5 0 0 1 8 0m-5 3a2 2 0 0 1 2 0" /><circle cx="12" cy="19" r=".8" fill="currentColor" stroke="none" /></>,
    alert: <><path d="M12 3 2.8 19h18.4L12 3Z" /><path d="M12 9v4m0 3h.01" /></>,
    receipt: <><path d="M6 3 8 4.5 10 3l2 1.5L14 3l2 1.5L18 3v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3Z" /><path d="M9 9h6m-6 4h6m-6 4h3" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    chevron: <><path d="m7 10 5 5 5-5" /></>,
    back: <><path d="m15 18-6-6 6-6" /><path d="M9 12h12" /></>,
  };
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name] || paths.spark}</svg>;
}

function Avatar({ name, color = 'sage', size = 'normal' }) {
  const initials = name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
  return <span className={`avatar avatar-${color} ${size === 'small' ? 'avatar-small' : ''}`}>{initials}</span>;
}

function StatCard({ icon, label, amount, note, tone }) {
  return <article className={`stat-card stat-${tone}`}>
    <div className="stat-top"><span className="stat-icon"><Icon name={icon} size={18} /></span><span>{label}</span><span className="stat-note">{note}</span></div>
    <strong>{formatCurrency(amount)}</strong>
  </article>;
}

function Badge({ tone = 'neutral', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function EmptyState({ title, detail, icon = 'book' }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name={icon} size={26} /></span><strong>{title}</strong><p>{detail}</p></div>;
}

function CustomerCard({ customer, transactions, expanded, onToggle, onCollect, highlight }) {
  const dueTransactions = transactions.filter((entry) => entry.customerId === customer.id).slice(0, 2);
  const reminderText = `Namaste ${customer.name} ji, aapke khate mein ${formatCurrency(customer.balance)} baaki hai. Suvidha ho to payment kar dein. — Gupta General Store`;
  const reminderHref = `https://wa.me/${customer.phone}?text=${encodeURIComponent(reminderText)}`;
  return <article className={`customer-card ${highlight ? 'customer-highlight' : ''}`}>
    <button className="customer-main" onClick={onToggle} aria-expanded={expanded}>
      <Avatar name={customer.name} color={customer.color} />
      <span className="customer-copy"><strong>{customer.name}</strong><span>{customer.phone ? `+${customer.phone.slice(0, 2)} ${customer.phone.slice(2)}` : 'Phone not added'} · {customer.balance ? `Last visit ${relativeTime(customer.lastSeen)}` : 'No outstanding balance'}</span></span>
      <span className="customer-balance"><strong className={customer.overdue ? 'text-red' : customer.balance ? 'text-amber' : ''}>{formatCurrency(customer.balance)}</strong><span>{customer.balance ? 'baaki' : 'clear'}</span></span>
      <Icon name="chevron" size={18} className={`customer-chevron ${expanded ? 'rotate' : ''}`} />
    </button>
    {expanded && <div className="customer-details">
      <div className="customer-detail-title"><span>Recent khata activity</span>{customer.overdue && <Badge tone="red">Overdue</Badge>}</div>
      {dueTransactions.length ? dueTransactions.map((entry) => <div className="mini-transaction" key={entry.id}><span>{entry.kind === 'payment' ? 'Payment received' : (entry.items[0]?.name || 'Shop purchase')}</span><strong>{formatCurrency(entry.total)}</strong></div>) : <div className="mini-transaction"><span>No transactions recorded</span><strong>—</strong></div>}
      <div className="customer-actions">
        <a className="button button-whatsapp" href={reminderHref} target="_blank" rel="noreferrer"><Icon name="whatsapp" size={19} />Send reminder</a>
        {customer.balance > 0 && <button className="button button-light" onClick={() => onCollect(customer)}><Icon name="wallet" size={18} />Collect payment</button>}
      </div>
    </div>}
  </article>;
}

function relativeTime(value) {
  const diff = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 3600000));
  if (diff < 24) return `${diff}h ago`;
  const days = Math.floor(diff / 24);
  return `${days}d ago`;
}

function Modal({ title, detail, onClose, children, wide = false }) {
  useEffect(() => {
    const handleKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
      <button className="modal-close" aria-label="Close" onClick={onClose}><Icon name="close" size={20} /></button>
      <div className="modal-head"><span className="modal-mark"><Icon name="spark" size={19} /></span><div><h2>{title}</h2>{detail && <p>{detail}</p>}</div></div>
      {children}
    </section>
  </div>;
}

function App() {
  const [snapshot, setSnapshot] = useState(null);
  const [tab, setTab] = useState('bol');
  const [language, setLanguage] = useState('hi-IN');
  const [online, setOnline] = useState(navigator.onLine);
  const [busy, setBusy] = useState(false);
  const [voiceState, setVoiceState] = useState('idle');
  const [transcript, setTranscript] = useState('');
  const [pending, setPending] = useState(null);
  const [clarification, setClarification] = useState(null);
  const [fallbackOpen, setFallbackOpen] = useState(false);
  const [manualPhrase, setManualPhrase] = useState('');
  const [query, setQuery] = useState('all');
  const [queryFocus, setQueryFocus] = useState(null);
  const [expandedCustomer, setExpandedCustomer] = useState(null);
  const [newCustomerOpen, setNewCustomerOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [collecting, setCollecting] = useState(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [restock, setRestock] = useState(null);
  const [restockAmount, setRestockAmount] = useState('5');
  const [toast, setToast] = useState('');
  const [lastReceipt, setLastReceipt] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [searchText, setSearchText] = useState('');
  const recognitionRef = useRef(null);
  const finalHandledRef = useRef(false);

  const refresh = useCallback(async () => {
    const state = await loadSnapshot();
    setSnapshot(state);
  }, []);

  useEffect(() => {
    initializeLedger().then(refresh).catch((error) => setLoadError(error.message));
  }, [refresh]);

  useEffect(() => {
    const onOnline = async () => {
      setOnline(true);
      try { await processLocalSyncQueue(); await refresh(); } catch { /* local work remains available */ }
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refresh]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const customers = snapshot?.customers || [];
  const inventory = snapshot?.inventory || [];
  const transactions = snapshot?.transactions || [];
  const summary = snapshot?.summary || { cash: 0, upi: 0, sales: 0, transactions: 0, gstEstimate: 0 };
  const totalUdhaar = customers.reduce((sum, customer) => sum + customer.balance, 0);
  const lowStock = inventory.filter((item) => item.stock <= item.reorderAt);
  const sortedTransactions = [...transactions].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const speechSupported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const speak = useCallback((message) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = language;
    utterance.rate = 0.94;
    window.speechSynthesis.speak(utterance);
  }, [language]);

  const processPhrase = useCallback((phrase) => {
    const value = phrase.trim();
    if (!value) return;
    setTranscript(value);
    setFallbackOpen(false);
    setVoiceState('processing');

    if (pending && /nahi|correct|actually|total|amount|raqam/i.test(value)) {
      const corrected = parseAmount(value);
      if (corrected && corrected > 0) {
        setPending((current) => ({ ...current, total: corrected, due: Math.max(0, corrected - current.paid) }));
        setVoiceState('idle');
        setToast(`Total changed to ${formatCurrency(corrected)}. Please review and confirm.`);
        speak(`The total is now ${corrected} rupees. Please confirm this entry.`);
        return;
      }
    }

    const queryResult = parseQuery(value, customers);
    if (queryResult) {
      setTab('khata');
      setQueryFocus(queryResult);
      setQuery(queryResult.type === 'filter' ? 'over500' : 'all');
      if (queryResult.type === 'balance') {
        const message = `${queryResult.customer.name} ke khate mein ${queryResult.customer.balance} rupaye baaki hain.`;
        setToast(message);
        speak(message);
        setExpandedCustomer(queryResult.customer.id);
      } else if (queryResult.type === 'filter') {
        const amount = queryResult.customers.reduce((sum, customer) => sum + customer.balance, 0);
        const message = `${queryResult.customers.length} grahak ka udhaar ${queryResult.threshold} rupaye se zyada hai. Kul ${amount} rupaye.`;
        setToast(message);
        speak(message);
      } else {
        setClarification({ type: 'query', customers: queryResult.customers });
        speak('Kaunse customer ka khata dekhna hai?');
      }
      setVoiceState('idle');
      return;
    }

    const draft = parseTransaction(value, customers, inventory);
    if (draft.customerCandidates.length > 1) {
      setClarification({ type: 'sale', draft, customers: draft.customerCandidates });
      setVoiceState('idle');
      speak('Do grahak mil rahe hain. Kripya sahi naam chunein.');
      return;
    }
    if (draft.missingFields.length || !draft.customerId) {
      setVoiceState('idle');
      setToast(draft.missingFields.includes('total_amount') ? 'Raqam saaf nahi mili. Dobara boliye ya total add karein.' : 'Customer ya item saaf nahi mila. Thoda aur saaf boliye.');
      speak('Awaaz saaf nahi aayi ya raqam miss ho gayi. Kripya total amount dobara bolein.');
      setFallbackOpen(true);
      setManualPhrase(value);
      return;
    }
    const customer = customers.find((item) => item.id === draft.customerId);
    const prepared = { ...draft, customerId: customer.id, customerName: customer.name };
    setPending(prepared);
    setVoiceState('idle');
    const items = prepared.items.length ? prepared.items.map((item) => `${item.qty} ${item.unit} ${item.name}`).join(', ') : 'items';
    speak(`${customer.name} ke naam ${prepared.due} rupaye udhaar aur ${prepared.paid} rupaye jama likha hai. ${items}. Confirm karein?`);
  }, [customers, inventory, language, pending, speak]);

  function startVoice(event) {
    if (event?.detail === 0 && voiceState === 'listening') return;
    if (!speechSupported) {
      setFallbackOpen(true);
      return;
    }
    if (voiceState === 'listening') return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = true;
    finalHandledRef.current = false;
    let speechText = '';
    recognitionRef.current = recognition;
    setTranscript('');
    setVoiceState('listening');
    recognition.onresult = (resultEvent) => {
      let finalText = '';
      let interimText = '';
      for (let index = resultEvent.resultIndex; index < resultEvent.results.length; index += 1) {
        const result = resultEvent.results[index];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      speechText = finalText || interimText || speechText;
      if (interimText) setTranscript(interimText);
      if (finalText && !finalHandledRef.current) {
        finalHandledRef.current = true;
        recognition.stop();
        processPhrase(finalText);
      }
    };
    recognition.onerror = (errorEvent) => {
      setVoiceState('idle');
      if (errorEvent.error !== 'aborted' && errorEvent.error !== 'no-speech') {
        setToast('Mic permission ya network available nahi hai. A sample phrase try karein.');
        setFallbackOpen(true);
      }
    };
    recognition.onend = () => {
      setVoiceState('idle');
      if (!finalHandledRef.current && speechText.trim()) processPhrase(speechText);
      recognitionRef.current = null;
    };
    try { recognition.start(); } catch {
      setVoiceState('idle');
      setFallbackOpen(true);
    }
  }

  function stopVoice() {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* recognition has already stopped */ }
    }
  }

  async function confirmSale() {
    if (!pending || !pending.customerId || pending.total <= 0 || pending.paid > pending.total) {
      setToast('Please check the amount and customer before confirming.');
      return;
    }
    setBusy(true);
    try {
      const entry = await commitSale(pending, online);
      await refresh();
      const customer = customers.find((item) => item.id === entry.customerId);
      setLastReceipt({ entry, customer: customer ? { ...customer, balance: customer.balance + entry.due } : { name: entry.customerName, phone: '' } });
      setPending(null);
      setToast(`${formatCurrency(entry.total)} saved to ${entry.customerName}'s khata.`);
      speak('Khata update ho gaya. Dhanyavaad.');
    } catch (error) {
      setToast(error.message || 'Entry could not be saved.');
    } finally { setBusy(false); }
  }

  function editPending(field, value) {
    const number = Math.max(0, Number(value) || 0);
    setPending((current) => {
      if (!current) return current;
      const next = { ...current, [field]: number };
      next.due = Math.max(0, Number(next.total) - Number(next.paid));
      return next;
    });
  }

  async function saveNewCustomer(event) {
    event.preventDefault();
    if (!customerName.trim()) return;
    try {
      await addCustomer(customerName, customerPhone);
      await refresh();
      setNewCustomerOpen(false);
      setCustomerName('');
      setCustomerPhone('');
      setToast(`${customerName.trim()} added to Khata.`);
    } catch (error) { setToast(error.message); }
  }

  async function savePayment(event) {
    event.preventDefault();
    if (!collecting || !Number(collectAmount)) return;
    setBusy(true);
    try {
      const entry = await recordPayment(collecting.id, Number(collectAmount), online);
      await refresh();
      setLastReceipt({ entry, customer: { ...collecting, balance: Math.max(0, collecting.balance - entry.total) }, isPayment: true });
      setToast(`${formatCurrency(entry.total)} payment added for ${collecting.name}.`);
      setCollecting(null);
      setCollectAmount('');
      speak('Payment jama ho gaya. Dhanyavaad.');
    } catch (error) { setToast(error.message); }
    finally { setBusy(false); }
  }

  async function saveRestock(event) {
    event.preventDefault();
    if (!restock || Number(restockAmount) < 1) return;
    try {
      await adjustStock(restock.id, Number(restockAmount));
      await refresh();
      setToast(`${restock.name} stock updated.`);
      setRestock(null);
    } catch (error) { setToast(error.message); }
  }

  function resolveCustomer(customer) {
    if (clarification?.type === 'sale') {
      setPending({ ...clarification.draft, customerId: customer.id, customerName: customer.name });
      setClarification(null);
      speak(`${customer.name} ke khate mein entry tayyar hai. Confirm karein.`);
    } else if (clarification?.type === 'query') {
      setQueryFocus({ type: 'balance', customer });
      setExpandedCustomer(customer.id);
      setClarification(null);
      const message = `${customer.name} ke khate mein ${customer.balance} rupaye baaki hain.`;
      setToast(message);
      speak(message);
    }
  }

  const filteredCustomers = useMemo(() => {
    let records = [...customers];
    if (query === 'over500') records = records.filter((customer) => customer.balance > 500);
    if (query === 'overdue') records = records.filter((customer) => customer.overdue && customer.balance > 0);
    if (searchText.trim()) records = records.filter((customer) => `${customer.name} ${customer.phone}`.toLowerCase().includes(searchText.toLowerCase()));
    return records.sort((a, b) => b.balance - a.balance);
  }, [customers, query, searchText]);

  function exportCsv() {
    const rows = [
      ['BolKhata daily summary', new Date().toLocaleDateString('en-IN')],
      ['Metric', 'Amount (INR)'],
      ['Gross sales', summary.sales], ['Cash received', summary.cash], ['UPI received', summary.upi],
      ['Outstanding udhaar', totalUdhaar], ['GST estimate (5% blended)', summary.gstEstimate],
      [], ['Time', 'Customer', 'Type', 'Items', 'Total', 'Paid', 'Balance'],
      ...sortedTransactions.map((entry) => [new Date(entry.createdAt).toLocaleTimeString('en-IN'), entry.customerName, entry.kind, entry.items.map((item) => `${item.qty} ${item.unit} ${item.name}`).join('; '), entry.total, entry.paid, entry.due]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `bolkhata-daily-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setToast('Daily summary exported as CSV.');
  }

  function openReceipt() {
    if (!lastReceipt) return '';
    const { entry, customer, isPayment } = lastReceipt;
    const items = entry.items.map((item) => `• ${item.qty} ${item.unit} ${item.name}`).join('\n');
    const message = isPayment
      ? `Namaste ${customer.name} ji, ${formatCurrency(entry.total)} payment receive ho gaya. Aapka naya baaki ${formatCurrency(customer.balance)} hai. — Gupta General Store`
      : `Namaste ${customer.name} ji, aaj ki kharidari:\n${items}\nKul: ${formatCurrency(entry.total)}\nJama: ${formatCurrency(entry.paid)}\nBaaki: ${formatCurrency(entry.due)}\n— Gupta General Store`;
    return `https://wa.me/${customer.phone || ''}?text=${encodeURIComponent(message)}`;
  }

  const dateLabel = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const pendingCount = snapshot?.syncQueue?.filter((item) => item.status !== 'synced').length || 0;

  if (!snapshot && !loadError) return <div className="loading-screen"><div className="loading-mark"><span>B</span></div><p>Opening your khata…</p></div>;
  if (loadError) return <div className="loading-screen"><div className="error-panel"><Icon name="alert" size={25} /><strong>Local storage could not start</strong><p>{loadError}</p><button className="button button-primary" onClick={() => window.location.reload()}>Try again</button></div></div>;

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand-lockup">
        <div className="brand-logo"><span>B</span><i /></div>
        <div className="brand-name"><strong>bolkhata<span>.</span></strong><small>Gupta General Store <span className="store-dot" /></small></div>
      </div>
      <div className="topbar-right">
        <span className={`connection-pill ${online ? '' : 'connection-offline'}`}><Icon name={online ? 'wifi' : 'alert'} size={15} />{online ? 'Offline ready' : 'Saved offline'}{pendingCount > 0 && <b>{pendingCount}</b>}</span>
        <label className="language-select"><span className="sr-only">Choose voice language</span><select value={language} onChange={(event) => setLanguage(event.target.value)}>{languageOptions.map((option) => <option key={option.code} value={option.code}>{option.label}</option>)}</select><Icon name="chevron" size={15} /></label>
        <div className="profile-avatar" title="Store owner">J</div>
      </div>
    </header>

    <main className="main-content">
      {tab === 'bol' && <section className="home-view">
        <div className="welcome-row">
          <div><span className="eyebrow">{dateLabel}</span><h1>Namaste, Jay <span className="wave">✳</span></h1><p>Your counter is ready. What would you like to note?</p></div>
          <div className="local-only-chip"><span className="local-spark"><Icon name="spark" size={16} /></span>Private on this device</div>
        </div>

        <section className="stats-grid" aria-label="Today's cashflow">
          <StatCard icon="wallet" label="Cash today" amount={summary.cash} note="IN HAND" tone="green" />
          <StatCard icon="upi" label="UPI today" amount={summary.upi} note="SETTLED" tone="blue" />
          <StatCard icon="clock" label="Total udhaar" amount={totalUdhaar} note={`${customers.filter((customer) => customer.balance > 0).length} GRAHAK`} tone="amber" />
        </section>

        <section className="voice-workspace">
          <div className="voice-copy">
            <div className="voice-headline"><span className="voice-symbol"><Icon name="spark" size={19} /></span><span>Counter copilot</span><span className="voice-live"><i />READY TO LISTEN</span></div>
            <h2>Hands busy?<br /><em>Just say it.</em></h2>
            <p>Log a sale, update udhaar, or ask about a customer's balance. Your books only change after you confirm.</p>
            <button className="text-action" onClick={() => setFallbackOpen(true)}>Try a phrase <Icon name="arrow" size={17} /></button>
          </div>
          <div className={`voice-demo ${voiceState === 'listening' ? 'voice-demo-listening' : ''}`}>
            <div className="voice-demo-top"><span>{voiceState === 'listening' ? 'Listening now' : voiceState === 'processing' ? 'Making sense of it' : 'Say it your way'}</span><span className="voice-waveform"><i /><i /><i /><i /><i /><i /><i /><i /><i /></span></div>
            <div className="voice-quote">{transcript ? `“${transcript}”` : '“Ramesh bhai ke khate mein… 100 cash mila.”'}</div>
            <div className="voice-demo-bottom"><span><span className="voice-dot" />{speechSupported ? 'Device voice ready' : 'Sample mode ready'}</span><button onClick={() => setFallbackOpen(true)}>See examples <Icon name="arrow" size={14} /></button></div>
          </div>
        </section>

        {lastReceipt && <section className="receipt-banner"><div className="receipt-mark"><Icon name="check" size={20} /></div><div className="receipt-copy"><strong>Entry saved</strong><span>{lastReceipt.customer.name} · {formatCurrency(lastReceipt.entry.total)} · {lastReceipt.entry.due ? `${formatCurrency(lastReceipt.entry.due)} baaki` : 'fully paid'}</span></div><a href={openReceipt()} target="_blank" rel="noreferrer" className="button button-receipt"><Icon name="whatsapp" size={18} />Send receipt</a><button className="receipt-close" aria-label="Dismiss saved entry" onClick={() => setLastReceipt(null)}><Icon name="close" size={18} /></button></section>}

        <div className="home-columns">
          <section className="panel movement-panel">
            <div className="section-heading"><div><span className="eyebrow">LIVE LEDGER</span><h2>Today's movement</h2></div><button className="quiet-button" onClick={() => setTab('khata')}>View khata <Icon name="arrow" size={15} /></button></div>
            <div className="movement-list">
              {sortedTransactions.slice(0, 4).map((entry) => <TransactionRow key={entry.id} entry={entry} />)}
              {!sortedTransactions.length && <EmptyState title="Your ledger starts here" detail="Speak your first sale to add it to today's book." />}
            </div>
          </section>
          <aside className="side-stack">
            <section className="panel stock-alert-panel">
              <div className="section-heading"><div><span className="eyebrow">QUICK CHECK</span><h2>Stock to watch</h2></div><span className="count-tag">{lowStock.length}</span></div>
              {lowStock.slice(0, 3).map((item) => <div className="stock-line" key={item.id}><div className="product-monogram">{item.name.slice(0, 1)}</div><span><strong>{item.name}</strong><small>{item.stock} {item.unit} left</small></span><Badge tone={item.stock <= 3 ? 'red' : 'amber'}>{item.stock <= 3 ? 'Low' : 'Reorder'}</Badge></div>)}
              {!lowStock.length && <p className="muted-line">All essentials are stocked.</p>}
              <button className="full-link" onClick={() => setTab('stock')}>Open inventory <Icon name="arrow" size={16} /></button>
            </section>
            <section className="quiet-note"><div className="note-icon"><Icon name="receipt" size={20} /></div><div><strong>One less thing tonight.</strong><span>Your ledger and stock are saved on this device, even without internet.</span></div></section>
          </aside>
        </div>
      </section>}

      {tab === 'khata' && <section className="khata-view">
        <div className="page-heading"><div><span className="eyebrow">CUSTOMER LEDGER</span><h1>Khata, sorted.</h1><p>Every balance in one place. Reminders are a tap away.</p></div><button className="button button-primary" onClick={() => setNewCustomerOpen(true)}><Icon name="plus" size={19} />New customer</button></div>
        <div className="khata-summary"><div><span>Total outstanding</span><strong>{formatCurrency(totalUdhaar)}</strong></div><div><span>Customers with balance</span><strong>{customers.filter((customer) => customer.balance > 0).length}<small> grahak</small></strong></div><div><span>Overdue</span><strong className="text-red">{customers.filter((customer) => customer.overdue && customer.balance > 0).length}<small> accounts</small></strong></div><div className="khata-summary-icon"><Icon name="book" size={25} /></div></div>
        {queryFocus?.type === 'balance' && <div className="voice-answer"><span className="answer-icon"><Icon name="mic" size={17} /></span><span><small>VOICE QUERY</small><strong>{queryFocus.customer.name} ke khate mein {formatCurrency(queryFocus.customer.balance)} baaki hain.</strong></span><button aria-label="Dismiss query" onClick={() => setQueryFocus(null)}><Icon name="close" size={17} /></button></div>}
        {queryFocus?.type === 'filter' && <div className="voice-answer"><span className="answer-icon"><Icon name="mic" size={17} /></span><span><small>VOICE FILTER</small><strong>{queryFocus.customers.length} grahak with more than {formatCurrency(queryFocus.threshold)} udhaar.</strong></span><button aria-label="Dismiss query" onClick={() => setQueryFocus(null)}><Icon name="close" size={17} /></button></div>}
        <div className="filter-row">
          <label className="search-box"><Icon name="search" size={19} /><input placeholder="Search grahak or phone" value={searchText} onChange={(event) => setSearchText(event.target.value)} /><kbd>/</kbd></label>
          <div className="filter-chips"><button className={query === 'all' ? 'filter-chip active' : 'filter-chip'} onClick={() => setQuery('all')}>All customers</button><button className={query === 'over500' ? 'filter-chip active' : 'filter-chip'} onClick={() => setQuery('over500')}>Over ₹500</button><button className={query === 'overdue' ? 'filter-chip active' : 'filter-chip'} onClick={() => setQuery('overdue')}>Overdue</button></div>
        </div>
        <div className="ledger-heading"><span>{filteredCustomers.length} grahak</span><span>BAKI UDHAAR</span></div>
        <div className="customer-list">
          {filteredCustomers.map((customer) => <CustomerCard key={customer.id} customer={customer} transactions={sortedTransactions} expanded={expandedCustomer === customer.id} highlight={queryFocus?.type === 'balance' && queryFocus.customer.id === customer.id} onToggle={() => setExpandedCustomer(expandedCustomer === customer.id ? null : customer.id)} onCollect={setCollecting} />)}
          {!filteredCustomers.length && <EmptyState title="No customers found" detail="Try another name or filter. You can add a new customer any time." />}
        </div>
      </section>}

      {tab === 'stock' && <section className="stock-view">
        <div className="page-heading"><div><span className="eyebrow">STOCK & DAILY BOOKS</span><h1>Shop, in balance.</h1><p>Inventory at a glance, with a simple end-of-day summary.</p></div><div className="export-actions"><button className="button button-light" onClick={exportCsv}><Icon name="download" size={18} />Export CSV</button><button className="button button-primary" onClick={() => window.print()}><Icon name="printer" size={18} />Save as PDF</button></div></div>
        <div className="gst-summary-grid"><article className="gst-main-card"><span className="eyebrow">TODAY'S GROSS SALES</span><strong>{formatCurrency(summary.sales)}</strong><div className="gst-main-foot"><span><Icon name="trend" size={16} />{summary.transactions} recorded entries</span><span>{dateLabel}</span></div></article><article className="gst-tile"><span>Cash received</span><strong>{formatCurrency(summary.cash)}</strong><small>Counter payments</small></article><article className="gst-tile"><span>UPI received</span><strong>{formatCurrency(summary.upi)}</strong><small>Digital payments</small></article><article className="gst-tile gst-estimate"><span>GST estimate*</span><strong>{formatCurrency(summary.gstEstimate)}</strong><small>5% blended estimate</small></article></div>
        <div className="inventory-header"><div><span className="eyebrow">INVENTORY</span><h2>Essentials on your shelf</h2><p>{inventory.length} products tracked · {lowStock.length} need a refill</p></div><span className="inventory-status"><i />{online ? 'Saved on this device' : 'Saved offline'}</span></div>
        <section className="inventory-list">
          <div className="inventory-table-head"><span>PRODUCT</span><span>SELLING PRICE</span><span>IN STOCK</span><span>STATUS</span><span /></div>
          {inventory.map((item, index) => <article className="inventory-row" key={item.id}>
            <div className="inventory-product"><div className={`product-tile product-tile-${index % 4}`}>{item.name.slice(0, 1)}</div><span><strong>{item.name}</strong><small>{item.category} · {item.localName}</small></span></div>
            <strong className="inventory-price">{formatCurrency(item.price)}<small> / {item.unit}</small></strong>
            <strong className={`inventory-qty ${item.stock <= item.reorderAt ? 'text-red' : ''}`}>{item.stock}<small> {item.unit}</small></strong>
            <span>{item.stock <= item.reorderAt ? <Badge tone={item.stock <= 3 ? 'red' : 'amber'}>{item.stock <= 3 ? 'Low stock' : 'Reorder soon'}</Badge> : <Badge tone="green">In stock</Badge>}</span>
            <button className="icon-button" title={`Restock ${item.name}`} aria-label={`Restock ${item.name}`} onClick={() => setRestock(item)}><Icon name="plus" size={18} /></button>
          </article>)}
        </section>
        <div className="gst-footnote"><span>*</span><p>GST is a planning estimate based on a blended 5% rate. Add your shop's actual tax rates before using this report for filing.</p></div>
      </section>}
    </main>

    <nav className="bottom-nav" aria-label="Main navigation">
      {tabs.map((item) => item.id === 'bol' ? <button key={item.id} className={`nav-item nav-bol ${tab === item.id ? 'active' : ''}`} onPointerDown={startVoice} onPointerUp={stopVoice} onPointerLeave={stopVoice} onClick={(event) => { if (event.detail === 0) startVoice(event); }} aria-label="Hold to speak" aria-pressed={voiceState === 'listening'}>
        <span className={`mic-button ${voiceState === 'listening' ? 'mic-listening' : ''}`}><Icon name="mic" size={29} /></span><span className="nav-label">{voiceState === 'listening' ? 'Listening…' : 'Hold to speak'}</span>
      </button> : <button key={item.id} className={`nav-item ${tab === item.id ? 'active' : ''}`} onClick={() => setTab(item.id)}><Icon name={item.icon} size={21} /><span className="nav-label">{item.label}</span></button>)}
    </nav>

    {voiceState === 'listening' && <div className="listening-banner"><span className="listening-bars"><i /><i /><i /><i /><i /></span>Bolye, sun rahe hain… <button onClick={stopVoice}>Done</button></div>}
    {toast && <div className="toast" role="status"><span className="toast-check"><Icon name="check" size={16} /></span>{toast}<button aria-label="Dismiss" onClick={() => setToast('')}><Icon name="close" size={16} /></button></div>}

    {fallbackOpen && <Modal title={speechSupported ? 'Try a voice phrase' : 'Voice demo mode'} detail={speechSupported ? 'If the mic is busy, choose a ready-made phrase or type one for this demo.' : 'Speech recognition is not available here. Pick an example to see the real confirmation flow.'} onClose={() => setFallbackOpen(false)} wide>
      <div className="sample-phrase-list">{samplePhrases.map((phrase) => <button key={phrase} className="sample-phrase" onClick={() => processPhrase(phrase)}><span><Icon name="mic" size={16} /></span>{phrase}<Icon name="arrow" size={16} /></button>)}</div>
      <form className="manual-phrase-form" onSubmit={(event) => { event.preventDefault(); processPhrase(manualPhrase); }}><label htmlFor="manual-phrase">Or enter a phrase</label><div><input id="manual-phrase" value={manualPhrase} onChange={(event) => setManualPhrase(event.target.value)} placeholder="e.g. Ramesh Patel paid 500 cash" /><button className="button button-primary" type="submit">Review <Icon name="arrow" size={16} /></button></div></form>
      <p className="modal-footnote"><Icon name="wifi" size={15} /> Entries stay on this device. Browser speech works without a key; Wispr Flow can dictate into the phrase field when installed.</p>
    </Modal>}

    {pending && <Modal title="Check before it goes in" detail="Your books stay untouched until you confirm." onClose={() => setPending(null)} wide>
      <div className="confirm-customer"><Avatar name={pending.customerName} color={customers.find((item) => item.id === pending.customerId)?.color} /><span><small>ADD TO KHATA</small><strong>{pending.customerName}</strong></span><Badge tone="amber">Needs review</Badge></div>
      <div className="confirm-items"><div className="confirm-label"><span>ITEMS</span><span>QTY</span></div>
        {pending.items.length ? pending.items.map((item, index) => <div className="confirm-item" key={`${item.skuId}-${index}`}><span><strong>{item.name}</strong><small>{formatCurrency(item.unitPrice)} / {item.unit}</small></span><b>{item.qty} {item.unit}</b></div>) : <div className="confirm-item"><span><strong>Sale entry</strong><small>No stock items matched this phrase</small></span><b>—</b></div>}
      </div>
      <div className="confirm-amount-grid"><label><span>Total amount</span><span className="rupee-input"><b>₹</b><input type="number" min="1" value={pending.total ?? ''} onChange={(event) => editPending('total', event.target.value)} /></span></label><label><span>Cash / UPI received</span><span className="rupee-input"><b>₹</b><input type="number" min="0" value={pending.paid} onChange={(event) => editPending('paid', event.target.value)} /></span></label></div>
      <div className="confirm-due"><span>BAAKI UDHAAR</span><strong>{formatCurrency(Math.max(0, pending.total - pending.paid))}</strong></div>
      {pending.total <= 0 || pending.paid > pending.total ? <p className="field-error">Check the total and paid amount before saving.</p> : null}
      <div className="confirm-actions"><button className="button button-light" onClick={() => setPending(null)}>Not now</button><button className="button button-primary button-confirm" disabled={busy || pending.paid > pending.total || pending.total <= 0} onClick={confirmSale}>{busy ? 'Saving…' : <><Icon name="check" size={19} />Confirm entry</>}</button></div>
      <p className="modal-footnote"><Icon name="spark" size={15} /> No silent saves. You can correct the amount by voice or edit it here.</p>
    </Modal>}

    {clarification && <Modal title={clarification.type === 'sale' ? 'Which Ramesh bhai?' : 'Choose a customer'} detail="Two khatas have a similar name. Pick the right one to continue." onClose={() => setClarification(null)}>
      <div className="clarify-list">{clarification.customers.map((customer) => <button key={customer.id} className="clarify-customer" onClick={() => resolveCustomer(customer)}><Avatar name={customer.name} color={customer.color} /><span><strong>{customer.name}</strong><small>{formatCurrency(customer.balance)} baaki</small></span><Icon name="arrow" size={18} /></button>)}</div>
      <p className="modal-footnote"><Icon name="alert" size={15} /> Nothing is saved until you confirm the correct khata.</p>
    </Modal>}

    {newCustomerOpen && <Modal title="Add a grahak" detail="Start their khata. You can add details later." onClose={() => setNewCustomerOpen(false)}>
      <form className="simple-form" onSubmit={saveNewCustomer}><label>Name<input autoFocus value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Customer name" required /></label><label>WhatsApp number <small>optional</small><input type="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="+91 98765 43210" /></label><button className="button button-primary button-full" type="submit"><Icon name="plus" size={18} />Add to khata</button></form>
    </Modal>}

    {collecting && <Modal title="Collect payment" detail={`${collecting.name} · ${formatCurrency(collecting.balance)} outstanding`} onClose={() => setCollecting(null)}>
      <form className="simple-form" onSubmit={savePayment}><label>Amount received<span className="rupee-input"><b>₹</b><input autoFocus type="number" min="1" max={collecting.balance} value={collectAmount} onChange={(event) => setCollectAmount(event.target.value)} placeholder="0" required /></span></label><div className="quick-amounts">{[100, 200, Math.min(500, collecting.balance)].filter((amount, index, list) => amount > 0 && list.indexOf(amount) === index).map((amount) => <button key={amount} type="button" onClick={() => setCollectAmount(String(amount))}>+₹{amount}</button>)}</div><p className="payment-preview">New balance <strong>{formatCurrency(Math.max(0, collecting.balance - (Number(collectAmount) || 0)))}</strong></p><button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? 'Saving…' : <><Icon name="check" size={18} />Confirm payment</>}</button><p className="modal-footnote">The customer's balance changes only after you confirm.</p></form>
    </Modal>}

    {restock && <Modal title="Add stock" detail={`${restock.name} · currently ${restock.stock} ${restock.unit} on hand`} onClose={() => setRestock(null)}>
      <form className="simple-form" onSubmit={saveRestock}><label>Quantity to add<span className="rupee-input"><input autoFocus type="number" min="1" value={restockAmount} onChange={(event) => setRestockAmount(event.target.value)} required /><b>{restock.unit}</b></span></label><div className="quick-amounts">{[1, 5, 10].map((amount) => <button key={amount} type="button" onClick={() => setRestockAmount(String(amount))}>+{amount} {restock.unit}</button>)}</div><button className="button button-primary button-full" type="submit"><Icon name="plus" size={18} />Update inventory</button></form>
    </Modal>}
  </div>;
}

function TransactionRow({ entry }) {
  const color = entry.kind === 'payment' ? 'green' : entry.due > 0 ? 'amber' : 'blue';
  const itemText = entry.items.length ? entry.items.map((item) => `${item.qty} ${item.unit} ${item.name.split('/')[0].trim()}`).join(', ') : (entry.kind === 'payment' ? 'Payment received' : 'Shop sale');
  return <article className="transaction-row"><div className={`transaction-type transaction-type-${color}`}><Icon name={entry.kind === 'payment' ? 'wallet' : 'receipt'} size={17} /></div><div className="transaction-copy"><strong>{entry.customerName}</strong><span>{itemText}</span></div><div className="transaction-amount"><strong>{formatCurrency(entry.total)}</strong><Badge tone={entry.due > 0 ? 'amber' : color}>{entry.due > 0 ? 'Udhaar' : entry.paymentMode === 'UPI' ? 'UPI' : 'Paid'}</Badge></div><time>{new Date(entry.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</time></article>;
}

export default App;
