import { MeshBasicMaterial } from "three";
import { context, texture } from "./textures";

export type Reading = { lava: number; time: number; chips: number; danger: number };
const mono = "Menlo, Consolas, monospace";

// Three small canvases, redrawn a few times a second with the real readings.
export function screenWall() {
  const make = (w: number, h: number, glow: number) => {
    const c = context(w, h), map = texture(c, true, false), material = new MeshBasicMaterial({ map });
    material.color.setScalar(glow);
    return { c, w, h, map, material };
  };
  const crt = make(320, 240, 1.7), wide = make(512, 288, 1.25), side = make(512, 288, 1.25);
  const history: number[] = Array(64).fill(0);
  let next = 0, turn = 0;
  const lines = ({ c, w, h }: typeof crt, gap: number) => { c.fillStyle = "#0005"; for (let y = 0; y < h; y += gap) c.fillRect(0, y, w, 1); };

  function drawCrt({ lava, danger }: Reading, t: number) {
    const { c, w, h } = crt, hot = danger > .5 ? "#ff5a2a" : "#ffa63d";
    c.fillStyle = "#140702"; c.fillRect(0, 0, w, h);
    // The bezel covers the rim of the tube.
    c.save(); c.translate(w * .07, h * .07); c.scale(.86, .86);
    c.fillStyle = hot; c.font = `bold 21px ${mono}`; c.fillText("THERMAL MONITOR", 18, 34); c.fillRect(18, 44, w - 36, 2);
    c.font = `16px ${mono}`;
    ["FLOOR TEMP", "MELT LEVEL", "COOLANT"].forEach((name, i) => { c.fillText(name, 18, 74 + i * 24); c.textAlign = "right"; c.fillText([(1140 + Math.sin(t) * 14 + lava * 60).toFixed(0) + " C", lava.toFixed(2) + " m", danger > .5 ? "LOW" : "OK"][i], w - 18, 74 + i * 24); c.textAlign = "left"; });
    if (t * 1.6 % 1 < .62) { c.fillRect(18, 146, w - 36, 38); c.fillStyle = "#140702"; c.font = `bold 23px ${mono}`; c.textAlign = "center"; c.fillText("FLOOR IS LAVA", w / 2, 173); c.textAlign = "left"; }
    c.fillStyle = hot;
    for (let i = 0; i < 24; i++) { const v = 6 + 26 * Math.abs(Math.sin(i * .7 + t * 1.3) * Math.sin(i * .23 + t)); c.fillRect(18 + i * 12, 226 - v, 8, v); }
    c.restore(); lines(crt, 3);
    // A bright band rolls down the tube.
    const y = t * 70 % (h + 60) - 60, g = c.createLinearGradient(0, y, 0, y + 60); g.addColorStop(0, "#fff0"); g.addColorStop(1, "#ffd9a022"); c.fillStyle = g; c.fillRect(0, y, w, 60);
  }
  function drawWide({ lava, chips, time }: Reading, t: number) {
    const { c, w, h } = wide;
    c.fillStyle = "#07131a"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#c2341d"; c.fillRect(0, 0, w, 40); c.fillStyle = "#fff1dc"; c.font = `bold 20px ${mono}`; c.fillText("! THERMAL WARNING", 16, 27);
    c.textAlign = "right"; c.fillText(time.toFixed(1) + "s", w - 16, 27); c.textAlign = "left";
    c.strokeStyle = "#1f4552"; c.lineWidth = 1; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(16, 60 + i * 20); c.lineTo(w - 150, 60 + i * 20); c.stroke(); }
    c.strokeStyle = "#ff7a2f"; c.lineWidth = 3; c.beginPath(); history.forEach((v, i) => c.lineTo(16 + i * (w - 166) / 63, 220 - Math.min(1, v / 2.8) * 150)); c.stroke();
    c.fillStyle = "#5fc3d6"; c.font = `14px ${mono}`; c.fillText("LAVA", w - 130, 76); c.fillText("CHIPS", w - 130, 146);
    c.fillStyle = "#ffcf8a"; c.font = `bold 34px ${mono}`; c.fillText(lava.toFixed(2), w - 130, 112); c.fillText(String(chips), w - 130, 182);
    c.fillStyle = "#5fc3d6"; c.font = `13px ${mono}`; c.fillText("> evacuate --floor " + "|/-\\"[Math.floor(t * 6) % 4], 16, 262); lines(wide, 4);
  }
  function drawSide(_: Reading, t: number) {
    const { c, w, h } = side;
    c.fillStyle = "#0a0f14"; c.fillRect(0, 0, w, h); c.font = `14px ${mono}`;
    const code: [string, string][] = [["#c678dd", "while"], ["#e5c07b", "  (floor.isLava) {"], ["#61afef", "    alex.jump();"], ["#7f8c98", "    // do not look down"], ["#61afef", "    chips.collect();"], ["#e06c75", "    if (feet.temp > 900) throw 'ouch';"], ["#e5c07b", "}"], ["#98c379", "deploy('friday');"]];
    code.forEach(([color, text], i) => { c.fillStyle = "#3c4a56"; c.fillText(String(i + 1).padStart(2), 14, 34 + i * 24); c.fillStyle = color; c.fillText(text, 48, 34 + i * 24); });
    if (t % 1 < .5) { c.fillStyle = "#e6e6e6"; c.fillRect(196, 192, 8, 16); }
    c.fillStyle = "#3a1710"; c.fillRect(0, 232, w, 56); c.fillStyle = "#ff8a4a"; c.fillText("WARN  gpu 97C  rack 88C  chair: rolling", 14, 256); c.fillText("WARN  desk legs approaching melting point", 14, 276); lines(side, 4);
  }
  return {
    materials: { crt: crt.material, wide: wide.material, side: side.material },
    update(t: number, reading: Reading) {
      // Mains flicker, with the odd dropout when things get hot.
      const cut = Math.sin(t * 7.3) * Math.sin(t * 2.9) > .93 - reading.danger * .12 ? .35 : 1;
      crt.material.color.setScalar((1.55 + .1 * Math.sin(t * 47)) * cut); wide.material.color.setScalar((1.2 + .04 * Math.sin(t * 31)) * (.6 + .4 * cut)); side.material.color.setScalar(1.15 + .05 * Math.sin(t * 23));
      if (t < next) return;
      next = t + 1 / 12; turn = (turn + 1) % 3;
      if (!turn) { history.push(reading.lava); history.shift(); }
      const screen = [crt, wide, side][turn];
      [drawCrt, drawWide, drawSide][turn](reading, t);
      screen.map.needsUpdate = true;
    },
    dispose() { for (const { map, material } of [crt, wide, side]) { map.dispose(); material.dispose(); } },
  };
}
