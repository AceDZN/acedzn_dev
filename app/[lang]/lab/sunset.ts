// Original screen print for the workbench outfit, in a 256px design space.
export function sunset(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  ctx.save();
  ctx.scale(canvas.width / 256, canvas.height / 256);
  ctx.fillStyle = "#19171f";
  ctx.fillRect(0, 0, 256, 256);
  const sun = ctx.createLinearGradient(0, 25, 0, 192);
  sun.addColorStop(0, "#ffce42");
  sun.addColorStop(.5, "#ff8347");
  sun.addColorStop(1, "#dd3278");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(130, 108, 79, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 13; i++) {
    const y = i * 13 + 39;
    ctx.fillStyle = "#181326";
    ctx.fillRect(48, y, 168, i * .23 + 1);
    ctx.fillStyle = "#ab415f";
    ctx.fillRect(19 + 8 * Math.cos(i), y - 3, 42, 1.7);
    ctx.fillRect(193, y - 3, 33 + 8 * Math.sin(i), 1.7);
  }
  const path = (color: string, d: string) => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(d));
  };
  path("#672680","M8 184L86 122 111 155 153 105 242 186Z");
  path("#f8568b","M32 169L86 122 111 155 86 137 78 162 71 141Z");
  path("#e73994","M65 192L154 97 179 131 187 120 226 184Z");
  path("#8822a7","M81 190L154 97 132 152 160 127 184 167 187 120 244 192Z");
  path("#321448","M38 204L142 135 122 176 154 159 171 179 195 158 250 201Z");
  path("#15131c","M0 175L85 188 102 174 128 192 199 177 256 187V231H0Z");
  for (const [x,y,s] of [[61,93,1],[200,117,-.7],[40,120,.55]]) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(s, Math.abs(s));
    path("#0c4654", "M-3 2Q22 41 6 103H17Q25 37 1 0Z");
    for (let i = -3; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * .69);
      path(i % 2 ? "#18999c" : "#27b6ad", "M0 1Q-8 -22 -32 -26L-25 -27 -27 -31Q-5 -31 1 -10L3 -16Z");
      ctx.restore();
    }
    ctx.restore();
  }
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#683078" : "#ae346a";
    ctx.fillRect(22 + i * 12, 197 + i * 5, 207 - i * 23, 2);
  }
  ctx.restore();
}
