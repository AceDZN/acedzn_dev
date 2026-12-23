import { dex, moves, type Item, type Line, type Type } from "./battle";

const stats = {
  atk: ["Attack", "ההתקפה"], def: ["Defense", "ההגנה"], spa: ["Sp. Atk", "ההתקפה המיוחדת"],
  spd: ["Sp. Def", "ההגנה המיוחדת"], spe: ["Speed", "המהירות"],
} as const;

export const items: Record<Item, { name: string; he: string; info: string; infoHe: string }> = {
  ball: { name: "Ultra Ball", he: "אולטרה בול", info: "Works best on a weakened, burned or poisoned target.", infoHe: "עובד הכי טוב על יריב מוחלש, כווי או מורעל." },
  master: { name: "Master Ball", he: "מאסטר בול", info: "Never misses. Where did you get this?", infoHe: "לא מפספס אף פעם. מאיפה השגתם אותו?" },
  potion: { name: "Hyper Potion", he: "היפר פושן", info: "Restores 120 HP.", infoHe: "מחזיר 120 נקודות חיים." },
  heal: { name: "Full Heal", he: "פול היל", info: "Cures a burn or poison.", infoHe: "מרפא כוויה או הרעלה." },
  revive: { name: "Revive", he: "ריוויב", info: "Brings back a fainted Pokémon with half its HP.", infoHe: "מחזיר פוקימון שהתעלף עם חצי מהחיים." },
};

export const typeNames: Record<Type, [he: string, color: string]> = {
  Dark: ["אופל", "#554874"], Fire: ["אש", "#e94727"], Flying: ["מעופף", "#4779d7"], Dragon: ["דרקון", "#603de4"],
  Ground: ["אדמה", "#ae612b"], Normal: ["רגיל", "#77756b"], Rock: ["סלע", "#8d7a3b"], Poison: ["רעל", "#97409c"],
};

// Whole sentences per language, so word order never has to be stitched.
export function sentence({ key, who, wild, move, stat, item }: Line, he: boolean): string {
  const name = who ? he ? dex[who].he : dex[who].name : "";
  const full = he ? name : wild ? "The wild " + name : name;
  const action = move ? he ? moves[move].he : moves[move].name : "";
  const trait = stat ? stats[stat][he ? 1 : 0] : "";
  const thing = item ? he ? items[item].he : items[item].name : "";
  if (he) switch (key) {
    case "appeared": return `${name} פראי הופיע!`;
    case "choose": return `${name}, אני בוחר בך!`;
    case "go": return `קדימה, ${name}!`;
    case "back": return `${name}, מספיק! חזרה לכדור!`;
    case "used": return `המהלך של ${name}: ${action}!`;
    case "missed": return `המתקפה של ${name} החטיאה!`;
    case "critical": return "פגיעה קריטית!";
    case "super": return "זה סופר אפקטיבי!";
    case "weak": return "זה לא ממש אפקטיבי...";
    case "immune": return `אין לזה שום השפעה על ${name}...`;
    case "burned": return `${name} קיבל כווייה!`;
    case "poisoned": return `${name} הורעל קשות!`;
    case "hurtBurn": return `הכווייה פוגעת ב${name}!`;
    case "hurtPoison": return `הרעל פוגע ב${name}!`;
    case "failed": return "זה לא עבד!";
    case "healed": return `החיים של ${name} התמלאו מחדש!`;
    case "full": return `ל${name} כבר יש חיים מלאים!`;
    case "flinched": return `${name} נרתע ולא זז!`;
    case "recharge": return `${name} חייב לנוח!`;
    case "rose": return `${trait} של ${name} עלתה!`;
    case "sharply": return `${trait} של ${name} זינקה!`;
    case "fell": return `${trait} של ${name} ירדה!`;
    case "fainted": return `${name} התעלף!`;
    case "item": return `אלכס השתמש ב${thing}!`;
    case "cured": return `${name} החלים!`;
    case "revived": return `${name} חזר לקרב!`;
    case "threw": return "אלכס זרק אולטרה בול!";
    case "threwMaster": return "אלכס זרק מאסטר בול!";
    case "broke0": return `אוי לא! ${name} השתחרר!`;
    case "broke1": return "אוף! זה כמעט נראה תפוס!";
    case "broke2": return "אררר! היה ממש קרוב!";
    case "broke3": return "לא! זה היה כל כך קרוב!";
    case "caught": return `יש! ${name} נתפס!`;
    case "won": return "ניצחון!";
    case "lost": return "לאלכס לא נשארו פוקימונים. הכול החשיך...";
    case "fled": return "ברחתם בשלום!";
    case "noPP": return "לא נשאר PP למהלך הזה!";
  }
  switch (key) {
    case "appeared": return `Wild ${name} appeared!`;
    case "choose": return `${name}, I choose you!`;
    case "go": return `Go! ${name}!`;
    case "back": return `${name}, that's enough! Come back!`;
    case "used": return `${full} used ${action}!`;
    case "missed": return `${full}'s attack missed!`;
    case "critical": return "A critical hit!";
    case "super": return "It's super effective!";
    case "weak": return "It's not very effective...";
    case "immune": return `It doesn't affect ${wild ? "the wild " : ""}${name}...`;
    case "burned": return `${full} was burned!`;
    case "poisoned": return `${full} was badly poisoned!`;
    case "hurtBurn": return `${full} was hurt by its burn!`;
    case "hurtPoison": return `${full} was hurt by poison!`;
    case "failed": return "But it failed!";
    case "healed": return `${full}'s HP was restored!`;
    case "full": return `${full}'s HP is full!`;
    case "flinched": return `${full} flinched and couldn't move!`;
    case "recharge": return `${full} must recharge!`;
    case "rose": return `${full}'s ${trait} rose!`;
    case "sharply": return `${full}'s ${trait} rose sharply!`;
    case "fell": return `${full}'s ${trait} fell!`;
    case "fainted": return `${full} fainted!`;
    case "item": return `Alex used a ${thing}!`;
    case "cured": return `${name} is healthy again!`;
    case "revived": return `${name} is ready to fight again!`;
    case "threw": return "Alex threw an Ultra Ball!";
    case "threwMaster": return "Alex threw a Master Ball!";
    case "broke0": return `Oh no! ${name} broke free!`;
    case "broke1": return "Aww! It appeared to be caught!";
    case "broke2": return "Aargh! Almost had it!";
    case "broke3": return "Gah! It was so close, too!";
    case "caught": return `Gotcha! ${name} was caught!`;
    case "won": return `The wild ${dex.rayquaza.name} was defeated!`;
    case "lost": return "Alex is out of usable Pokémon! Alex blacked out...";
    case "fled": return "Got away safely!";
    case "noPP": return "There's no PP left for this move!";
  }
}
