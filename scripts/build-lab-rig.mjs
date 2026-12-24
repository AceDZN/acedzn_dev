// node scripts/build-lab-rig.mjs
//
// Packs the two character files the 3D lab downloads. Run it again after
// either source changes, then commit the output and app/[lang]/lab/rig-files.ts.
//
// The sources stay untouched: /alex-lab still plays the full rig. The lab
// never draws the rig's own Body or WavingHand (installBody and bindWave swap
// them for the lab body), has no lip sync, only ever
// plays the Sitting clip, and shows the head at a few hundred pixels. Vertex order is preserved, because the teeth shader reads gl_VertexID
// and the body groups are index ranges.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

// sharp and meshoptimizer already arrive with Next and drei.
const require = createRequire(import.meta.url);
const from = (owner, name) => createRequire(require.resolve(owner))(name);
const sharp = from("next/package.json", "sharp");
const { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js");
const drei = createRequire(require.resolve("@react-three/drei"));
const { MeshoptEncoder } = createRequire(drei.resolve("three-stdlib"))("meshoptimizer");
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);

const root = fileURLToPath(new URL("..", import.meta.url));
const visemes = new Set(["AA", "EE", "OH", "OO", "FV"]);
const stubs = new Set(["Body", "WavingHand"]);
const arrays = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const meshopt = "EXT_meshopt_compression";

function open(path) {
  const file = readFileSync(root + path);
  const length = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + length));
  const bin = file.subarray(28 + length);
  const views = new Map();
  function view(index) {
    if (views.has(index)) return views.get(index);
    const v = json.bufferViews[index], packed = v.extensions?.[meshopt];
    let data;
    if (packed) {
      data = new Uint8Array(packed.count * packed.byteStride);
      const start = packed.byteOffset ?? 0;
      MeshoptDecoder.decodeGltfBuffer(data, packed.count, packed.byteStride,
        bin.subarray(start, start + packed.byteLength), packed.mode, packed.filter);
    } else data = Uint8Array.from(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
    views.set(index, data);
    return data;
  }
  // Tightly packed copy of one accessor.
  function read(index) {
    const a = json.accessors[index], Type = arrays[a.componentType], width = widths[a.type];
    assert(a.bufferView !== undefined && !a.sparse, "Unsupported accessor");
    const source = view(a.bufferView), size = width * Type.BYTES_PER_ELEMENT;
    const stride = json.bufferViews[a.bufferView].byteStride ?? size;
    const out = new Uint8Array(a.count * size);
    for (let i = 0; i < a.count; i++) {
      const at = (a.byteOffset ?? 0) + i * stride;
      out.set(source.subarray(at, at + size), i * size);
    }
    return new Type(out.buffer);
  }
  return { json, view, read };
}

function pack(source, path, images) {
  const { json, view, read } = source;
  const chunks = [], bufferViews = [], accessors = [];
  let offset = 0, unpacked = 0;
  const append = data => {
    const at = offset, pad = -data.byteLength & 3;
    chunks.push(Buffer.from(data.buffer, data.byteOffset, data.byteLength), Buffer.alloc(pad));
    offset += data.byteLength + pad;
    return at;
  };
  const compressed = (data, count, byteStride, mode, filter, target) => {
    const encoded = MeshoptEncoder.encodeGltfBuffer(data, count, byteStride, mode);
    const extension = { buffer: 0, byteOffset: append(encoded), byteLength: encoded.byteLength, byteStride, count, mode, filter };
    const byteLength = count * byteStride;
    bufferViews.push({ buffer: 1, byteOffset: unpacked, byteLength, target,
      ...mode === "ATTRIBUTES" && { byteStride }, extensions: { [meshopt]: extension } });
    unpacked += byteLength + (-byteLength & 3);
    return bufferViews.length - 1;
  };

  function attribute(index, name) {
    const a = { ...json.accessors[index] }, data = read(index), width = widths[a.type];
    delete a.byteOffset;
    let bytes, stride, filter;
    if (name === "NORMAL" && a.componentType === 5122) {
      // Ten octahedral bits keep the direction within a tenth of a degree.
      const unit = new Float32Array(a.count * 4);
      for (let i = 0; i < a.count; i++) {
        const [x, y, z] = data.subarray(i * 3, i * 3 + 3), length = Math.hypot(x, y, z) || 1;
        unit.set([x / length, y / length, z / length, 0], i * 4);
      }
      bytes = MeshoptEncoder.encodeFilterOct(unit, a.count, 8, 10);
      stride = 8;
      filter = "OCTAHEDRAL";
    } else if (a.componentType === 5126) {
      // Stay in floats, which the lab edits in place, but drop noise bits.
      stride = width * 4;
      bytes = MeshoptEncoder.encodeFilterExp(data, a.count, stride, name === "NORMAL" ? 11 : 15);
      filter = "EXPONENTIAL";
    } else {
      const size = width * data.BYTES_PER_ELEMENT;
      stride = size + (-size & 3);
      bytes = new Uint8Array(a.count * stride);
      const raw = new Uint8Array(data.buffer);
      for (let i = 0; i < a.count; i++) bytes.set(raw.subarray(i * size, (i + 1) * size), i * stride);
    }
    accessors.push({ ...a, bufferView: compressed(bytes, a.count, stride, "ATTRIBUTES", filter, 34962) });
    return accessors.length - 1;
  }

  function plain(index, count) {
    const a = { ...json.accessors[index] }, width = widths[a.type];
    delete a.byteOffset;
    const data = read(index).slice(0, count * width);
    const size = width * data.BYTES_PER_ELEMENT, stride = size + (-size & 3);
    const out = new Uint8Array(count * stride), raw = new Uint8Array(data.buffer);
    for (let i = 0; i < count; i++) out.set(raw.subarray(i * size, (i + 1) * size), i * stride);
    bufferViews.push({ buffer: 0, byteOffset: append(out), byteLength: out.byteLength, ...stride !== size && { byteStride: stride } });
    accessors.push({ ...a, count, bufferView: bufferViews.length - 1 });
    return accessors.length - 1;
  }

  function indices(index) {
    const a = { ...json.accessors[index] }, data = read(index);
    delete a.byteOffset;
    const size = data.BYTES_PER_ELEMENT;
    accessors.push({ ...a, bufferView: compressed(new Uint8Array(data.buffer), a.count, size, "TRIANGLES", undefined, 34963) });
    return accessors.length - 1;
  }

  const remap = new Map();
  const keep = index => {
    if (!remap.has(index)) remap.set(index, plain(index, json.accessors[index].count));
    return remap.get(index);
  };
  for (const mesh of json.meshes) {
    const names = mesh.extras?.targetNames ?? [];
    const spoken = names.map(name => visemes.has(name));
    for (const primitive of mesh.primitives) {
      const stub = stubs.has(mesh.name);
      for (const [name, index] of Object.entries(primitive.attributes)) {
        // One vertex keeps the attribute list, which decides the material's
        // shader features, without the geometry nobody sees.
        primitive.attributes[name] = stub ? plain(index, 1) : attribute(index, name);
      }
      if (stub) {
        bufferViews.push({ buffer: 0, byteOffset: append(new Uint16Array(3)), byteLength: 6 });
        accessors.push({ type: "SCALAR", componentType: 5123, count: 3, bufferView: bufferViews.length - 1 });
        primitive.indices = accessors.length - 1;
      } else primitive.indices = indices(primitive.indices);
      if (primitive.targets) primitive.targets = primitive.targets.filter((_, i) => !spoken[i])
        .map(target => Object.fromEntries(Object.entries(target).map(([name, index]) => [name, attribute(index, "MORPH_" + name)])));
    }
    if (names.length) {
      mesh.extras.targetNames = names.filter((_, i) => !spoken[i]);
      if (mesh.weights) mesh.weights = mesh.weights.filter((_, i) => !spoken[i]);
    }
  }
  if (json.animations) json.animations = json.animations.filter(clip => clip.name === "Sitting");
  for (const skin of json.skins ?? []) skin.inverseBindMatrices = keep(skin.inverseBindMatrices);
  for (const clip of json.animations ?? []) for (const sampler of clip.samplers) {
    sampler.input = keep(sampler.input);
    sampler.output = keep(sampler.output);
  }
  json.images?.forEach((image, i) => {
    const data = images[i] ?? view(image.bufferView);
    if (images[i]) image.mimeType = "image/webp";
    bufferViews.push({ buffer: 0, byteOffset: append(data), byteLength: data.byteLength });
    image.bufferView = bufferViews.length - 1;
  });
  for (const texture of json.textures ?? []) if (texture.source !== undefined) {
    texture.extensions = { EXT_texture_webp: { source: texture.source } };
    delete texture.source;
  }
  const used = new Set(json.extensionsUsed).add(meshopt), required = new Set(json.extensionsRequired).add(meshopt);
  if (json.images) for (const set of [used, required]) set.add("EXT_texture_webp");
  Object.assign(json, { bufferViews, accessors, extensionsUsed: [...used], extensionsRequired: [...required],
    buffers: [{ byteLength: offset }, { byteLength: unpacked, extensions: { [meshopt]: { fallback: true } } }] });

  let text = Buffer.from(JSON.stringify(json));
  text = Buffer.concat([text, Buffer.alloc(-text.length & 3, " ")]);
  const header = Buffer.alloc(20), divider = Buffer.alloc(8);
  header.write("glTF", 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + text.length + offset, 8);
  header.writeUInt32LE(text.length, 12);
  header.write("JSON", 16);
  divider.writeUInt32LE(offset, 0);
  divider.write("BIN\0", 4);
  const file = Buffer.concat([header, text, divider, ...chunks]);
  const url = `/lab/rig/${path}.${createHash("sha256").update(file).digest("hex").slice(0, 10)}.glb`;
  for (const old of readdirSync(root + "public/lab/rig")) if (old.startsWith(path + ".")) rmSync(`${root}public/lab/rig/${old}`);
  writeFileSync(root + "public" + url, file);
  console.log(url, file.length);
  return url;
}

const rig = open("public/Alex-figurine/alex-original-rig.glb");
const [, shirt, sculpt] = rig.json.images.map(image => rig.view(image.bufferView));
const webp = quality => ({ quality, effort: 6, smartSubsample: true });
const images = await Promise.all([
  undefined,
  sharp(shirt).webp(webp(80)).toBuffer(),
  sharp(sculpt).resize(2048).webp(webp(82)).toBuffer(),
]);
const files = { rig: pack(rig, "alex", images), body: pack(open("public/lab/alex-body.glb"), "body", []) };
writeFileSync(root + "app/[lang]/lab/rig-files.ts", `// Written by scripts/build-lab-rig.mjs. The names carry a content hash, so
// next.config.ts can let browsers keep the files for good.
export const rigFile = "${files.rig}";
export const bodyFile = "${files.body}";
`);
