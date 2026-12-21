export const partners = [
  { id: "umbreon", name: "Umbreon", hp: 124, power: 17, burst: 59, color: "#56efff",
    moves: ["Snarl", "Dark Pulse"], he: ["נהמה", "פעימת אופל"] },
  { id: "charizard", name: "Charizard", hp: 100, power: 21, burst: 69, color: "#ff975d",
    moves: ["Ember", "Blast Burn"], he: ["גחלת", "פיצוץ לוהט"] },
  { id: "garchomp", name: "Garchomp", hp: 110, power: 25, burst: 51, color: "#ffc951",
    moves: ["Slash", "Dragon Rush"], he: ["שיסוף", "הסתערות דרקון"] },
] as const;

const attacks = [
  { name: "Air Slash", he: "להב אוויר", damage: 16 },
  { name: "Hyper Beam", he: "קרן הרס", damage: 44 },
  { name: "Twister", he: "סופה", damage: 13 },
  { name: "Dragon Claw", he: "טופר דרקון", damage: 26 },
  { name: "Dragon Ascent", he: "זינוק דרקון", damage: 38 },
] as const;
export const bossHP = 200;
export type Move = "strike" | "guard" | "burst";

export function start(partner: typeof partners[number]) {
  return { partner, hp: Number(partner.hp), boss: bossHP, charge: 0, turn: 1, guarded: false };
}
export type Match = ReturnType<typeof start>;

export function incoming(game: Match) {
  return attacks[(game.turn - 1) % attacks.length];
}

export function resolve(game: Match, move: Move): Match {
  const { hp, boss, partner, charge, guarded } = game;
  if (!hp || !boss || (move === "burst" && charge < 3) || (move === "guard" && guarded)) return game;
  const damage = move === "guard" ? 8 : move === "burst" ? partner.burst : partner.power;
  const remaining = Math.max(0, boss - damage);
  return {
    partner, boss: remaining, guarded: move === "guard",
    hp: remaining && move !== "guard" ? Math.max(0, hp - incoming(game).damage) : hp,
    charge: move === "burst" ? 0 : Math.min(3, charge + 1),
    turn: game.turn + 1,
  };
}
