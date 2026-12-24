import { grainSize, paintGrain } from "./walnut-grain";

const canvas = new OffscreenCanvas(...grainSize);
const work = paintGrain(canvas.getContext("2d")!);
while (!work.next().done);
const image = canvas.transferToImageBitmap();
(self as unknown as { postMessage(message: ImageBitmap, transfer: Transferable[]): void }).postMessage(image, [image]);
