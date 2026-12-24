"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Studio, type Mix } from "./sound";

const preference = "lab-sound";

export function useStudio(mix: Mix, he: boolean) {
  const [studio] = useState(() => new Studio());
  const [enabled, setEnabled] = useState(true);
  const [preview, setPreview] = useState(false);

  useLayoutEffect(() => {
    try {
      if (localStorage.getItem(preference) === "off") queueMicrotask(() => setEnabled(false));
    } catch { /* Session only. */ }
    document.addEventListener("visibilitychange", studio.visibility);
    return () => {
      document.removeEventListener("visibilitychange", studio.visibility);
      studio.close();
    };
  }, [studio]);

  useLayoutEffect(() => {
    studio.update(enabled, preview ? "quiet" : mix);
  }, [studio, enabled, preview, mix]);

  function toggle() {
    const next = !enabled;
    setEnabled(next);
    try { localStorage.setItem(preference, next ? "on" : "off"); } catch { /* Session only. */ }
    if (next) {
      studio.update(true, preview ? "quiet" : mix);
      studio.unlock();
      studio.cue("switch");
    }
  }
  return { studio, enabled, toggle, he, setPreview };
}

export const SoundContext = createContext<ReturnType<typeof useStudio> | null>(null);
export function useSound() {
  const sound = useContext(SoundContext);
  if (!sound) throw new Error("Missing portfolio sound provider");
  return sound;
}

export function SoundButton() {
  const { enabled, toggle, he } = useSound();
  const label = he ? "מוזיקת רקע ואפקטים" : "Background music and effects";
  return <button data-sound aria-label={label} title={label} aria-pressed={enabled} onClick={toggle}>
    {enabled ? <Volume2 /> : <VolumeX />}
  </button>;
}

// Explicit sampler playback takes priority over the background loop.
export function useSamplerPlayback(playing: boolean) {
  const { setPreview } = useSound();
  useEffect(() => {
    if (!playing) return;
    setPreview(true);
    return () => setPreview(false);
  }, [playing, setPreview]);
}
