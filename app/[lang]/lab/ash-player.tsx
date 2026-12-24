import { AudioLines, Pause, Play, RotateCw, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSound } from "./studio";
import songs from "./ash-tracks.json";
import s from "./music-radio.module.css";

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

function play(audio: HTMLAudioElement) {
  // A browser can require a second, explicit play gesture. A quick skip can
  // also interrupt a pending play. Let the audio events drive the controls.
  void audio.play().catch(error => {
    if (error.name !== "AbortError" && error.name !== "NotAllowedError" && !audio.error) {
      console.warn("Radio playback failed", error);
    }
  });
}

export function AshPlayer({ he, open, onPlayback }: { he: boolean; open: boolean; onPlayback: (playing: boolean) => void }) {
  const { studio: { cue } } = useSound();
  const audio = useRef<HTMLAudioElement>(null);
  const queue = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const song = songs[index];
  const path = "/lab/ash/" + song.id;
  const cover = path + ".jpg";

  function skip(amount: number) {
    setIndex(i => (i + amount + songs.length) % songs.length);
  }

  function toggle() {
    const player = audio.current!;
    if (!player.paused && !player.error) { cue("keyUp"); return player.pause(); }
    cue("switch");
    if (player.error) player.load();
    play(player);
  }

  // Only mount after the listener selects this station. Reuse one element
  // for all songs, including when the next song starts with the panel hidden.
  useLayoutEffect(() => {
    const player = audio.current!;
    player.src = path + ".mp3";
    play(player);
    return () => {
      player.pause();
      player.removeAttribute("src");
      player.load();
    };
  }, [path]);

  useEffect(() => {
    if (!navigator.mediaSession || typeof MediaMetadata === "undefined") return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title: song.title, artist: "Ash Catchup",
      artwork: [{ src: cover, sizes: "320x320", type: "image/jpeg" }],
    });
    session.setActionHandler("nexttrack", () => skip(1));
    session.setActionHandler("previoustrack", () => skip(-1));
    return () => {
      session.metadata = null;
      session.setActionHandler("nexttrack", null);
      session.setActionHandler("previoustrack", null);
    };
  }, [cover, song]);

  useLayoutEffect(() => {
    const list = queue.current!;
    const row = list.children[index] as HTMLElement;
    if (!open || list.contains(document.activeElement)) return;
    if (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = row.offsetTop - row.offsetHeight;
    }
  }, [index, open]);

  return <>
    <audio ref={audio} preload="none" onEnded={() => { onPlayback(false); skip(1); }}
      onPlay={() => { setPlaying(true); onPlayback(true); }} onPause={() => { setPlaying(false); onPlayback(false); }}
      onTimeUpdate={e => setElapsed(Math.floor(e.currentTarget.currentTime))}
      onLoadStart={() => { setFailed(false); setElapsed(0); }}
      onError={() => { onPlayback(false); setPlaying(false); setFailed(true); }}
      onVolumeChange={e => { setVolume(e.currentTarget.volume); setMuted(e.currentTarget.muted); }} />
    <div className={s.deck}>
      <div className={s.now} aria-live="polite" aria-atomic="true">
        <Image src={cover} width={320} height={320} unoptimized alt="" />
        <div>
          <span dir="ltr">ASH FM · {String(index + 1).padStart(2, "0")} / {songs.length}</span>
          <strong dir="auto">{song.title}</strong>
          <small dir="ltr">{song.genre}</small>
        </div>
      </div>
      {failed && <p role="alert">{he ? "השיר לא נטען. נסו שוב או עברו לשיר הבא." : "Couldn’t load this song. Retry or skip to the next one."}</p>}
      <div className={s.seek} dir="ltr">
        {clock(elapsed)}
        <input type="range" aria-label={he ? "מיקום בשיר" : "Seek"} min={0} max={song.duration}
          value={elapsed} aria-valuetext={clock(elapsed)} disabled={failed}
          onChange={e => { audio.current!.currentTime = e.target.valueAsNumber; setElapsed(e.target.valueAsNumber); }} />
        {clock(song.duration)}
      </div>
      <div className={s.transport} dir="ltr">
        <button aria-label={he ? "השיר הקודם" : "Previous song"} onClick={() => { cue("ratchet"); skip(-1); }}><SkipBack fill="currentColor" /></button>
        <button className={s.play} onClick={toggle}
          aria-label={failed ? he ? "ניסיון נוסף" : "Retry" : playing ? he ? "השהיה" : "Pause" : he ? "הפעלה" : "Play"}>
          {failed ? <RotateCw /> : playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
        </button>
        <button aria-label={he ? "השיר הבא" : "Next song"} onClick={() => { cue("tick"); skip(1); }}><SkipForward fill="currentColor" /></button>
        <button className={s.mute} aria-label={he ? "השתקה" : "Mute"} aria-pressed={muted || volume === 0}
          onClick={() => {
            const player = audio.current!;
            if (!volume) { player.volume = 1; player.muted = false; }
            else player.muted = !player.muted;
          }}>
          {muted || !volume ? <VolumeX /> : <Volume2 />}
        </button>
        <input type="range" min={0} max={1} step={0.01} aria-label={he ? "עוצמת שמע" : "Volume"}
          value={muted ? 0 : volume} onChange={e => {
            audio.current!.muted = false;
            audio.current!.volume = e.target.valueAsNumber;
          }} />
      </div>
    </div>
    <div ref={queue} className={s.queue} role="group" aria-label={he ? "רשימת שירים" : "Playlist"}>
      {songs.map((item, i) =>
        <button key={item.id} aria-current={index === i ? "true" : undefined}
          onClick={() => { if (i === index) return toggle(); cue("tape"); setIndex(i); }}>
          {i === index && playing ? <AudioLines /> : <span>{String(i + 1).padStart(2, "0")}</span>}
          <bdi title={item.title}>{item.title}</bdi><span dir="ltr">{clock(item.duration)}</span>
        </button>
      )}
    </div>
  </>;
}
