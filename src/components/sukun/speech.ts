import { useCallback, useEffect, useRef, useState } from "react";

type Rec = {
  lang: string; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void;
};

export type SpeechFail = "noisy" | "noMic";

export function useSpeech(lang: string) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<Rec | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setSupported(Boolean(w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]));
  }, []);

  const listen = useCallback((onText: (t: string) => void, onFail: (f: SpeechFail) => void) => {
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]) as (new () => Rec) | undefined;
    if (!Ctor) { onFail("noMic"); return; }
    const rec = new Ctor();
    rec.lang = lang; rec.interimResults = false; rec.maxAlternatives = 1;
    let got = false;
    rec.onresult = (e) => {
      const alt = e.results[0]?.[0];
      got = true;
      if (!alt || !alt.transcript.trim() || (alt.confidence > 0 && alt.confidence < 0.35)) onFail("noisy");
      else onText(alt.transcript);
    };
    rec.onerror = (e) => { got = true; onFail(e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture" ? "noMic" : "noisy"); };
    rec.onend = () => { setListening(false); if (!got) onFail("noisy"); };
    recRef.current = rec;
    setListening(true);
    try { rec.start(); } catch { setListening(false); onFail("noMic"); }
  }, [lang]);

  const stop = useCallback(() => recRef.current?.stop(), []);
  return { supported, listening, listen, stop };
}

export function speak(text: string, lang: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = 0.95;
  window.speechSynthesis.speak(u);
  return true;
}
