"use client";

import { useLayoutEffect, useRef } from "react";
import { Check, RotateCcw, Shuffle } from "lucide-react";
import { choices, defaultOutfit, fabricUrl, printFabric, type Outfit } from "@/components/alex-wardrobe";
import styles from "./studio.module.css";

const slots = ["bucket", "shirt", "trousers", "shoes"] as const;
const labels = { bucket: "Bucket print", shirt: "Shirt", trousers: "Trousers", shoes: "Shoes" };

function Fabric({ slot, index }: { slot: keyof Outfit; index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const url = fabricUrl(slot, index, true);
  useLayoutEffect(() => {
    if (ref.current) printFabric(ref.current, slot, index);
  }, [slot, index]);
  if (url) return <span aria-hidden style={{ backgroundImage: `url("${url}")` }} />;
  return <canvas aria-hidden ref={ref} width={128} height={128} />;
}

export function Wardrobe({ outfit, change, bucket, reset }: {
  outfit: Outfit;
  change: (value: Outfit) => void;
  bucket: boolean;
  reset: () => void;
}) {
  function shuffle() {
    const next = { ...outfit };
    for (const slot of slots) {
      if (slot === "bucket" && !bucket) continue;
      const count = choices[slot].length;
      next[slot] = (outfit[slot] + 1 + Math.floor(Math.random() * (count - 1))) % count;
    }
    change(next);
  }

  return (
    <div className={styles.wardrobe}>
      {slots.map(slot => slot === "bucket" && !bucket ? null : (
        <div key={slot} role="group" aria-label={labels[slot]}>
          <h3>{labels[slot]}<span>{choices[slot][outfit[slot]]}</span></h3>
          <div className={styles.swatches} data-slot={slot}>
            {choices[slot].map((name, index) => (
              <button key={name} title={name} aria-label={name + " " + labels[slot].toLowerCase()}
                aria-pressed={outfit[slot] === index} onClick={() => change({ ...outfit, [slot]: index })}>
                <Fabric slot={slot} index={index} />
                {outfit[slot] === index && <Check size={16} strokeWidth={3} />}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className={styles.actions}>
        <button onClick={shuffle}><Shuffle size={15} /> Shuffle outfit</button>
        <button onClick={() => { change(defaultOutfit); reset(); }}><RotateCcw size={15} /> Reset outfit</button>
      </div>
    </div>
  );
}
