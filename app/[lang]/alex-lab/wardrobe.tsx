"use client";

import { RotateCcw, Shuffle } from "lucide-react";
import { defaultOutfit, randomOutfit, type Outfit } from "@/components/alex-outfits";
import { OutfitPicker } from "@/components/alex-picker";
import styles from "./studio.module.css";

export function Wardrobe({ outfit, change, bucket, reset }: {
  outfit: Outfit;
  change: (value: Outfit) => void;
  bucket: boolean;
  reset: () => void;
}) {
  function shuffle() {
    const next = randomOutfit(outfit);
    if (!bucket) next.bucket = outfit.bucket;
    change(next);
  }

  return (
    <div className={styles.wardrobe}>
      <OutfitPicker {...{ outfit, change, bucket }} />
      <div className={styles.actions}>
        <button onClick={shuffle}><Shuffle size={15} /> Shuffle outfit</button>
        <button onClick={() => { change(defaultOutfit); reset(); }}><RotateCcw size={15} /> Reset outfit</button>
      </div>
    </div>
  );
}
