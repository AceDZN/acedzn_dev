// The rules of "Don't Touch Prod". Pure state, so every ending can be tested
// without a renderer. The machine and the keyboard buttons both call `touch`.
export const endings = [
  "friday", "nothing", "plug", "coffee", "duck", "flaky", "deadline", "rollback", "shipped", "force", "y2k", "moth",
  "leet", "lost", "teapot", "semicolon", "alive", "dns", "cache", "dark", "sudo", "memory", "legacy", "back",
] as const;
export type Ending = typeof endings[number];
type Digit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type Glyph = 0 | 1 | 2 | 3;
export type Part = "deploy" | "tests" | "coffeeUp" | "coffeeDown" | "lever" | "plug" | "light" | "calendar" | "duck" | "bug"
  | "note" | "sheet" | "drawer" | "dns" | "cache" | "fuse" | "play" | "relic" | "vent" | "keyOK" | "keyC"
  | `screw${Glyph}` | `glyph${Glyph}` | `key${Digit}`;
type Note = "tests" | "coffee" | "wrong" | "monday" | "friday" | "back" | "quack" | "decaf" | "running" | "skipped"
  | "locked" | "open" | "click" | "kettle" | "nofuse" | "cached" | "stale" | "watch" | "glyph" | "forget" | "hatch";
export type Rig = {
  day: 0 | 1; tests: boolean; coffee: number; light: boolean; plugged: boolean;
  screws: boolean[]; pulls: number; quacks: number; code: string; note?: Note;
  // The sticky note and the checklist both have a second side.
  peeled: boolean; flipped: boolean;
  drawer: boolean; hatch: boolean; dns: boolean; cache: boolean; fuse: boolean;
  glyphs: string; memory?: { order: Glyph[]; at: number };
  // Where the dial last changed direction, like the tumblers of a safe.
  turns: number[]; way: number;
  blocked: number; toggles: number; pages: number;
};

export const patience = 25;
export const codes = { drawer: "426", alive: "3142", glyphs: "12203", safe: [7, 2, 9] } as const;
export const glyphNames = [["Sun", "שמש"], ["Moon", "ירח"], ["Bolt", "ברק"], ["Drop", "טיפה"]] as const;
// What was unlocked once stays unlocked when the room is tidied up.
export const freshRig = (last?: Rig): Rig => ({
  day: 0, tests: false, coffee: 2, light: true, plugged: true, screws: [true, true, true, true], pulls: 0, quacks: 0, code: "",
  peeled: false, flipped: false, drawer: last?.drawer ?? false, hatch: false, dns: true, cache: true, fuse: true, glyphs: "", turns: [], way: 0, blocked: 0, toggles: 0, pages: 0,
});
export const ventOpen = (rig: Rig) => rig.screws.every(held => !held);
export const years = ["2026", "1999", "1984", "1492", "66,000,000 BC"];
const rounds = [3, 4, 5];
const deal = (length: number, random: () => number) => Array.from({ length }, () => Math.floor(random() * 4) as Glyph);

type Result = { rig: Rig; ending?: Ending };
export function touch(rig: Rig, part: Part, found = 0, random = Math.random): Result {
  const next: Rig = { ...rig, note: undefined };
  const end = (ending: Ending): Result => ({ rig: next, ending });
  if (part.startsWith("screw")) {
    next.screws = rig.screws.map((held, i) => held && i !== Number(part[5]));
    return { rig: next };
  }
  if (part.startsWith("key")) {
    const key = part.slice(3);
    if (key === "C") next.code = "";
    else if (key !== "OK") next.code = (rig.code.length >= 4 ? "" : rig.code) + key;
    else {
      if (rig.code === "404") return end("lost");
      if (rig.code === "1337") return end("leet");
      if (rig.code === "42") return end("semicolon");
      if (rig.code === codes.alive) return end("alive");
      next.code = "";
      if (rig.code === codes.drawer) { next.drawer = true; next.note = "open"; }
      else if (rig.code === "418") { if (!rig.coffee) return end("teapot"); next.note = "kettle"; }
      else next.note = "wrong";
    }
    return { rig: next };
  }
  if (part.startsWith("glyph")) {
    if (!rig.drawer) return { rig };
    const glyph = Number(part[5]) as Glyph;
    if (rig.memory) {
      const { order, at } = rig.memory;
      if (order[at] !== glyph) { next.memory = undefined; next.note = "forget"; return { rig: next }; }
      if (at + 1 < order.length) { next.memory = { order, at: at + 1 }; return { rig: next }; }
      const round = rounds.indexOf(order.length) + 1;
      if (round === rounds.length) return end("memory");
      next.memory = { order: deal(rounds[round], random), at: 0 };
      next.note = "watch";
      return { rig: next };
    }
    next.glyphs = (rig.glyphs + glyph).slice(-codes.glyphs.length);
    next.note = "glyph";
    return next.glyphs === codes.glyphs ? end("sudo") : { rig: next };
  }
  switch (part) {
    case "deploy":
      if (!rig.fuse) { if (!rig.light) return end("dark"); next.note = "nofuse"; break; }
      if (rig.pulls === 1) return end("y2k");
      if (!rig.day) return end("friday");
      if (rig.tests && rig.coffee === 4) return end("shipped");
      next.blocked = rig.blocked + 1;
      if (next.blocked === 3) return end("force");
      next.note = rig.tests ? "coffee" : "tests";
      break;
    case "tests":
      next.tests = !rig.tests;
      next.toggles = rig.toggles + 1;
      if (next.toggles === 8) return end("flaky");
      if (next.tests && !rig.cache) return end("cache");
      next.note = next.tests ? "running" : "skipped";
      break;
    case "coffeeUp": case "coffeeDown": {
      const way = part === "coffeeUp" ? 1 : -1;
      next.coffee = Math.max(0, rig.coffee + way);
      if (rig.way && way !== rig.way) next.turns = [...rig.turns, rig.coffee].slice(-2);
      next.way = way;
      if (next.coffee === 11) return end("coffee");
      if (!rig.hatch && next.coffee === codes.safe[2] && way > 0 && next.turns.join() === codes.safe.slice(0, 2).join()) { next.hatch = true; next.note = "hatch"; }
      else if (!next.coffee) next.note = "decaf";
      break;
    }
    case "lever":
      next.pulls = rig.pulls + 1;
      next.note = "back";
      if (next.pulls === years.length - 1) return end("rollback");
      break;
    case "plug": next.plugged = false; return end("plug");
    case "light": next.light = !rig.light; break;
    case "calendar":
      next.day = rig.day ? 0 : 1;
      next.pages = rig.pages + 1;
      if (next.pages === 9) return end("deadline");
      next.note = next.day ? "monday" : "friday";
      break;
    case "duck":
      next.quacks = rig.quacks + 1;
      next.note = "quack";
      if (next.quacks === 5) return end("duck");
      break;
    case "note":
      if (found >= endings.length - 1) return end("back");
      next.peeled = !rig.peeled;
      break;
    case "sheet": next.flipped = !rig.flipped; break;
    case "drawer": if (!rig.drawer) next.note = "locked"; break;
    case "dns": if (rig.drawer) { next.dns = false; return end("dns"); } break;
    case "cache": if (rig.drawer) { next.cache = !rig.cache; next.note = next.cache ? "cached" : "stale"; } break;
    case "fuse": if (rig.drawer) { next.fuse = !rig.fuse; next.note = next.fuse ? "click" : "nofuse"; } break;
    case "play": if (rig.drawer) { next.memory = { order: deal(rounds[0], random), at: 0 }; next.note = "watch"; } break;
    case "relic": if (rig.hatch) return end("legacy"); break;
    case "bug": if (ventOpen(rig)) return end("moth");
  }
  return { rig: next };
}

export const notes: Record<Note, [string, string]> = {
  tests: ["BLOCKED: NOBODY RAN THE TESTS", "נחסם: אף אחד לא הריץ טסטים"],
  coffee: ["BLOCKED: WRONG COFFEE LEVEL", "נחסם: רמת קפה לא נכונה"],
  wrong: ["WRONG CODE", "קוד שגוי"],
  monday: ["IT IS NOW MONDAY", "עכשיו יום שני"],
  friday: ["IT IS NOW FRIDAY", "עכשיו יום שישי"],
  back: ["ROLLING BACK...", "חוזרים אחורה..."],
  quack: ["THE DUCK IS LISTENING", "הברווז מקשיב"],
  decaf: ["NO COFFEE LEFT", "לא נשאר קפה"],
  running: ["TESTS ON. WATCH THE LAMP", "טסטים פועלים. שימו לב לנורה"],
  skipped: ["TESTS: SKIPPED", "טסטים: דילגנו"],
  locked: ["DRAWER LOCKED: 3 DIGITS", "המגירה נעולה: 3 ספרות"],
  open: ["DRAWER UNLOCKED", "המגירה נפתחה"],
  click: ["POWER RESTORED", "החשמל חזר"],
  kettle: ["418: THERE IS STILL COFFEE IN IT", "418: עדיין יש בזה קפה"],
  nofuse: ["NO FUSE. RUNNING ON HOPE", "אין נתיך. עובדים על תקווה"],
  cached: ["CACHE ON", "מטמון פועל"],
  stale: ["CACHE CLEARED. TEST IT AGAIN", "המטמון נוקה. להריץ טסטים שוב"],
  watch: ["WATCH, THEN REPEAT", "הסתכלו ואז חזרו"],
  glyph: ["...", "..."],
  forget: ["YOU FORGOT ONE", "שכחתם אחד"],
  hatch: ["SOMETHING OPENED UPSTAIRS", "משהו נפתח למעלה"],
};

type Copy = { icon: string; name: string; he: string; text: string; textHe: string; hint: string; hintHe: string };
export const copy: Record<Ending, Copy> = {
  friday: { icon: "🔥", name: "Friday, 16:59", he: "שישי, 16:59", text: "You deployed on a Friday. See you on Sunday. And on Saturday.", textHe: "העליתם גרסה ביום שישי. נתראה בראשון. וגם בשבת.", hint: "The big red one. Obviously.", hintHe: "האדום הגדול. ברור." },
  nothing: { icon: "🧘", name: "You listened", he: "הקשבתם", text: "You touched nothing, and nothing broke. Welcome to senior engineering.", textHe: "לא נגעתם בכלום, וכלום לא נשבר. ברוכים הבאים לסניוריות.", hint: "Read the note. Do what it says.", hintHe: "קראו את הפתק. עשו מה שכתוב." },
  plug: { icon: "🔌", name: "The cleaner did it", he: "זה היה המנקה", text: "Three years of uptime, one free socket needed for a vacuum cleaner.", textHe: "שלוש שנים בלי נפילה, ושקע אחד שהיה צריך לשואב.", hint: "Look at the machine from the right.", hintHe: "הסתכלו על המכונה מימין." },
  coffee: { icon: "☕", name: "Stack overflow", he: "קפה אוברפלו", text: "This one goes past ten. The floor did not.", textHe: "החוגה הזאת עוברת את העשר. הרצפה פחות.", hint: "More coffee. More.", hintHe: "עוד קפה. עוד." },
  duck: { icon: "🦆", name: "Rubber duck debugging", he: "דיבאג עם ברווז", text: "You explained the problem five times. The duck has seen enough.", textHe: "הסברתם את הבעיה חמש פעמים. לברווז נמאס.", hint: "Someone up there is a good listener.", hintHe: "מישהו שם למעלה יודע להקשיב." },
  flaky: { icon: "🎲", name: "Flaky tests", he: "טסטים קופצניים", text: "Green, red, green, red. You ran them until they agreed with you.", textHe: "ירוק, אדום, ירוק, אדום. הרצתם עד שהם הסכימו איתכם.", hint: "Did the tests pass? Run them again. And again.", hintHe: "הטסטים עברו? להריץ שוב. ושוב." },
  deadline: { icon: "📆", name: "The deadline moved", he: "הדדליין זז", text: "Friday became Monday became Friday. The scope stayed exactly the same.", textHe: "שישי הפך לשני הפך לשישי. ההיקף נשאר אותו דבר.", hint: "Keep changing the date. Management does.", hintHe: "המשיכו לשנות את התאריך. ככה עושה ההנהלה." },
  rollback: { icon: "🦖", name: "Rolled back too far", he: "חזרנו אחורה מדי", text: "The good news: no legacy code yet.", textHe: "החדשות הטובות: עדיין אין קוד ישן.", hint: "Keep pulling the lever.", hintHe: "המשיכו למשוך בידית." },
  shipped: { icon: "🚀", name: "Green build", he: "בילד ירוק", text: "Monday, tests on, the right amount of coffee. It can be done.", textHe: "יום שני, טסטים, והכמות הנכונה של קפה. זה אפשרי.", hint: "Follow the checklist on the desk.", hintHe: "לכו לפי הרשימה שעל השולחן." },
  force: { icon: "💪", name: "Force push", he: "פורס פוש", text: "It said no three times. You heard maybe.", textHe: "המכונה אמרה לא שלוש פעמים. אתם שמעתם אולי.", hint: "On a Monday, do not take no for an answer.", hintHe: "ביום שני, לא מקבלים לא כתשובה." },
  y2k: { icon: "🎆", name: "Happy new year 1900", he: "שנת 1900 שמחה", text: "Two digits were enough for everybody. Until midnight.", textHe: "שתי ספרות הספיקו לכולם. עד חצות.", hint: "Go back to the last party of the century, then deploy.", hintHe: "חזרו למסיבה האחרונה של המאה, ואז דיפלוי." },
  moth: { icon: "🪲", name: "The first bug", he: "הבאג הראשון", text: "In 1947 engineers taped a real moth into the logbook. Yours has legs and opinions.", textHe: "ב־1947 מהנדסים הדביקו עש אמיתי ליומן. לשלכם יש רגליים ודעות.", hint: "Something rattles on the left. Take the vent off.", hintHe: "משהו מקרקש משמאל. פרקו את הפתח." },
  leet: { icon: "🕶️", name: "I’m in", he: "אני בפנים", text: "You typed fast in a dark room. That is the whole job.", textHe: "הקלדתם מהר בחדר חשוך. זה כל המקצוע.", hint: "Some writing only shows in the dark.", hintHe: "יש כתובות שרואים רק בחושך." },
  lost: { icon: "🕳️", name: "Ending not found", he: "הסוף לא נמצא", text: "There was supposed to be an ending here.", textHe: "היה אמור להיות פה סוף.", hint: "A famous number that is never there.", hintHe: "מספר מפורסם שאף פעם לא נמצא." },
  teapot: { icon: "🫖", name: "I am a teapot", he: "אני קומקום", text: "Error 418. A real one. Somebody wrote it as a joke in 1998 and it stayed.", textHe: "שגיאה 418. אמיתית. מישהו כתב אותה כבדיחה ב־1998 והיא נשארה.", hint: "Count the alerts on the worst Friday. Then pour out all the coffee.", hintHe: "ספרו את ההתראות ביום שישי הגרוע ההוא. ואז שפכו את כל הקפה." },
  semicolon: { icon: "🔎", name: "Found it", he: "נמצא", text: "One semicolon, missing for eleven days. It says it missed you too.", textHe: "נקודה פסיק אחת, נעדרת אחד עשר ימים. גם היא התגעגעה.", hint: "The radio on Alex’s desk reported something lost. On which line?", hintHe: "הרדיו על השולחן של אלכס דיווח על אבדה. באיזו שורה?" },
  alive: { icon: "👁️", name: "It says hello", he: "היא אומרת שלום", text: "It was blinking at you the whole time. Nobody ever answered before.", textHe: "היא קרצה לכם כל הזמן. אף אחד לא ענה לה קודם.", hint: "Turn the tests on and count the blinks. Four digits.", hintHe: "הפעילו טסטים וספרו הבהובים. ארבע ספרות." },
  dns: { icon: "🌐", name: "It was DNS", he: "זה היה DNS", text: "It is not DNS. There is no way it is DNS. It was DNS.", textHe: "זה לא DNS. אין מצב שזה DNS. זה היה DNS.", hint: "The checklist has a back side. Count, open the drawer, flip a switch.", hintHe: "לרשימה יש צד שני. ספרו, פתחו את המגירה, הורידו מתג." },
  cache: { icon: "🧹", name: "Have you tried clearing the cache", he: "ניסיתם לנקות מטמון?", text: "Four days of debugging. The bug was fixed on Tuesday.", textHe: "ארבעה ימי דיבאג. הבאג תוקן כבר ביום שלישי.", hint: "In the drawer: clear it, then run the tests again.", hintHe: "במגירה: לנקות, ואז להריץ טסטים שוב." },
  dark: { icon: "🌑", name: "Dark launch", he: "השקה בחושך", text: "Shipped with no power, no lights and no witnesses.", textHe: "עלה לאוויר בלי חשמל, בלי אור ובלי עדים.", hint: "Pull the fuse, turn off the lamp, and launch anyway.", hintHe: "הוציאו את הנתיך, כבו את המנורה, ותעלו בכל זאת." },
  sudo: { icon: "👑", name: "Root access", he: "גישת רוט", text: "With great power comes a very long audit log.", textHe: "עם כוח גדול מגיע יומן ביקורת ארוך מאוד.", hint: "Peel off the yellow note and remember what is on its back.", hintHe: "קלפו את הפתק הצהוב וזכרו מה כתוב מאחור." },
  memory: { icon: "🧠", name: "No memory leak", he: "בלי דליפת זיכרון", text: "Three rounds and nothing leaked. The machine is a little jealous.", textHe: "שלושה סיבובים וכלום לא דלף. המכונה קצת מקנאה.", hint: "In the drawer, press play. Watch, then repeat.", hintHe: "במגירה, לחצו על ניגון. הסתכלו ואז חזרו." },
  legacy: { icon: "📼", name: "Legacy code", he: "קוד ישן", text: "Written in 1974. Nobody knows what it does. Never, ever remove it.", textHe: "נכתב ב־1974. אף אחד לא יודע מה זה עושה. אסור להוריד לעולם.", hint: "The beetle guards three numbers. The coffee dial is also a safe.", hintHe: "החיפושית שומרת על שלושה מספרים. חוגת הקפה היא גם כספת." },
  back: { icon: "🏅", name: "Exactly five minutes", he: "בדיוק חמש דקות", text: "Alex is back. He looks at the machine. He looks at you. “Did you touch anything?”", textHe: "אלכס חזר. הוא מסתכל על המכונה. הוא מסתכל עליכם. “נגעתם במשהו?”", hint: "Find the other twenty-three, then touch the note again.", hintHe: "מצאו את כל עשרים ושלושה האחרים, ואז געו שוב בפתק." },
};

export const labels: Partial<Record<Part, [string, string]>> = {
  deploy: ["Deploy", "דיפלוי"], tests: ["Tests", "טסטים"], coffeeUp: ["More coffee", "עוד קפה"], coffeeDown: ["Less coffee", "פחות קפה"],
  lever: ["Rollback", "רולבק"], plug: ["Power plug", "תקע החשמל"], light: ["Lamp cord", "חוט המנורה"], calendar: ["Calendar", "לוח שנה"],
  duck: ["Rubber duck", "ברווז גומי"], note: ["Sticky note", "פתק"], sheet: ["Checklist", "רשימה"], drawer: ["Drawer", "מגירה"],
  bug: ["???", "???"], screw0: ["Screw 1", "בורג 1"], screw1: ["Screw 2", "בורג 2"], screw2: ["Screw 3", "בורג 3"], screw3: ["Screw 4", "בורג 4"],
  dns: ["DNS", "DNS"], cache: ["Cache", "מטמון"], fuse: ["Fuse", "נתיך"], play: ["Play", "ניגון"], relic: ["???", "???"],
  glyph0: ["Sun", "שמש"], glyph1: ["Moon", "ירח"], glyph2: ["Bolt", "ברק"], glyph3: ["Drop", "טיפה"],
  keyOK: ["Enter code", "אישור קוד"], keyC: ["Clear code", "מחיקת קוד"],
};
export const reachable = (rig: Rig, part: Part) => part === "bug" ? ventOpen(rig) : part === "relic" ? rig.hatch
  : part.startsWith("glyph") || part === "dns" || part === "cache" || part === "fuse" || part === "play" ? rig.drawer
    : part.startsWith("screw") ? rig.screws[Number(part[5])] : true;
