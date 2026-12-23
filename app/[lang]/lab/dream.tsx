import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { AudioLines, ChevronLeft, VolumeX, X } from "lucide-react";
import { begin, dex, effectiveness, moves, opening, partners, play, type Action, type Battle, type Beat, type Item, type Mon, type MoveId, type Species } from "./battle";
import { items, sentence, typeNames } from "./battle-copy";
import { battleSound } from "./battle-sound";
import { battleFx, fxTime } from "./battle-fx";
import { TypeBadge, Types } from "./dream-types";
import s from "./dream.module.css";

type Props = {
  he: boolean;
  live: boolean;
  mist: RefObject<HTMLDivElement | null>;
  tossing: boolean;
  reduced: boolean;
  master: boolean;
  onWake: () => void;
  onResult: (result: "won" | "caught") => void;
  music: HTMLAudioElement;
};
type Menu = "main" | "fight" | "bag" | "party" | { item: Item };

const bagOrder: Item[] = ["master", "ball", "potion", "heal", "revive"];
const label = (id: Species, he: boolean) => he ? dex[id].he : dex[id].name;
const band = (mon: Mon) => mon.hp / mon.max > .5 ? "good" : mon.hp / mon.max > .2 ? "warn" : "low";

// Roll the digits with the bar instead of jumping to the result.
function Count({ value, still }: { value: number; still: boolean }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (from.current === value) return;
    const start = from.current, began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = still ? 1 : Math.min(1, (now - began) / 600);
      const next = Math.round(start + (value - start) * t);
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, still]);
  return <>{shown}</>;
}

function Status({ mon, he }: { mon: Mon; he: boolean }) {
  if (!mon.status) return null;
  return <span className={s.ailment} data-status={mon.status}>{mon.status === "burn" ? he ? "כווייה" : "BRN" : he ? "רעל" : "PSN"}</span>;
}

function Health({ mon, he, foe, still, party }: { mon: Mon; he: boolean; foe?: boolean; still: boolean; party?: Mon[] }) {
  const name = label(mon.id, he);
  return <div className={s.health} data-enemy={foe} dir={he ? "rtl" : "ltr"}>
    <div><b>{name}{foe && <i title={he ? "נוצץ" : "Shiny"}>★</i>}</b><Status {...{ mon, he }} /><small dir="ltr">Lv.{dex[mon.id].level}</small></div>
    <div className={s.gauge} dir="ltr">
      <span>HP</span>
      <div role="meter" aria-label={he ? "החיים של " + name : name + " HP"} aria-valuemin={0} aria-valuemax={mon.max} aria-valuenow={mon.hp}>
        <i data-band={band(mon)} style={{ width: mon.hp / mon.max * 100 + "%" }} />
      </div>
    </div>
    {!foe && <footer dir="ltr">
      <span className={s.team} aria-hidden="true">{party?.map(m => <i key={m.id} data-out={!m.hp} />)}</span>
      <span><Count value={mon.hp} still={still} /> / {mon.max}</span>
    </footer>}
  </div>;
}

function Sprite({ id }: { id: string }) {
  return <span className={s.sprite} data-id={id} style={{ backgroundImage: "url(/lab/dream/" + id + ".webp)" }} />;
}

function Typed({ text, still }: { text: string; still: boolean }) {
  const [length, setLength] = useState(still ? text.length : 0);
  useEffect(() => {
    if (length >= text.length) return;
    const timer = setTimeout(() => setLength(length + 1), 17);
    return () => clearTimeout(timer);
  }, [length, text]);
  return <p aria-hidden="true">{text.slice(0, length)}<span className={s.unread}>{text.slice(length)}</span></p>;
}

function holdFor(beat: Beat, still: boolean) {
  const reading = beat.text ? 640 : 0;
  if (still) return beat.text ? 1100 : 0;
  if (beat.effect?.move) return fxTime[beat.effect.move];
  const scene = { attack: 470, hit: 640, status: 560, stat: 780, heal: 800, faint: 820, recall: 560, send: 1050, throw: 980, shake: 820, break: 900, caught: 1500 };
  return Math.max(reading + (beat.text ? 620 : 0), beat.effect ? scene[beat.effect.kind] : 0);
}

const turns = (count: number, he = false) => he ? count === 1 ? "תוך תור אחד" : `תוך ${count} תורות` : count === 1 ? "1 turn" : `${count} turns`;

export function Dream({ he, mist, live, tossing, reduced, master, onWake, onResult, music }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [battle, setBattle] = useState<Battle>();
  const [view, setView] = useState<Battle>();
  const [queue, setQueue] = useState<Beat[]>([]);
  const [serial, setSerial] = useState(0);
  const [entered, setEntered] = useState(false);
  // The wild Pokémon gets its entrance before anybody picks a partner.
  const [greeted, setGreeted] = useState(false);
  const board = useRef<HTMLCanvasElement>(null);
  const fx = useRef<ReturnType<typeof battleFx> | null>(null);
  const [menu, setMenu] = useState<Menu>("main");
  const [hint, setHint] = useState<MoveId>();
  const [audible, setAudible] = useState(!music.paused);
  const [sound] = useState(battleSound);
  const heard = useRef(audible);
  const beat = queue[0];
  const busy = !!beat;
  const ally = view?.party[view.active];
  const over = !busy && battle && battle.phase !== "choose" && battle.phase !== "replace" ? battle.phase : undefined;
  const effect = beat?.effect;

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const sync = () => { heard.current = !music.paused; setAudible(!music.paused); };
    music.addEventListener("play", sync);
    music.addEventListener("pause", sync);
    return () => {
      el.close();
      music.removeEventListener("play", sync);
      music.removeEventListener("pause", sync);
    };
  }, [music]);
  useEffect(() => () => sound.close(), [sound]);
  useEffect(() => {
    if (reduced) return;
    const show = fx.current = battleFx(board.current!);
    return () => { show.stop(); fx.current = null; };
  }, [reduced]);

  const meeting = !battle && !greeted && !tossing;
  useEffect(() => {
    if (!meeting) return;
    const roar = setTimeout(() => {
      fx.current?.shine();
      if (heard.current) sound.cry("rayquaza");
    }, reduced ? 0 : 1050);
    const timer = setTimeout(() => setGreeted(true), reduced ? 1600 : 3100);
    return () => { clearTimeout(roar); clearTimeout(timer); };
  }, [meeting, reduced, sound]);

  const advance = useCallback(() => {
    setSerial(value => value + 1);
    setQueue(value => value.slice(1));
  }, []);

  // One beat at a time: update the picture, voice it, move on.
  useEffect(() => {
    if (!beat) return;
    const timer = setTimeout(advance, holdFor(beat, reduced));
    return () => clearTimeout(timer);
  }, [beat, serial, reduced, advance]);
  useEffect(() => {
    if (!beat?.effect) return;
    const { effect: action, view: next } = beat;
    const tint = action.type ? typeNames[action.type][1] : action.kind === "send" ? dex[next.party[next.active].id].color : "#fff1b8";
    fx.current?.play(action, tint);
    if (!heard.current) return;
    const mon = action.side === "ally" ? next.party[next.active] : next.foe;
    if (action.kind === "attack" || action.kind === "status") sound.attack();
    if (action.kind === "hit") sound.hit(action.power ?? 1);
    if (action.kind === "stat") sound.stat(!!action.up);
    if (action.kind === "heal") sound.heal();
    if (action.kind === "faint") { sound.cry(mon.id, true); sound.faint(); }
    if (action.kind === "send") { sound.ball(); const timer = setTimeout(() => sound.cry(mon.id), 620); return () => clearTimeout(timer); }
    if (action.kind === "throw" || action.kind === "recall") sound.ball();
    if (action.kind === "shake") sound.shake();
    if (action.kind === "caught") sound.caught();
  }, [beat, serial, sound]);
  const weak = !!ally && ally.hp > 0 && band(ally) === "low" && !over;
  useEffect(() => {
    if (!weak || busy) return;
    const timer = setInterval(() => { if (heard.current) sound.low(); }, 900);
    return () => clearInterval(timer);
  }, [weak, busy, sound]);

  function run(next: Battle, beats: Beat[]) {
    setBattle(next);
    setMenu("main");
    setHint(undefined);
    setQueue(beats);
    setSerial(value => value + 1);
  }
  // Pictures follow the beat being read, the rules are already a turn ahead.
  const shownBeat = beat?.view;
  if (shownBeat && shownBeat !== view) setView(shownBeat);
  else if (!beat && battle && battle !== view) setView(battle);
  if (beat?.effect?.kind === "send" && !entered) setEntered(true);

  const phase = battle?.phase;
  const settled = busy ? undefined : phase;
  useEffect(() => {
    if (settled === "fled") onWake();
    if (settled === "won" || settled === "caught") onResult(settled);
  }, [settled, onWake, onResult]);

  function choose(index: number) {
    if (battle || tossing) return;
    const next = begin(index, master);
    setEntered(false);
    run(next, opening(next));
  }
  function act(action: Action) {
    if (!battle || busy) return;
    const result = play(battle, action);
    if (!result.beats.length) return heard.current && sound.denied();
    if (heard.current) sound.confirm();
    run(result.battle, result.beats);
  }
  function open(next: Menu) {
    if (heard.current) sound.blip();
    setMenu(next);
    setHint(undefined);
  }
  const forced = phase === "replace";
  const screen: Menu = forced ? "party" : menu;
  function back() {
    if (screen === "main" || forced || !battle || busy) return false;
    open(typeof screen === "object" ? "bag" : "main");
    return true;
  }
  function pickItem(item: Item) {
    if (!battle) return;
    if (item === "ball" || item === "master") act({ type: "item", item, index: 0 });
    else open({ item });
  }

  // A replaced menu can leave focus on the document body. Put it back on
  // the first choice so the arrows and number keys keep working.
  const screenKey = typeof screen === "string" ? screen : "item";
  useEffect(() => {
    const el = dialog.current;
    if (!el?.open || busy || tossing) return;
    const section = el.querySelector("section");
    if (section && !section.contains(document.activeElement)) {
      section.querySelector<HTMLButtonElement>("[data-pick]:enabled, button:enabled")?.focus({ preventScroll: true });
    }
  }, [screenKey, busy, meeting, tossing, over, battle]);

  function steer(event: React.KeyboardEvent) {
    if (tossing || event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (busy || meeting) {
      if (!event.repeat && (key === "Enter" || key === " " || key.toLowerCase() === "z") && !(event.target as Element).closest("header")) {
        event.preventDefault();
        if (meeting) setGreeted(true);
        else advance();
      }
      return;
    }
    const picks = [...dialog.current!.querySelectorAll<HTMLButtonElement>("section [data-pick]:enabled")];
    const all = [...dialog.current!.querySelectorAll<HTMLButtonElement>("section [data-pick]")];
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    if (direction && picks.length) {
      event.preventDefault();
      const current = document.activeElement?.closest("[data-pick]");
      if (!current) return picks[0].focus();
      const box = current.getBoundingClientRect();
      const centre = (r: DOMRect) => [r.x + r.width / 2, r.y + r.height / 2];
      const [x, y] = centre(box);
      const [dx, dy] = direction;
      const next = picks.map(button => {
        const [bx, by] = centre(button.getBoundingClientRect());
        const along = (bx - x) * dx + (by - y) * dy;
        return { button, along, cost: along + 3 * Math.abs((bx - x) * dy + (by - y) * dx) };
      }).filter(({ along }) => along > 4).sort((a, b) => a.cost - b.cost)[0];
      if (next) {
        next.button.focus();
        if (heard.current) sound.blip();
      }
      return;
    }
    if (event.repeat) return;
    if (/^[1-9]$/.test(key)) all[Number(key) - 1]?.click();
    else if (key === "Backspace" || key.toLowerCase() === "x") back();
    else if (key.toLowerCase() === "z") (document.activeElement as HTMLElement | null)?.closest<HTMLElement>("section button")?.click();
  }

  const line = beat?.text && sentence(beat.text, he);
  // Keep the last sentence up through silent beats such as the ball shaking.
  const [lastLine, setLastLine] = useState("");
  if (line && line !== lastLine) setLastLine(line);
  const spoken = meeting ? sentence({ key: "appeared", who: "rayquaza" }, he) : busy ? line ?? lastLine : "";
  const caught = battle?.phase === "caught";
  const holding = effect && ["throw", "shake", "caught"].includes(effect.kind) || caught && !busy;
  const song = "Pokémon Battle Tune";
  const move = hint && moves[hint];
  const slot = ally && hint ? dex[ally.id].moves.indexOf(hint) : -1;
  const roster = begin(0).party;
  const target = view?.foe;

  return <dialog className={s.dream} ref={dialog} aria-label={he ? "קרב בחלום" : "Dream battle"}
    data-toss={tossing} onKeyDown={steer}
    onCancel={event => { event.preventDefault(); if (!back()) onWake(); }}>
    <div ref={mist} className={s.mist} aria-hidden="true" data-live={live} />
    <div className={s.world} data-fx={effect?.kind} data-move={effect?.move} data-side={effect?.side} data-heavy={(effect?.power ?? 1) > 1}
      style={{ "--team": ally ? dex[ally.id].color : undefined, "--type": effect?.type ? typeNames[effect.type][1] : "#fff" } as CSSProperties}>
      <header className={s.top}>
        <button onClick={() => audible ? music.pause() : void music.play().catch(() => {})}
          aria-label={he ? "צלילי הקרב" : "Battle sound"} aria-pressed={audible}>
          {audible ? <AudioLines /> : <VolumeX />}<bdi>{song}</bdi>
        </button>
        <button onClick={onWake}>{he ? "להתעורר" : "Wake up"} <X /></button>
      </header>
      <div className={s.stage} dir="ltr" onClick={() => { if (meeting) setGreeted(true); else if (busy) advance(); }}>
        <div className={s.sky} />
        <div className={s.stars} />
        <div className={s.island} /><div className={s.island} data-far />
        <div className={s.alex} />
        <div className={s.foe} data-fighter="foe" data-meet={meeting && !reduced} data-out={!!view && !view.foe.hp && effect?.kind !== "hit"} data-held={!!holding}><Sprite id="rayquaza" /></div>
        {ally && entered && <div className={s.friend} data-fighter="ally" data-out={!ally.hp && effect?.kind !== "hit"} key={ally.id}><Sprite id={ally.id} /></div>}
        {holding && <div key={"ball" + serial} className={s.capture} data-kind={effect?.kind ?? "caught"} data-ball={view?.thrown} aria-hidden="true"><i /></div>}
        {view && target && !over && <>
          <Health mon={target} foe he={he} still={reduced} />
          {ally && entered && <Health key={ally.id} mon={ally} he={he} still={reduced} party={view.party} />}
        </>}
        <canvas ref={board} className={s.effects} aria-hidden="true" />
      </div>
      <section className={s.controls} data-screen={meeting ? "talk" : !battle ? "pick" : busy ? "talk" : over ? "over" : typeof screen === "string" ? screen : "party"}>
        <div className={s.live} aria-live="polite">{spoken}</div>
        {meeting ? <button className={s.box} data-talk onClick={() => setGreeted(true)} aria-label={he ? "הלאה" : "Next"}>
          <Typed key="meet" text={spoken} still={reduced} /><span className={s.more} aria-hidden="true">▼</span>
        </button> : !battle ? <>
          <h3>{he ? "במי תבחרו?" : "Which Pokémon do you choose?"}</h3>
          <div className={s.keys} data-picker>{partners.map((id, i) =>
            <button key={id} data-pick onClick={() => choose(i)} style={{ "--color": dex[id].color } as CSSProperties}>
              <Sprite id={id} />
              <span className={s.identity}><b>{label(id, he)}</b><Types he={he} id={id} /></span>
              <small>{he ? <>רמה {dex[id].level} · {roster[i].max} חיים</> : <>Lv.{dex[id].level} · {roster[i].max} HP</>}</small>
            </button>)}</div>
        </> : busy ? <button className={s.box} data-talk onClick={advance} aria-label={he ? "הלאה" : "Next"}>
          <Typed key={spoken} text={spoken} still={reduced} /><span className={s.more} aria-hidden="true">▼</span>
        </button> : over ? <div className={s.finish}>
          <div>
            <h3>{over === "caught" ? he ? "יש! נתפס!" : "Gotcha!" : over === "won" ? he ? "ניצחון!" : "Victory!" : he ? "הכול החשיך..." : "Blacked out..."}</h3>
            <p>{over === "caught" ? he ? `רייקוואזה נוצץ בפוקדקס ${turns(battle.turn, true)}` : `Shiny Rayquaza joined the Pokédex in ${turns(battle.turn)}`
              : over === "won" ? he ? `רייקוואזה הובס ${turns(battle.turn - 1, true)}. אפשר גם לתפוס אותו.` : `Rayquaza went down in ${turns(battle.turn - 1)}. You could also catch it.`
              : he ? "טיפ: מהלכי דרקון וסלע פוגעים בו פי שניים, וכווייה חותכת לו את ההתקפה." : "Tip: Dragon and Rock moves hit it for double, and a burn halves its Attack."}</p>
          </div>
          <button data-pick onClick={() => { setBattle(undefined); setView(undefined); setEntered(false); setGreeted(false); }}>{he ? "קרב נוסף" : "Rematch"}</button>
          <button data-pick onClick={onWake}>{he ? "להתעורר" : "Wake up"}</button>
        </div> : ally && target && <>
          {screen === "main" && <>
            <div className={s.box}><p>{he ? <>מה {label(ally.id, he)} יעשה?</> : <>What will {label(ally.id, he)} do?</>}</p></div>
            <div className={s.command}>
              <button data-pick data-go="fight" onClick={() => ally.recharge ? act({ type: "move", index: 0 }) : open("fight")}>{he ? "קרב" : "Fight"}</button>
              <button data-pick data-go="bag" onClick={() => open("bag")}>{he ? "תיק" : "Bag"}</button>
              <button data-pick data-go="party" onClick={() => open("party")}>{he ? "פוקימון" : "Pokémon"}</button>
              <button data-pick data-go="run" onClick={() => act({ type: "run" })}>{he ? "בריחה" : "Run"}</button>
            </div>
          </>}
          {screen === "fight" && <>
            <div className={s.moves}>{dex[ally.id].moves.map((id, i) => {
              const power = effectiveness(moves[id].type, target.id);
              return <button key={id} data-pick disabled={!ally.pp[i]} style={{ "--color": typeNames[moves[id].type][1] } as CSSProperties}
                onPointerEnter={() => setHint(id)} onFocus={() => setHint(id)} onClick={() => act({ type: "move", index: i })}>
                <b>{he ? moves[id].he : moves[id].name}</b>
                <TypeBadge type={moves[id].type} he={he} />
                <small><span dir="ltr">PP {ally.pp[i]}/{moves[id].pp}</span>{moves[id].power > 0 && power !== 1 &&
                  <em>{power === 0 ? he ? "ללא השפעה" : "No effect" : power > 1 ? he ? "סופר אפקטיבי" : "Super effective" : he ? "לא אפקטיבי" : "Not effective"}</em>}</small>
              </button>;
            })}</div>
            <aside className={s.detail}>
              {move && <dl>
                <div><dt>{he ? "עוצמה" : "Power"}</dt><dd>{move.power || "∞"}</dd></div>
                <div><dt>{he ? "דיוק" : "Accuracy"}</dt><dd>{move.accuracy || "∞"}</dd></div>
                <div><dt>PP</dt><dd dir="ltr">{ally.pp[slot]}/{move.pp}</dd></div>
              </dl>}
              <button onClick={back}><ChevronLeft />{he ? "חזרה" : "Back"}</button>
            </aside>
          </>}
          {screen === "bag" && <>
            <div className={s.moves}>{bagOrder.filter(item => item !== "master" || battle.bag.master > 0).map(item => <button key={item} data-pick disabled={!battle.bag[item]} style={{ "--color": "#d59a2b" } as CSSProperties} onClick={() => pickItem(item)}>
              <b>{he ? items[item].he : items[item].name}</b><strong dir="ltr">×{battle.bag[item]}</strong>
              <small>{he ? items[item].infoHe : items[item].info}</small>
            </button>)}</div>
            <aside className={s.detail}><button onClick={back}><ChevronLeft />{he ? "חזרה" : "Back"}</button></aside>
          </>}
          {(screen === "party" || typeof screen === "object") && <>
            <div className={s.roster}>{battle.party.map((mon, i) => {
              const item = typeof screen === "object" ? screen.item : undefined;
              const useful = item === "revive" ? !mon.hp : item === "heal" ? !!mon.status : item === "potion" ? mon.hp > 0 && mon.hp < mon.max : mon.hp > 0 && i !== battle.active;
              return <button key={mon.id} data-pick disabled={!useful} style={{ "--color": dex[mon.id].color } as CSSProperties}
                onClick={() => act(item ? { type: "item", item, index: i } : { type: "switch", index: i })}>
                <Sprite id={mon.id} />
                <span><b>{label(mon.id, he)}</b> <Status {...{ mon, he }} /></span>
                <span className={s.gauge} dir="ltr"><span><i data-band={band(mon)} style={{ width: mon.hp / mon.max * 100 + "%" }} /></span></span>
                <small>{mon.hp ? <bdi dir="ltr">{mon.hp} / {mon.max}</bdi> : he ? "התעלף" : "Fainted"}{i === battle.active && mon.hp > 0 && (he ? " · בקרב" : " · In battle")}</small>
              </button>;
            })}</div>
            <aside className={s.detail}>
              <p>{forced ? he ? "את מי שולחים עכשיו?" : "Who goes next?" : typeof screen === "object" ? he ? "על מי להשתמש?" : "Use it on whom?" : he ? "החלפה עולה תור." : "Switching costs a turn."}</p>
              {!forced && <button onClick={back}><ChevronLeft />{he ? "חזרה" : "Back"}</button>}
            </aside>
          </>}
        </>}
      </section>
    </div>
  </dialog>;
}
