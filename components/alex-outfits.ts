export const hats = [
  { name: "Original", binding: "#191820" },
  { name: "Rally", binding: "#24232a" },
  { name: "Tide", binding: "#142f76" },
  { name: "Daisy", binding: "#682952" },
  { name: "Cosmos", binding: "#15102d" },
  { name: "Sol", binding: "#a33129" },
  { name: "Midnight Wave", binding: "#15233b", print: "midnight" },
  { name: "Ember Wave", binding: "#8d1b0b", print: "ember" },
  { name: "Care Bears", binding: "#ea769e", print: "bears" },
  { name: "Flower Power", binding: "#301737", print: "flower-power" },
  { name: "Neon Surf", binding: "#382255", print: "psychedelic" },
  { name: "Mint Check", binding: "#13191d" },
  { name: "Pink Asanoha", binding: "#ae4f71" },
  { name: "Stardust Skulls", binding: "#22162b", print: "stardust" },
];

export const shirts = [
  { name: "Black", color: "#1d1d22" },
  { name: "Sunset", color: "#152d39" },
  { name: "Varsity", color: "#a73332" },
  { name: "Breton", color: "#eee4d1" },
  { name: "Flash", color: "#6443ae" },
  { name: "Namaste", color: "#f4c2d1", print: "namaste" },
  { name: "Pew Pew", color: "#1c1b1f", print: "pew-pew" },
  { name: "Save the Planet", color: "#242943", print: "planet" },
  { name: "Nyan Cat", color: "#211d40", print: "nyan" },
  { name: "Gecko", color: "#0f060a", print: "gecko" },
];

export const choices = {
  bucket: hats.map(hat => hat.name),
  shirt: shirts.map(shirt => shirt.name),
  trousers: ["Khaki", "Denim", "Camo", "Graphite", "Track"],
  shoes: ["Classic", "Cherry", "Lagoon", "Honey", "Royal"],
} as const;
export type Outfit = Record<keyof typeof choices, number>;
export const defaultOutfit: Outfit = { bucket: 0, shirt: 0, trousers: 0, shoes: 0 };

export const slots = ["bucket", "shirt", "trousers", "shoes"] as const;

export function randomOutfit(previous?: Outfit): Outfit {
  const next = { ...defaultOutfit };
  for (const slot of slots) {
    const count = choices[slot].length;
    // Skip the current swatch without retrying or biasing the other choices.
    const pick = Math.floor(Math.random() * (previous ? count - 1 : count));
    next[slot] = previous && pick >= previous[slot] ? pick + 1 : pick;
  }
  return next;
}
