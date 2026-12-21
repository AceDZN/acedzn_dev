import { useLayoutEffect, useRef } from "react";
import { RotateCcw, Shuffle, X } from "lucide-react";
import { OutfitPicker } from "@/components/alex-picker";
import { randomOutfit, type Outfit } from "@/components/alex-outfits";
import { sunset } from "./sunset";
import styles from "./wardrobe.module.css";

type Props = {
  he: boolean;
  outfit: Outfit;
  daily: boolean;
  change: (outfit: Outfit | null) => void;
  onClose: () => void;
};

export default function Wardrobe({ he, outfit, daily, change, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog className={styles.drawer} ref={dialog} onClose={onClose} aria-labelledby="wardrobe-title"
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={styles.panel}>
        <header>
          <h2 id="wardrobe-title">{he ? "המלתחה של אלכס" : "Alex’s wardrobe"}</h2>
          <button aria-label={he ? "סגירת המלתחה" : "Close wardrobe"} onClick={() => dialog.current?.close()}><X /></button>
        </header>
        <label>
          <span>{he ? "לבוש יומי" : "Daily outfit"}
            <small>{daily
              ? he ? "מתחלף בחצות לפי השעה המקומית" : "Changes at local midnight"
              : he ? "הבחירה שלך נשמרת בדפדפן הזה" : "Your pick stays in this browser"}</small>
          </span>
          <input type="checkbox" role="switch" checked={daily} aria-label={he ? "לבוש יומי" : "Daily outfit"}
            onChange={() => change(daily ? outfit : null)} />
        </label>
        <OutfitPicker {...{ he, outfit, change, sunset }} />
        <footer>
          <button onClick={() => change(randomOutfit(outfit))}><Shuffle />{he ? "בחירה אקראית" : "Shuffle"}</button>
          <button onClick={() => change({ bucket: 0, shirt: 1, trousers: 0, shoes: 0 })}>
            <RotateCcw />{he ? "הלבוש המקורי" : "Original look"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
