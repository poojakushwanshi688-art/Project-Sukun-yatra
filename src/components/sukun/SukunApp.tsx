import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Mic, MapPin, Megaphone, Radio, Home, ListChecks, Bus, Volume2, Pencil, X, Check,
  ChevronLeft, Info, ThumbsUp, ThumbsDown, HelpCircle, Sparkles, Leaf, Users, Clock, Trash2, Keyboard,
} from "lucide-react";
import {
  DEMO_ROUTES, DEMO_STOPS, EXPIRY_MS, groupReports, parseRouteQuery, parseUtterance, seedReports, serviceOf,
  type Category, type Direction, type Group, type Lang, type Report, type Vote,
} from "@/lib/sukun";
import { CATEGORY_LABEL, SAMPLE_PHRASES, SPEECH_LANG, STATUS_LABEL, T } from "./i18n";
import { speak, useSpeech, type SpeechFail, type SpeechPhase } from "./speech";
import { cn } from "@/lib/utils";

type Screen = "welcome" | "home" | "report" | "updates" | "near" | "mine";
const STORE_KEY = "sukun-yatra-reports-v1";
const LANG_KEY = "sukun-yatra-lang";
const CATS: Category[] = ["overcrowding", "exiting", "passed", "waiting", "other"];

export function SukunApp() {
  const [lang, setLang] = useState<Lang>("en");
  const [screen, setScreen] = useState<Screen>("welcome");
  const [reports, setReports] = useState<Report[]>([]);
  const [now, setNow] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const t = T[lang];

  useEffect(() => { if (loaded) localStorage.setItem(STORE_KEY, JSON.stringify(reports)); }, [reports, loaded]);
  useEffect(() => { if (loaded) localStorage.setItem(LANG_KEY, lang); }, [lang, loaded]);

  useEffect(() => {
    const n = Date.now();
    setNow(n);
    let saved: Report[] | null = null;
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null") as Report[] | null; } catch { saved = null; }
    setReports(saved ?? seedReports(n));
    const l = localStorage.getItem(LANG_KEY);
    if (l === "en" || l === "hi" || l === "gu") setLang(l);
    setLoaded(true);
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [toast]);

  const vote = (g: Group, v: Vote) => {
    const target = g.reports[0]?.id;
    setReports((rs) => rs.map((r) => (r.id === target ? { ...r, votes: { ...r.votes, [v]: r.votes[v] + 1 } } : r)));
    setToast(t.thanksVote);
  };

  return (
    <div className="min-h-screen bg-calm sm:py-8">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[440px] flex-col overflow-hidden bg-background sm:min-h-[860px] sm:rounded-[2.5rem] sm:border sm:shadow-soft">
        <div className="flex items-center gap-2 bg-amber-soft px-4 py-1.5 text-xs text-accent-foreground">
          <Info className="h-3.5 w-3.5 shrink-0" /> <span className="min-w-0">{t.demoBanner}</span>
        </div>

        <main className="flex-1 overflow-y-auto pb-28">
          {screen === "welcome" && <Welcome lang={lang} setLang={setLang} onStart={() => { speak(t.welcome, SPEECH_LANG[lang]); setScreen("home"); }} />}
          {screen === "home" && <HomeScreen lang={lang} go={setScreen} />}
          {screen === "report" && (
            <ReportFlow
              lang={lang}
              onCancel={() => setScreen("home")}
              onShare={(r) => { setReports((rs) => [r, ...rs]); setToast(t.shared); setScreen("mine"); }}
            />
          )}
          {screen === "updates" && <UpdatesScreen lang={lang} reports={reports} now={now} vote={vote} mode="route" back={() => setScreen("home")} />}
          {screen === "near" && <UpdatesScreen lang={lang} reports={reports} now={now} vote={vote} mode="stop" back={() => setScreen("home")} />}
          {screen === "mine" && <MineScreen lang={lang} reports={reports.filter((r) => r.mine)} now={now} remove={(id) => setReports((rs) => rs.filter((r) => r.id !== id))} />}
        </main>

        {toast && (
          <div role="status" className="absolute inset-x-4 bottom-24 z-20 flex items-center gap-3 rounded-2xl bg-primary px-4 py-3 text-primary-foreground shadow-soft">
            <Leaf className="h-5 w-5 shrink-0" /> <span className="text-sm">{toast}</span>
          </div>
        )}

        {screen !== "welcome" && (
          <nav className="absolute inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t bg-card/95 px-2 pb-3 pt-2 backdrop-blur">
            {([["home", Home, t.home], ["report", Megaphone, t.report], ["updates", Radio, t.pulse], ["mine", ListChecks, t.mine]] as const).map(([s, Icon, label]) => (
              <button key={s} onClick={() => setScreen(s)} className={cn("flex flex-col items-center gap-1 rounded-2xl py-1.5 text-[11px] leading-tight transition-colors", screen === s ? "text-primary" : "text-muted-foreground")}>
                <span className={cn("grid h-9 w-14 place-items-center rounded-full", screen === s && "bg-secondary")}><Icon className="h-5 w-5" /></span>
                <span className="line-clamp-1 px-1">{label}</span>
              </button>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}

/* ---------- Welcome ---------- */
function Welcome({ lang, setLang, onStart }: { lang: Lang; setLang: (l: Lang) => void; onStart: () => void }) {
  const t = T[lang];
  const opts: [Lang, string, string][] = [["gu", "ગુજરાતી", "Gujarati"], ["hi", "हिन्दी", "Hindi"], ["en", "English", "English"]];
  return (
    <div className="flex min-h-[calc(100vh-2rem)] flex-col px-6 pb-8 pt-10 sm:min-h-[820px]">
      <div className="relative mx-auto mb-6 grid h-36 w-36 place-items-center">
        <div className="absolute inset-0 rounded-full bg-sage-soft" />
        <div className="absolute inset-4 rounded-full bg-peach-soft" />
        <Bus className="relative h-14 w-14 text-primary" strokeWidth={1.6} />
        <Sparkles className="absolute right-3 top-4 h-5 w-5 text-peach" />
      </div>
      <h1 className="text-center font-display text-4xl font-bold text-primary">Sukun Yatra</h1>
      <p className="mt-1 text-center text-muted-foreground">{t.tagline}</p>
      <p className="mx-auto mt-6 max-w-xs rounded-3xl bg-sage-soft px-5 py-4 text-center font-display text-lg leading-snug text-secondary-foreground">{t.welcome}</p>

      <p className="mt-8 text-sm font-medium text-muted-foreground">{t.chooseLang}</p>
      <div className="mt-3 grid gap-3">
        {opts.map(([l, native, eng]) => (
          <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
            className={cn("flex items-center justify-between rounded-2xl border-2 px-5 py-4 text-left transition-all", lang === l ? "border-primary bg-secondary" : "border-border bg-card")}>
            <span><span className="block font-display text-xl font-semibold">{native}</span><span className="text-xs text-muted-foreground">{eng}</span></span>
            <span className={cn("grid h-7 w-7 place-items-center rounded-full border-2", lang === l ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{lang === l && <Check className="h-4 w-4" />}</span>
          </button>
        ))}
      </div>
      <button onClick={onStart} className="mt-8 rounded-full bg-primary py-4 font-display text-xl font-semibold text-primary-foreground shadow-soft">{t.start}</button>
    </div>
  );
}

/* ---------- Home ---------- */
function HomeScreen({ lang, go }: { lang: Lang; go: (s: Screen) => void }) {
  const t = T[lang];
  const actions = [
    { s: "report" as const, Icon: Megaphone, title: t.report, sub: t.reportSub, tone: "bg-peach-soft", icon: "bg-peach text-accent-foreground" },
    { s: "updates" as const, Icon: Radio, title: t.pulse, sub: t.pulseSub, tone: "bg-sage-soft", icon: "bg-sage text-secondary-foreground" },
    { s: "near" as const, Icon: MapPin, title: t.near, sub: t.nearSub, tone: "bg-sky-soft", icon: "bg-card text-primary" },
  ];
  return (
    <div className="px-5 pt-6">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-secondary"><Bus className="h-5 w-5 text-primary" /></div>
        <div className="min-w-0"><p className="font-display text-xl font-bold text-primary">Sukun Yatra</p><p className="text-xs text-muted-foreground">Ahmedabad · AMTS & BRTS (demo)</p></div>
      </div>
      <div className="mt-5 rounded-[2rem] bg-calm p-6 text-center">
        <button onClick={() => go("report")} aria-label={t.tapSpeak} className="relative mx-auto grid h-28 w-28 place-items-center">
          <span className="absolute inset-0 rounded-full bg-primary/30 animate-breathe" />
          <span className="relative grid h-24 w-24 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft"><Mic className="h-10 w-10" /></span>
        </button>
        <p className="mt-4 font-display text-lg leading-snug text-foreground">{t.welcome}</p>
      </div>
      <div className="mt-5 grid gap-3">
        {actions.map(({ s, Icon, title, sub, tone, icon }) => (
          <button key={s} onClick={() => go(s)} className={cn("grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-3xl p-4 text-left transition-transform active:scale-[0.98]", tone)}>
            <span className={cn("grid h-14 w-14 place-items-center rounded-2xl", icon)}><Icon className="h-6 w-6" /></span>
            <span className="min-w-0"><span className="block font-display text-lg font-semibold leading-tight">{title}</span><span className="text-sm text-muted-foreground">{sub}</span></span>
          </button>
        ))}
      </div>
      <p className="mt-5 flex gap-2 text-xs text-muted-foreground"><Users className="h-4 w-4 shrink-0" />{t.privacy}</p>
    </div>
  );
}

/* ---------- Report flow ---------- */
function Header({ title, back }: { title: string; back: () => void }) {
  return (
    <div className="flex items-center gap-2 px-4 pt-4">
      <button onClick={back} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-full bg-muted"><ChevronLeft className="h-5 w-5" /></button>
      <h2 className="font-display text-2xl font-bold">{title}</h2>
    </div>
  );
}

function Chips<T extends string>({ items, value, onPick, label }: { items: readonly T[]; value: T | undefined; onPick: (v: T) => void; label: (v: T) => string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((i) => (
        <button key={i} onClick={() => onPick(i)} aria-pressed={value === i}
          className={cn("rounded-full border-2 px-4 py-2.5 text-sm font-medium transition-colors", value === i ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}>
          {label(i)}
        </button>
      ))}
    </div>
  );
}

function Ask({ children }: { children: ReactNode }) {
  return <p className="flex items-start gap-2 rounded-2xl bg-amber-soft px-4 py-3 text-sm text-accent-foreground"><HelpCircle className="mt-0.5 h-4 w-4 shrink-0" />{children}</p>;
}

function ReportFlow({ lang, onCancel, onShare }: { lang: Lang; onCancel: () => void; onShare: (r: Report) => void }) {
  const t = T[lang];
  const { supported, phase, listening, interim, listen, stop } = useSpeech(SPEECH_LANG[lang]);
  const [transcript, setTranscript] = useState("");
  const [source, setSource] = useState<"voice" | "typed">("voice");
  const [draft, setDraft] = useState("");
  const [dir, setDir] = useState<Direction>();
  const [editing, setEditing] = useState(false);
  const [fail, setFail] = useState<SpeechFail | null>(null);
  const [route, setRoute] = useState<string>();
  const [candidates, setCandidates] = useState<string[]>([]);
  const [stopName, setStopName] = useState<string>();
  const [cat, setCat] = useState<Category>();
  const [routeChecked, setRouteChecked] = useState(false);
  const [step, setStep] = useState<"speak" | "review">("speak");

  const apply = (text: string, from: "voice" | "typed" = source) => {
    setTranscript(text); setFail(null); setSource(from);
    const p = parseUtterance(text);
    setCandidates(p.routeCandidates);
    setRoute(p.route); setRouteChecked(false);
    if (p.stop) setStopName(p.stop);
    if (p.category) setCat(p.category);
  };

  const mic = () => {
    if (listening) { stop(); return; }
    setFail(null);
    void listen((txt) => {
      apply(txt, "voice");
      const p = parseUtterance(txt);
      const missing = !p.route ? t.needRoute : !(p.stop ?? stopName) ? t.needStop : !(p.category ?? cat) ? t.needIssue : "";
      if (missing) speak(missing, SPEECH_LANG[lang]);
    }, (f) => setFail(f));
  };

  const summary = route && stopName && cat ? `${t.route} ${route}, ${stopName}: ${CATEGORY_LABEL[lang][cat]}. ${t.review}.` : "";
  const goReview = () => { setRouteChecked(true); setStep("review"); speak(summary, SPEECH_LANG[lang]); };

  if (step === "review" && route && stopName && cat) {
    return (
      <div>
        <Header title={t.review} back={() => setStep("speak")} />
        <div className="px-5 pt-4">
          <div className="rounded-3xl border bg-card p-5 shadow-soft">
            <Row icon={<Bus className="h-5 w-5" />} k={t.route} v={route} />
            <Row icon={<MapPin className="h-5 w-5" />} k={t.stop} v={stopName} />
            <Row icon={<Megaphone className="h-5 w-5" />} k={t.issue} v={CATEGORY_LABEL[lang][cat]} />
            <Row icon={<Radio className="h-5 w-5" />} k={t.service} v={`${serviceOf(route)}${dir ? " · " + (dir === "towards_city" ? t.towards : t.away) : ""}`} />
            <Row icon={<Clock className="h-5 w-5" />} k={t.expires} v={`${EXPIRY_MS / 60000} ${t.min}`} />
            {transcript && <p className="mt-3 rounded-2xl bg-muted px-4 py-3 text-sm italic text-muted-foreground"><span className="not-italic font-medium">{source === "voice" ? t.youSaid : t.typed}:</span> “{transcript}”</p>}
            <button onClick={() => speak(summary, SPEECH_LANG[lang])} className="mt-4 flex items-center gap-2 text-sm font-medium text-primary"><Volume2 className="h-4 w-4" />{t.readAloud}</button>
          </div>
          <p className="mt-4 flex gap-2 text-xs text-muted-foreground"><Users className="h-4 w-4 shrink-0" />{t.privacy}</p>
          <p className="mt-2 flex gap-2 text-xs text-muted-foreground"><Info className="h-4 w-4 shrink-0" />{t.localNote}</p>
          <div className="mt-5 grid gap-3">
            <button onClick={() => onShare({ id: `m${Date.now()}`, route, stop: stopName, category: cat, ...(dir ? { direction: dir } : {}), note: transcript, createdAt: Date.now(), mine: true, votes: { still: 0, not: 0, unsure: 0 } })}
              className="flex items-center justify-center gap-2 rounded-full bg-primary py-4 font-display text-lg font-semibold text-primary-foreground shadow-soft"><Check className="h-5 w-5" />{t.correct}</button>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setStep("speak")} className="flex items-center justify-center gap-2 rounded-full border-2 bg-card py-3 font-medium"><Pencil className="h-4 w-4" />{t.edit}</button>
              <button onClick={onCancel} className="flex items-center justify-center gap-2 rounded-full border-2 bg-card py-3 font-medium text-destructive"><X className="h-4 w-4" />{t.cancel}</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const ambiguous = !route && candidates.length > 1;
  const confirmHeard = route && transcript && !routeChecked;

  return (
    <div>
      <Header title={t.report} back={onCancel} />
      <div className="space-y-5 px-5 pt-4">
        <div className="rounded-[2rem] bg-calm p-5 text-center">
          <button onClick={mic} disabled={supported === false || phase === "processing"} aria-label={listening ? t.tapStop : t.tapSpeak} className="relative mx-auto grid h-24 w-24 place-items-center disabled:opacity-50">
            {listening && <span className="absolute inset-0 rounded-full bg-primary/40 animate-breathe" />}
            <span className={cn("relative grid h-20 w-20 place-items-center rounded-full text-primary-foreground shadow-soft", listening ? "bg-peach" : "bg-primary")}><Mic className="h-9 w-9" /></span>
          </button>
          <p className="mt-3 font-display text-lg" aria-live="polite">{phaseText(phase, t)}</p>
          {interim && <p className="mt-2 text-base italic text-muted-foreground">“{interim}”</p>}
          {supported === false && <p className="mt-2 text-sm text-muted-foreground">{t.unsupported}</p>}
          <p className="mt-2 text-[11px] text-muted-foreground">{t.demoMode}</p>
        </div>

        {fail && <Ask>{failText(fail, t)}</Ask>}

        {!transcript && (
          <div className="rounded-3xl border bg-card p-4">
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} placeholder={t.typeHere} aria-label={t.typeHere} className="w-full rounded-2xl border bg-background p-3 text-base outline-hidden focus:ring-3 focus:ring-ring/40" />
            <div className="mt-2 flex flex-wrap gap-2">
              <button disabled={!draft.trim()} onClick={() => apply(draft.trim(), "typed")} className="rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-40">{t.useText}</button>
              <button onClick={() => setDraft(SAMPLE_PHRASES[lang])} className="flex items-center gap-2 rounded-full bg-muted px-4 py-2 text-sm text-primary"><Sparkles className="h-4 w-4" />{t.tryPhrase}</button>
            </div>
          </div>
        )}

        {transcript && (
          <div className="rounded-3xl border bg-card p-4">
            <div className="flex items-center justify-between"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{source === "voice" ? t.youSaid : t.typed}</p>
              <button onClick={() => setEditing((e) => !e)} className="flex items-center gap-1 text-sm text-primary"><Keyboard className="h-4 w-4" />{t.editWords}</button></div>
            {editing ? (
              <textarea value={transcript} onChange={(e) => apply(e.target.value, "typed")} rows={3} className="mt-2 w-full rounded-2xl border bg-background p-3 text-base outline-hidden focus:ring-3 focus:ring-ring/40" />
            ) : <p className="mt-2 text-lg leading-snug">“{transcript}”</p>}
          </div>
        )}

        <section className="space-y-2">
          <h3 className="font-display text-lg font-semibold">{t.route}</h3>
          {ambiguous && <Ask>{t.whichRoute}</Ask>}
          {confirmHeard && <div className="flex items-center justify-between gap-3 rounded-2xl bg-sky-soft px-4 py-3 text-sm"><span>{t.confirmRoute} <b>{route}</b>?</span><button onClick={() => setRouteChecked(true)} className="shrink-0 rounded-full bg-primary px-4 py-1.5 text-primary-foreground"><Check className="h-4 w-4" /></button></div>}
          {!route && !ambiguous && transcript && <Ask>{t.needRoute}</Ask>}
          <Chips items={ambiguous ? candidates : DEMO_ROUTES} value={route} onPick={(v) => { setRoute(v); setRouteChecked(true); }} label={(v) => v} />
        </section>
        <section className="space-y-2">
          <h3 className="font-display text-lg font-semibold">{t.stop}</h3>
          {!stopName && transcript && <Ask>{t.needStop}</Ask>}
          <Chips items={DEMO_STOPS} value={stopName} onPick={setStopName} label={(v) => v} />
        </section>
        <section className="space-y-2">
          <h3 className="font-display text-lg font-semibold">{t.issue}</h3>
          {!cat && transcript && <Ask>{t.needIssue}</Ask>}
          <Chips items={CATS} value={cat} onPick={setCat} label={(v) => CATEGORY_LABEL[lang][v]} />
        </section>
        <section className="space-y-2">
          <h3 className="font-display text-lg font-semibold">{t.direction}</h3>
          <Chips items={["towards_city", "away_city", "unknown"] as const} value={dir ?? "unknown"} onPick={(v) => setDir(v === "unknown" ? undefined : v)} label={(v) => (v === "towards_city" ? t.towards : v === "away_city" ? t.away : t.dirUnknown)} />
        </section>

        <button disabled={!route || !stopName || !cat} onClick={goReview}
          className="w-full rounded-full bg-primary py-4 font-display text-lg font-semibold text-primary-foreground shadow-soft disabled:opacity-40">{t.review} →</button>
      </div>
    </div>
  );
}

type Dict = (typeof T)[Lang];
function phaseText(p: SpeechPhase, t: Dict) { return p === "requesting" ? t.requesting : p === "listening" ? t.listening : p === "processing" ? t.processing : t.tapSpeak; }
function failText(f: SpeechFail, t: Dict) { return f === "denied" ? t.denied : f === "silent" ? t.silent : f === "network" ? t.network : f === "unsupported" ? t.unsupported : t.noisy; }

function Row({ icon, k, v }: { icon: ReactNode; k: string; v: string }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-b py-3 last:border-0">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-primary">{icon}</span>
      <span className="min-w-0"><span className="block text-xs text-muted-foreground">{k}</span><span className="font-display text-lg font-semibold">{v}</span></span>
    </div>
  );
}

/* ---------- Updates ---------- */
const STATUS_TONE = { unconfirmed: "bg-sky-soft text-foreground", supported: "bg-sage-soft text-secondary-foreground", conflicting: "bg-amber-soft text-accent-foreground", expired: "bg-muted text-muted-foreground" } as const;

function mins(now: number, at: number) { return Math.max(1, Math.round((now - at) / 60000)); }

function UpdatesScreen({ lang, reports, now, vote, mode, back }: { lang: Lang; reports: Report[]; now: number; vote: (g: Group, v: Vote) => void; mode: "route" | "stop"; back: () => void }) {
  const t = T[lang];
  const [filter, setFilter] = useState<string>();
  const [voted, setVoted] = useState<Record<string, Vote>>({});
  const { supported, phase, listening, interim, listen, stop } = useSpeech(SPEECH_LANG[lang]);
  const [asked, setAsked] = useState("");
  const [fail, setFail] = useState<SpeechFail | null>(null);
  const groups = useMemo(() => groupReports(reports, now).filter((g) => !filter || (mode === "route" ? g.route === filter : g.stop === filter)), [reports, now, filter, mode]);
  const active = groups.filter((g) => g.status !== "expired");

  const describe = (list: Group[]) => list.length === 0 ? t.noReports : list.slice(0, 3).map((g) => `${t.route} ${g.route}, ${g.stop}: ${CATEGORY_LABEL[lang][g.category]}, ${mins(now, g.latest)} ${t.ago}. ${STATUS_LABEL[lang][g.status]}. ${g.reports.length === 1 ? t.oneReport : t.manyReports}`).join(" ");
  const summarize = () => speak(describe(active), SPEECH_LANG[lang]);
  const ask = () => {
    if (listening) { stop(); return; }
    setFail(null);
    void listen((txt) => {
      setAsked(txt);
      const r = parseRouteQuery(txt);
      if (!r) { speak(t.noRouteHeard, SPEECH_LANG[lang]); return; }
      setFilter(r);
      const list = groupReports(reports, now).filter((g) => g.route === r && g.status !== "expired");
      speak(describe(list), SPEECH_LANG[lang]);
    }, setFail);
  };

  return (
    <div>
      <Header title={mode === "route" ? t.pulse : t.near} back={back} />
      <div className="space-y-4 px-5 pt-4">
        {mode === "route" && (
          <div className="rounded-[2rem] bg-calm p-4">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
              <button onClick={ask} disabled={supported === false || phase === "processing"} aria-label={listening ? t.tapStop : t.tapSpeak} className="relative grid h-16 w-16 place-items-center disabled:opacity-50">
                {listening && <span className="absolute inset-0 rounded-full bg-primary/40 animate-breathe" />}
                <span className={cn("relative grid h-14 w-14 place-items-center rounded-full text-primary-foreground shadow-soft", listening ? "bg-peach" : "bg-primary")}><Mic className="h-6 w-6" /></span>
              </button>
              <div className="min-w-0">
                <p className="font-display text-base font-semibold" aria-live="polite">{phase === "idle" ? t.askUpdates : phaseText(phase, t)}</p>
                {(interim || asked) && <p className="truncate text-sm italic text-muted-foreground">{t.youAsked}: “{interim || asked}”</p>}
                {supported === false && <p className="text-xs text-muted-foreground">{t.unsupported}</p>}
              </div>
            </div>
            {fail && <div className="mt-3"><Ask>{failText(fail, t)}</Ask></div>}
          </div>
        )}
        <p className="text-sm font-medium text-muted-foreground">{mode === "route" ? t.pickRoute : t.pickStop}</p>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {[undefined, ...(mode === "route" ? DEMO_ROUTES : DEMO_STOPS)].map((v) => (
            <button key={v ?? "all"} onClick={() => setFilter(v)} className={cn("shrink-0 rounded-full border-2 px-4 py-2 text-sm font-medium", filter === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}>{v ?? t.allRoutes}</button>
          ))}
        </div>
        <p className="flex gap-2 rounded-2xl bg-sage-soft px-4 py-3 text-xs text-secondary-foreground"><Info className="h-4 w-4 shrink-0" />{t.notOfficial}</p>
        <button onClick={summarize} className="flex w-full items-center justify-center gap-2 rounded-full bg-secondary py-3.5 font-display text-lg font-semibold text-secondary-foreground"><Volume2 className="h-5 w-5" />{t.hearSummary}</button>

        {groups.length === 0 && <div className="rounded-3xl bg-muted p-6 text-center text-muted-foreground"><Leaf className="mx-auto mb-2 h-8 w-8 text-sage" />{t.noReports}</div>}

        {groups.map((g) => (
          <article key={g.key} className={cn("rounded-3xl border bg-card p-4", g.status === "expired" && "opacity-60")}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="font-display text-xl font-bold leading-tight">{g.service} · {t.route} {g.route.replace("BRTS ", "")}</p>
                <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{g.stop}</span></p>
              </div>
              <span className={cn("rounded-full px-3 py-1 text-xs font-medium", STATUS_TONE[g.status])}>{STATUS_LABEL[lang][g.status]}</span>
            </div>
            <p className="mt-3 text-base font-medium">{CATEGORY_LABEL[lang][g.category]}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{t.observed} {mins(now, g.latest)} {t.ago}</span>
              <span>{g.status === "expired" ? t.expiredAt : `${t.expires} ${Math.max(1, Math.round((g.latest + EXPIRY_MS - now) / 60000))} ${t.min}`}</span>
              {g.reports[0]?.direction && <span>{g.reports[0].direction === "towards_city" ? t.towards : t.away}</span>}
              <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{g.reports.length} {t.passengers}</span>
              {(g.still > 0 || g.not > 0) && <span>{g.still} {t.agree} · {g.not} {t.disagree}</span>}
            </div>
            {g.status !== "expired" && (
              voted[g.key] ? <p className="mt-3 rounded-2xl bg-sage-soft px-3 py-2 text-sm text-secondary-foreground">{t.thanksVote}</p> : (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {([["still", ThumbsUp, t.stillHappening], ["not", ThumbsDown, t.notExperiencing], ["unsure", HelpCircle, t.notSure]] as const).map(([v, Icon, l]) => (
                    <button key={v} onClick={() => { vote(g, v); setVoted((s) => ({ ...s, [g.key]: v })); }} className="flex flex-col items-center gap-1 rounded-2xl bg-muted px-1 py-2.5 text-[11px] leading-tight"><Icon className="h-4 w-4 text-primary" />{l}</button>
                  ))}
                </div>
              )
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

/* ---------- Mine ---------- */
function MineScreen({ lang, reports, now, remove }: { lang: Lang; reports: Report[]; now: number; remove: (id: string) => void }) {
  const t = T[lang];
  return (
    <div className="px-5 pt-6">
      <h2 className="font-display text-2xl font-bold">{t.mine}</h2>
      {reports.length === 0 && <div className="mt-4 rounded-3xl bg-muted p-6 text-center text-muted-foreground"><Megaphone className="mx-auto mb-2 h-8 w-8 text-peach" />{t.mineEmpty}</div>}
      <div className="mt-4 grid gap-3">
        {reports.map((r) => (
          <div key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-3xl border bg-card p-4">
            <div className="min-w-0">
              <p className="font-display text-lg font-bold">{t.route} {r.route} · <span className="font-medium">{r.stop}</span></p>
              <p className="text-sm">{CATEGORY_LABEL[lang][r.category]}</p>
              {r.note && <p className="mt-1 truncate text-xs italic text-muted-foreground">“{r.note}”</p>}
              <p className="mt-1 text-xs text-muted-foreground">{mins(now, r.createdAt)} {t.ago} · {r.votes.still} {t.agree} · {r.votes.not} {t.disagree}</p>
            </div>
            <button onClick={() => remove(r.id)} aria-label={t.delete} className="grid h-10 w-10 place-items-center rounded-full bg-muted text-destructive"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
