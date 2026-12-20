import Image from "next/image";
import { useRef } from "react";
import { GraduationCap, Maximize2, PencilRuler, Users, X } from "lucide-react";
import s from "./goeddy.module.css";

export function offerings(he: boolean) {
  return [
    {
      icon: Users, name: he ? "משפחות" : "Families", url: "https://learn.goeddy.com/",
      action: he ? "ללמוד עם אדי" : "Learn with Eddy",
      image: "lesson",
      alt: he ? "אדי ותלמיד משוחחים על סיפור באנגלית על דוב שיוצא לדוג" : "Eddy and a learner discuss an illustrated story about a bear going fishing",
      text: he ? "ילדים מתרגלים אנגלית בשיחה עם אדי. בשיעור הזה סיפור על דוב שיוצא לדוג הופך לתרגול של זמן עבר."
        : "Kids speak English with Eddy as they play. A story about a fishing trip becomes a lesson in the past tense.",
    },
    {
      icon: GraduationCap, name: he ? "אוניברסיטאות" : "Universities", url: "https://www.goeddy.com/org",
      action: he ? "למערכת הלמידה" : "Explore the LMS",
      image: "lms",
      alt: he ? "דוחות על התקדמות אישית, ממוצע כיתתי וניתוח דיבור" : "Individual progress, class averages and speech insights in the LMS",
      text: he ? "מרצים נותנים משימות דיבור במערכת ניהול הלמידה ועוקבים אחרי ההתקדמות של כל סטודנט ושל הכיתה כולה."
        : "Instructors assign speaking practice in the LMS and track progress for each learner and the whole class.",
    },
    {
      icon: PencilRuler, name: he ? "סטודיו" : "Studio", url: "https://www.goeddy.com/he/studio",
      action: he ? "ליצירת שיעור" : "Create a lesson",
      image: "studio",
      alt: he ? "הגדרת משחק תפקידים בבית קפה בסטודיו של אדי" : "Setting up a café role-play in GoEddy Studio",
      text: he ? "מורים הופכים חומרי לימוד לשיעורים אינטראקטיביים. כאן אדי מתרגל עם הלומדים שיחת היכרות בבית קפה."
        : "Teachers turn their material into interactive lessons. This one asks Eddy to role-play meeting someone at a café.",
    },
  ];
}

export function GoEddy({ he, mode, change }: { he: boolean; mode: number; change: (mode: number) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const choices = offerings(he);
  const current = choices[mode];
  const src = `/lab/goeddy/${current.image}.webp`;
  return (
    <div className={s.preview}>
      <div className={s.credit}>{he
        ? <>כסמנכ״ל הפיתוח ב־<strong>TinyTap</strong> בניתי עם הצוות שלי את GoEddy מאפס, משלב הרעיון ועד לשיעור הראשון.</>
        : <>As VP of R&amp;D at <strong>TinyTap</strong>, I took GoEddy from idea to launch. My team and I built it from scratch.</>}
      </div>
      <div className={s.choices} role="group" aria-label={he ? "מוצרי GoEddy" : "GoEddy products"}>
        {choices.map(({ name, icon: Icon }, i) =>
          <button key={name} aria-pressed={i === mode} onClick={() => change(i)}><Icon />{name}</button>
        )}
      </div>
      <figure className={s.figure}>
        <button className={s.shot} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}
          aria-label={(he ? "הגדלת צילום מסך · " : "Enlarge screenshot · ") + current.name}>
          <Image key={src} src={src} alt={current.alt} unoptimized fill />
          <span><Maximize2 /></span>
        </button>
        <figcaption aria-live="polite">{current.text}</figcaption>
      </figure>
      <dialog className={s.viewer} ref={dialog} aria-label={current.name}>
        <div>
          <strong>GoEddy · {current.name}</strong>
          <button onClick={() => dialog.current?.close()} aria-label={he ? "סגירה" : "Close screenshot"}><X /></button>
        </div>
        <Image src={src} unoptimized width={1260} height={710} alt={current.alt} />
      </dialog>
    </div>
  );
}
