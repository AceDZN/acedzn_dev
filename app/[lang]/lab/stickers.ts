import { copy, endings, type Ending } from "./prod";
import { useCallback, useEffect, useState } from "react";

type Copy = { icon: string; name: string; he: string; hint: string; hintHe: string };
const secrets = {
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
  bugs: { icon: "🗝️", name: "Touched everything", he: "נגע בהכול", hint: "Take the key off his board. Find twelve endings.", hintHe: "קחו את המפתח מהלוח שלו. מצאו שנים עשר סופים." },
  exterminator: { icon: "🔨", name: "Zero known bugs", he: "אפס באגים ידועים", hint: "Something is crawling on his board. Clear all six waves.", hintHe: "משהו זוחל על הלוח שלו. נקו את כל ששת הגלים." },
  signal: { icon: "📡", name: "On the same wave", he: "על אותו הגל", hint: "The radio on his desk is picking something up.", hintHe: "הרדיו על השולחן שלו קולט משהו." },
  lava: { icon: "🌋", name: "Hot feet", he: "רגליים חמות", hint: "The lava lamp on his desk leads somewhere.", hintHe: "מנורת הלבה על השולחן שלו מובילה לאנשהו." },
  escape: { icon: "🪐", name: "Out of this world", he: "מחוץ לעולם הזה", hint: "Outrun the lava, all the way to the black hole.", hintHe: "לברוח מהלבה, עד החור השחור." },
  mamad: { icon: "🚨", name: "Works in a shelter", he: "עובד גם בממ״ד", hint: "Some deadlines come with a siren.", hintHe: "יש דדליינים שמגיעים עם אזעקה." },
} satisfies Record<string, Copy>;
export type Secret = keyof typeof secrets;
export type Sticker = Secret | `prod-${Ending}`;
export const secretAlbum = Object.keys(secrets) as Secret[];
// Every way the machine can end is a sticker too.
export const endingSticker = (id: Ending) => `prod-${id}` as const;
export const endingAlbum = endings.map(endingSticker);
export const stickers = {
  ...secrets, ...Object.fromEntries(endings.map(id => [endingSticker(id), copy[id]])),
} as Record<Sticker, Copy>;
export const album: Sticker[] = [...secretAlbum, ...endingAlbum];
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
