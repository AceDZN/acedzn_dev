import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from "three";

// Match the forward face of the CRT in tape-deck.tsx. Work in world units
// so the camera lands square to the tube at every desktop aspect ratio.
export const tv = { x: .016, z: -.111, yaw: -.32, scale: 1.126 };
const normal = new Vector3(Math.sin(tv.yaw), 0, Math.cos(tv.yaw));
const orientation = new Quaternion().setFromAxisAngle(new Vector3(0,1,0), tv.yaw);
const distance = .785;
const eye = new Vector3(tv.x, .307 + .311 * tv.scale, tv.z)
  .addScaledVector(normal, distance + .055 * tv.scale);

export function frameReceiver(camera: PerspectiveCamera, width: number, height: number, time: number) {
  const mix = MathUtils.smoothstep(time, 0, 1);
  const span = Math.max(.4, .71 * height / width);
  camera.position.lerp(eye, mix);
  camera.quaternion.slerp(orientation, mix);
  camera.fov = MathUtils.lerp(camera.fov, 360 / Math.PI * Math.atan(span / (2 * distance)), mix);
  // Place the optical axis on the glass, to the left of the tape directory.
  camera.setViewOffset(width, height, .165 * mix * width, .06 * mix * height, width, height);
}
