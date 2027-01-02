// What he types. It is the same in both languages, as code is.
export const code = `// mamad.ts, 02:30
import { coffee, hotspot } from "./shelter";

export async function shipIt(feature: Feature) {
  while (siren.isWailing()) {
    await feature.keepBuilding();
    if (boom.wasClose()) continue;
  }
  return deploy(feature, { fromShelter: true });
}

const eta = allClear.plus("one more minute");

function onInterception(event: Boom) {
  event.preventDefault();
  editor.save();
}

// TODO: leave the shelter, after this commit
const neighbours = building.filter(n => n.asksWhatIAmTyping);
neighbours.forEach(n => n.show("localhost:3000"));

try {
  sleep();
} catch (idea) {
  build(idea);
}

wifi.on("drop", () => hotspot.connect({ bars: 1 }));
battery.on("low", () => panic.schedule("later"));

export const priorities = [
  "family is in the room",
  "laptop is charged",
  "tests are green",
];

function estimate(task: Task) {
  return task.size * sirens.tonight;
}

if (mom.isCalling) answer("yes, I am in the shelter");

const focus = noise.cancel(booms).or(headphones);

describe("the developer", () => {
  it("does not stop", () => {
    expect(shipIt(anything)).resolves.toBeTruthy();
  });
});

export default { uptime: Infinity, sleep: null };
`.trimEnd().split("\n");

export const commits = [
  "works in a shelter", "fix: typo caused by a boom", "feat: offline mode, obviously", "wip: hands still shaking", "chore: save before the next one",
  "fix: the fix from the last siren", "feat: dark mode for dark nights", "refactor: while waiting for the all-clear", "test: survived", "docs: written at 02:30",
];

export type Ask = { icon: string; from: [string, string]; text: [string, string]; reply: [string, string] };
// Everything that comes between a developer and a deadline. English, then Hebrew.
export const asks: Ask[] = [
  { icon: "👩", from: ["Mom", "אמא"], text: ["Are you in the safe room???", "אתה בממ״ד???"], reply: ["Yes, Mom", "כן אמא"] },
  { icon: "🏢", from: ["Building group", "קבוצת הבניין"], text: ["Does anyone know if we can come out yet?", "מישהו יודע אם כבר אפשר לצאת?"], reply: ["Not yet", "עוד לא"] },
  { icon: "📶", from: ["Wi-Fi", "Wi-Fi"], text: ["No signal through 40 cm of concrete.", "אין קליטה דרך 40 ס״מ בטון."], reply: ["Phone hotspot", "נקודה חמה מהטלפון"] },
  { icon: "🔋", from: ["Battery", "סוללה"], text: ["4% left. The charger is in the living room.", "נשארו 4%. המטען בסלון."], reply: ["Borrow a power bank", "לשאול סוללה ניידת"] },
  { icon: "💬", from: ["The PM", "מנהלת המוצר"], text: ["Hey, any ETA on the feature? 🙂", "היי, יש ETA לפיצ׳ר? 🙂"], reply: ["After the siren", "אחרי האזעקה"] },
  { icon: "🧔", from: ["Neighbour, 3rd floor", "השכן מקומה 3"], text: ["What are you typing there all the time?", "מה אתה מקליד שם כל הזמן?"], reply: ["A startup", "סטארטאפ"] },
  { icon: "🤖", from: ["AI suggestion", "הצעת AI"], text: ["// TODO: go to sleep", "// TODO: ללכת לישון"], reply: ["Reject", "לדחות"] },
  { icon: "🐈", from: ["The cat", "החתול"], text: ["Is now sitting on the keyboard.", "התיישב על המקלדת."], reply: ["Move him gently", "להזיז בעדינות"] },
];
