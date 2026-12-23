import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { AudioLines, Bolt, Flame, Moon, Shield, Swords, VolumeX, X, Zap } from "lucide-react";
import { bossHP, incoming, partners, resolve, start, type Match, type Move } from "./battle";
import { Types } from "./dream-types";
import s from "./dream.module.css";

type Props = {
  he: boolean;
  live: boolean;
  mist: RefObject<HTMLDivElement | null>;
  tossing: boolean;
  reduced: boolean;
  onWake: () => void;
  music: HTMLAudioElement;
};

function Health({ partner, hp, he }: {partner?: Match["partner"]; hp: number; he: boolean}) {
  const name = partner?.name ?? "Rayquaza";
  const max = partner?.hp ?? bossHP;
  return <div className={s.health} data-enemy={!partner} dir="ltr">
    <div><b>{name}</b><Types he={he} id={partner?.id ?? "rayquaza"}/><small>{hp}/{max}</small></div>
    <meter aria-label={he ? "נקודות החיים של " + name : name + " HP"} max={max} value={hp} />
    <div className={s.track}><i style={{ width: hp / max * 100 + "%" }} /></div>
  </div>;
}

function Sprite({ id }: { id: string }) {
  return <span className={s.sprite} data-id={id} style={{backgroundImage: "url(/lab/dream/" + id + ".webp)"}} />;
}

export function Dream({ he, mist, live, tossing, reduced, onWake, music }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [match, setMatch] = useState<Match>();
  const [move, setMove] = useState<Move>();
  const [impact, setImpact] = useState<"boss" | "player">();
  const [audible, setAudible] = useState(!music.paused);
  const [sending, setSending] = useState<Match["partner"]>();
  const trainer = match?.partner ?? sending;
  function choose(partner: Match["partner"]) {
    if (sending || match || tossing) return;
    if (reduced) setMatch(start(partner));
    else setSending(partner);
  }
  useEffect(() => {
    if (!sending) return;
    const timer = setTimeout(() => {
      setMatch(start(sending));
      setSending(undefined);
    }, reduced ? 0 : 1390);
    return () => clearTimeout(timer);
  }, [sending, reduced]);
  const attack = match && incoming(match);
  const next = match && move && resolve(match, move);
  const won = match?.boss === 0;
  const over = won || match?.hp === 0;

  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const sync = () => setAudible(!music.paused);
    music.addEventListener("play", sync);
    music.addEventListener("pause", sync);
    return () => {
      el.close();
      music.removeEventListener("play", sync);
      music.removeEventListener("pause", sync);
    };
  }, [music]);

  // A disabled or replaced button can leave focus on the document body.
  // Keep number-key shortcuts available after picking a partner or taking a turn.
  useEffect(() => {
    const el = dialog.current;
    if (el?.open && !el.contains(document.activeElement)) {
      el.querySelector<HTMLButtonElement>("section button:enabled")?.focus({ preventScroll: true });
    }
  }, [match]);

  useEffect(() => {
    if (!move || !match) return;
    const result = resolve(match, move);
    const delay = reduced ? 0 : 1;
    const timers = [
      setTimeout(() => setImpact("boss"), 365 * delay),
      setTimeout(() => { if (result.boss) setImpact("player"); }, 950 * delay),
      setTimeout(() => {
        setMatch(result);
        setImpact(undefined);
        setMove(undefined);
      }, (result.boss ? 1400 : 800) * delay),
    ];
    return () => timers.forEach(clearTimeout);
  }, [move, match, reduced]);

  function act(choice: Move) {
    if (match && !move && resolve(match, choice) !== match) setMove(choice);
  }
  const turn = match?.turn ?? 1;
  const options = he ? trainer?.he : trainer?.moves;
  const main = match && !over;
  const showBossHit = impact && next && match;
  const showHit = impact === "player" && next && match;
  const song = "Pokémon Battle Tune";
  return <dialog className={s.dream} ref={dialog} aria-label={he ? "קרב בחלום" : "Dream battle"}
    data-toss={tossing} onCancel={e => { e.preventDefault(); onWake(); }}
    onKeyDown={e => {
      if (tossing || sending || over || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const i = Number(e.key) - 1;
      if (!partners[i]) return;
      if (match) act((["strike", "guard", "burst"] as const)[i]);
      else choose(partners[i]);
    }}>
    <div ref={mist} className={s.mist} aria-hidden="true" data-live={live}/>
    <div className={s.world} data-sending={!!sending} data-move={move} data-impact={impact} data-result={over ? won ? "win" : "loss" : undefined}
      style={{ "--team": trainer?.color } as CSSProperties}>
      <header className={s.top}>
        <button onClick={() => audible ? music.pause() : void music.play().catch(() => {})}
          aria-label={he ? "מוזיקת קרב" : "Battle music"} aria-pressed={audible}>
          {audible ? <AudioLines/> : <VolumeX/>}<bdi>{song}</bdi>
        </button>
        <button onClick={onWake}>{he ? "להתעורר" : "Wake up"} <X/></button>
      </header>
      <div className={s.stage} dir="ltr">
        <div className={s.sky}/>
        <div className={s.stars}/>
        <div className={s.island}/><div className={s.island} data-far/>
        <div className={s.alex}/>
        <div className={s.foe}><Sprite id="rayquaza"/></div>
        {sending && <div className={s.cast} aria-hidden="true">
          <div className={s.thrownBall}/>
          <div className={s.flash}/>
        </div>}
        {trainer && <div className={s.friend}><Sprite id={trainer.id}/></div>}
        {main && <>
          <Health he={he} partner={match.partner} hp={showHit ? next.hp : match.hp}/>
          <Health he={he} hp={showBossHit ? next.boss : match.boss}/>
          {move && <div className={s.effects} aria-hidden="true">
            <div className={s.bolt}/>
            {next?.boss !== 0 && <div className={s.bolt} data-return/>}
            {move === "guard" && <div className={s.shield}><Shield/></div>}
            {showBossHit && <b className={s.damage}>−{match.boss-next.boss}</b>}
            {showHit && <b className={s.damage} data-ally>{move === "guard" ? he ? "נחסם!" : "BLOCK!" : "−"+(match.hp-next.hp)}</b>}
          </div>}
        </>}
        {!match && <div className={s.intro} dir={he ? "rtl" : "ltr"}>
          <h2>{sending
            ? he ? <>קדימה, <bdi>{sending.name}</bdi>!</> : <>Go, <em>{sending.name}</em>!</>
            : he ? <>רייקוואזה פראי הופיע!</> : <>A wild <em>Rayquaza</em> appeared!</>}</h2>
        </div>}
      </div>
      <section className={s.controls} aria-live="polite">
        {!match ? <>
          <h3>{sending ? he ? "יוצאים לקרב!" : "Into battle!" : he ? "בחרו את הפוקימון שלכם" : "Choose your Pokémon"}</h3>
          <div className={s.keys} data-picker>{partners.map(p =>
            <button key={p.id} disabled={!!sending} data-picked={sending === p}
              onClick={() => choose(p)} style={{"--color":p.color} as CSSProperties}>
              <Sprite id={p.id}/>
              <span className={s.identity}><bdi>{p.name}</bdi><Types he={he} id={p.id}/></span>
              <small>{he ? `${p.hp} חיים · ${p.power} התקפה` : `${p.hp} HP · ${p.power} ATK`}</small>
            </button>)}</div>
        </> : !over && attack && trainer && options ? <>
          <div className={s.status}>
            <strong>{he ? "תור" : "Turn"} {turn}</strong>
            <span>{he ? "מתקפה בדרך" : "Incoming"} <b>{he ? attack.he : attack.name} · {attack.damage}</b></span>
            <span className={s.charge} aria-label={(he ? "טעינה " : "Charge ")+match.charge+"/3"}>
              <Zap/>{[1,2,3].map(n=><i key={n} data-full={n<=match.charge}/>)}
            </span>
          </div>
          <div className={s.keys}>
            <button onClick={() => act("strike")} disabled={!!move}>
              <Swords/><bdi>{options[0]}</bdi><small>{trainer.power} {he ? "נזק" : "damage"}</small>
            </button>
            <button onClick={() => act("guard")} disabled={!!move || match.guarded}>
              <Shield/><bdi>{he ? "הגנה" : "Guard"}</bdi><small>{match.guarded ? he ? "בטעינה" : "Recharging" : he ? "חסימה + 8 נזק" : "Block + 8 damage"}</small>
            </button>
            <button onClick={() => act("burst")} disabled={!!move || match.charge<3}>
              {trainer.id==="umbreon" ? <Moon/> : trainer.id==="charizard" ? <Flame/> : <Bolt/>}
              <bdi>{options[1]}</bdi><small>{match.charge===3 ? trainer.burst+(he ? " נזק" : " damage") : he ? "טעינה "+match.charge+"/3" : "Charge "+match.charge+"/3"}</small>
            </button>
          </div>
        </> : <div className={s.finish}>
          <Types he={he} id={won ? match.partner.id : "rayquaza"}/>
          <div><h3>{won ? he ? "ניצחון!" : "Victory!" : he ? "רייקוואזה ניצח" : "Rayquaza wins"}</h3>
          <p>{won ? (he ? "ניצחתם תוך " + (turn-1) + " תורות" : match.partner.name + " won in " + (turn-1) + " turns")
            : he ? "שמרו את ההגנה למתקפות החזקות." : "Save Guard for the biggest hits."}</p></div>
          <button onClick={() => setMatch(undefined)}>{he ? "קרב נוסף" : "Rematch"}</button>
        </div>}
      </section>
    </div>
  </dialog>;
}
