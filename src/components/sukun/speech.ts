import { useCallback, useEffect, useRef, useState } from "react";

type Alt = { transcript: string; confidence: number };
type Rec = {
  lang: string; interimResults: boolean; maxAlternatives: number; continuous: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<Alt> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onspeechend: (() => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void; abort: () => void;
};

/** denied = mic permission refused; noisy = unclear/low confidence; silent = nothing heard; network = recognition service unreachable; unsupported = browser lacks SpeechRecognition */
export type SpeechFail = "denied" | "noisy" | "silent" | "network" | "unsupported";
export type SpeechPhase = "idle" | "requesting" | "listening" | "processing";

function getCtor() {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, unknown>;
  return (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"]) as (new () => Rec) | undefined;
}

export function useSpeech(lang: string) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<SpeechPhase>("idle");
  const [interim, setInterim] = useState("");
  const recRef = useRef<Rec | null>(null);

  useEffect(() => { setSupported(Boolean(getCtor())); }, []);
  useEffect(() => () => recRef.current?.abort(), []);

  const listen = useCallback(async (onText: (t: string) => void, onFail: (f: SpeechFail) => void) => {
    const Ctor = getCtor();
    if (!Ctor) { onFail("unsupported"); return; }
    // Ask for microphone permission explicitly so a refusal gives a clear message.
    setPhase("requesting");
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((tr) => tr.stop());
      }
    } catch { setPhase("idle"); onFail("denied"); return; }

    const rec = new Ctor();
    rec.lang = lang; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
    let done = false; let finalText = ""; let conf = 1;
    rec.onresult = (e) => {
      let live = "";
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]!; const alt = res[0];
        if (!alt) continue;
        if (res.isFinal) { finalText += alt.transcript; conf = alt.confidence; } else live += alt.transcript;
      }
      setInterim(finalText + live);
    };
    rec.onspeechend = () => setPhase("processing");
    rec.onerror = (e) => {
      done = true;
      onFail(e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture" ? "denied" : e.error === "no-speech" ? "silent" : e.error === "network" ? "network" : "noisy");
    };
    rec.onend = () => {
      setPhase("idle"); setInterim("");
      if (done) return;
      const text = finalText.trim();
      if (!text) onFail("silent");
      else if (conf > 0 && conf < 0.35) onFail("noisy");
      else onText(text);
    };
    recRef.current = rec;
    try { rec.start(); setPhase("listening"); } catch { setPhase("idle"); onFail("noisy"); }
  }, [lang]);

  const stop = useCallback(() => { recRef.current?.stop(); setPhase((p) => (p === "listening" ? "processing" : p)); }, []);
  return { supported, phase, listening: phase === "listening" || phase === "requesting", interim, listen, stop };
}

export function canSpeak() { return typeof window !== "undefined" && "speechSynthesis" in window; }

export function speak(text: string, lang: string) {
  if (!canSpeak()) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = 0.95;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === lang) ?? window.speechSynthesis.getVoices().find((v) => v.lang.startsWith(lang.slice(0, 2)));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
  return true;
}
