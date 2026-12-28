import { DoubleSide, Matrix4, type Mesh, type MeshStandardMaterial, type Object3D, Quaternion, Vector3 } from "three";
import { heat } from "./materials";

// The best parachute within reach is already on his head. He takes the bucket
// hat by the brim, it fills with air, and he hangs from it. Where it is, how it
// tips and how wide it opens all follow from his two fists, so it never leaves them.
export function parachute(model: Object3D, fists: [Object3D, Object3D]) {
  const hat = model.getObjectByName("BucketHat")!, canvas = hat.getObjectByName("PrintedCanvas") as Mesh, lining = hat.getObjectByName("HatLining")!, hair = model.getObjectByName("SweptHair") as Mesh;
  const rest = { at: hat.position.clone(), turn: hat.quaternion.clone(), size: hat.scale.clone() }, uncovered = hair.morphTargetDictionary?.Uncovered;
  const puff = { value: 0 }, flap = { value: 0 };

  // Where the brim is widest: that is what he holds.
  const points = canvas.geometry.attributes.position, brim = new Vector3(); let n = 0;
  for (let i = 0; i < points.count; i++) if (Math.abs(points.getX(i)) > .95) { brim.y += points.getY(i); brim.z += points.getZ(i); n++; }
  brim.divideScalar(Math.max(n, 1)).multiply(canvas.scale).add(canvas.position); const half = canvas.scale.x * .95;

  // Air under the canvas rounds the crown, and the loose front and back of the
  // brim flutter. The two places he holds stay still.
  const material = canvas.material as MeshStandardMaterial, previous = material.onBeforeCompile;
  // Open, the stiff lining would poke through. The canvas shows its own inside.
  material.side = DoubleSide;
  material.onBeforeCompile = (shader, gl) => {
    previous.call(material, shader, gl); Object.assign(shader.uniforms, { uPuff: puff, uFlap: flap, uBeat: heat.uTime });
    shader.vertexShader = "uniform float uPuff, uFlap, uBeat;\n" + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      {
        float out_ = length(position.xz), crown = smoothstep(-.35, .15, position.y) * (1. - .55 * smoothstep(.35, .7, position.y));
        transformed.xz *= 1. + .2 * uPuff * crown;
        transformed.y += .2 * uPuff * smoothstep(.2, .7, position.y) * (1. - .8 * out_ * out_);
        float loose = smoothstep(.72, 1., out_) * (1. - smoothstep(.55, .95, abs(position.x) / max(out_, .01)));
        float around = atan(position.x, position.z);
        transformed.y += uFlap * loose * (.075 * sin(around * 5. + uBeat * 19.) + .045 * sin(around * 8. - uBeat * 27.));
      }
    `);
    // Stretched this wide it faces the sun, where white prints would glare.
    shader.fragmentShader = "uniform float uPuff;\n" + shader.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\ndiffuseColor.rgb *= 1. - .5 * clamp(uPuff, 0., 1.);");
  };

  const a = new Vector3(), b = new Vector3(), x = new Vector3(), y = new Vector3(), z = new Vector3(), at = new Vector3(), home = new Vector3(), size = new Vector3(), grown = new Vector3(), basis = new Matrix4(), turn = new Quaternion(), held = new Quaternion(), above = new Matrix4();
  let full = 0, rush = 0;
  return {
    // Taken off, or back on: either way the canvas overshoots and settles.
    kick(speed: number) { rush += speed; },
    reset() { full = rush = 0; },
    // After the pose, with his matrices up to date. amount: 0 on his head, 1 in his hands.
    update(dt: number, t: number, amount: number, forward: Vector3) {
      const step = Math.min(dt, .033); rush += ((amount - full) * 240 - rush * 13) * step; full += rush * step;
      const extra = full - amount;
      puff.value = Math.max(0, full); flap.value = amount; lining.visible = amount < .3;
      hat.position.copy(rest.at); hat.quaternion.copy(rest.turn); hat.scale.copy(rest.size);
      if (uncovered !== undefined) hair.morphTargetInfluences![uncovered] = Math.min(1, amount * 1.6);
      if (amount < .002) { hat.scale.y *= 1 + extra * .5; hat.updateMatrixWorld(true); return; }
      hat.updateWorldMatrix(false, false); hat.matrixWorld.decompose(home, turn, size);
      fists[0].getWorldPosition(a); fists[1].getWorldPosition(b);
      // Side to side along his fists, tipped a little into the wind.
      x.subVectors(a, b); const wide = x.length() / (half * 2); x.normalize();
      z.copy(forward); z.y -= .16 + .05 * Math.sin(t * 2.6); z.addScaledVector(x, -z.dot(x)).normalize(); y.crossVectors(z, x);
      held.setFromRotationMatrix(basis.makeBasis(x, y, z));
      grown.set(wide, wide * (.8 + extra * .45), wide);
      at.copy(brim).multiply(grown).applyQuaternion(held).negate().add(a.add(b).multiplyScalar(.5));
      // On the way it hops clear of his head.
      home.lerp(at, amount).y += Math.sin(amount * Math.PI) * .1 * size.y; turn.slerp(held, amount); size.lerp(grown, amount);
      above.copy(hat.parent!.matrixWorld).invert().multiply(basis.compose(home, turn, size)).decompose(hat.position, hat.quaternion, hat.scale);
      hat.updateMatrixWorld(true);
    },
  };
}
