import { useEffect, useRef, useState } from "react";
import { ArrowUp, GraduationCap, Headphones, Maximize2, Mic, PencilRuler, RotateCcw, Square, Users, X } from "lucide-react";
import styles from "./lab.module.css";
import s from "./goeddy.module.css";

export function offerings(he: boolean) {
  return [
    {
      icon: Users, name: he ? "משפחות" : "Families", url: "https://learn.goeddy.com/",
      action: he ? "ללמוד עם אדי" : "Learn with Eddy",
      text: he ? "ילדים מדברים עם אדי באנגלית דרך סיפורים, משחקים ושיחות מחיי היום־יום."
        : "Kids learn English by talking with Eddy through stories, games and everyday role-play.",
    },
    {
      icon: GraduationCap, name: he ? "אוניברסיטאות" : "Universities", url: "https://www.goeddy.com/org",
      action: he ? "למערכת הלמידה" : "Explore the LMS",
      text: he ? "מרצים משתמשים במערכת ניהול הלמידה לשיבוץ תרגול בעל פה ולמעקב אחר שטף הדיבור וההגייה."
        : "Instructors assign speaking practice in the LMS and review reports on fluency and pronunciation.",
    },
    {
      icon: PencilRuler, name: he ? "סטודיו" : "Studio", url: "https://www.goeddy.com/he/studio",
      action: he ? "ליצירת שיעור" : "Create a lesson",
      text: he ? "בסטודיו מתארים מה רוצים לתרגל ויוצרים שיעור אינטראקטיבי בהנחיית אדי."
        : "Describe a learning goal in Studio and build an interactive lesson for Eddy to teach.",
    },
  ];
}

type Recognition = {
  lang: string;
  start(): void;
  abort(): void;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: () => void;
  onend: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

function lessonLines(mode: number, topic: string, first = "") {
  const subject = first.replace(/^(i(?:(?: would|['’]d)? like| want)?(?: to)? study|i(?: would|['’]d)? like|i want|can i have|please give me)\s+/i, "").replace(/[.!?]+$/, "");
  return mode === 0
    ? ["Welcome to my café! What would you like?", /\b(tea|coffee|milk|chocolate)\b/i.test(subject)
      ? "Would you like that hot or iced?" : "Would you like a drink with that?", "For here or to go?", "Thank you! Your order will be ready soon."]
    : mode === 1
    ? ["Which subject would you like to study?", "What drew you to " + (subject || "that subject") + "?", "How would you use that after graduation?", "Now try combining those ideas into a short introduction."]
    : ["What do you know about " + topic + "?", "Can you give me a real example?", "How would you explain it to a friend?", "Try a new topic or build the full lesson in Studio."];
}

// A guided role-play. No GoEddy session, learner data or API key is
// needed here. The primary link takes visitors to the live platform.
function RolePlay({ he, mode }: { he: boolean; mode: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const mic = useRef<Recognition | null>(null);
  const voice = useRef<SpeechSynthesisUtterance | null>(null);
  const [listening, setListening] = useState(false);
  const readAloud = useRef(false);
  const [speaking, setSpeaking] = useState(false);
  const [hint, setHint] = useState("");
  const [answer, setAnswer] = useState("");
  const [topic, setTopic] = useState("");
  const [turns, setTurns] = useState<string[]>([]);
  const creating = mode === 2 && !topic;
  const lines = lessonLines(mode, topic, turns[0]);
  const prompt = lines[turns.length];
  const done = turns.length === lines.length - 1;
  const fallback = he ? "אפשר להקליד תשובה באנגלית." : "Type your reply in English instead.";
  function cancelAudio() {
    const active = mic.current;
    mic.current = null;
    active?.abort();
    const speakingLine = voice.current;
    voice.current = null;
    if (speakingLine) window.speechSynthesis?.cancel();
  }

  useEffect(() => cancelAudio, []);

  function stop() {
    cancelAudio();
    setListening(false);
    setSpeaking(false);
  }

  function hear(text: string) {
    stop();
    if (!("speechSynthesis" in window)) return setHint(he ? "אין תמיכה בהקראה בדפדפן הזה." : "Speech playback is unavailable here.");
    setHint("");
    readAloud.current = true;
    const line = new SpeechSynthesisUtterance(text);
    line.lang = "en-US";
    line.rate = .92;
    voice.current = line;
    const finish = () => {
      if (voice.current !== line) return;
      voice.current = null;
      setSpeaking(false);
    };
    line.onend = line.onerror = finish;
    setSpeaking(true);
    window.speechSynthesis.speak(line);
  }

  function reply(value: string, aloud: boolean) {
    const text = value.trim().slice(0, 60);
    if (!text || done) return;
    stop();
    setAnswer("");
    setHint("");
    if (creating) setTopic(text);
    else {
      setTurns(previous => [...previous, text]);
      if (aloud) hear(lessonLines(mode, topic, turns[0] ?? text)[turns.length + 1]);
    }
  }

  function listen() {
    stop();
    if (listening) return;
    const browser = window as SpeechWindow;
    const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Speech) return setHint(fallback);
    setHint("");
    try {
      const input = new Speech();
      input.lang = "en-US";
      input.onresult = event => {
        if (mic.current === input) reply(event.results[0][0].transcript, true);
      };
      input.onerror = () => { if (mic.current === input) { stop(); setHint(fallback); } };
      input.onend = () => {
        if (mic.current !== input) return;
        mic.current = null;
        setListening(false);
      };
      mic.current = input;
      input.start();
      setListening(true);
    } catch {
      stop();
      setHint(fallback);
    }
  }

  function stage(large: boolean) {
    const restart = he ? "התחלה מחדש" : "Restart";
    return (
      <div className={s.stage}>
        <div className={s.bar}>
          <strong>{he ? "הדגמה מודרכת" : "Guided preview"}</strong>
          <span dir="ltr">{creating ? "Studio" : [0,1,2].map(i => <i key={i} data-active={turns.length >= i} />)}</span>
          <button aria-label={restart} title={restart} onClick={() => {
            stop(); setTurns([]); setTopic(""); setAnswer(""); setHint("");
          }}><RotateCcw /></button>
          <button aria-haspopup={large ? undefined : "dialog"}
            aria-label={large ? he ? "סגירה" : "Close demo" : he ? "הגדלת הדגמה" : "Expand demo"}
            onClick={() => { stop(); if (large) dialog.current?.close(); else dialog.current?.showModal(); }}>
            {large ? <X /> : <Maximize2 />}
          </button>
        </div>
        <div className={s.lesson}>
          <div className={s.eddy} data-speaking={speaking} role="img" aria-label="Eddy" />
          <div className={s.chat}>
            {turns.length > 0 && <small dir="auto">{turns.at(-1)}</small>}
            <strong lang="en" dir="ltr" aria-live="polite">{creating ? "What should we practice today?" : prompt}</strong>
            {!creating && <button type="button" onClick={() => { if (speaking) { readAloud.current = false; stop(); } else hear(prompt); }}>
              {speaking ? <Square /> : <Headphones />}{speaking ? he ? "עצירה" : "Stop" : he ? "הקשבה לאדי" : "Hear Eddy"}
            </button>}
          </div>
        </div>
        {done ? <button className={s.replay} onClick={() => { stop(); setTurns([]); setTopic(""); }}>{restart}</button> :
          <form onSubmit={event => { event.preventDefault(); reply(answer, readAloud.current); }}>
            <input dir="ltr" lang="en" maxLength={60} aria-label={creating ? "Lesson topic" : "Your reply"}
              placeholder={creating ? "Try space travel…" : listening ? "Listening…" : "Reply in English…"}
              value={answer} onChange={event => setAnswer(event.target.value)} />
            {!creating && <button type="button" aria-label={he ? "דיבור עם אדי" : "Speak to Eddy"} aria-pressed={listening} onClick={listen}>
              {listening ? <Square /> : <Mic />}
            </button>}
            <button disabled={!answer.trim()} aria-label={he ? "שליחה" : "Send"}><ArrowUp /></button>
          </form>}
        <small role="status">{hint || (!done && !creating && (he ? "הדפדפן עשוי לשלוח קול לשירות זיהוי דיבור." :
          "Your browser may send mic audio to its speech service."))}</small>
      </div>
    );
  }
  return <>
    {stage(false)}
    <dialog className={`${styles.reader} ${s.dialog}`} ref={dialog} onClose={stop} aria-label="GoEddy">
      {stage(true)}
    </dialog>
  </>;
}

export function GoEddy({ he, mode, change }: { he: boolean; mode: number; change: (mode: number) => void }) {
  const choices = offerings(he);
  return <div className={s.preview}>
    <div className={s.choices} role="group" aria-label={he ? "מסלולים" : "Platform"}>
      {choices.map(({ name, icon: Icon }, i) =>
        <button key={name} aria-pressed={i === mode} onClick={() => change(i)}><Icon />{name}</button>
      )}
    </div>
    <div className={s.description}>{choices[mode].text}</div>
    <RolePlay he={he} mode={mode} key={mode} />
  </div>;
}
