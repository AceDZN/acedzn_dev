"use client";

import { useState, type FormEvent } from "react";
import { Mail, MessageSquare, Send, User } from "lucide-react";
import { SocialLinks } from "@/components/social-links";
import styles from "./field.module.css";

type Props = {
  selection: number;
  onAction: (index: number) => void;
  he: boolean;
  email: string;
  copied: string;
  egg: boolean;
};

export function Contact({ selection, onAction, he, email, copied, egg }: Props) {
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
      <div className={styles.social}>
        <button onClick={() => onAction(0)} aria-label={he ? "העתקת כתובת המייל" : "Copy email address"} title={he ? "העתקת כתובת המייל" : "Copy email address"}>
          <Mail /><span dir="ltr">{email}</span>
        </button>
        <SocialLinks />
        <span role="status" dir="auto">{copied}</span>
      </div>
      <a className={styles.mail} href={`mailto:${email}`}><Mail /><bdi dir="ltr">{email}</bdi></a>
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
          : "Send the draft in your mail app, or write directly to "}<a href={`mailto:${email}`}><bdi dir="ltr">{email}</bdi></a>.</p>}
      </form>
      <div className={styles.launch}>
        <button onClick={() => onAction(1)} aria-pressed={egg}>
          <i aria-hidden="true" />
          <span>{egg ? he ? "עצירת התיקון" : "Stop repair" : he ? "אפשר ללחוץ על הכפתור האדום בלי חשש. ננסה?" : "The red button is safe to press. Want to try it?"}</span>
        </button>
        <button disabled={egg} onClick={() => onAction(2)} aria-pressed={selection === 1} dir="ltr"
          aria-label={he ? "הפעלת ארבעה סוכנים" : "Use four agents"}>×{selection === 1 ? 4 : 1}</button>
      </div>
    </section>
  );
}
