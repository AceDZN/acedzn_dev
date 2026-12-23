// Record the Signal Lock voices with Inworld text to speech.
//   node --env-file=.env.local scripts/record-signals.mjs [en|he] [station]
//   node --env-file=.env.local scripts/record-signals.mjs voices [language]
// Needs INWORLD_API_KEY, the Base64 key from the Inworld portal.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const key = process.env.INWORLD_API_KEY;
const api = process.env.INWORLD_URL ?? "https://api.inworld.ai";
if (!key) {
  console.error("INWORLD_API_KEY is missing. Add it to .env.local first.");
  process.exit(1);
}
const root = new URL("../", import.meta.url);
const lab = new URL("app/%5Blang%5D/lab/", root);
const out = new URL("public/lab/signal/", root);
const headers = { Authorization: "Basic " + key, "Content-Type": "application/json" };

async function call(path, body) {
  const reply = await fetch(api + path, { headers, ...(body && { method: "POST", body: JSON.stringify(body) }) });
  if (!reply.ok) throw new Error(`Inworld replied ${reply.status}: ${(await reply.text()).slice(0, 300)}`);
  return reply.json();
}
const [first, second] = process.argv.slice(2);
if (first === "voices") {
  const { voices } = await call("/tts/v1/voices" + (second ? "?filter=" + encodeURIComponent("language=" + second) : ""));
  for (const { voiceId, description, tags } of voices) console.log([voiceId, description, tags?.join(", ")].filter(Boolean).join(" | "));
  process.exit();
}

const messages = JSON.parse(await readFile(new URL("tuner-messages.json", lab), "utf8"));
await mkdir(out, { recursive: true });
for (const [index, language] of ["en", "he"].entries()) {
  if (first && first !== language) continue;
  for (const [i, message] of messages.entries()) {
    if (second && Number(second) !== i + 1) continue;
    const { audioContent } = await call("/tts/v1/voice", {
      text: message.style + " " + message.text[index],
      voiceId: (language === "he" && message.voiceHe) || message.voice,
      modelId: "inworld-tts-2",
      language: language === "he" ? "he-IL" : "en-US",
      deliveryMode: "CREATIVE",
      audioConfig: { audioEncoding: "MP3", bitRate: 64000, sampleRateHertz: 24000 },
    });
    if (!audioContent) throw new Error("Inworld sent no audio for " + language + " " + (i + 1));
    await writeFile(new URL(`${language}-${i + 1}.mp3`, out), Buffer.from(audioContent, "base64"));
    console.log("recorded", language, i + 1);
  }
}
// List a language only once all of its stations exist.
const ready = language => {
  const files = messages.map((_, i) => `${language}-${i + 1}.mp3`);
  return files.every(name => existsSync(new URL(name, out))) ? files.map(name => "/lab/signal/" + name) : [];
};
await writeFile(new URL("tuner-voices.json", lab), JSON.stringify({ en: ready("en"), he: ready("he") }, null, 2) + "\n");
