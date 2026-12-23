// Emails contact form messages through Resend. Nothing is stored here.
// CONTACT_FROM must use a domain verified in the Resend account.
const TO = process.env.CONTACT_TO || "web@acedzn.com";
const FROM = process.env.CONTACT_FROM || "acedzn.dev contact form <contact@acedzn.dev>";

const MAX_BODY = 16_000;
const WINDOW = 10 * 60_000;
const MAX_PER_WINDOW = 5;

// Best effort: each server instance keeps its own counts.
const attempts = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  for (const [key, times] of attempts) {
    if (now - times[times.length - 1] > WINDOW) attempts.delete(key);
  }
  const recent = (attempts.get(ip) ?? []).filter(time => now - time < WINDOW);
  if (recent.length >= MAX_PER_WINDOW) return true;
  attempts.set(ip, [...recent, now]);
  return false;
}

function sameOrigin(request: Request) {
  try {
    return new URL(request.headers.get("origin") ?? "").host === request.headers.get("host");
  } catch {
    return false;
  }
}

function fail(error: string, status: number) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("forbidden", 403);

  let input: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return fail("too_large", 413);
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fail("invalid", 400);
    input = parsed as Record<string, unknown>;
  } catch {
    return fail("invalid", 400);
  }

  const text = (key: string) => typeof input[key] === "string" ? input[key].trim() : "";
  const name = text("name").replace(/[\p{Cc}\s]+/gu, " ").trim();
  const email = text("email");
  const message = text("message");
  // "website" is hidden from people. Failing openly means a visitor whose
  // browser autofilled it still gets offered the email draft.
  if (
    text("website") ||
    !name || name.length > 90 ||
    email.length > 254 || !/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]+$/.test(email) ||
    !message || message.length > 3000
  ) return fail("invalid", 400);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (limited(ip)) return fail("rate_limited", 429);

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("Contact form: RESEND_API_KEY is not set");
    return fail("unavailable", 503);
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: email,
        subject: `Hello from ${name}`,
        text: `${message}\n\n${name}\n${email}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error("Contact form: Resend returned", response.status);
      return fail("unavailable", 502);
    }
  } catch (error) {
    console.error("Contact form: Resend request failed", error instanceof Error ? error.name : "");
    return fail("unavailable", 502);
  }
  return Response.json({ ok: true });
}
