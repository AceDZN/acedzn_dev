// Small shared clock for the gags on the desk. The page writes to it, the
// scene reads it every frame, and nothing here causes a React render.
export type Prop = "head" | "hat" | "mug" | "bug" | "key";

export class Quirks {
  napping = false;
  sleep = 0;
  private marks = { hat: -1e9, sip: -1e9, poke: -1e9, party: -1e9, scare: -1e9, key: -1e9 };
  mark(name: keyof Quirks["marks"]) { this.marks[name] = performance.now(); }
  since(name: keyof Quirks["marks"]) { return (performance.now() - this.marks[name]) / 1000; }
  nap(value: boolean) { this.napping = value; }
  settle(value: number) { this.sleep = value; }
}
export const partyFor = 9;

type Pair = readonly [en: string, he: string];
export const pokes: Pair[] = [
  ["Hi. Yes. I'm real.", "היי. כן. אני אמיתי."],
  ["That tickles the shaders.", "זה מדגדג לי את השיידרים."],
  ["Careful, the mustache is load-bearing.", "זהירות, השפם הוא קיר תומך."],
  ["Have you tried poking the CV instead?", "ניסיתם ללחוץ על קורות החיים במקום?"],
  ["OK. I'm telling my agents about you.", "טוב. אני מספר עליכם לסוכנים שלי."],
  ["I'm working here!", "אני עובד פה!"],
];
export const sips: Pair[] = [
  ["Mmm. Cold. Perfect.", "ממ. קר. מושלם."],
  ["That's the second one.", "זאת השנייה."],
  ["Third cup. I can see sound now.", "כוס שלישית. עכשיו אני רואה צלילים."],
];
export const lines = {
  hat: ["Good day to you.", "יום נפלא גם לכם."],
  lamp: ["It's a lamp, not a strobe.", "זאת מנורה, לא סטרובוסקופ."],
  nap: ["Zzz... ship it... zzz", "זזז... תעלו לפרודקשן... זזז"],
  wake: ["I'm up! I was compiling.", "אני ער! הייתי באמצע קומפילציה."],
  disco: ["Friday deploy! What could go wrong?", "דיפלוי של שישי! מה כבר יכול לקרות?"],
  konami: ["A Master Ball? It's in the battle bag.", "מאסטר בול? הוא מחכה בתיק של הקרב."],
  dare: ["It's right there on the desk. Don't.", "הוא ממש שם על השולחן. לא ללחוץ."],
  prod: ["That key? Not that one. Back in five minutes.", "המפתח הזה? לא אותו. חוזר עוד חמש דקות."],
  signal: ["Shh. Somebody is transmitting.", "ששש. מישהו משדר."],
  squash: ["Not again. Grab the mallet!", "לא שוב. תביאו את הפטיש!"],
  lava: ["Why is the floor warm?", "למה הרצפה חמה?"],
  mamad: ["Red alert. The laptop comes with me.", "צבע אדום. הלפטופ בא איתי."],
  safe: ["False alarm. Probably.", "אזעקת שווא. כנראה."],
  home: ["Did you touch anything?", "נגעתם במשהו?"],
  album: ["You found everything. Want a job?", "מצאתם הכול. רוצים לעבוד יחד?"],
} satisfies Record<string, Pair>;
