/**
 * Voice Input composable using Web Speech API
 */

export type VoiceLocale = 'zh' | 'en';

// ============================================
// Speech Recognition API types
// ============================================
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface ISpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: Event) => void) | null;
  onstart: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => ISpeechRecognition;
    webkitSpeechRecognition?: new () => ISpeechRecognition;
  }
}

/**
 * Vue composable for voice input
 */
export function useVoiceInput(locale: VoiceLocale = 'zh') {
  const isListening = ref(false);
  const interimText = ref('');
  const recognitionRef = ref<ISpeechRecognition | null>(null);

  function startListening(): boolean {
    if (!import.meta.client) return false;

    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) return false;

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = locale === 'zh' ? 'zh-CN' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onstart = () => {
      isListening.value = true;
      interimText.value = '';
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let final = '';
      let interim = '';
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result) continue;
        const alternative = result[0];
        if (!alternative) continue;
        if (result.isFinal) {
          final += alternative.transcript;
        } else {
          interim += alternative.transcript;
        }
      }
      interimText.value = interim || final;
    };

    recognition.onend = () => {
      isListening.value = false;
    };

    recognition.onerror = () => {
      isListening.value = false;
      interimText.value = '';
    };

    recognitionRef.value = recognition;
    recognition.start();
    return true;
  }

  function stopListening() {
    if (recognitionRef.value) {
      recognitionRef.value.stop();
      recognitionRef.value = null;
    }
    isListening.value = false;
  }

  onUnmounted(() => {
    if (recognitionRef.value) {
      recognitionRef.value.abort();
    }
  });

  return {
    isListening,
    interimText,
    startListening,
    stopListening,
  };
}
