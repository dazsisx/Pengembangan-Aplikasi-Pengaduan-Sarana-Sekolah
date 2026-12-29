// Run from frontend with Node 24. Source GLBs are read-only.
import { readFile, writeFile } from "node:fs/promises";
import {
  BufferGeometry,
  Float32BufferAttribute,
  Uint8BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Triangle,
  Vector3,
  Box3,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import catalog from "../src/components/denah/catalog.json" with { type: "json" };

// GLTFExporter uses the browser FileReader interface for binary output.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const root = new Group(),
  templates = new Map();
const material = new MeshStandardMaterial({ vertexColors: true });
const loader = new GLTFLoader();
for (const [code, room] of Object.entries(catalog.items)) {
  if (!room.file || !/^(TE|RPL|TKJ|ANIMASI|PSPT)_\d+$/.test(code)) continue;
  const bytes = await readFile("public/denah/" + room.file);
  const { scene } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    "",
  );
  scene.updateMatrixWorld(true);
  const bounds = new Box3();
  scene.traverse((o) => {
    if (o.isMesh && o.name.includes("FURNITURE"))
      bounds.expandByObject(o, true);
  });
  const center = bounds.getCenter(new Vector3());
  const positions = [],
    colors = [],
    coarse = [],
    detail = [];
  const point = new Vector3(),
    triangle = new Triangle();
  scene.traverse((o) => {
    if (!o.isMesh || o.material.transparent) return;
    const furniture = o.name.includes("FURNITURE");
    // Keep the actual desks, screens, chairs, curtains, board and AC housing.
    if (!furniture && !/Curtain|Papan_Tulis|^AC_/.test(o.name)) return;
    const { index, attributes } = o.geometry;
    if (!furniture && index.count > 1500) return;
    const offset = positions.length / 3;
    const rgb = o.material.color.toArray().map((v) => Math.round(v * 255));
    for (let i = 0; i < attributes.position.count; i++) {
      point
        .fromBufferAttribute(attributes.position, i)
        .applyMatrix4(o.matrixWorld)
        .sub(center);
      positions.push(
        ...point.toArray().map((v) => Math.round(v * 1000) / 1000),
      );
      colors.push(...rgb);
    }
    for (let i = 0; i < index.count; i += 3) {
      const ids = [0, 1, 2].map((j) => offset + index.getX(i + j));
      triangle.a.fromArray(positions, ids[0] * 3);
      triangle.b.fromArray(positions, ids[1] * 3);
      triangle.c.fromArray(positions, ids[2] * 3);
      // Index the broad faces first so both LODs share a single vertex buffer.
      const area = triangle.getArea();
      if (area > 0) (area > 0.025 ? coarse : detail).push(...ids);
    }
  });
  if (!coarse.length) throw Error(code);
  const signature = JSON.stringify([colors, coarse, detail]);
  let geometry = templates.get(signature);
  if (
    geometry &&
    !positions.every(
      (v, i) => Math.abs(v - geometry.attributes.position.array[i]) < 0.002,
    )
  )
    throw Error("Layout differs: " + code);
  if (!geometry) {
    geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new Uint8BufferAttribute(colors, 3, true));
    geometry.setIndex(coarse.concat(detail));
    templates.set(signature, geometry);
  }
  const mesh = new Mesh(geometry, material);
  mesh.position.copy(center);
  mesh.userData = { room: code, farCount: coarse.length };
  root.add(mesh);
  console.log(code, coarse.length / 3, geometry.index.count / 3);
}
if (root.children.length !== 17) throw Error("Expected 17 classrooms");
const output = await new GLTFExporter().parseAsync(root, { binary: true });
await writeFile("public/denah/classrooms.glb", new Uint8Array(output));
console.log(templates.size, "templates", output.byteLength, "bytes");
