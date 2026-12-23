"use client";

import { useLayoutEffect, useRef } from "react";
import { Check } from "lucide-react";
import { choices, slots, type Outfit } from "./alex-outfits";
import { fabricUrl, printFabric } from "./alex-wardrobe";
import styles from "./alex-picker.module.css";

const hebrewNames: Record<string, string> = {
  Original: "מקורי", Rally: "מרוצים", Tide: "גאות", Daisy: "חינניות", Cosmos: "חלל", Sol: "שמש",
  "Midnight Wave": "גלי לילה", "Ember Wave": "גלי אש", "Care Bears": "דובוני אכפת לי",
  "Flower Power": "פרחים", "Neon Surf": "גלי ניאון", "Mint Check": "משבצות מנטה",
  "Pink Asanoha": "אסנוהה ורודה", "Stardust Skulls": "גולגולות וכוכבים",
  Black: "שחור", Sunset: "שקיעה", Varsity: "נבחרת", Breton: "פסים", Flash: "ברק",
  Namaste: "נמסטה", "Pew Pew": "פיו פיו", "Save the Planet": "מצילים את כדור הארץ",
  "Nyan Cat": "ניאן קאט", Gecko: "שממית", Khaki: "חאקי", Denim: "ג׳ינס", Camo: "הסוואה",
  Graphite: "גרפיט", Track: "ספורט", Classic: "קלאסי", Cherry: "דובדבן",
  Lagoon: "לגונה", Honey: "דבש", Royal: "כחול מלכותי",
};

function Fabric({ slot, index, sunset }: { slot: keyof Outfit; index: number; sunset?: (canvas: HTMLCanvasElement) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const url = fabricUrl(slot, index, true);
  useLayoutEffect(() => {
    if (!ref.current) return;
    if (sunset && slot === "shirt" && choices.shirt[index] === "Sunset") sunset(ref.current);
    else printFabric(ref.current, slot, index);
  }, [slot, index, sunset]);
  if (url) return <span aria-hidden style={{ backgroundImage: `url("${url}")` }} />;
  return <canvas aria-hidden ref={ref} width={128} height={128} />;
}

export function OutfitPicker({ outfit, change, bucket = true, he, sunset }: {
  outfit: Outfit;
  change: (value: Outfit) => void;
  bucket?: boolean;
  he?: boolean;
  sunset?: (canvas: HTMLCanvasElement) => void;
}) {
  const localize = (name: string) => he ? hebrewNames[name] ?? name : name;
  const labels = he
    ? { bucket: "כובע", shirt: "חולצה", trousers: "מכנסיים", shoes: "נעליים" }
    : { bucket: "Bucket print", shirt: "Shirt", trousers: "Trousers", shoes: "Shoes" };

  return (
    <>
      {slots.map(slot => slot === "bucket" && !bucket ? null : (
        <div key={slot} role="group" aria-label={labels[slot]}>
          <h3>{labels[slot]}<span>{localize(choices[slot][outfit[slot]])}</span></h3>
          <div className={styles.swatches} data-slot={slot}>
            {choices[slot].map((name, index) => (
              <button key={name} title={localize(name)} aria-label={he ? labels[slot] + " " + localize(name) : name + " " + labels[slot].toLowerCase()}
                aria-pressed={outfit[slot] === index} onClick={() => change({ ...outfit, [slot]: index })}>
                <Fabric sunset={sunset} slot={slot} index={index} />
                {outfit[slot] === index && <Check size={16} strokeWidth={3} />}
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
