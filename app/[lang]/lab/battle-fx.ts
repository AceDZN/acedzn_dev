import type { Beat, MoveId, Side } from "./battle";

// Every attack is drawn on one low-resolution canvas from a few cached
// sprites. Nothing here touches layout, and the loop stops between moves.
type Point = { x: number; y: number };
export type Fighter = Point & { w: number; h: number };
type Effect = NonNullable<Beat["effect"]>;

type Spark = {
  x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; end: number;
  sprite: CanvasImageSource; gravity: number; drag: number; spin: number; turn: number; solid: boolean; alpha: number;
};
type Clip = { t: number; length: number; draw: (t: number, p: number, dt: number) => void };

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Milliseconds before the damage lands, so the hit follows the last frame.
export const fxTime: Record<MoveId, number> = {
  foulPlay: 1150, snarl: 1250, toxic: 1300, moonlight: 1700, flamethrower: 1500, airSlash: 1200, dragonPulse: 1450, willOWisp: 1600,
  dragonClaw: 1100, stoneEdge: 1350, earthquake: 1500, swordsDance: 1500, dragonAscent: 1650, extremeSpeed: 1000, dragonDance: 1500, hyperBeam: 1900,
};

const cache = new Map<string, HTMLCanvasElement>();
function sprite(key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  let image = cache.get(key);
  if (!image) {
    image = document.createElement("canvas");
    image.width = w;
    image.height = h;
    paint(image.getContext("2d")!);
    cache.set(key, image);
  }
  return image;
}
const glow = (color: string, core = "#fff") => sprite("glow" + color + core, 64, 64, c => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, core);
  g.addColorStop(.22, core);
  g.addColorStop(.45, color);
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
});
const puff = (color: string) => sprite("puff" + color, 64, 64, c => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, color + "d0");
  g.addColorStop(.6, color + "70");
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
});
const star = (color: string) => sprite("star" + color, 64, 64, c => {
  c.fillStyle = color;
  c.shadowColor = color;
  c.shadowBlur = 8;
  c.fill(new Path2D("M32 4Q34 30 60 32Q34 34 32 60Q30 34 4 32Q30 30 32 4Z"));
});
const rock = () => sprite("rock", 64, 64, c => {
  c.fillStyle = "#5f4c33";
  c.fill(new Path2D("M10 26L26 6L50 12L60 36L44 58L16 54Z"));
  c.fillStyle = "#a98e5d";
  c.fill(new Path2D("M10 26L26 6L50 12L36 30L18 40Z"));
  c.fillStyle = "#d9c08a";
  c.fill(new Path2D("M26 6L50 12L36 24Z"));
});
const ball = () => sprite("ball", 64, 64, c => {
  c.translate(32, 32);
  c.fillStyle = "#fff8ec"; c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.fill();
  c.fillStyle = "#ec2539"; c.beginPath(); c.arc(0, 0, 27, Math.PI, TAU); c.fill();
  c.fillStyle = "#ffffff80"; c.beginPath(); c.ellipse(-10, -14, 8, 5, -.6, 0, TAU); c.fill();
  c.strokeStyle = "#1a1226"; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.moveTo(-27, 0); c.lineTo(27, 0); c.stroke();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); c.stroke();
});
const sword = () => sprite("sword", 40, 128, c => {
  c.shadowColor = "#9fd9ff"; c.shadowBlur = 8;
  c.fillStyle = "#f4fbff"; c.fill(new Path2D("M20 4L28 22V88H12V22Z"));
  c.fillStyle = "#a9c6e8"; c.fill(new Path2D("M20 4L28 22V88H20Z"));
  c.shadowBlur = 0;
  c.fillStyle = "#e6b33a"; c.fillRect(4, 88, 32, 8);
  c.fillStyle = "#6a3a86"; c.fillRect(16, 96, 8, 22);
  c.fillStyle = "#e6b33a"; c.beginPath(); c.arc(20, 120, 6, 0, TAU); c.fill();
});

export function battleFx(canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  let sparks: Spark[] = [];
  let clips: Clip[] = [];
  let frame = 0, last = 0, u = 6;

  function add(options: Partial<Spark> & { x: number; y: number; sprite: CanvasImageSource }) {
    if (sparks.length > 420) return;
    const size = options.size ?? 4;
    sparks.push({
      vx: 0, vy: 0, age: 0, life: .5, end: 0, gravity: 0, drag: 0, spin: 0, turn: 0, solid: false, alpha: 1, ...options, size: size * u,
    });
  }
  // `speed`, `size` and `gravity` are in units of one hundredth of the stage.
  function burst(at: Point, count: number, image: CanvasImageSource, speed: number, options: Partial<Spark> = {}) {
    for (let i = 0; i < count; i++) {
      const angle = rand(0, TAU), v = speed * rand(.35, 1) * u;
      add({ ...at, sprite: image, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, drag: 2.6, life: rand(.35, .75), ...options, size: (options.size ?? 4) * rand(.6, 1.2) });
    }
  }
  function clip(length: number, draw: Clip["draw"], delay = 0) { clips.push({ t: -delay, length, draw }); }
  function stamp(image: CanvasImageSource, x: number, y: number, size: number, alpha = 1, angle = 0, ratio = 1) {
    if (alpha <= 0 || size <= 0) return;
    c.globalAlpha = Math.min(1, alpha);
    if (angle) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.drawImage(image, -size / 2, -size * ratio / 2, size, size * ratio);
      c.restore();
    } else c.drawImage(image, x - size / 2, y - size * ratio / 2, size, size * ratio);
  }
  function ring(at: Point, radius: number, width: number, color: string, alpha: number, squash = 1) {
    if (alpha <= 0) return;
    c.globalAlpha = Math.min(1, alpha);
    c.strokeStyle = color;
    c.lineWidth = Math.max(.5, width);
    c.beginPath();
    c.ellipse(at.x, at.y, radius, radius * squash, 0, 0, TAU);
    c.stroke();
  }
  const lighter = () => { c.globalCompositeOperation = "lighter"; };
  const normal = () => { c.globalCompositeOperation = "source-over"; };
  function wash(color: string, alpha: number) {
    c.globalAlpha = clamp(alpha);
    c.fillStyle = color;
    c.fillRect(0, 0, canvas.width, canvas.height);
  }
  // Emit at a steady rate, whatever the frame rate.
  function stream(rate: number) {
    let owed = 0;
    return (dt: number, emit: () => void) => { for (owed += rate * dt; owed >= 1; owed--) emit(); };
  }
  function blades(at: Point, colors: [string, string], count: number, length: number, delay: number) {
    for (let i = 0; i < count; i++) clip(.42, (_, p) => {
      lighter();
      const head = ease(p * 1.9), tail = ease(p * 1.9 - .9);
      const offset = (i - (count - 1) / 2) * 7 * u;
      for (const [color, width] of [[colors[0], 3.4], [colors[1], 1.5], ["#fff", .7]] as const) {
        c.beginPath();
        for (let s = tail; s <= head + .001; s += .05) {
          const y = (s - .5) * length * u;
          c.lineTo(at.x + offset - y * .45 + Math.sin(s * Math.PI) * 4 * u, at.y + y);
        }
        c.globalAlpha = 1 - ease(p * 2 - 1);
        c.lineCap = "round";
        c.strokeStyle = color;
        c.lineWidth = width * u;
        c.stroke();
      }
    }, delay + i * .06);
  }
  function beam(from: Point, to: Point, start: number, length: number, width: number, colors: [string, string]) {
    clip(length, (t, p) => {
      lighter();
      const reach = ease(p * 5), fade = 1 - ease(p * 5 - 4);
      const end = { x: mix(from.x, to.x, reach), y: mix(from.y, to.y, reach) };
      const pulse = 1 + .13 * Math.sin(t * 70);
      c.lineCap = "round";
      for (const [color, scale, alpha] of [[colors[0], 1.6, .3], [colors[0], 1, .75], [colors[1], .62, .9], ["#fff", .3, 1]] as const) {
        c.globalAlpha = alpha * fade;
        c.strokeStyle = color;
        c.lineWidth = width * u * scale * pulse * (.4 + .6 * fade);
        c.beginPath();
        c.moveTo(from.x, from.y);
        c.lineTo(end.x, end.y);
        c.stroke();
      }
      stamp(glow(colors[0]), from.x, from.y, width * 3 * u * pulse, fade);
      stamp(glow(colors[1]), end.x, end.y, width * 4.2 * u * pulse, fade);
      if (reach === 1 && fade > .5) add({ ...to, sprite: glow(colors[0]), vx: rand(-70, 70) * u, vy: rand(-70, 40) * u, drag: 3, life: .4, size: rand(2, 5) });
    }, start);
  }

  type Shot = { from: Point; to: Point; me: Fighter; foe: Fighter; dir: number };
  const scripts: Record<MoveId, (shot: Shot) => void> = {
    flamethrower({ from, to }) {
      const emit = stream(120), along = Math.atan2(to.y - from.y, to.x - from.x), distance = Math.hypot(to.x - from.x, to.y - from.y);
      clip(1.05, (t, p, dt) => {
        lighter();
        stamp(glow("#ff7a1f"), from.x, from.y, (9 + 2 * Math.sin(t * 50)) * u, 1 - ease(p * 6 - 5));
        emit(dt, () => {
          const angle = along + rand(-.09, .09) + .05 * Math.sin(t * 21), life = rand(.36, .5), hot = Math.random();
          add({ ...from, sprite: glow(hot > .72 ? "#ffd23c" : hot > .3 ? "#ff7a1f" : "#f0331a", hot > .4 ? "#fff3b0" : "#ffb347"), vx: Math.cos(angle) * distance / life, vy: Math.sin(angle) * distance / life,
            life: life * 1.12, size: 3.4, end: rand(15, 23), gravity: -22, alpha: .85 });
        });
        if (p > .35 && Math.random() < .5) add({ x: to.x + rand(-9, 9) * u, y: to.y + rand(-4, 12) * u, sprite: glow("#ff8a2a"), vy: rand(-60, -25) * u, vx: rand(-12, 12) * u, life: .6, size: rand(1.5, 3.4) });
      }, .16);
    },
    dragonPulse({ from, to }) {
      clip(.4, (_, p) => { lighter(); stamp(glow("#7b5cff"), from.x, from.y, 18 * u * ease(p * 1.4), 1 - ease(p * 3 - 2)); ring(from, (1 - p) * 16 * u, u, "#9ff6ff", p); });
      const emit = stream(46);
      clip(.72, (t, p, dt) => {
        lighter();
        for (let k = 0; k < 9; k++) {
          const s = clamp(p * 1.5 - k * .055), x = mix(from.x, to.x, s), y = mix(from.y, to.y, s);
          const wave = Math.sin(s * 15 - t * 6) * 5 * u * Math.sin(s * Math.PI);
          if (s <= 0 || s >= 1 && k) continue;
          stamp(glow(k % 2 ? "#6a4dff" : "#33d6ff"), x, y + wave, (17 - k * 1.4) * u, 1);
          stamp(glow(k % 2 ? "#33d6ff" : "#b05cff"), x, y - wave, (13 - k * 1.1) * u, .85);
        }
        const s = clamp(p * 1.5);
        ring({ x: mix(from.x, to.x, s), y: mix(from.y, to.y, s) }, 11 * u, 1.2 * u, "#c9f8ff", 1 - ease(p * 3 - 2), 1.3);
        emit(dt, () => add({ x: mix(from.x, to.x, s), y: mix(from.y, to.y, s), sprite: star("#bdf4ff"), vx: rand(-20, 20) * u, vy: rand(-20, 20) * u, life: .5, size: rand(2, 4), spin: 5 }));
      }, .36);
    },
    airSlash({ from, to }) {
      for (let i = 0; i < 3; i++) clip(.42, (_, p) => {
        lighter();
        const x = mix(from.x, to.x, p), y = mix(from.y, to.y, p) + (i - 1) * 9 * u * (1 - p);
        for (let k = 0; k < 4; k++) {
          c.globalAlpha = (1 - k * .24) * (1 - ease(p * 5 - 4));
          c.strokeStyle = k ? "#8fd9ff" : "#fff";
          c.lineWidth = (2.6 - k * .5) * u;
          c.lineCap = "round";
          const facing = Math.atan2(to.y - from.y, to.x - from.x);
          c.beginPath();
          c.arc(x - Math.cos(facing) * (11 + k * 4) * u, y - Math.sin(facing) * (11 + k * 4) * u, 12 * u, facing - .95, facing + .95);
          c.stroke();
        }
      }, .12 + i * .17);
    },
    willOWisp({ from, to, me }) {
      for (let i = 0; i < 6; i++) clip(1.28, (t, p, dt) => {
        lighter();
        const go = ease(p * 1.9 - .8 - i * .03), angle = i / 6 * TAU + t * 5.2, wide = (15 - 4 * go) * u * ease(p * 5);
        const x = mix(from.x, to.x, go) + Math.cos(angle) * wide, y = mix(me.y, to.y, go) + Math.sin(angle) * wide * .5 - Math.sin(go * Math.PI) * 9 * u;
        const alpha = ease(p * 7) * (1 - ease(p * 6 - 5));
        stamp(glow("#7a4dff", "#cfe9ff"), x, y, (8 + Math.sin(t * 30 + i)) * u, alpha);
        if (dt && alpha > .4) add({ x, y, sprite: glow("#4d7dff", "#b4a6ff"), vy: rand(-22, -8) * u, life: .32, size: 4.4, alpha: .6 });
      });
    },
    foulPlay({ to }) {
      clip(.95, (_, p) => { normal(); wash("#0b0418", .55 * ease(p * 4) * (1 - ease(p * 4 - 3))); });
      for (let i = 0; i < 3; i++) clip(.3, (_, p) => {
        const x = to.x + [-8, 9, 0][i] * u, y = to.y + [-7, 2, -2][i] * u;
        normal();
        stamp(puff("#1a0b33"), x, y, 34 * u * ease(p * 2), 1 - p);
        lighter();
        stamp(star("#c98bff"), x, y, 26 * u * (1 - p), 1, i + p * 2);
        if (p < .15) burst({ x, y }, 5, glow("#8a4dff"), 65, { size: 2.6 });
      }, .2 + i * .21);
    },
    snarl({ from, to }) {
      const facing = Math.atan2(to.y - from.y, to.x - from.x), distance = Math.hypot(to.x - from.x, to.y - from.y);
      for (let i = 0; i < 4; i++) clip(.72, (_, p) => {
        const r = (.08 + .95 * p) * distance;
        for (const [color, width, alpha] of [["#241141", 5, .75], ["#c79bff", 2, 1]] as const) {
          normal();
          c.globalAlpha = alpha * (1 - p) ** .7;
          c.strokeStyle = color;
          c.lineWidth = width * u;
          c.beginPath();
          for (let k = -8; k <= 8; k++) {
            const a = facing + k / 8 * .36, jag = r + (k % 2 ? 2.4 : -2.4) * u;
            c.lineTo(from.x + Math.cos(a) * jag, from.y + Math.sin(a) * jag);
          }
          c.stroke();
        }
      }, .08 + i * .17);
    },
    toxic({ from, to }) {
      for (let i = 0; i < 5; i++) clip(.5, (_, p) => {
        const x = mix(from.x, to.x + (i - 2) * 4 * u, p), y = mix(from.y, to.y, p) - Math.sin(p * Math.PI) * 22 * u;
        normal();
        stamp(puff("#7d1fa6"), x, y, 11 * u, 1);
        stamp(glow("#d25cff", "#f3c0ff"), x - u, y - u, 4 * u, .9);
      }, .08 + i * .09);
      const emit = stream(50);
      clip(.55, (_, p, dt) => emit(dt, () => add({ x: to.x + rand(-13, 13) * u, y: to.y + rand(2, 17) * u, sprite: puff(Math.random() < .5 ? "#a02fd0" : "#6b1a94"), vy: rand(-46, -18) * u, life: .65, size: rand(3, 8), end: 1, solid: true, alpha: 1 - p * .4 })), .55);
    },
    moonlight({ me }) {
      clip(1.6, (t, p, dt) => {
        const alpha = ease(p * 4) * (1 - ease(p * 4 - 3)), top = { x: me.x, y: me.y - me.h * .62 };
        normal();
        wash("#0b1440", .5 * alpha);
        lighter();
        stamp(glow("#8fb4ff", "#d9e6ff"), top.x, top.y, 46 * u, .55 * alpha);
        c.globalAlpha = alpha;
        c.fillStyle = "#fdfbe2";
        c.beginPath();
        c.arc(top.x, top.y, 9 * u, 0, TAU);
        c.fill();
        const shaft = c.createLinearGradient(0, top.y, 0, me.y + me.h * .5);
        shaft.addColorStop(0, "#cfe0ff90");
        shaft.addColorStop(1, "#cfe0ff00");
        c.fillStyle = shaft;
        c.beginPath();
        c.moveTo(top.x - 7 * u, top.y);
        c.lineTo(top.x + 7 * u, top.y);
        c.lineTo(top.x + 22 * u, me.y + me.h * .5);
        c.lineTo(top.x - 22 * u, me.y + me.h * .5);
        c.fill();
        if (dt && Math.sin(t * 40) > 0) add({ x: me.x + rand(-17, 17) * u, y: me.y - rand(0, 20) * u, sprite: star("#fff7b8"), vy: rand(12, 28) * u, life: .8, size: rand(2, 5), spin: 3 });
      });
    },
    dragonClaw({ to }) {
      clip(.35, (_, p) => { lighter(); stamp(glow("#3fd0ff"), to.x, to.y, 40 * u * ease(p * 2), .5 * (1 - p)); }, .3);
      blades(to, ["#2a62ff", "#56f0ff"], 3, 40, .3);
      clip(.1, (_, p) => { if (p < .5) burst(to, 5, star("#a8f4ff"), 80, { size: 3, spin: 6 }); }, .5);
    },
    stoneEdge({ to, foe }) {
      const floor = foe.y + foe.h * .42;
      for (let i = 0; i < 7; i++) {
        const x = to.x + (i - 3) * 6.2 * u, tall = (34 - Math.abs(i - 3) * 5) * u, order = [3, 2, 4, 1, 5, 0, 6].indexOf(i);
        let broke = false;
        clip(.85, (_, p) => {
          normal();
          const rise = ease(p * 6), gone = ease(p * 5 - 4), h = tall * rise * (1 - gone), w = 5 * u, lean = (i - 3) * 1.7 * u;
          c.globalAlpha = 1 - gone;
          for (const [color, side] of [["#e0c88f", -1], ["#7a6238", 1]] as const) {
            c.fillStyle = color;
            c.beginPath();
            c.moveTo(x + side * w, floor);
            c.lineTo(x + lean, floor - h);
            c.lineTo(x + side * -.2 * w, floor);
            c.fill();
          }
          if (!broke) {
            broke = true;
            for (let k = 0; k < 6; k++) add({ x, y: floor, sprite: rock(), vx: rand(-45, 45) * u, vy: rand(-110, -45) * u, gravity: 260, life: .8, size: rand(2, 4.6), end: 2, spin: rand(-9, 9), solid: true });
            add({ x, y: floor, sprite: puff("#a8916a"), vy: -10 * u, size: 9, end: 24, life: .6, solid: true, alpha: .7 });
          }
        }, .15 + order * .06);
      }
    },
    earthquake({ foe, me }) {
      const floor = { x: foe.x, y: foe.y + foe.h * .4 }, near = { x: me.x, y: me.y + me.h * .42 };
      const emit = stream(70);
      for (let i = 0; i < 4; i++) clip(.6, (_, p) => { lighter(); ring(near, p * 95 * u, 3.4 * u * (1 - p), "#ffb45c", (1 - p) * .8, .22); }, i * .24);
      clip(1.15, (_, p, dt) => emit(dt, () => {
        const x = floor.x + rand(-24, 24) * u;
        add({ x, y: floor.y, sprite: rock(), vx: rand(-14, 14) * u, vy: rand(-90, -35) * u, gravity: 230, life: .75, size: rand(1.6, 5), end: 2, spin: rand(-8, 8), solid: true });
        if (Math.random() < .35) add({ x, y: floor.y, sprite: puff("#c39a63"), vy: -14 * u, size: 7, end: 22, life: .7, solid: true, alpha: .6 * (1 - p) });
      }), .1);
      const cracks = Array.from({ length: 5 }, (_, i) => Array.from({ length: 7 }, (__, k) => ({ x: near.x + (floor.x - near.x) * k / 6 + (k ? rand(-5, 5) * u : 0), y: mix(near.y, floor.y, k / 6) + (i - 2) * 3 * u * k / 6 + rand(-1.4, 1.4) * u })));
      clip(1.3, (_, p) => {
        normal();
        const upTo = ease(p * 3) * 6;
        for (const [color, width] of [["#1d0f05", 2.4], ["#ff9d3c", .8]] as const) for (const crack of cracks) {
          c.globalAlpha = 1 - ease(p * 4 - 3);
          c.strokeStyle = color;
          c.lineWidth = width * u;
          c.beginPath();
          crack.forEach((point, k) => { if (k <= upTo) c.lineTo(point.x, point.y); });
          c.stroke();
        }
      });
    },
    swordsDance({ me }) {
      const image = sword();
      clip(1.4, (t, p) => {
        const alpha = ease(p * 5) * (1 - ease(p * 6 - 5)), wide = mix(34, 17, ease(p * 1.6 - .4)) * u;
        const blades = Array.from({ length: 6 }, (_, i) => i / 6 * TAU + t * 5.4).sort((a, b) => Math.sin(a) - Math.sin(b));
        normal();
        for (const angle of blades) {
          const depth = .8 + .28 * Math.sin(angle);
          stamp(image, me.x + Math.cos(angle) * wide, me.y + Math.sin(angle) * wide * .3 - ease(p * 3 - 2) * 14 * u, 6.4 * u * depth, alpha * depth, 0, 3.2);
        }
        lighter();
        if (p > .72) stamp(star("#dff4ff"), me.x, me.y, 70 * u * Math.sin((p - .72) / .28 * Math.PI), .8, t);
      });
    },
    dragonAscent({ me, to }) {
      const start = { x: me.x, y: -14 * u }, emit = stream(80);
      clip(.5, (_, p, dt) => { lighter(); stamp(glow("#36ff9e"), me.x, mix(me.y, -10 * u, p * p), 30 * u, 1 - p); emit(dt, () => add({ x: me.x + rand(-6, 6) * u, y: mix(me.y, 0, p * p), sprite: glow("#48ffae"), vy: 50 * u, life: .4, size: rand(2, 5) })); }, .1);
      clip(.42, (_, p, dt) => {
        lighter();
        const s = p * p, x = mix(start.x, to.x, s), y = mix(start.y, to.y, s);
        c.lineCap = "round";
        for (const [color, width] of [["#1fd977", 13], ["#9dffcf", 7], ["#fff", 3]] as const) {
          c.globalAlpha = .8;
          c.strokeStyle = color;
          c.lineWidth = width * u;
          c.beginPath();
          c.moveTo(mix(start.x, x, .5), mix(start.y, y, .5));
          c.lineTo(x, y);
          c.stroke();
        }
        stamp(glow("#5cffb0"), x, y, 34 * u, 1);
        emit(dt, () => add({ x, y, sprite: glow("#48ffae"), vx: rand(-40, 40) * u, vy: rand(-40, 40) * u, life: .4, size: rand(2, 5) }));
      }, .82);
      clip(.4, (_, p) => { lighter(); wash("#c9ffe2", .55 * (1 - p)); for (let i = 0; i < 3; i++) ring(to, ease(p) * (22 + i * 13) * u, 3 * u * (1 - p), "#8affc4", 1 - p, .5); }, 1.22);
    },
    extremeSpeed({ me, to }) {
      clip(.55, (_, p) => {
        lighter();
        for (let i = 0; i < 11; i++) {
          const s = clamp(p * 2.1 - i * .07), y = (i - 5) * 3.2 * u;
          if (s <= 0 || s >= 1) continue;
          c.globalAlpha = Math.sin(s * Math.PI);
          c.strokeStyle = i % 2 ? "#fff" : "#ffe9a8";
          c.lineWidth = (i % 3 + .7) * u * .6;
          c.beginPath();
          c.moveTo(mix(me.x, to.x, clamp(s - .3)), mix(me.y, to.y, clamp(s - .3)) + y);
          c.lineTo(mix(me.x, to.x, s), mix(me.y, to.y, s) + y);
          c.stroke();
        }
      }, .12);
      for (let i = 0; i < 4; i++) clip(.2, (_, p) => { lighter(); stamp(star("#fffbe0"), to.x + [-8, 8, -3, 4][i] * u, to.y + [-6, 3, 7, -4][i] * u, 30 * u * (1 - p), 1, i); }, .4 + i * .09);
    },
    dragonDance({ me }) {
      const emit = stream(90);
      clip(1.3, (t, p, dt) => {
        lighter();
        const alpha = ease(p * 5) * (1 - ease(p * 5 - 4));
        stamp(glow("#7a2bff", "#ff5c86"), me.x, me.y, 58 * u, .28 * alpha);
        for (let side = 0; side < 2; side++) for (let k = 0; k < 16; k++) {
          const s = k / 15, angle = t * 9 + side * Math.PI - s * 5;
          stamp(glow(side ? "#ff3d6e" : "#7a4dff"), me.x + Math.cos(angle) * 19 * u, me.y + (.5 - s) * me.h * .8 * Math.min(1, p * 3) + Math.sin(angle) * 4 * u, (8 - s * 4) * u, alpha * (1 - s * .6));
        }
        emit(dt, () => { if (alpha > .5) add({ x: me.x + rand(-20, 20) * u, y: me.y + me.h * .35, sprite: glow(Math.random() < .5 ? "#ff3d6e" : "#7a4dff"), vy: rand(-90, -40) * u, life: .6, size: rand(1.5, 3.6) }); });
      });
    },
    hyperBeam({ from, to }) {
      const gather = stream(80);
      clip(.72, (t, p, dt) => {
        normal();
        wash("#12040a", .4 * ease(p * 3) * (1 - ease(p * 6 - 5)));
        lighter();
        stamp(glow("#ff9d2e"), from.x, from.y, (6 + 20 * p + 2 * Math.sin(t * 60)) * u, 1);
        gather(dt, () => {
          const angle = rand(0, TAU), r = rand(18, 34) * u, life = .32;
          add({ x: from.x + Math.cos(angle) * r, y: from.y + Math.sin(angle) * r, vx: -Math.cos(angle) * r / life, vy: -Math.sin(angle) * r / life, sprite: glow("#ffc45c"), life, size: 2.6, end: 1 });
        });
      });
      beam(from, to, .7, 1, 12, ["#ff6a1f", "#ffd95c"]);
      clip(.3, (_, p) => { lighter(); wash("#fff2c9", .7 * (1 - p)); }, .72);
    },
  };

  function tick(now: number) {
    const dt = Math.min(.04, (now - last) / 1000 || .016);
    last = now;
    c.setTransform(1, 0, 0, 1, 0, 0);
    normal();
    c.globalAlpha = 1;
    c.clearRect(0, 0, canvas.width, canvas.height);
    for (const item of clips) {
      item.t += dt;
      if (item.t >= 0) item.draw(item.t, clamp(item.t / item.length), dt);
    }
    clips = clips.filter(item => item.t < item.length);
    for (const s of sparks) {
      s.age += dt;
      const slow = Math.exp(-s.drag * dt);
      s.vx *= slow;
      s.vy = s.vy * slow + s.gravity * u * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.turn += s.spin * dt;
      const p = s.age / s.life;
      if (p >= 1) continue;
      c.globalCompositeOperation = s.solid ? "source-over" : "lighter";
      const grown = s.end ? mix(s.size, s.end * u, p) : s.size * (1 - p * .7);
      stamp(s.sprite, s.x, s.y, grown, s.alpha * (1 - p * p), s.turn);
    }
    sparks = sparks.filter(s => s.age < s.life);
    if (clips.length || sparks.length) frame = requestAnimationFrame(tick);
    else {
      frame = 0;
      c.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function measure(el: Element | null, stage: DOMRect, scale: number): Fighter | undefined {
    if (!el) return;
    const box = el.getBoundingClientRect();
    return { x: (box.x + box.width / 2 - stage.x) * scale, y: (box.y + box.height / 2 - stage.y) * scale, w: box.width * scale, h: box.height * scale };
  }

  return {
    play(effect: Effect, color: string) {
      const host = canvas.parentElement!, stage = host.getBoundingClientRect();
      if (!stage.width) return;
      // Glows have no fine detail. A smaller buffer keeps 4K screens smooth.
      const scale = Math.min(1, 1000 / Math.max(stage.width, stage.height));
      const w = Math.round(stage.width * scale), h = Math.round(stage.height * scale);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      u = Math.min(w * .6, h) / 100 * 1.15;
      const ally = measure(host.querySelector("[data-fighter=ally]"), stage, scale) ?? { x: w * .34, y: h * .66, w: w * .2, h: h * .4 };
      const foe = measure(host.querySelector("[data-fighter=foe]"), stage, scale) ?? { x: w * .77, y: h * .5, w: w * .3, h: h * .5 };
      const own = (side: Side) => side === "ally" ? ally : foe;
      const { side, kind } = effect, me = own(side);
      if ((kind === "attack" || kind === "status") && effect.move) {
        const other = side === "ally" ? foe : ally, dir = side === "ally" ? 1 : -1;
        // Leave the snout, land on the chest.
        const from = { x: me.x + dir * me.w * .27, y: me.y - me.h * .17 };
        scripts[effect.move]({ from, to: { x: other.x, y: other.y }, me, foe: other, dir });
      } else if (kind === "hit") {
        const power = effect.power ?? 1, big = power > 1 ? 1.5 : power < 1 ? .65 : 1;
        clip(.34, (_, p) => {
          lighter();
          stamp(glow(color), me.x, me.y, 44 * big * u * ease(p * 2.4), 1 - p);
          stamp(star("#ffffff"), me.x, me.y, 52 * big * u * ease(p * 3) * (1 - p * .4), 1 - p, .3);
          ring(me, ease(p) * 30 * big * u, 3 * u * (1 - p), "#fff", 1 - p);
          if (power > 1) wash("#fff", .28 * (1 - p * 2));
        });
        burst(me, Math.round(16 * big), glow(color), 95 * big, { size: 3.4 });
        burst(me, Math.round(7 * big), star("#fff6c9"), 75 * big, { size: 4, spin: 7 });
      } else if (kind === "stat") {
        const up = !!effect.up, tint = up ? "#ff7a45" : "#4b8dff";
        clip(.75, (_, p) => {
          lighter();
          c.fillStyle = tint;
          for (let i = 0; i < 12; i++) {
            const s = (p * 1.5 + (i * .37) % 1) % 1, x = me.x + ((i * .618) % 1 - .5) * me.w * .8, y = me.y + (up ? .5 - s : s - .5) * me.h * .9, d = (up ? -1 : 1) * 3.4 * u;
            c.globalAlpha = Math.sin(s * Math.PI) * (1 - ease(p * 4 - 3));
            c.beginPath();
            c.moveTo(x, y + d); c.lineTo(x + 3 * u, y); c.lineTo(x + 1.2 * u, y); c.lineTo(x + 1.2 * u, y - d); c.lineTo(x - 1.2 * u, y - d); c.lineTo(x - 1.2 * u, y); c.lineTo(x - 3 * u, y);
            c.fill();
          }
        });
      } else if (kind === "heal") {
        for (let i = 0; i < 26; i++) add({ x: me.x + rand(-.4, .4) * me.w, y: me.y + rand(0, .45) * me.h, sprite: i % 3 ? glow("#4dff9a") : star("#d9ffe6"), vy: rand(-55, -22) * u, life: rand(.5, .95), size: rand(2, 5) });
        clip(.7, (_, p) => { lighter(); stamp(glow("#4dff9a"), me.x, me.y, 55 * u, .4 * Math.sin(p * Math.PI)); });
      } else if (kind === "send") {
        const from = { x: w * .12, y: h * .55 }, image = ball();
        clip(.56, (t, p) => { normal(); stamp(image, mix(from.x, me.x, p), mix(from.y, me.y, p) - Math.sin(p * Math.PI) * 30 * u, 9 * u, 1, t * 16); });
        clip(.5, (t, p) => {
          lighter();
          stamp(glow(color), me.x, me.y, 95 * u * ease(p * 2.2), 1 - p);
          for (let i = 0; i < 12; i++) {
            const a = i / 12 * TAU + t, r = ease(p * 1.4) * 42 * u;
            c.globalAlpha = (1 - p) * .8;
            c.strokeStyle = "#fff";
            c.lineWidth = u;
            c.beginPath();
            c.moveTo(me.x + Math.cos(a) * r * .4, me.y + Math.sin(a) * r * .4);
            c.lineTo(me.x + Math.cos(a) * r, me.y + Math.sin(a) * r);
            c.stroke();
          }
          if (p < .08) burst(me, 14, star("#fffbe0"), 90, { size: 4, spin: 5 });
        }, .56);
      } else if (kind === "throw") {
        clip(.45, (_, p) => { lighter(); stamp(glow("#ff5c6e"), foe.x, foe.y, 70 * u * (1 - p), 1 - p); ring(foe, (1 - p) * 40 * u, 2 * u, "#fff", 1 - p); }, .5);
      } else if (kind === "break") {
        burst(foe, 26, glow("#ff5c6e"), 110, { size: 4 });
        clip(.35, (_, p) => { lighter(); stamp(glow("#ffffff"), foe.x, foe.y, 80 * u * ease(p * 2), 1 - p); });
      } else if (kind === "caught") {
        for (let wave = 0; wave < 3; wave++) clip(.05, (_, p) => { if (p < 1) burst({ x: foe.x, y: foe.y + 14 * u }, 8, star(["#ffe27a", "#fff", "#8ff4ff"][wave]), 80, { size: 5, spin: 4, life: .9, gravity: 60 }); }, wave * .22);
      } else if (kind === "faint") {
        clip(.05, () => { for (let i = 0; i < 9; i++) add({ x: me.x + rand(-.3, .3) * me.w, y: me.y + me.h * .42, sprite: puff("#cbbfe0"), vx: rand(-22, 22) * u, vy: rand(-12, 0) * u, life: .7, size: 6, end: 20, solid: true, alpha: .7 }); }, .45);
      }
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    // A shiny Pokémon announces itself.
    shine() {
      const stage = canvas.parentElement!.getBoundingClientRect();
      if (!canvas.width || canvas.width === 300) { const k = Math.min(1, 1000 / Math.max(stage.width, stage.height)); canvas.width = stage.width * k; canvas.height = stage.height * k; }
      u = Math.min(canvas.width * .6, canvas.height) / 100 * 1.15;
      const foe = measure(canvas.parentElement!.querySelector("[data-fighter=foe]"), stage, canvas.width / stage.width);
      if (!foe) return;
      for (let i = 0; i < 9; i++) {
        const angle = i / 9 * TAU;
        clip(.75, (t, p) => {
          lighter();
          stamp(star("#fff6b0"), foe.x + Math.cos(angle + t * 2) * foe.w * (.2 + .25 * p), foe.y + Math.sin(angle + t * 2) * foe.h * (.2 + .22 * p), 11 * u * Math.sin(p * Math.PI), 1, t * 4);
        }, i * .035);
      }
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      clips = [];
      sparks = [];
    },
  };
}
