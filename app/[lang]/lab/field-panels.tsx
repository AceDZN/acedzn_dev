"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRight, ChartNoAxesColumnIncreasing, ChevronRight, Clock3, Code2,
  Database, FileText, Layers, Mail, MessageSquare, Network, Route, Send,
  Settings, Sparkles, SquareCheck, User, Users, Workflow, X,
} from "lucide-react";
import { SocialLinks } from "@/components/social-links";
import Link from "next/link";
import { href, notes as notePaths } from "./paths";
import { hebrewTitles, titles } from "./rooms";
import styles from "./field.module.css";

type Props = {
  room: "notes" | "contact";
  selection: number;
  onAction: (index: number) => void;
  he: boolean;
  email: string;
  copied: string;
  egg: boolean;
};

function Contact({ selection, onAction, he, email, copied, egg }: Props) {
  const [composed, setComposed] = useState(false);
  function compose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name")).trim();
    const reply = String(data.get("email")).trim();
    const message = String(data.get("message")).trim();
    if (!message) {
      const field = event.currentTarget.querySelector("textarea")!;
      field.setCustomValidity(he ? "כתבו הודעה לפני פתיחת הטיוטה" : "Write a message to open your draft.");
      field.reportValidity();
      return;
    }
    const subject = encodeURIComponent(he ? `פנייה מאת ${name}` : `Hello from ${name}`);
    const body = encodeURIComponent(`${message}\r\n\r\n${name}\r\n${reply}`);
    setComposed(true);
    window.location.assign(`mailto:${email}?subject=${subject}&body=${body}`);
  }

  return (
    <section className={styles.contact} aria-labelledby="room-heading">
      <div className={styles.label}>{he ? "יצירת קשר" : "Contact"}</div>
      <h1 id="room-heading" tabIndex={-1}>
        {he ? <>בואו נבנה <br />משהו יחד.</> : <>Let’s build <br />something.</>}
      </h1>
      <p>{he ? "יש לכם רעיון, פרויקט או הצעה לשיתוף פעולה? אשמח לשמוע מכם."
        : "Got an idea, a project or a collaboration in mind? I’d love to hear from you."}</p>
      <div className={styles.social} dir="ltr">
        <button onClick={() => onAction(0)} aria-label={he ? "העתקת כתובת המייל" : "Copy email address"} title={he ? "העתקת כתובת המייל" : "Copy email address"}>
          <Mail /><span>{email}</span>
        </button>
        <SocialLinks />
        <span role="status" dir="auto">{copied}</span>
      </div>
      <a className={styles.mail} href={`mailto:${email}`}><Mail />{email}</a>
      <form className={styles.form} onSubmit={compose} onChange={() => setComposed(false)}>
        <label>
          <User /><input name="name" autoComplete="name" required maxLength={90} pattern=".*\S.*"
            aria-label={he ? "שם" : "Name"} placeholder={he ? "שם" : "Name"} />
        </label>
        <label>
          <Mail /><input name="email" type="email" autoComplete="email" required maxLength={254}
            aria-label={he ? "אימייל" : "Email"} placeholder={he ? "אימייל" : "Email"} />
        </label>
        <label>
          <MessageSquare /><textarea name="message" required maxLength={1500} onInput={e => e.currentTarget.setCustomValidity("")}
            aria-label={he ? "הודעה" : "Message"} placeholder={he ? "הודעה" : "Message"} />
        </label>
        <button type="submit"><Send />{he ? "פתיחת טיוטה במייל" : "Open email draft"}</button>
        {composed && <p role="status">{he ? "השלימו את השליחה באפליקציית המייל, או כתבו ישירות אל "
          : "Send the draft in your mail app, or write directly to "}<a href={`mailto:${email}`}>{email}</a>.</p>}
      </form>
      <div className={styles.launch}>
        <button onClick={() => onAction(1)} aria-pressed={egg}>
          <i aria-hidden="true" />
          <span>{egg ? he ? "עצירת התיקון" : "Stop repair" : he ? "הכפתור האדום בטוח ללחיצה. בא לכם לנסות?" : "The red button is safe to press. Want to try it?"}</span>
        </button>
        <button disabled={egg} onClick={() => onAction(2)} aria-pressed={selection === 1} dir="ltr"
          aria-label={he ? "הפעלת ארבעה סוכנים" : "Use four agents"}>×{selection === 1 ? 4 : 1}</button>
      </div>
    </section>
  );
}

const noteIcons = [Layers, Network, Workflow, Route];
const nodeIcons = [FileText, Database, Code2, Users, Sparkles, SquareCheck, Settings, ChartNoAxesColumnIncreasing];

const notes = [
  {
    tags: ["LLM", "Agents", "Context", "Systems"],
    stages: ["Instructions", "Domain data", "Tools (MCP)", "User state", "Agent", "Plan", "Act", "Reflect"],
    stagesHe: ["הנחיות", "ידע מקצועי", "כלים", "מצב המשתמש", "סוכן", "תכנון", "פעולה", "בדיקה"],
    lead: "Give a tutor the context a teacher would use.",
    text: "For a Hebrew vocabulary drill, start with the learner’s level, the last missed word and the lesson goal. After each answer, keep the mistake and discard the extra chatter.",
    leadHe: "תנו לסוכן את המידע שמורה היה מבקש.",
    textHe: "בתרגול אוצר מילים בעברית מתחילים ברמת הלומד, במילה האחרונה שבה טעה ובמטרת השיעור. אחרי כל תשובה שומרים את הטעות ומוותרים על שאר השיחה.",
  },
  {
    tags: ["MCP", "Tools", "APIs"],
    stages: ["Tool list", "Permissions", "Server URL", "User scope", "Client", "Discover", "Call", "Validate"],
    stagesHe: ["רשימת כלים", "הרשאות", "כתובת שרת", "גישה", "לקוח", "גילוי", "הפעלה", "אימות"],
    lead: "Keep each server responsible for its own tools.",
    text: "A lesson library and a gradebook can expose separate MCP servers. The client lists their tools by source, requests only the access each task needs and checks the result before using it.",
    leadHe: "כל שרת אחראי לכלים שלו.",
    textHe: "ספריית שיעורים ויומן ציונים יכולים לפעול כשרתי MCP נפרדים. הלקוח מציג את הכלים לפי מקור, מבקש לכל משימה רק את ההרשאות הדרושות ובודק את התוצאה לפני השימוש.",
  },
  {
    tags: ["Agents", "Workflows", "Testing"],
    stages: ["Brief", "Sources", "Test cases", "Rubric", "Editor", "Draft", "Review", "Revise"],
    stagesHe: ["משימה", "מקורות", "מקרי בדיקה", "מחוון", "עורך", "טיוטה", "ביקורת", "תיקון"],
    lead: "Pass a small, testable result between agents.",
    text: "One agent drafts a quiz question. Another checks that exactly one option fits the source. If two choices work, the reviewer returns both with a reason so the writer can fix the ambiguity.",
    leadHe: "העבירו בין הסוכנים תוצר קטן שאפשר לבדוק.",
    textHe: "סוכן אחד מנסח שאלה וסוכן אחר מוודא שרק תשובה אחת מתאימה למקור. אם שתי תשובות נכונות, הבודק מחזיר את שתיהן עם נימוק כדי שהכותב יוכל לחדד את השאלה.",
  },
  {
    tags: ["R3F", "Three.js", "Animation"],
    stages: ["Hand target", "Arm length", "Joint limits", "Elbow guide", "IK solver", "Reach", "Rotate", "Verify"],
    stagesHe: ["יעד כף היד", "אורך הזרוע", "טווח תנועה", "כיוון המרפק", "פתרון IK", "הגעה", "סיבוב", "בדיקה"],
    lead: "Start at the switch and work back to the shoulder.",
    text: "Here in the lab, the fingertip follows a moving switch. The wrist position depends on the grip. The arm lengths then constrain the elbow, and a guide keeps it bending in the right direction.",
    leadHe: "מתחילים במתג וחוזרים ממנו אל הכתף.",
    textHe: "במעבדה הזו קצה האצבע עוקב אחר מתג נע. האחיזה קובעת את מיקום שורש כף היד. אורך חלקי הזרוע מגביל את מיקום המרפק, וכיוון מנחה שומר על כיפוף טבעי.",
  },
];

function Flow({ index, he }: { index: number; he: boolean }) {
  const [active, setActive] = useState(4);
  const labels = he ? notes[index].stagesHe : notes[index].stages;
  function node(i: number) {
    const Icon = nodeIcons[i];
    return <button key={i} onClick={() => setActive(i)} aria-pressed={active === i}
      className={i === 4 ? styles.hub : undefined}><Icon />{labels[i]}</button>;
  }
  return (
    <div className={styles.flow}>
      <svg viewBox="0 0 540 160" preserveAspectRatio="none" aria-hidden="true">
        {[20, 60, 100, 140].map((y, i) =>
          <path key={y} data-lit={active === i} d={`M143 ${y}H177Q190 ${y} 190 ${y + (y < 80 ? 12 : -12)}V80H225`} />)}
        {[28, 80, 132].map((y, i) =>
          <path key={y} data-lit={active === 5 + i} d={`M323 80H346V${y}H393`} />)}
        <path className={styles.arrow} d="M201 74l10 6-10 6z M371 22l10 6-10 6z M371 74l10 6-10 6z M371 126l10 6-10 6z" />
      </svg>
      <div>{[0, 1, 2, 3].map(node)}</div>
      {node(4)}
      <div>{[5, 6, 7].map(node)}</div>
    </div>
  );
}

function Notes({ he, selection }: Props) {
  const list = he ? hebrewTitles : titles;
  const preview = selection < 0;
  const index = preview ? 0 : selection;
  const note = notes[index];
  return (
    <section className={styles.notes} aria-labelledby="room-heading">
      <div className={styles.label}>
        <span>{he ? "מעבדה / רשימות" : "Lab / Notes"}</span>
        <span>{!preview ? (he ? "רשימה נבחרת" : "Active note") : (he ? "רשימות" : "Notes")}</span>
      </div>
      <h1 id="room-heading" tabIndex={-1}>{he ? "רשימות מהשטח." : "Field notes."}</h1>
      <p>{he ? "איך אני מתכנן מערכות, בודק רעיונות ומיישם אותם במעבדה."
        : "How I design systems, test ideas and put them to work in the lab."}</p>
      <div className={styles.list} data-expanded={preview}>
        {list.map((item, i) => {
          const Icon = noteIcons[i];
          return <Link scroll={false} key={item} aria-current={index === i ? (preview ? "true" : "page") : undefined}
            href={href(he, "notes/" + notePaths[i])}
            onClick={() => document.getElementById("room-heading")?.focus({ preventScroll: true })}>
            <Icon />{item}<ChevronRight />
          </Link>;
        })}
      </div>
      <article className={styles.card} key={selection} aria-live="polite">
        <div className={styles.top}>
          {!preview && <Link scroll={false} href={href(he, "notes")} aria-label={he ? "סגירת רשימה" : "Close note"}><X /></Link>}
          <h2>{list[index]}</h2>
          {preview
            ? <Link scroll={false} href={href(he, "notes/" + notePaths[index])}>{he ? "לקריאה" : "Read note"}<ArrowRight /></Link>
            : <a href={he ? "/he/blog" : "/en/blog"}>{he ? "לבלוג" : "Blog"}<ArrowRight /></a>}
        </div>
        <div className={styles.meta}>
          <Clock3 />{he ? "דקת קריאה" : "1 min read"}
          {note.tags.map(tag => <span key={tag}>{tag}</span>)}
        </div>
        <Flow index={index} he={he} />
        <p><strong>{he ? note.leadHe : note.lead}</strong> {!preview && (he ? note.textHe : note.text)}</p>
      </article>
    </section>
  );
}

export function FieldPanels(props: Props) {
  return props.room === "notes" ? <Notes {...props} /> : <Contact {...props} />;
}
