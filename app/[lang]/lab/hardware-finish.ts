import { brushedFinish, workshopMaterials } from "./workshop-model";

// Apply the finish after merging each assembly. The shared millimetre-space
// coordinates keep the fine powder-coat texture fixed to the moving parts.
export function hardwareMaterials() {
  const paints = workshopMaterials();
  paints.metal.roughness = .208;
  paints.metal.metalness = .82;
  paints.silk.roughness = .41;
  paints.silk.metalness = .19;
  brushedFinish(paints.silk);
  // Record destinations while the labels are packed. Fill them in a single
  // texture upload, keeping the printed names usable if an image is missing.
  const stamps: { name: string; matrix: DOMMatrix; width: number; height: number }[] = [];
  function mark(c: CanvasRenderingContext2D, name: string, x: number, y: number, width: number, height: number) {
    stamps.push({ name, matrix: c.getTransform().translate(x, y), width, height });
  }

  function applyMarks(invalidate: () => void) {
    let active = true;
    const sheet = paints.print.map!;
    const c = (sheet.image as HTMLCanvasElement).getContext("2d")!;
    const images = stamps.map(({ name }) => {
      const image = new Image();
      image.src = `/lab/marks/${name}.png`;
      return image;
    });
    Promise.allSettled(images.map(image => image.decode())).then(results => {
      if (!active) return;
      results.forEach((result, i) => {
        if (result.status !== "fulfilled") return;
        const { matrix, width, height } = stamps[i];
        c.save();
        c.setTransform(matrix);
        c.drawImage(images[i], 0, 0, width, height);
        c.restore();
      });
      sheet.needsUpdate = true;
      invalidate();
    });
    return () => { active = false; };
  }
  return { ...paints, mark, applyMarks };
}
