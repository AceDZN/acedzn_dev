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
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [draft, setDraft] = useState("");
  const sending = status === "sending";
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name")).trim();
    const reply = String(data.get("email")).trim();
    const message = String(data.get("message")).trim();
    if (!message) {
      const field = form.querySelector("textarea")!;
      field.setCustomValidity(he ? "כתבו הודעה לפני השליחה" : "Write a message before sending.");
      field.reportValidity();
      return;
    }
    const subject = encodeURIComponent(he ? `פנייה מאת ${name}` : `Hello from ${name}`);
    const body = encodeURIComponent(`${message}\r\n\r\n${name}\r\n${reply}`);
    // Kept as a fallback, so a failed send never costs anyone their message.
    setDraft(`mailto:${email}?subject=${subject}&body=${body}`);
    setStatus("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email: reply, message, website: data.get("website") }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) throw new Error();
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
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
      <form className={styles.form} onSubmit={send} onChange={() => setStatus(current => current === "sending" ? current : "idle")}>
        <label>
          <User /><input name="name" readOnly={sending} autoComplete="name" required maxLength={90} pattern=".*\S.*"
            aria-label={he ? "שם" : "Name"} placeholder={he ? "שם" : "Name"} />
        </label>
        <label>
          <Mail /><input name="email" readOnly={sending} type="email" autoComplete="email" required maxLength={254}
            aria-label={he ? "אימייל" : "Email"} placeholder={he ? "אימייל" : "Email"} />
        </label>
        <label>
          <MessageSquare /><textarea name="message" readOnly={sending} required maxLength={1500} onInput={e => e.currentTarget.setCustomValidity("")}
            aria-label={he ? "הודעה" : "Message"} placeholder={he ? "הודעה" : "Message"} />
        </label>
        <div className={styles.trap} aria-hidden="true">
          <input name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <button type="submit" aria-disabled={sending}><Send />{sending ? he ? "שולח…" : "Sending…" : he ? "שליחת הודעה" : "Send message"}</button>
        <p role="status">
          {status === "sent" && (he ? "ההודעה נשלחה, תודה! אחזור אליכם במייל." : "Message sent, thank you! I’ll reply by email.")}
          {status === "failed" && <>{he ? "ההודעה לא נשלחה. " : "Your message didn’t send. "}
            <a href={draft}>{he ? "פתחו אותה כטיוטה במייל" : "Open it as an email draft"}</a>
            {he ? " או כתבו אל " : " or write to "}<a href={`mailto:${email}`}><bdi dir="ltr">{email}</bdi></a>.</>}
        </p>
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
