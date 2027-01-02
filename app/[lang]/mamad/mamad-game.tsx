"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { useWardrobe } from "../lab/use-wardrobe";
import { href } from "../lab/paths";
import { secretAlbum, stickers, useStickers } from "../lab/stickers";
import { defaultOutfit } from "@/components/alex-outfits";
import { createShelter, ROUND, STAY, type Phase, type Result, type Shelter } from "./engine/game";
import { asks } from "./engine/script";
import s from "./mamad.module.css";

const copy = {
  en: {
    title: ["Red", "Alert"], when: "2:30 AM. Sirens.", pitch: "Ten minutes in the safe room, and a charged laptop. Write as many lines of code as you can before the all-clear.",
    rules: [["⌨️", "Mash any keys, fast. Every press writes code."], ["📱", "When the phone interrupts, press Enter to answer and carry on."], ["💥", "A boom freezes you for a moment. Keep going."]],
    rulesTouch: [["👆", "Tap anywhere, fast. Every tap writes code."], ["📱", "When the phone interrupts, tap the message to answer and carry on."], ["💥", "A boom freezes you for a moment. Keep going."]],
    goals: ["half a feature", "a feature in production", "unstoppable"], next: "Next goal", of: "lines", top: "Top rank reached. Keep going for the record.",
    phone: "Answer the phone to keep typing", wait: "Boom! One second…",
    start: "Run to the safe room",
    note: "Written in a safe room, on a night like this. Stay safe.",
    siren: "Red alert. Ninety seconds to reach the safe room.", left: "until the all-clear", lines: "Lines", commits: "Commits", booms: "Booms sat through", best: "Best night", flow: "Flow",
    hint: "Mash the keyboard", hintTouch: "Tap, tap, tap", enter: "Enter", file: "mamad.ts",
    boom: ["Interception. Keep going.", "That one was close. Ctrl+S.", "Boom. The build is still green.", "The walls shook. The tests did not.", "Another one. Where was I?"],
    clear: "The event is over. You may leave the safe room.", push: "One second, just pushing.",
    ranks: ["You came out with a README", "You came out with half a feature", "You came out with a feature in production", "No siren can stop you"], record: "New best night",
    again: "Another siren", exit: "Exit to Lab", exitArcade: "Exit to Arcade", sticker: "New sticker", restart: "Restart", mute: "Mute", unmute: "Unmute",
    fail: "This game needs WebGL 2, and it could not start here.",
  },
  he: {
    title: ["צבע", "אדום"], when: "02:30 בלילה. אזעקה.", pitch: "עשר דקות בממ״ד, ולפטופ טעון. כתבו כמה שיותר שורות קוד עד שמותר לצאת.",
    rules: [["⌨️", "מקלידים מהר על כל המקשים. כל הקשה כותבת קוד."], ["📱", "כשהטלפון מפריע, לוחצים Enter כדי לענות ולהמשיך."], ["💥", "בום עוצר אתכם לרגע. ממשיכים."]],
    rulesTouch: [["👆", "מקישים מהר בכל מקום על המסך. כל הקשה כותבת קוד."], ["📱", "כשהטלפון מפריע, מקישים על ההודעה כדי לענות ולהמשיך."], ["💥", "בום עוצר אתכם לרגע. ממשיכים."]],
    goals: ["חצי פיצ׳ר", "פיצ׳ר בפרודקשן", "בלתי ניתן לעצירה"], next: "היעד הבא", of: "שורות", top: "הגעתם לדירוג העליון. ממשיכים לשיא.",
    phone: "עונים לטלפון כדי להמשיך להקליד", wait: "בום! שנייה…",
    start: "לרוץ לממ״ד",
    note: "נכתב בממ״ד, בלילה כזה בדיוק. שמרו על עצמכם.",
    siren: "צבע אדום. תשעים שניות להיכנס למרחב המוגן.", left: "עד שמותר לצאת", lines: "שורות", commits: "קומיטים", booms: "בומים שעברו עליך", best: "הלילה הכי טוב", flow: "קצב",
    hint: "להקליד על כל המקשים", hintTouch: "להקיש, להקיש, להקיש", enter: "Enter", file: "mamad.ts",
    boom: ["יירוט. ממשיכים.", "זה היה קרוב. Ctrl+S.", "בום. הבילד עדיין ירוק.", "הקירות רעדו. הטסטים לא.", "עוד אחד. איפה הייתי?"],
    clear: "האירוע הסתיים. אפשר לצאת מהמרחב המוגן.", push: "שנייה, רק push.",
    ranks: ["יצאת מהממ״ד עם README", "יצאת עם חצי פיצ׳ר", "יצאת עם פיצ׳ר בפרודקשן", "שום אזעקה לא עוצרת אותך"], record: "שיא חדש",
    again: "עוד אזעקה", exit: "חזרה למעבדה", exitArcade: "חזרה לארקייד", sticker: "מדבקה חדשה", restart: "מהתחלה", mute: "השתקה", unmute: "הפעלת צליל",
    fail: "המשחק צריך WebGL 2 ולא הצליח לעלות כאן.",
  },
};
const bestKey = "mamad-best-lines", muteKey = "mamad-muted", marks = [25, 55, 90];
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Session only. */ } };
const clock = (seconds: number) => Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
// What the terminal says when the night's work goes out.
const push = ({ lines, commits }: Result) => lines ? ["$ git push origin main", `Writing objects: 100% (${lines} lines, ${commits} commits), done.`, "To origin", "   02:30..all-clear  shelter -> main"] : ["$ git push origin main", "Everything up-to-date", "", ""];
type Toast = { id: number; kind: "boom" | "commit"; text: string };

declare global { interface Window { __mamad?: Shelter } }

export default function MamadGame({ he, part, setPart }: { he: boolean; part: number; setPart: (part: number) => void }) {
  const t = he ? copy.he : copy.en, side = he ? 1 : 0;
  const host = useRef<HTMLDivElement>(null), game = useRef<Shelter>(null), first = useRef<HTMLButtonElement>(null), reply = useRef<HTMLButtonElement>(null);
  const timer = useRef<HTMLElement>(null), gauge = useRef<HTMLElement>(null), root = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("ready"), [result, setResult] = useState<Result>(), [failed, setFailed] = useState(false);
  const [page, setPage] = useState<{ above: readonly string[]; line: string; lines: number }>({ above: [], line: "", lines: 0 });
  const [ask, setAsk] = useState<number | null>(null), [toasts, setToasts] = useState<Toast[]>([]);
  // Whoever came from the arcade goes back to it.
  const [arcade] = useState(() => new URLSearchParams(location.search).get("from") === "arcade");
  const home = href(he, arcade ? "arcade" : ""), exit = arcade ? t.exitArcade : t.exit;
  const { found, fresh, award } = useStickers();
  const [muted, setMuted] = useState(() => read(muteKey) === "1");
  const { wardrobe } = useWardrobe(true), outfit = wardrobe?.custom ?? wardrobe?.daily, dressed = useRef(outfit), clothed = !!outfit;
  const words = useRef(t); useEffect(() => { dressed.current = outfit; words.current = t; });

  useEffect(() => {
    // The wardrobe arrives one render late. He does not leave without it.
    if (!clothed) return;
    const stop = new AbortController(), timers = new Set<number>();
    let made: Shelter | undefined, shown = "", count = 0;
    const toast = (kind: Toast["kind"], text: string) => {
      const id = ++count; setToasts(list => [...list.slice(-2), { id, kind, text }]);
      const timer = window.setTimeout(() => { timers.delete(timer); setToasts(list => list.filter(one => one.id !== id)); }, 2600); timers.add(timer);
    };
    const begin = window.setTimeout(() => {
      createShelter(host.current!, {
        progress: value => { if (!stop.signal.aborted) setPart(value); },
        phase: setPhase, ask: setAsk,
        hud: (left, flow, stuck) => {
          const next = clock(left / ROUND * STAY);
          if (timer.current && next !== shown) timer.current.textContent = shown = next;
          gauge.current?.style.setProperty("transform", `scaleX(${flow.toFixed(3)})`);
          if (root.current) root.current.dataset.stuck = String(stuck);
        },
        code: (above, line, lines) => setPage({ above: above.slice(-6), line, lines }),
        boom: (n, near) => { toast("boom", words.current.boom[(n - 1) % words.current.boom.length]); root.current?.animate([{ opacity: near ? .5 : .24 }, { opacity: 0 }], { duration: 520, pseudoElement: "::before" }); },
        commit: (_, message) => toast("commit", "git commit -m \"" + message + "\""),
        done: end => { if (stop.signal.aborted) return; setResult(end); if (end) { write(bestKey, String(end.best)); award("mamad"); } },
      }, { still: matchMedia("(prefers-reduced-motion: reduce)").matches, muted: read(muteKey) === "1", outfit: dressed.current ?? defaultOutfit, best: Number(read(bestKey)) || 0, he }, stop.signal).then(ready => {
        made = game.current = ready;
        if (process.env.NODE_ENV !== "production") window.__mamad = ready;
      }, error => { if (!stop.signal.aborted) { console.error(error); setFailed(true); } });
    }, 0);
    const key = (event: KeyboardEvent) => {
      const live = game.current;
      if (!live || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      const button = (event.target as HTMLElement).closest?.("a, button");
      if (live.phase !== "play") return;
      if (event.key === "Enter") { event.preventDefault(); live.answer(); return; }
      if (event.key.length !== 1 && event.key !== "Backspace") return;
      // A focused button still answers to Space.
      if (button && event.key === " ") return;
      event.preventDefault(); live.press();
    };
    const hide = () => game.current?.pause(document.hidden);
    window.addEventListener("keydown", key); document.addEventListener("visibilitychange", hide);
    return () => {
      stop.abort(); window.clearTimeout(begin); timers.forEach(timer => window.clearTimeout(timer)); made?.dispose(); game.current = null; delete window.__mamad;
      window.removeEventListener("keydown", key); document.removeEventListener("visibilitychange", hide);
    };
  }, [award, clothed, he, setPart]);
  const ready = part >= 1, over = !!result;
  useEffect(() => { if (ready) first.current?.focus({ preventScroll: true }); }, [ready, over]);

  const mute = useCallback(() => setMuted(value => { write(muteKey, value ? "0" : "1"); game.current?.wake(); game.current?.mute(!value); return !value; }), []);
  const leave = () => (document.activeElement as HTMLElement | null)?.blur();
  const start = () => { leave(); setToasts([]); game.current?.start(); };
  const tap = (event: PointerEvent) => { if (event.pointerType !== "mouse" || event.button === 0) game.current?.press(); };

  const goal = marks.filter(mark => page.lines >= mark).length;
  const rank = result ? t.ranks[marks.filter(mark => result.lines >= mark).length] : "";
  return <div ref={root} className={s.root} data-ready={ready} data-phase={phase} onPointerDown={event => { if (!(event.target as HTMLElement).closest("a, button")) tap(event); }}>
    <div ref={host} className={s.stage} />
    {ready && phase === "ready" && !failed && <section className={s.intro}>
      <p className={s.when}>{t.when}</p>
      <h2><b>{t.title[0]}</b> <b>{t.title[1]}</b></h2>
      <p>{t.pitch}</p>
      {[t.rules, t.rulesTouch].map((rules, which) => <ol key={which} className={s.rules} data-touch={which === 1}>{rules.map(([icon, text]) => <li key={icon}><i aria-hidden="true">{icon}</i>{text}</li>)}</ol>)}
      <button ref={first} onClick={start}>{t.start}</button>
      <p className={s.note}>{t.note}</p>
    </section>}
    {phase === "siren" && <p className={s.alert} role="status">{t.siren}</p>}
    {(phase === "play" || phase === "clear") && <>
      <p className={s.time} data-over={phase === "clear"}><b ref={timer} dir="ltr">{clock(STAY)}</b><small>{phase === "clear" ? t.clear : t.left}</small>
        {phase === "play" && <span className={s.goal}>{goal < marks.length
          ? <>{t.next}: <b dir="ltr">{page.lines}/{marks[goal]}</b> {t.of} · {t.goals[goal]}<i><i style={{ transform: `scaleX(${Math.min(1, (page.lines - (marks[goal - 1] ?? 0)) / (marks[goal] - (marks[goal - 1] ?? 0)))})` }} /></i></>
          : t.top}</span>}</p>
      <div className={s.editor} dir="ltr" aria-hidden="true">
        <header><i /><i /><i /><span>{t.file}</span><em>{page.lines} {t.lines.toLowerCase()}</em></header>
        {phase === "clear" && result
          ? <pre className={s.push}>{push(result).map((line, i) => <span key={i} data-note={i > 0 && i < 3} style={{ animationDelay: .2 + i * .4 + "s" }}>{line}{"\n"}</span>)}</pre>
          : <pre>{page.above.map((line, i) => <span key={page.lines + "/" + i} data-note={line.trimStart().startsWith("//")}>{line || " "}{"\n"}</span>)}<span className={s.caret}>{page.line}<i />{!page.line && !page.lines && <small><span>{t.hint}</span><span>{t.hintTouch}</span></small>}</span></pre>}
        <div className={s.flow}><i ref={gauge} /></div>
        {phase === "play" && <strong className={s.stuck} dir={he ? "rtl" : "ltr"}>{ask !== null ? t.phone : t.wait}</strong>}
      </div>
    </>}
    {phase === "play" && ask !== null && <section className={s.ask} role="alertdialog" aria-labelledby="mamad-ask">
      <i aria-hidden="true">{asks[ask].icon}</i>
      <p id="mamad-ask"><b>{asks[ask].from[side]}</b><bdi>{asks[ask].text[side]}</bdi></p>
      <button ref={reply} onClick={() => game.current?.answer()}>{asks[ask].reply[side]} <kbd>{t.enter}</kbd></button>
    </section>}
    <div className={s.toasts} aria-hidden="true">{toasts.map(one => <p key={one.id} data-kind={one.kind} dir={one.kind === "commit" ? "ltr" : undefined}>{one.text}</p>)}</div>
    <nav className={s.pills}>
      <button onClick={() => { mute(); leave(); }} aria-pressed={muted}>{muted ? t.unmute : t.mute}</button>
      {phase === "play" && <button onClick={start}>{t.restart}</button>}
      <Link href={home} prefetch={false}>{exit}</Link>
    </nav>
    {result && <section className={s.card} aria-live="polite">
      <p className={s.when}>{result.record ? t.record : t.push}</p>
      <h2>{rank}</h2>
      <dl>
        <div><dt>{t.lines}</dt><dd>{result.lines}</dd></div>
        <div><dt>{t.commits}</dt><dd>{result.commits}</dd></div>
        <div><dt>{t.booms}</dt><dd>{result.booms}</dd></div>
        <div><dt>{t.best}</dt><dd>{result.best}</dd></div>
      </dl>
      <p><button ref={first} onClick={start}>{t.again}</button><Link href={home} prefetch={false}>{exit}</Link></p>
    </section>}
    <div role="status">{fresh && <p key={fresh} className={s.sticker}>
      <i aria-hidden="true">{stickers[fresh].icon}</i>
      <span><small>{t.sticker} · <bdi dir="ltr">{secretAlbum.filter(id => found.includes(id)).length}/{secretAlbum.length}</bdi></small><b>{he ? stickers[fresh].he : stickers[fresh].name}</b></span>
    </p>}</div>
    {failed && <section className={s.card} role="alert"><h2>{t.title.join(" ")}</h2><p>{t.fail}</p><p><Link href={home}>{exit}</Link></p></section>}
  </div>;
}
