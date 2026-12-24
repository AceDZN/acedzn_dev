import {
  AdditiveBlending, BoxGeometry, CatmullRomCurve3, Color, CylinderGeometry, Group, InstancedMesh, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, TubeGeometry, Vector2, Vector3,
  type BufferGeometry, type Material, type Raycaster, type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { benchTop, enamel, liveCanvas, texture } from "./game-bench";
import { insects } from "./insects";
import type { Outing } from "./outing";
import { codes, notes, patience, ventOpen, years, type Ending, type Glyph, type Part, type Rig } from "./prod";
import { paperStock, randomStream } from "./workshop-model";

const { damp, clamp, lerp, smoothstep } = MathUtils;
type At = [number, number, number];
export type Look = { yaw: number; pitch: number };
export type View = { rig: Rig; ending?: Ending; since: number; idle: number };
const paint = texture;
const mono = "ui-monospace, Menlo, Consolas, monospace";

function centered(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, wide: number, weight = 800) {
  c.font = `${weight} ${size}px ${mono}`;
  const fit = Math.min(1, wide / c.measureText(text).width);
  if (fit < 1) c.font = `${weight} ${size * fit}px ${mono}`;
  c.fillText(text, x, y);
}

// The monitor is a tiny stage of its own. It repaints a few times a second.
const W = 640, H = 420;
// Four stamped symbols: sun, moon, bolt and drop.
function glyph(c: CanvasRenderingContext2D, id: Glyph, x: number, y: number, r: number, color: string) {
  c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = color; c.lineWidth = .2; c.lineCap = "round"; c.beginPath();
  if (id === 0) { c.arc(0, 0, .46, 0, 7); c.fill(); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(Math.cos(a) * .7, Math.sin(a) * .7); c.lineTo(Math.cos(a) * .96, Math.sin(a) * .96); } c.stroke(); }
  else if (id === 1) { c.arc(-.05, 0, .86, .7, 5.58); c.quadraticCurveTo(-.18, 0, .6, .55); c.fill(); }
  else if (id === 2) { c.moveTo(.25, -1); c.lineTo(-.6, .16); c.lineTo(-.06, .16); c.lineTo(-.25, 1); c.lineTo(.6, -.2); c.lineTo(.06, -.2); c.fill(); }
  else { c.moveTo(0, -1); c.bezierCurveTo(.2, -.5, .66, -.05, .66, .3); c.arc(0, .3, .66, 0, Math.PI); c.bezierCurveTo(-.66, -.05, -.2, -.5, 0, -1); c.fill(); }
  c.restore();
}

function show(c: CanvasRenderingContext2D, he: boolean, { rig, ending, since, idle }: View, t: number) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.direction = he ? "rtl" : "ltr";
  // Keep the picture clear of the round corners of the tube.
  c.setTransform(.87, 0, 0, .87, W * .065, H * .065);
  c.fillStyle = "#04140f";
  c.fillRect(-W, -H, W * 3, H * 3);
  const title = (text: string, color: string, y = 92, size = 46) => { c.fillStyle = color; centered(c, text, W / 2, y, size, W - 70); };
  const p = clamp(since / 2.6, 0, 1);
  if (ending === "friday") {
    c.fillStyle = "#2b0505"; c.fillRect(-W, -H, W * 3, H * 3);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = "#1b1b22"; c.fillRect(70 + i * 104, 190, 84, 230);
      for (let k = 0; k < 5; k++) { c.fillStyle = Math.sin(t * 9 + i * 3 + k) > 0 ? "#ff4b2b" : "#5a1410"; c.fillRect(82 + i * 104, 210 + k * 38, 60, 10); }
    }
    for (let i = 0; i < 46; i++) {
      const x = (i * 97) % W, high = (70 + 130 * p) * (.5 + .5 * Math.abs(Math.sin(t * 6 + i * 1.7)));
      c.fillStyle = ["#ff3a12", "#ff8a1c", "#ffd23c"][i % 3];
      c.beginPath(); c.moveTo(x - 24, H); c.quadraticCurveTo(x - 8, H - high * .6, x + 8 * Math.sin(t * 8 + i), H - high); c.quadraticCurveTo(x + 12, H - high * .5, x + 24, H); c.fill();
    }
    title(he ? "שישי 16:59" : "FRI 16:59", "#fff", 74, 62);
    title(he ? "418 התראות" : "418 NEW ALERTS", Math.sin(t * 10) > 0 ? "#ffd23c" : "#ff6b4a", 140, 34);
  } else if (ending === "coffee") {
    c.fillStyle = "#f3dfbd"; c.fillRect(-W, -H, W * 3, H * 3);
    const level = H * (1 - .8 * p);
    c.fillStyle = "#6b3a16"; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) c.lineTo(x, level + 12 * Math.sin(x / 50 + t * 5));
    c.lineTo(W, H); c.fill();
    c.fillStyle = "#d8a86a"; for (let i = 0; i < 22; i++) { c.beginPath(); c.arc((i * 83 + t * 20) % W, level + 10 * Math.sin(i + t * 4), 9 + i % 4 * 3, 0, 7); c.fill(); }
    title("11 / 10", p > .75 ? "#fff" : "#4b230a", 210, 110);
  } else if (ending === "plug") {
    c.fillStyle = "#000"; c.fillRect(-W, -H, W * 3, H * 3);
    const wide = Math.max(0, 1 - since * 2.4) * W, high = Math.max(3, (1 - since * 7) * H);
    c.fillStyle = "#eafff4"; if (since < 1.1) c.fillRect((W - wide) / 2, (H - high) / 2, Math.max(4, wide), high);
  } else if (ending === "moth") {
    c.fillStyle = "#eadfc2"; c.fillRect(-W, -H, W * 3, H * 3);
    c.strokeStyle = "#6f8fb055"; c.lineWidth = 2; for (let y = 50; y < H; y += 38) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.fillStyle = "#3b3226"; centered(c, he ? "09/09/1947 · ממסר 70, לוח F" : "9/9/1947 · Relay #70, Panel F", W / 2, 70, 30, W - 80, 600);
    c.save(); c.translate(W / 2, 220); c.scale(1.1, 1.1); c.rotate(.12 * Math.sin(t * 12) * (1 - p));
    c.fillStyle = "#c9b48699"; c.fillRect(-120, -24, 240, 46);
    c.fillStyle = "#0f7d55"; c.beginPath(); c.ellipse(-20, 8, 26, 48, .1, 0, 7); c.ellipse(20, 8, 26, 48, -.1, 0, 7); c.fill();
    c.fillStyle = "#17181c"; c.beginPath(); c.arc(0, -46, 20, 0, 7); c.fill();
    c.strokeStyle = "#17181c"; c.lineWidth = 6; for (const x of [-1, 1]) for (const y of [-12, 14, 40]) { c.beginPath(); c.moveTo(x * 34, y); c.lineTo(x * 66, y + 12 * Math.sin(t * 9 + y)); c.stroke(); } c.restore();
    c.fillStyle = "#3b3226"; centered(c, he ? "נמצא באג. אמיתי." : "Found a bug. A real one.", W / 2, 360, 34, W - 80, 700);
  } else if (ending === "rollback") {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#ff7a3c"); g.addColorStop(1, "#ffd98a"); c.fillStyle = g; c.fillRect(-W, -H, W * 3, H * 3);
    c.fillStyle = "#59323a"; c.beginPath(); c.moveTo(380, 330); c.lineTo(490, 130); c.lineTo(530, 130); c.lineTo(640, 330); c.fill();
    c.fillStyle = "#ff3d1c"; for (let i = 0; i < 12; i++) { const a = (t * .8 + i / 12) % 1; c.beginPath(); c.arc(510 + (i % 5 - 2) * 40 * a, 130 - 110 * a + 130 * a * a, 9 * (1 - a) + 3, 0, 7); c.fill(); }
    c.fillStyle = "#3f7a35"; c.fillRect(0, 330, W, 90);
    const x = -120 + 290 * p, bob = Math.abs(Math.sin(t * 6)) * 9;
    c.fillStyle = "#24502a"; for (const [a, b, w2, h2] of [[70, 0, 70, 44], [60, 34, 50, 100], [0, 74, 90, 60], [-50, 60, 60, 26], [20, 124, 20, 46], [58, 124, 20, 46], [104, 74, 26, 10]]) c.fillRect(x + a, 160 - bob + b, w2, h2);
    c.fillStyle = "#fff"; c.fillRect(x + 108, 170 - bob, 10, 10);
    title(years[4], "#421708", 60, 48);
  } else if (ending === "lost") {
    c.fillStyle = "#fff"; c.fillRect(-W, -H, W * 3, H * 3);
    c.textAlign = he ? "right" : "left"; c.fillStyle = "#222"; c.font = `600 54px Georgia, serif`; c.fillText("404", he ? W - 40 : 40, 80);
    c.font = "26px Georgia, serif"; c.fillText(he ? "הסוף המבוקש לא נמצא בשרת הזה." : "The requested ending was not found.", he ? W - 40 : 40, 150);
    c.fillStyle = "#777"; c.font = "20px Georgia, serif"; c.fillText(he ? "נסו סוף אחר." : "Try another ending.", he ? W - 40 : 40, 200);
  } else if (ending === "leet") {
    c.direction = "ltr"; c.font = `700 20px ${mono}`;
    for (let x = 0; x < 32; x++) for (let y = 0; y < 21; y++) {
      const trail = ((t * (5 + x * 7 % 6) + x * 13) % 30) - y;
      if (trail < 0 || trail > 14) continue;
      c.fillStyle = trail < 1 ? "#eafff0" : `rgba(50,255,120,${1 - trail / 14})`;
      c.fillText(String.fromCharCode(48 + (x * 31 + y * 17 + Math.floor(t * 9)) % 74), 10 + x * 20, 12 + y * 20);
    }
    c.fillStyle = "#020c06e8"; c.fillRect(110, 155, 420, 110); c.strokeStyle = "#3dff84"; c.lineWidth = 4; c.strokeRect(110, 155, 420, 110);
    c.direction = he ? "rtl" : "ltr"; title(he ? "הגישה אושרה" : "ACCESS GRANTED", "#7dffad", 212, 42);
  } else if (ending === "nothing") {
    title(he ? "1,285 ימים" : "1,285 DAYS", "#8dffc4", 150, 84);
    title(he ? "ושום דבר לא נשבר" : "AND NOTHING BROKE", "#4fc991", 240, 38);
    c.strokeStyle = "#8dffc4"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(W / 2 - 34, 326); c.lineTo(W / 2 - 8, 352); c.lineTo(W / 2 + 40, 296); c.stroke();
  } else if (ending === "duck") {
    c.fillStyle = "#4db4e6"; c.fillRect(-W, -H, W * 3, H * 3);
    c.fillStyle = "#ffd426"; c.beginPath(); c.arc(W / 2, 250, 60 + 190 * p, 0, 7); c.fill();
    const k = .4 + p; for (const x of [-60, 60]) { c.fillStyle = "#fff"; c.beginPath(); c.arc(W / 2 + x * k, 210, 30 * k, 0, 7); c.fill(); c.fillStyle = "#111"; c.beginPath(); c.arc(W / 2 + x * k, 210, 15 * k, 0, 7); c.fill(); }
    c.fillStyle = "#ff8a1c"; c.beginPath(); c.ellipse(W / 2, 275, 72 * k, 26 * k, 0, 0, 7); c.fill();
  } else if (ending === "shipped") {
    c.fillStyle = "#0b1d3a"; c.fillRect(-W, -H, W * 3, H * 3);
    c.fillStyle = "#fff"; for (let i = 0; i < 40; i++) c.fillRect((i * 137) % W, (i * 71 + t * 160) % H, 3, 3 + 14 * p);
    c.save(); c.translate(W / 2, 260 - 150 * p * p + 4 * Math.sin(t * 40)); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(0, -78); c.quadraticCurveTo(34, -34, 26, 34); c.lineTo(-26, 34); c.quadraticCurveTo(-34, -34, 0, -78); c.fill(); c.beginPath(); c.moveTo(-26, 4); c.lineTo(-52, 46); c.lineTo(52, 46); c.lineTo(26, 4); c.fill(); c.fillStyle = "#666"; c.beginPath(); c.arc(0, -20, 11, 0, 7); c.fill(); c.fillStyle = "#ccc"; c.beginPath(); c.moveTo(-16, 50); c.lineTo(0, 86 + 16 * Math.sin(t * 40)); c.lineTo(16, 50); c.fill(); c.restore();
    title(he ? "עלה לאוויר. 0 באגים" : "SHIPPED. 0 BUGS", "#7dffad", 366, 46);
  } else if (ending === "teapot") {
    c.strokeStyle = c.fillStyle = "#fff"; c.lineWidth = 9; c.save(); c.translate(W / 2, 190); c.rotate(-.42 * p);
    c.beginPath(); c.ellipse(0, 20, 92, 70, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-86, 0); c.quadraticCurveTo(-150, -8, -158, -66); c.stroke(); c.beginPath(); c.arc(96, 14, 40, -1.4, 1.5); c.stroke(); c.beginPath(); c.ellipse(0, -48, 44, 10, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(0, -66, 9, 0, 7); c.fill(); c.restore();
    for (let i = 0; i < 9; i++) c.fillRect(146 + 4 * Math.sin(i), 190 + ((i * 26 + t * 150) % 200), 5, 16 * p);
    title(he ? "418 · אני קומקום" : "418 · I AM A TEAPOT", "#fff", 366, 42);
  } else if (ending === "semicolon") {
    c.textAlign = "left"; c.direction = "ltr"; c.font = `600 26px ${mono}`;
    for (let i = 0; i < 9; i++) { c.fillStyle = i === 4 ? "#fff" : "#3f7f66"; c.fillText(38 + i + "  " + ["", "  if (coffee) {", "    work()", "  }", "  return happiness", "}", "", "// TODO", "// TODO: the TODO"][i], 40, 44 + i * 42); }
    if (Math.sin(t * 5) > -.3) { c.fillStyle = "#fff"; c.fillRect(424, 192, 30, 42); c.fillStyle = "#04140f"; c.fillText(";", 431, 212); }
  } else if (ending === "alive") {
    const x = 60 * Math.sin(t * .8), lid = Math.sin(t * .9) > .96 ? .08 : smoothstep(p, 0, .4);
    c.strokeStyle = "#8dffc4"; c.lineWidth = 7; c.beginPath(); c.ellipse(W / 2, 180, 190, 104 * lid, 0, 0, 7); c.stroke(); c.save(); c.clip();
    c.fillStyle = "#4fc991"; c.beginPath(); c.arc(W / 2 + x, 180, 76, 0, 7); c.fill(); c.fillStyle = "#02100b"; c.beginPath(); c.arc(W / 2 + x, 180, 38, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(W / 2 + x + 18, 160, 12, 0, 7); c.fill(); c.restore();
    title(he ? "שלום. סוף סוף." : "HELLO. FINALLY.", "#c6ffe2", 356, 44);
  } else if (ending === "force") {
    c.lineWidth = 8; for (let i = 0; i < 6; i++) { const x = 70 + i * 100, gone = i > 1 && p > i * .12; c.strokeStyle = c.fillStyle = gone ? "#28503f" : "#8dffc4"; const y = 170 + (gone ? 120 * (p - i * .12) ** 2 * 3 : 0); c.beginPath(); c.arc(x, y, 18, 0, 7); c.fill(); if (i < 5) { c.beginPath(); c.moveTo(x + 24, y); c.lineTo(x + 76, y); c.stroke(); } }
    title("push --force", "#fff", 70, 46); title(he ? "ההיסטוריה שוכתבה" : "HISTORY REWRITTEN", "#c6ffe2", 356, 38);
  } else if (ending === "y2k") {
    for (let k = 0; k < 4; k++) { const a = (t * .5 + k * .27) % 1, x = 110 + k * 145, y = 130 + 40 * Math.sin(k * 9); c.fillStyle = `rgba(255,255,255,${1 - a})`; for (let i = 0; i < 16; i++) c.fillRect(x + Math.cos(i * .393) * 90 * a, y + Math.sin(i * .393) * 90 * a + 30 * a * a, 6, 6); }
    title(p < .45 ? "31/12/99 23:59" : "01/01/00", "#fff", 240, 70); title(p < .45 ? "" : he ? "שנת 1900 שמחה" : "HAPPY NEW YEAR 1900", "#c6ffe2", 340, 40);
  } else if (ending === "dns") {
    c.textAlign = "left"; c.direction = "ltr"; c.font = `600 24px ${mono}`; c.fillStyle = "#4fc991";
    ["network ....... OK", "servers ....... OK", "database ...... OK", "it can't be DNS  OK"].forEach((line, i) => { if (since > i * .45) c.fillText(line, 120, 60 + i * 42); });
    c.textAlign = "center"; c.direction = he ? "rtl" : "ltr"; if (since > 2) title(he ? "זה היה DNS" : "IT WAS DNS", "#fff", 310, 84);
  } else if (ending === "cache") {
    for (let i = 0; i < 60; i++) { const x = 40 + i % 12 * 48, y = 50 + Math.floor(i / 12) * 40, swept = i % 12 * 48 + 40 < p * 1.3 * W; c.fillStyle = swept ? "#0d3a2a" : "#8dffc4"; c.fillRect(x, y, 38, 30); }
    title(p > .7 ? he ? "תוקן כבר ביום שלישי" : "FIXED SINCE TUESDAY" : he ? "מנקים..." : "CLEARING...", "#fff", 330, 44);
  } else if (ending === "dark") {
    c.fillStyle = "#010302"; c.fillRect(-W, -H, W * 3, H * 3); for (let i = 0; i < 50; i++) { c.fillStyle = `rgba(255,255,255,${.25 + .25 * Math.sin(i * 7 + t)})`; c.fillRect((i * 137) % W, (i * 71) % 300, 2, 2); }
    c.fillStyle = "#8dffc4"; c.fillRect(120 + 420 * p, 270 - 200 * p * p, 8, 4); if (p > .8) title(he ? "אף אחד לא ראה" : "NOBODY SAW A THING", "#3f7f66", 356, 34);
  } else if (ending === "sudo") {
    c.textAlign = "left"; c.direction = "ltr"; c.font = `700 30px ${mono}`; c.fillStyle = "#8dffc4"; c.fillText("$ sudo make coffee".slice(0, Math.floor(since * 14)), 60, 80); if (since > 1.6) c.fillText("OK.", 60, 128);
    c.textAlign = "center"; if (since > 2.1) { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(250, 290); c.lineTo(236, 200); c.lineTo(284, 244); c.lineTo(320, 184); c.lineTo(356, 244); c.lineTo(404, 200); c.lineTo(390, 290); c.fill(); title("root@prod", "#c6ffe2", 350, 46); }
  } else if (ending === "memory") {
    for (let i = 0; i < 4; i++) { const lift = 14 * Math.max(0, Math.sin(t * 4 - i * .9)); glyph(c, i as Glyph, 110 + i * 140, 170 - lift, 46, "#fff"); }
    title(he ? "0 בתים דלפו" : "0 BYTES LEAKED", "#c6ffe2", 340, 50);
  } else if (ending === "legacy") {
    c.fillStyle = "#e9f6ee"; c.beginPath(); c.moveTo(110, 60); c.lineTo(570, 60); c.lineTo(570, 280); c.lineTo(70, 280); c.lineTo(70, 100); c.fill(); c.fillStyle = "#02100b";
    for (let x = 0; x < 30; x++) for (let y = 0; y < 8; y++) if ((x * 31 + y * 17 + x * y) % 5 === 0 && x / 30 < p * 1.4) c.fillRect(92 + x * 15.4, 84 + y * 23, 8, 15);
    title(he ? "1974 · לא להוריד" : "1974 · DO NOT REMOVE", "#c6ffe2", 346, 40);
  } else if (ending === "flaky") {
    for (let i = 0; i < 40; i++) { const pass = Math.sin(i * 12.9 + Math.floor(t * 1.6 + i * .21) * 4.1) > -.2; c.strokeStyle = pass ? "#8dffc4" : "#2c6a50"; c.lineWidth = 6; const x = 62 + i % 10 * 57, y = 60 + Math.floor(i / 10) * 56; c.beginPath(); if (pass) { c.moveTo(x - 13, y); c.lineTo(x - 3, y + 10); c.lineTo(x + 14, y - 12); } else { c.moveTo(x - 10, y - 10); c.lineTo(x + 10, y + 10); c.moveTo(x + 10, y - 10); c.lineTo(x - 10, y + 10); } c.stroke(); }
    title(he ? "עבר (ברוב הפעמים)" : "PASSED (MOSTLY)", "#fff", 340, 44);
  } else if (ending === "deadline") {
    c.save(); c.beginPath(); c.rect(170, 60, 300, 200); c.clip(); const roll = since * 3 + since * since * 1.4; for (let i = -1; i < 3; i++) { c.fillStyle = "#fff"; c.font = `800 170px ${mono}`; c.fillText(String((13 + Math.floor(roll) + i) % 31 + 1), W / 2, 170 + (i - roll % 1) * 200); } c.restore();
    c.strokeStyle = "#8dffc4"; c.lineWidth = 6; c.strokeRect(170, 60, 300, 200); title(he ? "אותו היקף. מועד חדש." : "SAME SCOPE. NEW DATE.", "#c6ffe2", 340, 38);
  } else if (ending === "back") {
    title(he ? "אלכס חזר" : "ALEX IS BACK", "#fff", 120, 76); title(he ? "“נגעתם במשהו?”" : "“DID YOU TOUCH ANYTHING?”", "#c6ffe2", 220, 38); title("24/24", "#8dffc4", 330, 92);
  } else {
    const back = rig.pulls > 0;
    c.textAlign = "start"; c.fillStyle = "#4fc991"; c.font = `700 24px ${mono}`;
    c.fillText("PROD-1", he ? W - 30 : 30, 36);
    c.textAlign = "end"; c.fillText(back ? years[rig.pulls] : rig.day ? he ? "יום שני 09:00" : "MON 09:00" : he ? "יום שישי 16:58" : "FRI 16:58", he ? 30 : W - 30, 36);
    c.textAlign = "center";
    title(back ? years[rig.pulls] : he ? "1,284 ימים" : "1,284 DAYS", "#8dffc4", 122, 80);
    title(he ? "בלי תקלות" : "WITHOUT AN INCIDENT", "#4fc991", 186, 28);
    c.strokeStyle = "#4dffa0"; c.lineWidth = 4; c.beginPath();
    for (let x = 0; x <= W; x += 5) { const q = ((x / W * 3 - t * .55) % 1 + 1) % 1; c.lineTo(x, 260 - (q > .45 && q < .5 ? 55 * Math.sin((q - .45) / .05 * Math.PI) : q >= .5 && q < .55 ? -28 * Math.sin((q - .5) / .05 * Math.PI) : 0)); }
    c.stroke();
    const line = rig.note && (rig.note !== "back" || back) ? notes[rig.note][he ? 1 : 0] : rig.code ? "> " + rig.code.padEnd(4, "_") : idle > patience - 9 ? he ? "כל הכבוד... עוד קצת..." : "GOOD... KEEP GOING..." : he ? "נא לא לגעת בכלום" : "PLEASE DO NOT TOUCH ANYTHING";
    c.fillStyle = "#0d3a2a"; c.fillRect(24, 322, W - 48, 70);
    title(line, rig.note === "tests" || rig.note === "coffee" || rig.note === "wrong" || rig.note === "locked" || rig.note === "forget" ? "#ff9b7a" : "#c6ffe2", 358, 32);
  }
  // One phosphor per mood. The gun can only draw in a single colour.
  c.globalCompositeOperation = "color";
  c.fillStyle = ending === "friday" ? "#ff4a22" : ending === "coffee" || ending === "rollback" || ending === "moth" || ending === "duck" ? "#ffab3d" : ending === "lost" ? "#b9d3ff" : "#4dffa8";
  c.fillRect(-W, -H, W * 3, H * 3);
  c.globalCompositeOperation = "source-over";
  // Scan lines and a soft vignette.
  c.fillStyle = "#00000030";
  for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.5);
  const shade = c.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62);
  shade.addColorStop(0, "#0000"); shade.addColorStop(1, "#000a");
  c.fillStyle = shade; c.fillRect(-W, -H, W * 3, H * 3);
}

// Four scratched, turned and moulded finishes. Built once per machine.
function finishes() {
  const random = randomStream();
  const scratch = paint(512, 512, c => {
    c.fillStyle = "#808080"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { c.fillStyle = random() > .5 ? "#ffffff16" : "#00000018"; c.fillRect(random() * 560 - 48, random() * 512, 40 + random() * 200, .6 + random()); }
    for (let i = 0; i < 90; i++) { c.strokeStyle = "#ffffff50"; c.lineWidth = .5 + random(); const x = random() * 512, y = random() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (random() - .5) * 90, y + (random() - .5) * 90); c.stroke(); }
  }, true);
  const metal = (color: string, roughness: number) => new MeshStandardMaterial({ color, roughness, metalness: .9, roughnessMap: scratch, bumpMap: scratch, bumpScale: .25, envMapIntensity: 1.5 });
  const gloss = (color: string, roughness = .3) => new MeshPhysicalMaterial({ color, roughness, clearcoat: 1, clearcoatRoughness: .16, envMapIntensity: 1.3 });
  return {
    body: enamel("#4d665d", 1), hood: enamel("#56706a", 2), plate: enamel("#2c2e2d", 3),
    steel: metal("#c9c2b8", .5), brass: metal("#c98f45", .46), iron: metal("#4a4644", .8),
    bakelite: gloss("#1a1210", .34), red: gloss("#a80e08", .24), ivory: gloss("#d9c8a4", .42), oxblood: gloss("#5a130d", .3), moss: gloss("#23503a", .3),
    rubber: new MeshPhysicalMaterial({ color: "#f0ac12", roughness: .4, clearcoat: .45, clearcoatRoughness: .38, sheen: .5, sheenColor: new Color("#ffdf7e") }),
    bill: new MeshPhysicalMaterial({ color: "#d5500c", roughness: .42, clearcoat: .4, clearcoatRoughness: .35 }),
    cable: new MeshStandardMaterial({ color: "#15110f", roughness: .7 }), void: new MeshStandardMaterial({ color: "#030202", roughness: 1 }),
  };
}

export function prodMachine(he: boolean) {
  const base = new Group();
  base.position.set(0, benchTop, .02);
  base.scale.setScalar(.15);
  // The cabinet stands on a steel drawer.
  const lift = .5, root = new Group();
  root.position.y = lift;
  base.add(root);
  const owned: { dispose: () => void }[] = [];
  const own = <T extends { dispose: () => void }>(item: T) => { owned.push(item); return item; };
  const m = finishes(), swarm = own(insects());
  const box = (size: At, r = .03, s = 3) => new RoundedBoxGeometry(...size, s, r);
  const rod = (r: number, h: number, r2 = r, sides = 40) => new CylinderGeometry(r, r2, h, sides);
  // A lathe only faces outward when its profile runs bottom to top, so turn the others around.
  const turned = (profile: [number, number][], sides = 48) => {
    const area = profile.reduce((sum, [x, y], i) => { const [nx, ny] = profile[(i + 1) % profile.length]; return sum + x * ny - nx * y; }, 0);
    const points = profile.map(([x, y]) => new Vector2(x, y));
    return new LatheGeometry(area < 0 ? points.reverse() : points, sides);
  };
  const group = (at: At, parent: Object3D = root) => { const g = new Group(); g.position.set(...at); parent.add(g); return g; };
  const mesh = (geometry: BufferGeometry, material: Material, at: At, parent: Object3D = root, part?: Part) => {
    const item = new Mesh(geometry, material);
    item.position.set(...at);
    item.castShadow = item.receiveShadow = true;
    if (part) item.userData.part = part;
    parent.add(item);
    return item;
  };
  // Lathe profiles stand on Y. Most parts here face the player.
  const facing = (item: Mesh) => { item.rotation.x = Math.PI / 2; return item; };
  const ghost = own(new MeshBasicMaterial({ visible: false }));
  const target = (part: Part, size: At, at: At, parent: Object3D = root) => { const item = mesh(new BoxGeometry(...size), ghost, at, parent, part); item.castShadow = item.receiveShadow = false; return item; };
  function decal(w: number, h: number, map: Texture, at: At, parent: Object3D = root, lit = false, part?: Part) {
    own(map);
    const material = own(lit ? new MeshBasicMaterial({ map, transparent: true, toneMapped: false }) : new MeshStandardMaterial({ map, transparent: true, roughness: .72, polygonOffset: true, polygonOffsetFactor: -2 }));
    const item = mesh(new PlaneGeometry(w, h), material, at, parent, part);
    item.castShadow = false;
    return item;
  }
  // Riveted name plates, stamped and filled with paint.
  const label = (text: string, w: number, h: number, at: At, parent: Object3D = root, warn = false) => {
    const item = decal(w + .1, h + .06, paint(Math.round((w + .1) * 420), Math.round((h + .06) * 420), c => {
      const { width, height } = c.canvas, g = c.createLinearGradient(0, 0, width, height);
      for (const [at, color] of (warn ? [[0, "#b13423"], [1, "#7a1b10"]] : [[0, "#c9a067"], [.45, "#a77b42"], [1, "#7d5629"]]) as [number, string][]) g.addColorStop(at, color);
      c.fillStyle = g; c.beginPath(); c.roundRect(1, 1, width - 2, height - 2, 7); c.fill();
      c.strokeStyle = "#2a170988"; c.lineWidth = 2; c.stroke();
      c.textAlign = "center"; c.textBaseline = "middle"; c.direction = he ? "rtl" : "ltr";
      const size = h * 420 * .84;
      c.fillStyle = "#ffe9bd70"; centered(c, text, width / 2, height * .53 + 1.6, size, width * .84);
      c.fillStyle = warn ? "#fff1d8" : "#1e1008"; centered(c, text, width / 2, height * .53, size, width * .84);
    }), at, parent);
    const finish = item.material as MeshStandardMaterial;
    finish.metalness = warn ? .1 : .55; finish.roughness = .42;
    return item;
  };
  const bolt = (at: At, parent: Object3D, r = .035, turn = .6) => {
    const g = group(at, parent);
    facing(mesh(turned([[0, .03], [r * .7, .028], [r, .014], [r, 0]], 20), m.brass, [0, 0, 0], g));
    const cut = mesh(new BoxGeometry(r * 1.5, r * .26, .008), m.void, [0, 0, .028], g);
    cut.rotation.z = turn; cut.castShadow = false;
    return g;
  };

  // Cabinet: a pressed steel case on rubber feet, with a bolted instrument panel
  mesh(box([3.8, 1.42, 1.6], .1, 5), m.body, [0, .85, 0]);
  mesh(box([3.86, .1, 1.66], .045), m.steel, [0, .2, 0]);
  mesh(box([3.6, 1.24, .08], .035), m.plate, [0, .85, .79]);
  for (const [w, h, x, y] of [[3.64, .035, 0, 1.48], [3.64, .035, 0, .22], [.035, 1.28, -1.81, .85], [.035, 1.28, 1.81, .85]]) mesh(box([w, h, .05], .014), m.brass, [x, y, .82]);
  for (const x of [-1.6, 1.6]) for (const z of [-.6, .6]) mesh(turned([[0, 0], [.13, 0], [.15, .05], [.11, .16], [0, .16]], 28), m.cable, [x, 0, z]);

  // The drawer. Its instrument tray tilts up once it is out.
  mesh(box([3.92, .05, 1.72], .02), m.steel, [0, lift - .025, 0], base);
  mesh(box([3.92, .05, 1.72], .02), m.iron, [0, .035, 0], base);
  mesh(box([3.92, .42, .05], .02), m.body, [0, .25, -.83], base);
  for (const x of [-1.93, 1.93]) mesh(box([.05, .42, 1.7], .02), m.body, [x, .25, 0], base);
  mesh(box([3.8, .4, .01], .004), m.void, [0, .25, -.6], base);
  const drawer = group([0, .25, 0], base);
  mesh(box([3.78, .36, .06], .022), m.plate, [0, 0, .83], drawer, "drawer");
  mesh(box([3.66, .02, 1.5], .006), m.iron, [0, -.16, .06], drawer);
  for (const x of [-1.83, 1.83]) mesh(box([.02, .28, 1.5], .006), m.steel, [x, -.03, .06], drawer);
  { const pull = mesh(new TorusGeometry(.17, .022, 12, 36, Math.PI), m.brass, [0, .02, .87], drawer, "drawer"); pull.rotation.z = Math.PI; pull.rotation.x = -.3; }
  for (const x of [-.17, .17]) facing(mesh(rod(.035, .04), m.brass, [x, .03, .87], drawer, "drawer"));
  label(he ? "כלים" : "TOOLS", .5, .1, [-1.2, 0, .864], drawer);
  const lockLight = own(new MeshBasicMaterial({ color: "#ff5a3c", toneMapped: false }));
  mesh(new SphereGeometry(.026, 14, 10), lockLight, [1.5, 0, .868], drawer); mesh(new TorusGeometry(.034, .009, 8, 24), m.steel, [1.5, 0, .864], drawer);
  const tray = group([0, -.12, .74], drawer);
  mesh(box([3.5, .9, .04], .015), m.brass, [0, .46, -.03], tray); mesh(box([3.44, .84, .04], .012), m.plate, [0, .46, -.018], tray);
  const stamps = ([0, 1, 2, 3] as Glyph[]).map(id => {
    const g = group([-1.4 + id * .4, .5, .01], tray), lamp = own(new MeshBasicMaterial({ color: "#1c1712", toneMapped: false }));
    mesh(box([.35, .44, .03], .012), m.steel, [0, 0, 0], g);
    const cap = group([0, 0, .015], g);
    mesh(box([.27, .27, .08], .03, 4), m.ivory, [0, -.05, .03], cap, `glyph${id}`);
    const face = decal(.2, .2, paint(128, 128, c => glyph(c, id, 64, 64, 50, "#22160e")), [0, -.05, .072], cap); face.userData.part = `glyph${id}`;
    mesh(new SphereGeometry(.024, 12, 8), lamp, [0, .155, .02], g);
    return { cap, lamp };
  });
  const playKey = group([.25, .47, .01], tray);
  facing(mesh(turned([[0, .09], [.09, .088], [.11, .07], [.115, 0], [0, 0]], 36), m.moss, [0, 0, 0], playKey, "play"));
  { const face = decal(.12, .12, paint(96, 96, c => { c.fillStyle = "#f3e3bf"; c.beginPath(); c.moveTo(26, 16); c.lineTo(80, 48); c.lineTo(26, 80); c.fill(); }), [0, 0, .093], playKey); face.userData.part = "play"; }
  label(he ? "זיכרון" : "MEMORY", .36, .09, [.25, .77, .008], tray);
  const flips = (["dns", "cache"] as const).map((part, i) => {
    const g = group([.72 + i * .42, .45, .008], tray);
    facing(mesh(turned([[0, .05], [.05, .05], [.055, .035], [.09, .03], [.095, 0]], 6), m.steel, [0, 0, 0], g));
    const bat = group([0, 0, .035], g);
    mesh(turned([[0, 0], [.02, 0], [.026, .1], [.042, .2], [.04, .235], [.02, .25], [0, .252]], 24), m.steel, [0, 0, 0], bat);
    target(part, [.36, .5, .3], [0, 0, .12], g);
    label(part === "dns" ? "DNS" : he ? "מטמון" : "CACHE", .3, .09, [0, .32, 0], g);
    return bat;
  });
  const fuse = group([1.5, .45, .02], tray);
  for (const y of [-.17, .17]) mesh(box([.12, .06, .1], .012), m.brass, [1.5, .45 + y, .03], tray);
  const cartridge = own(new MeshPhysicalMaterial({ color: "#d8c9a8", roughness: .08, clearcoat: 1, transparent: true, opacity: .55 }));
  mesh(rod(.045, .24), cartridge, [0, 0, .07], fuse, "fuse"); mesh(rod(.005, .24), m.steel, [0, 0, .07], fuse);
  for (const y of [-.145, .145]) mesh(rod(.052, .08), m.steel, [0, y, .07], fuse, "fuse");
  target("fuse", [.24, .5, .24], [0, 0, .08], fuse); label(he ? "נתיך" : "FUSE", .26, .09, [1.5, .77, .008], tray);


  for (const x of [-1.73, -.86, .8, 1.73]) for (const y of [.3, 1.4]) bolt([x, y, .832], root, .032, x * 3 + y);
  for (let i = 0; i < 11; i++) mesh(box([.05, .035, .9], .012), m.void, [-.9 + i * .18, 1.56, -.1]);
  for (const s of [-1, 1]) { const g = group([s * 1.2, 1.57, -.55]); mesh(new TorusGeometry(.2, .03, 12, 30, Math.PI), m.steel, [0, 0, 0], g); }

  // Monitor: deep hood, bakelite bezel and a tube with real curvature
  const crt = group([0, 1.56, -.12]);
  mesh(turned([[0, .16], [.3, .16], [.34, .1], [.46, .03], [.48, 0], [0, 0]]), m.iron, [0, 0, 0], crt);
  mesh(box([2.1, 1.44, .92], .17, 7), m.hood, [0, .87, .04], crt);
  mesh(box([1.56, 1.08, .8], .2, 7), m.hood, [0, .87, -.62], crt);
  for (let i = 0; i < 8; i++) mesh(box([1.1, .022, .03], .008), m.void, [0, 1.585, -.3 + i * .075], crt);
  mesh(box([1.94, 1.27, .1], .1, 6), m.bakelite, [0, .9, .49], crt);
  const lip = new CatmullRomCurve3([[-.8, .52], [0, .565], [.8, .52], [.86, 0], [.8, -.52], [0, -.565], [-.8, -.52], [-.86, 0]].map(([x, y]) => new Vector3(x, y, 0)), true, "catmullrom", .45);
  mesh(new TubeGeometry(lip, 120, .034, 12, true), m.bakelite, [0, .9, .545], crt);
  const bulge = (depth: number) => {
    const g = new PlaneGeometry(1.7, 1.12, 32, 22), at = g.attributes.position;
    for (let i = 0; i < at.count; i++) { const x = at.getX(i) / .85, y = at.getY(i) / .56; at.setXYZ(i, at.getX(i) * (1 - .035 * y * y), at.getY(i) * (1 - .05 * x * x), depth * (1 - .5 * (x * x + y * y))); }
    g.computeVertexNormals();
    return g;
  };
  const monitor = liveCanvas(W, H);
  own(monitor.map);
  const phosphor = own(new MeshBasicMaterial({ map: monitor.map, toneMapped: false }));
  mesh(bulge(.055), phosphor, [0, .9, .51], crt).castShadow = false;
  // Only the reflections: black glass, added over the picture.
  const glass = own(new MeshPhysicalMaterial({ color: "#000000", roughness: .07, clearcoat: .35, clearcoatRoughness: .05, specularIntensity: .4, transparent: true, blending: AdditiveBlending, depthWrite: false, envMapIntensity: .2 }));
  mesh(bulge(.062), glass, [0, .9, .514], crt).castShadow = false;
  const ledLight = own(new MeshBasicMaterial({ color: "#4dff9a", toneMapped: false }));
  const led = mesh(new SphereGeometry(.022, 14, 10), ledLight, [.84, .235, .548], crt);
  facing(mesh(new TorusGeometry(.028, .008, 8, 24), m.steel, [.84, .235, .54], crt)).rotation.x = 0;
  for (const x of [-.8, -.68]) facing(mesh(turned([[0, .07], [.036, .066], [.042, .05], [.042, 0]], 24), m.ivory, [x, .235, .53], crt));
  const note = decal(.62, .62, paint(420, 420, c => {
    paperStock(c, 420, 420, "#e8c95a");
    c.fillStyle = "#6d4c0e1c"; c.fillRect(0, 0, 420, 46);
    c.fillStyle = "#241a10"; c.textAlign = "center"; c.direction = he ? "rtl" : "ltr"; c.font = "46px 'Bradley Hand', 'Segoe Print', cursive";
    (he ? ["חוזר עוד 5 דקות.", "בבקשה", "לא לגעת", "בכלום!", "אלכס"] : ["Back in 5 min.", "Please", "don't touch", "ANYTHING!", "Alex"]).forEach((line, i) => c.fillText(line, 210, 104 + i * 70));
    c.strokeStyle = "#9b1c10"; c.lineWidth = 5; c.beginPath(); c.moveTo(105, 332); c.quadraticCurveTo(210, 322, 318, 335); c.stroke();
  }), [1.0, 1.44, .6], crt, false, "note");
  { // The free edge of the note curls away from the glue.
    note.geometry.dispose();
    const sheet = note.geometry = new PlaneGeometry(.62, .62, 1, 14), at = sheet.attributes.position;
    for (let i = 0; i < at.count; i++) at.setZ(i, .11 * Math.max(0, (.31 - at.getY(i)) / .62) ** 2.4);
    sheet.computeVertexNormals();
    note.rotation.z = -.09; note.castShadow = true;
    const back = decal(.62, .62, paint(420, 420, c => {
      paperStock(c, 420, 420, "#d9ba50");
      [...codes.glyphs].forEach((id, i) => glyph(c, Number(id) as Glyph, 58 + i * 76, 190, 30, "#241a10"));
      c.strokeStyle = "#241a10"; c.lineWidth = 4; c.beginPath(); c.moveTo(40, 262); c.quadraticCurveTo(200, 250, 380, 264); c.stroke();
    }), [0, 0, -.004], note, false, "note");
    const reverse = back.geometry = new PlaneGeometry(.62, .62, 1, 14), points = reverse.attributes.position;
    for (let i = 0; i < points.count; i++) points.setZ(i, -.11 * Math.max(0, (.31 - points.getY(i)) / .62) ** 2.4);
    reverse.computeVertexNormals(); back.rotation.y = Math.PI;
  }

  // A hatch in the roof of the monitor, and what was locked under it in 1974
  const lidHinge = group([0, 1.585, -.02], crt);
  facing(mesh(turned([[0, .03], [.28, .028], [.31, .014], [.31, 0], [0, 0]], 56), m.brass, [0, 0, .3], lidHinge)).rotation.x = 0;
  const relic = group([0, 1.1, .28], crt);
  mesh(turned([[0, 0], [.25, 0], [.26, .03], [.21, .06], [0, .06]], 48), m.brass, [0, 0, 0], relic, "relic");
  const spool = group([0, .24, 0], relic);
  for (const z of [-.05, .05]) facing(mesh(turned([[.04, 0], [.15, 0], [.155, .008], [.15, .014], [.04, .014]], 40), m.brass, [0, 0, z], spool, "relic"));
  facing(mesh(rod(.12, .09), m.bakelite, [0, 0, .005], spool, "relic"));
  const cloche = own(new MeshPhysicalMaterial({ color: "#000000", roughness: .04, clearcoat: 1, transparent: true, blending: AdditiveBlending, depthWrite: false, envMapIntensity: .7 }));
  mesh(turned([[.22, .05], [.22, .28], [.19, .38], [.11, .45], [0, .47]], 48), cloche, [0, 0, 0], relic, "relic").castShadow = false;
  relic.visible = false;

  // Deploy: a mushroom switch in a hazard collar
  const plate = decal(1.1, 1.1, paint(512, 512, c => {
    c.beginPath(); c.arc(256, 256, 250, 0, 7); c.clip(); c.fillStyle = "#c98f12"; c.fillRect(0, 0, 512, 512); c.fillStyle = "#15130f";
    for (let x = -512; x < 512; x += 92) { c.beginPath(); c.moveTo(x, 512); c.lineTo(x + 46, 512); c.lineTo(x + 558, 0); c.lineTo(x + 512, 0); c.fill(); }
    const random = randomStream();
    for (let i = 0; i < 260; i++) { c.fillStyle = random() > .4 ? "#2c2e2de0" : "#8b8078c0"; const a = random() * 6.3, r = random() > .5 ? 236 + random() * 14 : 100 + random() * 150; c.beginPath(); c.ellipse(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 1 + random() * 6, 1 + random() * 3, a, 0, 7); c.fill(); }
  }), [.05, .91, .8335]);
  plate.receiveShadow = true;
  facing(mesh(turned([[.36, 0], [.5, 0], [.5, .035], [.46, .07], [.4, .075], [.37, .05]], 64), m.steel, [.05, .91, .835]));
  for (let i = 0; i < 6; i++) bolt([.05 + .43 * Math.cos(i * 1.047 + .5), .91 + .43 * Math.sin(i * 1.047 + .5), .908], root, .042, i);
  const button = group([.05, .91, .85]);
  facing(mesh(rod(.2, .2), m.iron, [0, 0, .06], button));
  facing(mesh(turned([[0, .31], [.12, .305], [.22, .285], [.3, .24], [.345, .175], [.35, .13], [.325, .1], [0, .1]], 64), m.red, [0, 0, 0], button, "deploy"));
  target("deploy", [.7, .7, .3], [0, 0, .16], button);
  label(he ? "דיפלוי" : "DEPLOY", .48, .11, [.05, .315, .837]);

  // Coffee: a fluted bakelite knob over an engraved scale
  decal(.94, .94, paint(512, 512, c => {
    c.translate(256, 256); c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 36px ${mono}`;
    for (let i = 0; i <= 44; i++) { const a = -2.35 + i * 4.7 / 44 - Math.PI / 2, long = i % 4 === 0; c.strokeStyle = i > 40 ? "#d43a1c" : "#e6d5ab"; c.lineWidth = long ? 4 : 2; c.beginPath(); c.moveTo(Math.cos(a) * 150, Math.sin(a) * 150); c.lineTo(Math.cos(a) * (long ? 178 : 166), Math.sin(a) * (long ? 178 : 166)); c.stroke(); }
    for (let i = 0; i <= 11; i++) { const a = -2.35 + i * 4.7 / 11 - Math.PI / 2; c.fillStyle = i === 11 ? "#e8482a" : i === 4 ? "#9fd9a6" : "#e6d5ab"; c.fillText(String(i), Math.cos(a) * 214, Math.sin(a) * 214); }
  }), [-1.28, 1.02, .834]).castShadow = false;
  const knob = group([-1.28, 1.02, .834]);
  const fluted = turned([[0, .15], [.115, .148], [.145, .136], [.155, .115], [.165, .036], [.235, .026], [.25, .014], [.25, 0], [0, 0]], 160);
  { const at = fluted.attributes.position; for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = at.getZ(i), r = Math.hypot(x, z), y = at.getY(i); if (r > .14 && y > .04 && y < .125) { const k = 1 - .07 * (.5 + .5 * Math.cos(Math.atan2(z, x) * 20)); at.setX(i, x * k); at.setZ(i, z * k); } } fluted.computeVertexNormals(); }
  facing(mesh(fluted, m.bakelite, [0, 0, 0], knob));
  facing(mesh(turned([[0, .012], [.1, .01], [.11, 0]], 40), m.brass, [0, 0, .148], knob));
  // The pointer lies on the skirt and ends at the ticks. Raised on the grip,
  // it read a number off whenever the camera looked at it from the side.
  mesh(box([.026, .108, .01], .004), m.ivory, [0, .22, .028], knob).rotation.x = -.14;
  target("coffeeDown", [.42, .9, .36], [-1.5, 1.02, 1]);
  target("coffeeUp", [.42, .9, .36], [-1.06, 1.02, 1]);
  label(he ? "קפה" : "COFFEE", .56, .11, [-1.28, .53, .834]);
  for (const s of [-1, 1]) label(s < 0 ? "−" : "+", .1, .11, [-1.28 + s * .44, .53, .834]);

  // Tests: a guarded bat switch
  const toggle = group([-1.02, .355, .834]);
  facing(mesh(turned([[0, .05], [.05, .05], [.055, .035], [.09, .03], [.095, 0]], 6), m.steel, [0, 0, 0], toggle));
  const bat = group([0, 0, .035], toggle);
  mesh(turned([[0, 0], [.02, 0], [.026, .1], [.042, .2], [.04, .235], [.02, .25], [0, .252]], 24), m.steel, [0, 0, 0], bat);
  target("tests", [.6, .3, .3], [-.12, 0, .12], toggle);
  label(he ? "טסטים" : "TESTS", .36, .1, [-1.4, .355, .834]);
  const lampOn = own(new MeshBasicMaterial({ color: "#ff5a3c", toneMapped: false }));
  mesh(new SphereGeometry(.03, 14, 10), lampOn, [-.86, .355, .845]);
  mesh(new TorusGeometry(.036, .01, 8, 24), m.steel, [-.86, .355, .838]);

  // Rollback: a throttle lever in a milled gate
  const slot = group([-.6, .88, .834]);
  mesh(box([.24, .84, .04], .018), m.steel, [0, 0, 0], slot);
  mesh(box([.085, .7, .02], .008), m.void, [0, 0, .016], slot);
  for (const y of [-.38, .38]) bolt([.07, y, .02], slot, .02, y);
  for (let i = 0; i < 5; i++) mesh(box([.04, .009, .006], .002), m.void, [-.082, -.28 + i * .14, .021], slot);
  const lever = group([0, 0, -.12], slot);
  facing(mesh(rod(.028, .5), m.steel, [0, 0, .28], lever));
  facing(mesh(turned([[0, .17], [.05, .165], [.085, .13], [.095, .09], [.08, .04], [.045, .01], [.04, 0], [0, 0]], 36), m.oxblood, [0, 0, .48], lever));
  target("lever", [.32, .84, .6], [0, 0, .25], slot);
  label(he ? "רולבק" : "ROLLBACK", .46, .1, [-.58, .32, .834]);

  // Keypad: moulded caps in a brass-edged well
  const pad = group([1.18, .85, .834]);
  mesh(box([1.0, 1.12, .05], .025), m.brass, [0, 0, 0], pad);
  mesh(box([.94, 1.06, .05], .02), m.bakelite, [0, 0, .008], pad);
  const keys = new Map<string, Mesh>();
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "OK"].forEach((name, i) => {
    const x = (i % 3 - 1) * .3, y = .385 - Math.floor(i / 3) * .257;
    const cap = box([.245, .2, .12], .035, 4), at = cap.attributes.position;
    for (let k = 0; k < at.count; k++) if (at.getZ(k) > 0) { at.setX(k, at.getX(k) * .84); at.setY(k, at.getY(k) * .82); at.setZ(k, at.getZ(k) - .014 * (1 - Math.min(1, (at.getX(k) / .1) ** 2))); }
    cap.computeVertexNormals();
    const key = mesh(cap, name === "OK" ? m.moss : name === "C" ? m.oxblood : m.ivory, [x, y, .07], pad, ("key" + name) as Part);
    const legend = decal(.17, .13, paint(136, 104, c => { c.fillStyle = name === "OK" || name === "C" ? "#f3e3bf" : "#22160e"; c.textAlign = "center"; c.textBaseline = "middle"; centered(c, name, 68, 56, 84, 126, 700); }), [0, 0, .0615], key);
    legend.userData.part = "key" + name;
    keys.set("key" + name, key);
  });

  // Vent and its tenant, on the left
  const side = group([-1.903, .87, 0]);
  side.rotation.y = -Math.PI / 2;
  mesh(new BoxGeometry(1.02, .82, .008), m.void, [0, 0, 0], side).castShadow = false;
  // Scratched into the back wall, where only the beetle can read it
  decal(.8, .3, paint(480, 180, c => {
    c.strokeStyle = c.fillStyle = "#e3cda4"; c.lineWidth = 7; c.lineCap = c.lineJoin = "round"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `700 104px ${mono}`;
    codes.safe.forEach((n, i) => { const x = 172 + i * 128; c.fillText(String(n), x, 100); if (i) { c.beginPath(); c.moveTo(x - 80, 94); c.lineTo(x - 46, 94); c.moveTo(x - 58, 82); c.lineTo(x - 46, 94); c.lineTo(x - 58, 106); c.stroke(); } });
    c.strokeRect(34, 70, 44, 48); c.beginPath(); c.arc(82, 94, 15, -1.4, 1.4); c.stroke(); for (const x of [46, 64]) { c.beginPath(); c.moveTo(x, 58); c.quadraticCurveTo(x + 9, 48, x, 36); c.stroke(); }
  }), [0, .22, .006], side);
  const vent = group([0, 0, .02], side);
  mesh(box([1.16, .94, .035], .014), m.steel, [0, 0, 0], vent, "vent");
  for (let i = 0; i < 7; i++) { const fin = mesh(box([.84, .075, .012], .005), m.iron, [0, .3 - i * .1, .03], vent); fin.rotation.x = -.6; mesh(box([.86, .03, .004], .001), m.void, [0, .262 - i * .1, .0185], vent).castShadow = false; }
  const screws = [[-.5, .39], [.5, .39], [-.5, -.39], [.5, -.39]].map(([x, y], i) => {
    const g = bolt([x, y, .04], side, .055, i + .4);
    facing(mesh(rod(.02, .14, .02, 12), m.steel, [0, 0, -.06], g));
    target(("screw" + i) as Part, [.22, .22, .12], [0, 0, 0], g);
    return g;
  });
  const bug = group([0, -.05, .03], side), tenant = swarm.make("scarab");
  own({ dispose: tenant.dispose });
  tenant.root.rotation.x = Math.PI / 2;
  tenant.root.rotation.y = Math.PI;
  tenant.root.scale.setScalar(.36);
  { const upright = new Group(); upright.add(tenant.root); bug.add(upright); }
  target("bug", [.4, .46, .2], [0, 0, .06], bug);

  // Power, on the right
  const outlet = group([1.903, .7, .05]);
  outlet.rotation.y = Math.PI / 2;
  mesh(box([.66, .66, .06], .03), m.iron, [0, 0, 0], outlet);
  facing(mesh(turned([[0, .02], [.17, .02], [.18, .06], [.23, .06], [.25, .03], [.25, 0]], 48), m.ivory, [0, 0, .02], outlet));
  for (const x of [-.26, .26]) for (const y of [-.26, .26]) bolt([x, y, .03], outlet, .024, x + y);
  label(he ? "לא לנתק" : "DO NOT UNPLUG", .6, .1, [0, .43, .03], outlet, true);
  const plug = group([0, 0, .04], outlet);
  facing(mesh(turned([[0, .34], [.05, .34], [.07, .3], [.075, .2], [.12, .16], [.16, .12], [.165, 0], [0, 0]], 40), m.bakelite, [0, 0, .04], plug));
  for (const x of [-.06, .06]) facing(mesh(rod(.02, .16), m.brass, [x, 0, -.03], plug));
  const flex = new CatmullRomCurve3(([[0, 0, .34], [0, -.04, .5], [.06, -.42, .66], [.32, -1.1, .7], [.9, -1.16, .5], [1.6, -1.16, .1], [2.6, -1.16, -.9]] as At[]).map(p => new Vector3(...p)));
  mesh(new TubeGeometry(flex, 90, .04, 12), m.cable, [0, 0, 0], plug);
  target("plug", [.5, .5, .5], [0, 0, .2], plug);

  // A perpetual desk calendar in a brass frame
  const calendar = group([-1.42, 1.56, .3]);
  calendar.rotation.y = .16;
  mesh(box([.7, .06, .3], .02), m.bakelite, [0, .03, 0], calendar, "calendar");
  mesh(box([.62, .6, .06], .025), m.brass, [0, .34, 0], calendar, "calendar");
  const pages = [["FRI", "שישי", "13"], ["MON", "שני", "16"]].map(([en, heb, date]) => own(paint(390, 360, c => {
    paperStock(c, 390, 360, "#ead9b4"); c.fillStyle = "#8c1d12"; c.fillRect(0, 0, 390, 98); c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = "#f6e7c5"; c.font = `800 66px ${mono}`; c.fillText(he ? heb : en, 195, 54); c.fillStyle = "#1f1510"; c.font = "700 220px Georgia, serif"; c.fillText(date, 195, 238);
  })));
  const page = decal(.52, .48, pages[0], [0, .34, .034], calendar);
  page.userData.part = "calendar";
  for (const x of [-.16, .16]) { const ring = mesh(new TorusGeometry(.045, .01, 8, 24), m.steel, [x, .635, 0], calendar); ring.rotation.y = Math.PI / 2; }

  // The duck: a moulded body with a pinched tail, folded wings and a real bill
  const duck = group([1.45, 1.56, .22]);
  duck.rotation.y = -.5;
  const mould = (r: At, at: At, bend: (p: Vector3) => void, material: Material) => {
    const g = new SphereGeometry(1, 56, 40), a = g.attributes.position, p = new Vector3();
    for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); bend(p); a.setXYZ(i, p.x * r[0], p.y * r[1], p.z * r[2]); }
    g.computeVertexNormals();
    return mesh(g, material, at, duck, "duck");
  };
  mould([.23, .185, .29], [0, .175, -.01], p => {
    const back = smoothstep(-p.z, .25, 1), wing = Math.exp(-(((p.z + .12) / .5) ** 2) - ((p.y - .18) / .42) ** 2);
    p.y += .85 * back ** 1.6; p.x *= 1 - .62 * back; p.x *= 1 + .13 * wing * Math.abs(p.x); if (p.y < -.8) p.y = -.8 - (p.y + .8) * .1;
  }, m.rubber);
  mould([.135, .15, .14], [0, .32, .1], () => {}, m.rubber);
  mould([.165, .158, .168], [0, .47, .12], p => { p.y += .05 * Math.max(0, p.z); }, m.rubber);
  for (const [s, open] of [[1, .012], [-1, -.012]]) mould([.085, s > 0 ? .026 : .018, .11], [0, .452 + open, .29], p => { p.y += s > 0 ? .7 * Math.max(0, p.z) ** 2 : 0; p.x *= 1 - .18 * p.z; }, m.bill);
  for (const x of [-1, 1]) { const eye = mesh(new SphereGeometry(.024, 16, 12), m.bakelite, [x * .087, .515, .245], duck); eye.scale.set(1, 1.25, .7); }

  // The checklist, under a hex nut
  const paper = group([-2.68, .012, .72], base);
  paper.rotation.y = .2;
  const list = decal(1.15, 1.3, paint(600, 678, c => {
    paperStock(c, 600, 678, "#e6d4ae"); c.fillStyle = "#241a12"; c.direction = he ? "rtl" : "ltr"; c.textAlign = "center";
    c.font = `800 50px ${mono}`; c.fillText(he ? "איך מעלים גרסה" : "HOW TO SHIP", 300, 96); c.fillRect(60, 126, 480, 4);
    c.textAlign = he ? "right" : "left"; c.font = `600 41px ${mono}`;
    (he ? ["1. לא ביום שישי!", "2. להריץ טסטים", "3. קפה: 4 בדיוק", "4. דיפלוי"] : ["1. NOT ON FRIDAY", "2. RUN THE TESTS", "3. COFFEE: 4", "4. DEPLOY"]).forEach((line, i) => { const y = 226 + i * 92; c.fillText(line, he ? 500 : 104, y); c.strokeStyle = "#241a12"; c.lineWidth = 3; c.strokeRect(he ? 522 : 56, y - 28, 30, 30); });
    for (const [r, w] of [[74, 11], [70, 3]]) { c.strokeStyle = "#7a401a4a"; c.lineWidth = w; c.beginPath(); c.arc(456, 560, r, .4, 6.1); c.stroke(); }
  }), [0, 0, 0], paper);
  list.rotation.x = -Math.PI / 2;
  list.userData.part = "sheet";
  // On the back: a drawing of three things to count around the machine
  const plan = decal(1.15, 1.3, paint(600, 678, c => {
    paperStock(c, 600, 678, "#28486b"); c.fillStyle = "#28486bb0"; c.fillRect(0, 0, 600, 678); c.strokeStyle = "#a9c8e030"; c.lineWidth = 1; for (let i = 0; i < 678; i += 30) { c.strokeRect(0, i, 600, 0); c.strokeRect(i, 0, 0, 678); }
    c.strokeStyle = c.fillStyle = "#e4eef5"; c.lineWidth = 5; c.textAlign = "center"; c.direction = he ? "rtl" : "ltr"; c.font = `800 44px ${mono}`; c.fillText(he ? "מגירת כלים" : "TOOL DRAWER", 300, 82);
    const screw = (x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x - r * .6, y + r * .5); c.lineTo(x + r * .6, y - r * .5); c.stroke(); };
    c.strokeRect(50, 200, 140, 130); for (let i = 0; i < 4; i++) c.strokeRect(74, 228 + i * 22, 92, 6); screw(66, 216, 13);
    c.strokeRect(240, 210, 120, 120); c.fillRect(240, 210, 120, 30); c.beginPath(); c.ellipse(274, 206, 8, 20, 0, 0, 7); c.stroke();
    c.fillStyle = "#e0342b"; c.beginPath(); c.arc(480, 266, 40, 0, 7); c.fill(); c.fillStyle = "#e4eef5"; c.beginPath(); c.arc(480, 266, 64, 0, 7); c.stroke(); screw(480, 202, 11);
    c.font = `700 40px ${mono}`; for (const x of [120, 300, 480]) { c.strokeRect(x - 40, 420, 80, 100); c.fillText("?", x, 484); c.beginPath(); c.moveTo(x, 352); c.lineTo(x, 404); c.stroke(); }
    c.font = `600 32px ${mono}`; c.fillText(he ? "כמה יש מכל אחד?" : "HOW MANY OF EACH?", 300, 600);
  }), [0, -.004, 0], paper, false, "sheet");
  plan.rotation.x = Math.PI / 2; plan.rotation.z = Math.PI;
  mesh(rod(.09, .09, .09, 6), m.steel, [-3.5, .05, 1.1], base);

  // The pull cord for the lamp above the bench
  const cord = group([-2.3, 3.3, .9], base);
  mesh(rod(.009, 3), m.ivory, [0, 1.15, 0], cord);
  mesh(turned([[0, .16], [.02, .155], [.035, .11], [.06, .06], [.055, .015], [0, 0]], 28), m.brass, [0, -.5, 0], cord);
  target("light", [.5, 1.1, .4], [0, -.2, 0], cord);
  const secret = decal(1.7, .75, paint(660, 285, c => {
    c.strokeStyle = "#5dffb0"; c.shadowColor = "#2bff94"; c.shadowBlur = 20; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 9; c.lineJoin = "round";
    c.font = "italic 190px 'Bradley Hand', 'Segoe Print', cursive"; c.rotate(-.04); for (let i = 0; i < 2; i++) c.strokeText("1337", 325 + i * 3, 150);
  }), [-2.85, 2.6, -2.22], base, true);
  // Light on the wall, not a card in front of it. Anything written to the
  // depth buffer would pick up a contact shadow around its edges.
  Object.assign(secret.material, { depthWrite: false, blending: AdditiveBlending });

  // Set pieces
  const liquidMat = own(new MeshPhysicalMaterial({ color: "#2b1206", roughness: .06, clearcoat: 1, transparent: true, opacity: .96, envMapIntensity: 1.2 }));
  const liquid = mesh(new PlaneGeometry(15, 10, 90, 60), liquidMat, [2, -.4, 2.6], base); liquid.rotation.x = -Math.PI / 2; liquid.castShadow = false; liquid.visible = false;
  const bits = 130;
  const sparkMat = own(new MeshBasicMaterial({ color: "#ffb347", toneMapped: false })), chadMat = own(new MeshStandardMaterial({ color: "#efe0bb", roughness: .9, side: 2 }));
  const sparks = own(new InstancedMesh(own(new BoxGeometry(.012, .012, .13)), sparkMat, bits)), chads = own(new InstancedMesh(own(new CylinderGeometry(.028, .028, .004, 10)), chadMat, bits));
  for (const flock of [sparks, chads]) { flock.visible = false; flock.frustumCulled = false; root.add(flock); }
  const puff = own(texture(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "#ffffff90"); g.addColorStop(1, "#ffffff00"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }));
  const smoke = Array.from({ length: 14 }, () => { const s = new Sprite(own(new SpriteMaterial({ map: puff, color: "#3b2f2b", transparent: true, depthWrite: false }))); s.visible = false; root.add(s); return s; });
  const seeds = Array.from({ length: bits }, (_, i) => [Math.sin(i * 12.9) * .5 + .5, Math.sin(i * 78.2 + 1) * .5 + .5, Math.sin(i * 37.7 + 2) * .5 + .5]);
  const dummy = new Object3D(), heading = new Vector3();

  const pressed = new Map<string, number>();
  const pose = { yaw: 0, pitch: .2, lit: 1, power: 1, coffee: 2, tests: 0, vent: 0, duck: 1, screws: [0, 0, 0, 0], out: 0, near: 0, drawer: 0, hatch: 0, peel: 0, flip: 0, fuse: 0, dns: 0, cache: 0 };
  let painted = 0, previous: Ending | undefined, dealt: Glyph[] | undefined, dealtAt = 0;
  // The lamp beside the test switch counts to itself: three, one, four, two.
  const beats: [number, number][] = [];
  { let at = .8; for (const n of codes.alive) { for (let i = 0; i < Number(n); i++) { beats.push([at, at + .24]); at += .5; } at += .85; } beats.push([at + 1.2, at + 1.2]); }

  return {
    root: base,
    find(ray: Raycaster): Part | undefined {
      // The cabinet hides whatever is behind it. The lamp cord has a roomy
      // target, so anything seen through it goes first.
      let cordHit: Part | undefined;
      for (const { object } of ray.intersectObject(base, true)) {
        let item: Object3D | null = object;
        while (item && !item.userData.part) item = item.parent;
        const part = item?.userData.part as Part | undefined;
        if (part === "bug" && pose.vent < .5 || part === "relic" && pose.hatch < .5) continue;
        // Screws that are already out no longer catch the pointer.
        if (part?.startsWith("screw") && pose.screws[Number(part[5])] > .1) continue;
        if (part === "light") { cordHit = part; continue; }
        if (part) return part;
        if ([secret, sparks, chads, liquid].includes(object as never) || object instanceof Sprite) continue;
        return cordHit;
      }
      return cordHit;
    },
    press(part: Part) { pressed.set(part.startsWith("coffee") ? "coffee" : part, performance.now()); },
    render(view: View, look: Look, t: number, dt: number, still: boolean, out: Outing, aspect: number) {
      const { rig, ending, since } = view, ease = (from: number, to: number, speed: number) => still ? to : damp(from, to, speed, dt);
      const kick = (part: string, length = .28) => { const age = (performance.now() - (pressed.get(part) ?? -1e6)) / 1000; return still || age > length ? 0 : Math.sin(age / length * Math.PI); };
      if (previous !== ending) { painted = 0; previous = ending; }

      pose.lit = ease(pose.lit, rig.light && ending !== "leet" ? 1 : 0, 12);
      pose.power = ease(pose.power, rig.plugged && rig.fuse ? 1 : 0, 9);
      const alarm = ending === "friday" ? .5 + .5 * Math.sin(t * 5) : 0;
      out.light = pose.lit * lerp(.14, 1, pose.power);
      out.glow.set(ending === "friday" ? "#ff3b1c" : ending === "leet" ? "#3dff84" : ending === "coffee" || ending === "duck" || ending === "moth" || ending === "rollback" ? "#ffa53d" : "#6dffb4");
      out.glowPower = pose.power * (ending ? 1.5 : lerp(2.2, 1, pose.lit));
      out.mood.setRGB(1 + .12 * alarm, 1 - .45 * alarm, 1 - .5 * alarm);
      (secret.material as MeshBasicMaterial).opacity = (1 - pose.lit) ** 2;
      secret.visible = pose.lit < .97;
      phosphor.color.setScalar(.06 + .94 * pose.power);
      led.visible = rig.plugged && (!ending || Math.sin(t * 6) > 0);
      sparkMat.color.set(ending === "friday" ? "#ffb347" : "#ffffff");

      button.position.z = .85 - .1 * kick("deploy", .32);
      pose.coffee = ease(pose.coffee, rig.coffee, 14);
      knob.rotation.z = 2.35 - pose.coffee * 4.7 / 11 + (ending === "coffee" && !still ? .1 * Math.sin(t * 60) : 0);
      pose.tests = ease(pose.tests, rig.tests ? 1 : 0, 20);
      bat.rotation.x = lerp(2.05, 1.05, pose.tests);
      const beat = t % beats[beats.length - 1][1], wink = beats.some(([from, to]) => beat >= from && beat < to);
      lampOn.color.set(pose.power < .5 ? "#1c1712" : !rig.tests ? "#ff5a3c" : wink ? "#8dffc4" : "#123a28");
      pose.drawer = ease(pose.drawer, rig.drawer ? 1 : 0, 3.6);
      drawer.position.z = 1.0 * smoothstep(pose.drawer, 0, .8) + .03 * kick("drawer", .22) * (rig.drawer ? 0 : 1);
      tray.rotation.x = lerp(-Math.PI / 2, -.82, smoothstep(pose.drawer, .62, .98));
      lockLight.color.set(rig.drawer ? "#4dff9a" : "#ff5a3c");
      if (rig.memory?.order !== dealt) { dealt = rig.memory?.order; dealtAt = t; }
      const turn = dealt ? (t - dealtAt - .7) / .62 : -1, lit = dealt && turn >= 0 && turn % 1 < .66 ? dealt[Math.floor(turn)] : undefined;
      stamps.forEach(({ cap, lamp }, i) => { const push = kick(`glyph${i}`, .22); cap.position.z = .015 - .03 * push; lamp.color.set(lit === i || push > .1 ? "#ffd45a" : "#1c1712"); });
      playKey.position.z = .01 - .03 * kick("play", .22);
      pose.dns = ease(pose.dns, rig.dns ? 1 : 0, 20); pose.cache = ease(pose.cache, rig.cache ? 1 : 0, 20);
      flips[0].rotation.x = lerp(2.05, 1.05, pose.dns); flips[1].rotation.x = lerp(2.05, 1.05, pose.cache);
      pose.fuse = ease(pose.fuse, rig.fuse ? 0 : 1, 9); fuse.position.set(1.5 - .06 * pose.fuse, .45 - .24 * pose.fuse, .02 + .1 * pose.fuse); fuse.rotation.z = 1.35 * pose.fuse;
      pose.hatch = ease(pose.hatch, rig.hatch ? 1 : 0, 2.4);
      lidHinge.rotation.x = -1.9 * smoothstep(pose.hatch, 0, .4); relic.visible = pose.hatch > .1; relic.position.y = 1.1 + .5 * smoothstep(pose.hatch, .3, 1); spool.rotation.y = still ? .5 : t * .7;
      pose.peel = ease(pose.peel, rig.peeled ? 1 : 0, 6); note.rotation.y = Math.PI * pose.peel; note.position.z = .6 + .14 * pose.peel + .25 * Math.sin(Math.PI * pose.peel);
      pose.flip = ease(pose.flip, rig.flipped ? 1 : 0, 5); paper.rotation.z = Math.PI * smoothstep(pose.flip, 0, .7);
      // The back is held up to the camera. Narrow windows keep the sheet in front.
      { const held = smoothstep(pose.flip, .1, 1), slim = clamp((1.45 - aspect) / .5, 0, 1); paper.rotation.x = 1.2 * held; paper.rotation.y = .2 * (1 - held);
        paper.position.set(lerp(lerp(-2.68, -.3, slim), lerp(-2.1, 0, slim), held), lerp(.012, lerp(1.25, .95, slim), held), lerp(lerp(.72, 2.5, slim), lerp(1.7, 2.75, slim), held)); }
      lever.rotation.x = .82 * kick("lever", .55) - .38;
      keys.forEach((item, name) => { item.position.z = .07 - .035 * kick(name, .18); });
      screws.forEach((item, i) => {
        const v = pose.screws[i] = ease(pose.screws[i], rig.screws[i] ? 0 : 1, 3.4);
        item.rotation.z = v * 14;
        item.position.z = .04 + .26 * Math.min(1, v * 1.7);
        item.position.y = (i < 2 ? .39 : -.39) - 1.5 * Math.max(0, v - .6);
        item.visible = v < .96;
      });
      pose.vent = ease(pose.vent, ventOpen(rig) ? 1 : 0, 3.2);
      vent.position.set(0, -.5 * pose.vent, .02 + .42 * pose.vent);
      vent.rotation.x = -1.35 * pose.vent;
      const wiggle = still ? 0 : t, crawl = pose.vent > .6 ? 1 : 0;
      pose.out = ease(pose.out, ending === "moth" ? 1 : 0, 2);
      bug.position.set(.2 * Math.sin(wiggle * 1.1) * crawl, -.05 + .1 * Math.sin(wiggle * 1.7) * crawl + .2 * pose.out, .03 + .5 * pose.out);
      bug.rotation.z = -.7 * Math.cos(wiggle * 1.1) * crawl;
      bug.scale.setScalar(1 + 1.3 * pose.out);
      tenant.walk(wiggle * 20, still ? 0 : crawl);
      plug.position.z = ease(plug.position.z, rig.plugged ? .04 : .5, 10);
      plug.position.y = ease(plug.position.y, rig.plugged ? 0 : -.36, 7);
      page.rotation.x = -1.4 * kick("calendar", .3);
      const map = pages[rig.day], face = page.material as MeshStandardMaterial;
      if (face.map !== map) face.map = map;
      pose.duck = ease(pose.duck, ending === "duck" ? 3.1 : 1 + rig.quacks * .1, 4);
      const squeeze = kick("duck", .36);
      duck.scale.set(pose.duck * (1 + .18 * squeeze), pose.duck * (1 - .28 * squeeze), pose.duck * (1 + .18 * squeeze));
      duck.rotation.y = -.5 + (ending === "duck" && !still ? .2 * Math.sin(t * 5) : 0);
      cord.position.y = 3.05 - .2 * kick("light", .3);
      cord.rotation.z = still ? 0 : .02 * Math.sin(t * 1.3) + .08 * kick("light", .5);

      liquid.visible = ending === "coffee";
      if (liquid.visible) {
        liquid.position.y = lerp(-.1, 1.75, smoothstep(still ? 9 : since, .2, 4.2));
        const points = liquid.geometry.attributes.position;
        if (!still) for (let i = 0; i < points.count; i++) { const x = points.getX(i), y = points.getY(i); points.setZ(i, .05 * Math.sin(x * 1.6 + t * 3) + .035 * Math.sin(y * 2.3 + t * 2.4) + .014 * Math.sin(x * 5.1 - y * 4.3 + t * 5)); }
        points.needsUpdate = true;
        liquid.geometry.computeVertexNormals();
      }
      const blast = ending === "friday" || ending === "plug" && since < .7, cheer = ending === "shipped";
      sparks.visible = !still && blast;
      chads.visible = !still && cheer;
      if (sparks.visible || chads.visible) {
        const flock = blast ? sparks : chads, right = ending === "plug";
        seeds.forEach(([a, b, d], i) => {
          const life = .55 + .6 * d, age = blast ? right ? since : (since * 1.1 + b * life * 3) % (life * 2.2) : Math.max(0, since - d * 1.4);
          const angle = a * Math.PI * 2, speed = blast ? .8 + 2.4 * d : .5 + 1.2 * d, up = blast ? 1.4 + 2.6 * b : 3.6 + 2 * b, g = blast ? 3.6 : 1.5;
          const drag = blast ? 1 : (1 - Math.exp(-1.6 * age)) / 1.6 / Math.max(.01, age);
          heading.set(Math.cos(angle) * speed, up - 2 * g * age, Math.sin(angle) * speed * .8);
          dummy.position.set((right ? 2.1 : .05) + heading.x * age * drag, (right ? .7 : blast ? 1.15 : 1.5) + up * age * drag - g * age * age, (right ? .1 : .7) + heading.z * age * drag);
          if (blast) { dummy.lookAt(dummy.position.x + heading.x, dummy.position.y + heading.y, dummy.position.z + heading.z); dummy.rotation.setFromQuaternion(dummy.quaternion); }
          else dummy.rotation.set(age * 5 * a + i, age * 7 * b, i);
          dummy.scale.setScalar(dummy.position.y < .02 - lift || !age || blast && age > life ? 0 : blast ? 1 - age / life : 1);
          dummy.updateMatrix();
          flock.setMatrixAt(i, dummy.matrix);
        });
        flock.instanceMatrix.needsUpdate = true;
      }
      smoke.forEach((puff, i) => {
        puff.visible = ending === "friday" && !still;
        if (!puff.visible) return;
        const p = (since * .22 + i / smoke.length) % 1, born = since * .22 + i / smoke.length >= 1 || since > .8;
        puff.position.set(-.5 + seeds[i][0] * 1.1 + .2 * Math.sin(t + i), 1.6 + p * 2.6, -.3 + seeds[i][1] * .7);
        puff.scale.setScalar(.5 + 2 * p);
        puff.material.opacity = born ? .55 * smoothstep(p, 0, .15) * (1 - p) : 0;
      });

      if (!painted || !still && t - painted > .045) {
        painted = t || .001;
        show(monitor.c, he, view, still ? 0 : t);
        monitor.map.needsUpdate = true;
      }

      // An ending pulls the camera back to the monitor.
      const film = ending && ending !== "plug" && ending !== "moth" ? 1 : 0;
      pose.near = ease(pose.near, film, 4);
      pose.yaw = ease(pose.yaw, film ? look.yaw * .25 : look.yaw, 7);
      pose.pitch = ease(pose.pitch, look.pitch, 7);
      const tall = clamp(1.3 / aspect, 1, 2.4), busy = 1 - pose.near, reach = (lerp(7.1, 5.9, pose.near) + busy * (.75 * pose.drawer + 1.1 * pose.hatch)) * (1 + .22 * (tall - 1));
      out.fov = 2 * Math.atan(Math.tan(.325) * tall / (1 + .22 * (tall - 1))) * 180 / Math.PI;
      const quake = still ? 0 : ending === "friday" ? .05 * Math.exp(-since * .9) + .006 : ending === "rollback" ? .03 * Math.exp(-since) : .012 * kick("deploy", .2);
      out.look.set(0, lerp(1.72 - .12 * pose.drawer + .42 * pose.hatch, 2.25, pose.near), .3 * busy * pose.drawer);
      const tilt = pose.pitch + .2 * busy * pose.drawer;
      out.eye.set(Math.sin(pose.yaw) * Math.cos(tilt) * reach + quake * Math.sin(t * 71), out.look.y + Math.sin(tilt) * reach + quake * Math.sin(t * 83 + 1), Math.cos(pose.yaw) * Math.cos(tilt) * reach);
      base.localToWorld(out.look);
      base.localToWorld(out.eye);
    },
    dispose() {
      base.traverse(part => { if (part instanceof Mesh) part.geometry.dispose(); });
      Object.values(m).forEach(finish => { for (const map of [finish.map, finish.bumpMap, finish.roughnessMap]) map?.dispose(); finish.dispose(); });
      owned.forEach(item => item.dispose());
    },
  };
}
export type Machine = ReturnType<typeof prodMachine>;
