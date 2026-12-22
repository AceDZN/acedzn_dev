import { useCallback, useEffect, useRef, useState } from "react";
import { choices, randomOutfit, slots, type Outfit } from "@/components/alex-outfits";

const key = "lab-wardrobe-v1";
type Wardrobe = { day: string; daily: Outfit; custom: Outfit | null };

function valid(value: unknown): value is Outfit {
  if (!value || typeof value !== "object") return false;
  return slots.every(slot => {
    const index = (value as Outfit)[slot];
    return Number.isInteger(index) && index >= 0 && index < choices[slot].length;
  });
}

function read(): Wardrobe | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (valid(saved?.daily) && (saved.custom === null || valid(saved.custom))) return saved;
  } catch { /* Storage may be blocked or contain invalid JSON. */ }
  return null;
}

export function useWardrobe(live: boolean) {
  const [wardrobe, setWardrobe] = useState<Wardrobe | null>(null);
  const session = useRef<Wardrobe | null>(null);

  const update = useCallback((custom?: Outfit | null) => {
    const now = new Date();
    const day = now.toDateString();
    const saved = read() ?? session.current;
    const current = saved?.day === day ? saved : {
      day, daily: randomOutfit(saved?.daily), custom: saved?.custom ?? null,
    };
    const next = custom === undefined ? current : { ...current, custom };
    session.current = next;
    setWardrobe(next);
    if (next !== saved) {
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Session only. */ }
    }
  }, []);

  useEffect(() => {
    if (!live) return;
    let timer: number;
    function refresh() {
      update();
      // Local midnight may be 23 or 25 hours from the previous one.
      const midnight = new Date();
      midnight.setHours(24, 0, 0, 0);
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, midnight.getTime() - Date.now());
    }
    function sync(event: StorageEvent) {
      if (event.key === key) refresh();
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("storage", sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("storage", sync);
    };
  }, [live, update]);

  return { wardrobe, update };
}
