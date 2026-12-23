"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, CircleAlert, LoaderCircle, Mail, MessageSquare, Send, User } from "lucide-react";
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
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed" | "limited">("idle");
  const [draft, setDraft] = useState("");
  const [sender, setSender] = useState({ name: "", email: "" });
  const receipt = useRef<HTMLDivElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const again = useRef(false);
  const sending = status === "sending";
  const failed = status === "failed" || status === "limited";

  // Bring the outcome to the visitor: it may be below the fold on a phone.
  useEffect(() => {
    if (status === "sent") {
      receipt.current?.focus({ preventScroll: true });
      receipt.current?.scrollIntoView({ block: "nearest" });
    }
    if (failed) alert.current?.scrollIntoView({ block: "nearest" });
    if (status === "idle" && again.current) {
      again.current = false;
      nameField.current?.focus();
    }
  }, [status, failed]);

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
      if (response.status === 429) return setStatus("limited");
      if (!response.ok) throw new Error();
      setSender({ name, email: reply });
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
      {status === "sent" ? <div className={styles.sent} ref={receipt} tabIndex={-1} role="group" aria-labelledby="sent-title" aria-describedby="sent-note">
        <i aria-hidden="true"><Check /></i>
        <h2 id="sent-title">{he ? "ההודעה נשלחה!" : "Message sent!"}</h2>
        <p id="sent-note">
          {he ? "תודה, " : "Thanks, "}<bdi>{sender.name}</bdi>{he ? "! אחזור אליכם במייל לכתובת " : "! I’ll reply to "}
          <b><bdi dir="ltr">{sender.email}</bdi></b>{he ? "" : " by email"}.
        </p>
        <button type="button" onClick={() => { again.current = true; setStatus("idle"); }}>{he ? "שליחת הודעה נוספת" : "Send another message"}</button>
      </div> : <form className={styles.form} onSubmit={send} onChange={() => setStatus(current => current === "sending" ? current : "idle")}>
        <label>
          <User /><input ref={nameField} name="name" readOnly={sending} autoComplete="name" required maxLength={90} pattern=".*\S.*"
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
        <div role="alert" ref={alert}>
          {failed && <div className={styles.failed}>
            <CircleAlert aria-hidden="true" />
            <div>
              <strong>{he ? "ההודעה לא נשלחה" : "Your message wasn’t sent"}</strong>
              <p>{status === "limited"
                ? he ? "נשלחו יותר מדי הודעות ברצף. נסו שוב בעוד כמה דקות, או שלחו אותה מהמייל שלכם." : "Too many messages in a row. Try again in a few minutes, or send it from your own email."
                : he ? "הטקסט שלכם עדיין כאן. נסו שוב, או שלחו אותו מהמייל שלכם." : "Your text is still here. Try again, or send it from your own email."}</p>
              <a href={draft}><Mail aria-hidden="true" />{he ? "פתיחה כטיוטה במייל" : "Open as an email draft"}</a>
            </div>
          </div>}
        </div>
        <button type="submit" aria-disabled={sending}>
          {sending ? <LoaderCircle className={styles.spinner} /> : <Send />}
          {sending ? he ? "שולח…" : "Sending…" : failed ? he ? "ניסיון נוסף" : "Try again" : he ? "שליחת הודעה" : "Send message"}
        </button>
      </form>}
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
