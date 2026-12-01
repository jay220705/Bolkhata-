import { LANGUAGES } from '../utils/i18n.js';

export const VOICE_PRESETS = [
  {
    id: 'preset_ramesh_ambig',
    label: 'Ramesh bhai (Ambiguous + Mixed Pay)',
    badge: 'Step 1 & Duplicate',
    transcript:
      'Ramesh bhai ke khate mein 2 kg cheeni aur 1 litre tel likho, total 230 rupaye, 100 cash mila, baaki udhaar.',
    confidence: 0.95,
  },
  {
    id: 'preset_sharma_udhaar',
    label: 'Sharma ji (5kg Aata, 2 Chai, ₹340)',
    badge: 'Hindi Udhaar',
    transcript:
      'Aaj Sharma ji ne 5 kg aata aur 2 packet chai li, 340 rupaye udhaar likh do.',
    confidence: 0.96,
  },
  {
    id: 'preset_colloquial_guj',
    label: 'Meena ben (Dedh kilo sakkar, Paune do sau)',
    badge: 'Guj/Colloquial',
    transcript:
      'Meena ben ne dedh kilo sakkar aur dhai kilo lot liya, paune do sau rupaye UPI kiya',
    confidence: 0.93,
  },
  {
    id: 'preset_correction',
    label: '"Nahi, total 230 rupaye hai"',
    badge: 'In-Place Fix',
    transcript: 'Nahi, total 230 rupaye hai',
    confidence: 0.97,
  },
  {
    id: 'preset_confirm',
    label: '"Haan, confirm"',
    badge: 'Voice Confirm',
    transcript: 'Haan, confirm',
    confidence: 0.98,
  },
  {
    id: 'preset_noise_error',
    label: 'Traffic Noise / Missing Amount',
    badge: 'Error Edge Case',
    transcript: 'Suresh bhai 2 kg cheeni ...',
    confidence: 0.48,
  },
  {
    id: 'preset_query_ramesh',
    label: '"Ramesh bhai ka kitna baaki hai?"',
    badge: 'Query Balance',
    transcript: 'Ramesh bhai ka kitna baaki hai?',
    confidence: 0.95,
  },
  {
    id: 'preset_query_500',
    label: '"500 se zyada udhaar list dikhao"',
    badge: 'Bulk Reminders',
    transcript: 'Jinka 500 se zyada udhaar hai unki list dikhao',
    confidence: 0.96,
  },
];

export function getBcp47ForLang(langCode) {
  return LANGUAGES.find((l) => l.code === langCode)?.bcp47 || 'hi-IN';
}

export function speakText(text, langCode = 'hinglish') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const targetLang = getBcp47ForLang(langCode);
    utter.lang = targetLang;
    utter.rate = 1.02;
    utter.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const exact = voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase());
      const prefix = voices.find((v) =>
        v.lang.toLowerCase().startsWith(targetLang.split('-')[0].toLowerCase()),
      );
      const indianEn = voices.find((v) => v.lang.toLowerCase() === 'en-in');
      utter.voice = exact || prefix || indianEn || voices[0];
    }
    window.speechSynthesis.speak(utter);
  } catch {
    // Gracefully ignore TTS errors on restricted browsers
  }
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

async function blobTo16kWavBase64(blob) {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    // Fallback raw base64
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result).split(',')[1] || '');
      reader.readAsDataURL(blob);
    });
  }

  const audioCtx = new AudioCtx();
  const decoded = await audioCtx.decodeAudioData(arrayBuffer);
  const offlineCtx = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
  const source = offlineCtx.createBufferSource();
  source.buffer = decoded;
  source.connect(offlineCtx.destination);
  source.start(0);
  const rendered = await offlineCtx.startRendering();
  const samples = rendered.getChannelData(0);

  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  await audioCtx.close();

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Calls the Wispr Flow speech-to-text API with 16kHz WAV base64 audio.
 */
export async function transcribeWithWisprFlow({
  audioBlob,
  apiKey,
  endpoint = 'https://platform-api.wisprflow.ai/api/v1/dash/api',
  language = 'hinglish',
}) {
  const audioBase64 = await blobTo16kWavBase64(audioBlob);
  const langMap = {
    hinglish: ['hi', 'en'],
    hi: ['hi', 'en'],
    gu: ['gu', 'hi', 'en'],
    mr: ['mr', 'hi', 'en'],
    ta: ['ta', 'en'],
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      audio: audioBase64,
      languages: langMap[language] || ['hi', 'en'],
      context: {
        app: { name: 'BolKhata', type: 'retail_ledger' },
        dictionary_context: [
          'udhaar', 'khata', 'cheeni', 'aata', 'tel', 'chai', 'rupaye',
          'UPI', 'cash', 'baaki', 'Ramesh', 'Sharma', 'Patel', 'Suresh', 'Meena',
        ],
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Wispr Flow HTTP ${response.status}`);
  }

  const data = await response.json();
  return {
    transcript: data.text || data.transcript || '',
    confidence: data.confidence ?? 0.94,
    audioBase64,
    provider: 'wispr_flow_api',
  };
}

/**
 * Starts a live microphone voice session.
 * Uses Wispr Flow API if apiKey is set & online; otherwise uses native Web Speech API
 * (or MediaRecorder audio capture offline so audio is preserved in IndexedDB!).
 */
export function createVoiceCaptureSession({
  apiKey,
  endpoint,
  language,
  isOffline,
  continuous = false,
  onInterim,
  onResult,
  onError,
  onStateChange,
}) {
  let recognition = null;
  let mediaRecorder = null;
  let mediaStream = null;
  let chunks = [];
  let stopped = false;
  let finalTranscript = '';
  let finalConfidence = 0.93;

  const useWisprApi = Boolean(apiKey && apiKey.trim() && !isOffline);
  const SpeechRec =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  async function start() {
    stopped = false;
    finalTranscript = '';
    onStateChange?.('listening');

    // Start MediaRecorder whenever mic is available (to support Wispr Flow API & offline audio storage)
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(mediaStream);
        chunks = [];
        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        mediaRecorder.start(250);
      } catch {
        // Mic might be denied or unavailable in headless browser
      }
    }

    if (!useWisprApi && SpeechRec) {
      try {
        recognition = new SpeechRec();
        recognition.lang = getBcp47ForLang(language);
        recognition.interimResults = true;
        recognition.continuous = continuous;
        recognition.maxAlternatives = 1;

        recognition.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            if (res.isFinal) {
              finalTranscript += (finalTranscript ? ' ' : '') + res[0].transcript;
              finalConfidence = res[0].confidence || 0.92;
              if (continuous) {
                const seg = res[0].transcript.trim();
                if (seg) {
                  onResult?.({
                    transcript: seg,
                    confidence: res[0].confidence || 0.92,
                    provider: 'web_speech_live',
                  });
                }
              }
            } else {
              interim += res[0].transcript;
            }
          }
          onInterim?.((finalTranscript + ' ' + interim).trim());
        };

        recognition.onerror = (event) => {
          if (event.error !== 'aborted' && event.error !== 'no-speech') {
            onError?.(event.error);
          }
        };

        recognition.onend = () => {
          if (!stopped && continuous) {
            try {
              recognition.start();
            } catch {
              // ignore restart error
            }
          }
        };

        recognition.start();
      } catch (err) {
        onError?.(err.message || 'Speech recognition failed');
      }
    } else if (!useWisprApi && !SpeechRec && !mediaRecorder) {
      onStateChange?.('idle');
      onError?.('Microphone or Speech API unavailable — use the Quick Voice Presets below.');
    }
  }

  async function stop() {
    stopped = true;
    onStateChange?.('processing');

    if (recognition) {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    }

    let audioBlob = null;
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      audioBlob = await new Promise((resolve) => {
        mediaRecorder.onstop = () => {
          resolve(new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' }));
        };
        mediaRecorder.stop();
      });
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }

    if (useWisprApi && audioBlob && audioBlob.size > 0) {
      try {
        const res = await transcribeWithWisprFlow({
          audioBlob,
          apiKey: apiKey.trim(),
          endpoint,
          language,
        });
        onStateChange?.('idle');
        onResult?.(res);
        return;
      } catch (err) {
        onError?.(`Wispr Flow API error: ${err.message}`);
      }
    }

    if (!continuous && finalTranscript.trim()) {
      let audioBase64 = null;
      if (isOffline && audioBlob && audioBlob.size > 0) {
        try {
          audioBase64 = await blobTo16kWavBase64(audioBlob);
        } catch {
          audioBase64 = null;
        }
      }
      onStateChange?.('idle');
      onResult?.({
        transcript: finalTranscript.trim(),
        confidence: finalConfidence,
        audioBase64,
        provider: isOffline ? 'offline_speech' : 'web_speech_live',
      });
      return;
    }

    onStateChange?.('idle');
  }

  return { start, stop };
}
