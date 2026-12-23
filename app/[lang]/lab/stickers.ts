import { useCallback, useEffect, useState } from "react";

type Copy = { icon: string; name: string; he: string; hint: string; hintHe: string };
export const stickers = {
  boom: { icon: "💥", name: "Production down", he: "הפרודקשן נפל", hint: "A sign on the desk says not to.", hintHe: "יש שלט על השולחן שאומר לא." },
  hero: { icon: "🕶️", name: "Never looked back", he: "לא הביט לאחור", hint: "Push it, then fix it in time.", hintHe: "ללחוץ, ואז לתקן בזמן." },
  coffee: { icon: "☕", name: "Third cup today", he: "כוס שלישית להיום", hint: "He is more awake after three sips.", hintHe: "אחרי שלוש לגימות הוא ערני יותר." },
  poke: { icon: "👆", name: "Personal space", he: "מרחב אישי", hint: "How much poking can one man take?", hintHe: "כמה נגיעות בן אדם אחד יכול לספוג?" },
  hat: { icon: "🎩", name: "Hats off", he: "הורדת הכובע", hint: "He has manners. Try the brim.", hintHe: "יש לו נימוס. נסו את השוליים." },
  disco: { icon: "🪩", name: "Friday deploy", he: "דיפלוי של שישי", hint: "Four switches: up the scale, then back down.", hintHe: "ארבעה מתגים: לעלות בסולם ואז לרדת." },
  nap: { icon: "😴", name: "Build is running", he: "הבילד רץ", hint: "Leave him alone at his desk for a while.", hintHe: "תנו לו קצת שקט ליד השולחן." },
  konami: { icon: "🎮", name: "Old school", he: "אולד סקול", hint: "Up, up, down, down. You know the rest.", hintHe: "למעלה, למעלה, למטה, למטה. את ההמשך אתם מכירים." },
  champion: { icon: "🏆", name: "Champion", he: "אלוף", hint: "Win the battle inside the dream.", hintHe: "לנצח בקרב שבתוך החלום." },
  caught: { icon: "🐉", name: "Gotta catch it", he: "חייבים לתפוס", hint: "Some legends should not be defeated.", hintHe: "יש אגדות שלא כדאי להביס." },
  bugs: { icon: "🪲", name: "Bug squasher", he: "מועך באגים", hint: "One of them walks around his board.", hintHe: "אחד מהם מסתובב לו על הלוח." },
  signal: { icon: "📡", name: "On the same wave", he: "על אותו הגל", hint: "Line up five stations.", hintHe: "לכוונן חמש תחנות." },
} satisfies Record<string, Copy>;
export type Sticker = keyof typeof stickers;
export const album = Object.keys(stickers) as Sticker[];
const storage = "lab-stickers";

export function useStickers() {
  const [found, setFound] = useState<Sticker[]>([]);
  const [fresh, setFresh] = useState<Sticker>();
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(storage) ?? "[]");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable after hydration
      if (Array.isArray(saved)) setFound(album.filter(id => saved.includes(id)));
    } catch { /* Private browsing, or a hand-edited album. */ }
  }, []);
  const award = useCallback((id: Sticker) => {
    setFound(list => {
      if (list.includes(id)) return list;
      const next = [...list, id];
      try { localStorage.setItem(storage, JSON.stringify(next)); } catch { /* Session only. */ }
      setFresh(id);
      return next;
    });
  }, []);
  useEffect(() => {
    if (!fresh) return;
    const timer = window.setTimeout(() => setFresh(undefined), 4200);
    return () => window.clearTimeout(timer);
  }, [fresh]);
  return { found, fresh, award };
}
