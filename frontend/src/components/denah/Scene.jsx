import {
  Component,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, events, useFrame, useThree } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  BufferGeometry,
  Mesh,
  Vector3,
  Box3,
  Plane,
  MathUtils,
  PCFShadowMap,
} from "three";
import { items, initial } from "./catalog.json";
import { statusColor } from "./status";
import s from "./map.module.css";

// OrbitControls handles drags and wheel directly. Skip the scene raycast
// for these events, keeping pointer-down and click for selection.
function mapEvents(store) {
  const manager = events(store);
  const move = manager.handlers.onPointerMove;
  manager.handlers.onPointerMove = (e) => {
    if (!e.buttons) move(e);
  };
  delete manager.handlers.onWheel;
  return manager;
}
function skipRaycast() {}

// Batch only static, opaque decoration within one GLB. Keeping packages
// separate preserves floor visibility and independent interior disposal.
function batchDecor(scene, batches) {
  scene.updateMatrixWorld(true);
  const inverse = scene.matrixWorld.clone().invert();
  for (const parts of batches.values()) {
    if (parts.length < 2) continue;
    const geometry = mergeGeometries(
      parts.map((part) =>
        part.geometry
          .clone()
          .applyMatrix4(inverse.clone().multiply(part.matrixWorld)),
      ),
    );
    if (!geometry) continue;
    const mesh = new Mesh(geometry, parts[0].material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.raycast = skipRaycast;
    scene.add(mesh);
    for (const part of parts) part.removeFromParent();
  }
}

function identity(node) {
  for (let o = node; o; o = o.parent) {
    const { kode_objek, facilink_identity_ref } = o.userData;
    for (const key of [kode_objek, facilink_identity_ref])
      if (Object.hasOwn(items, key)) return key;
  }
}
function release(scene) {
  const owned = new Set();
  scene.traverse((o) => {
    if (o.isMesh) {
      owned.add(o.geometry);
      owned.add(o.material);
      if (o.material.map) owned.add(o.material.map);
    }
  });
  owned.forEach((resource) => resource.dispose());
}
// Replace just the decorative book on the entrance sign before batching.
async function updateSchoolSign(scene) {
  const book = scene.getObjectByName("FL_Ornamen_Buku_Pendidikan");
  if (!book) return;
  const map = await new TextureLoader()
    .loadAsync("/icon.png")
    .catch(() => null);
  if (!map) return;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const bounds = new Box3().setFromObject(book);
  const logo = new Mesh(
    new PlaneGeometry(2.4, 1.6),
    new MeshBasicMaterial({ map, transparent: true, toneMapped: false }),
  );
  bounds.getCenter(logo.position);
  logo.position.z = bounds.max.z;
  book.removeFromParent();
  scene.add(logo);
}

function prepare(scene) {
  const shared = new Map(),
    batches = new Map();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const key = identity(o);
    o.castShadow = !o.material.transparent;
    o.receiveShadow = true;
    if (!key) {
      o.raycast = skipRaycast;
      if (
        o.children.length ||
        o.material.transparent ||
        o.material.transmission ||
        o.isSkinnedMesh ||
        o.isInstancedMesh ||
        o.morphTargetInfluences ||
        o.matrixWorld.determinant() <= 0
      )
        return;
      const signature = [
        o.material.uuid,
        !!o.geometry.index,
        ...Object.keys(o.geometry.attributes).sort(),
      ].join(":");
      if (!batches.has(signature)) batches.set(signature, []);
      batches.get(signature).push(o);
      return;
    }
    const id = key + o.material.uuid;
    if (!shared.has(id)) shared.set(id, o.material.clone());
    o.material = shared.get(id);
    o.userData.pick = key;
    o.userData.base = o.material.emissive.clone();
  });
  batchDecor(scene, batches);
  scene.traverse((o) => {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
  return scene;
}
function usePackages(paths, initialize = prepare) {
  const [state, update] = useState({});
  useEffect(() => {
    let alive = true;
    const loader = new GLTFLoader(),
      models = [];
    let done = 0;
    const controller = new AbortController();
    Promise.all(
      paths.map(async (path, index) => {
        const response = await fetch("/denah/" + path, {
          signal: controller.signal,
        });
        if (!response.ok) throw Error(path);
        const gltf = await loader.parseAsync(await response.arrayBuffer(), "");
        if (alive && path.endsWith("/campus.glb"))
          await updateSchoolSign(gltf.scene);
        if (!alive) return release(gltf.scene);
        models[index] = initialize(gltf.scene);
        done++;
        update({ paths, done, models: done === paths.length ? models : null });
      }),
    ).catch(() => {
      if (!alive) return;
      alive = false;
      controller.abort();
      update({ paths, error: true });
    });
    return () => {
      alive = false;
      controller.abort();
      models.forEach(release);
    };
  }, [paths, initialize]);
  return paths === state.paths ? state : {};
}

const previews = ["classrooms.glb"];
function preparePreviews(scene) {
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    // Keep per-room draw ranges independent while sharing the GPU buffers.
    const source = mesh.geometry;
    const geometry = new BufferGeometry();
    geometry.setIndex(source.index);
    for (const [name, attr] of Object.entries(source.attributes))
      geometry.setAttribute(name, attr);
    geometry.setDrawRange(0, mesh.userData.farCount);
    mesh.geometry = geometry;
    mesh.userData.pick = mesh.userData.room;
    mesh.receiveShadow = true;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
  });
  return scene;
}
function Classrooms({ floor, loadedRoom }) {
  const { models } = usePackages(previews, preparePreviews);
  const preview = useRef(null);
  useFrame(({ camera }) => {
    preview.current?.traverse((mesh) => {
      if (!mesh.isMesh) return;
      const { room, farCount } = mesh.userData;
      mesh.visible =
        room !== loadedRoom && (!floor || items[room].floor <= floor);
      if (!mesh.visible) return;
      const geometry = mesh.geometry;
      // Hysteresis prevents detail flicker near the transition distance.
      const threshold = geometry.drawRange.count === farCount ? 22 : 26;
      const near =
        camera.position.distanceToSquared(mesh.position) <
        threshold * threshold;
      geometry.setDrawRange(0, near ? geometry.index.count : farCount);
    });
  });
  return models ? (
    <primitive ref={preview} object={models[0]} dispose={null} />
  ) : null;
}

function World({ route, models, code, reset, pick, over, hover, locations }) {
  const sun = useRef();
  const controls = useRef(),
    goal = useRef();
  const { camera, size, invalidate } = useThree();
  const floor = items[code]?.floor || 0;
  const cut = floor ? floor * 4 : Infinity;
  const visible = useMemo(
    () =>
      models.filter((_, i) => {
        const path = initial[i];
        if (!floor || !path) return true;
        if (path.endsWith("/roof.glb")) return false;
        const level = path.match(/floor-(\d+)\.glb$/);
        return !level || Number(level[1]) <= floor;
      }),
    [models, floor],
  );
  useLayoutEffect(() => {
    // Ceiling panels occupy the final 22 cm of each four-metre storey.
    for (const model of visible)
      model.traverse((o) => {
        if (!o.isMesh || !items[o.userData.pick]?.file) return;
        const bounds = new Box3().setFromObject(o);
        o.visible = !(
          floor &&
          bounds.min.y >= cut - 0.23 &&
          bounds.max.y <= cut
        );
      });
    sun.current.shadow.needsUpdate = true;
  }, [visible, cut, floor]);
  useLayoutEffect(() => {
    const plane = new Plane(new Vector3(0, -1, 0), cut);
    for (const model of visible)
      model.traverse((o) => {
        if (!o.isMesh) return;
        o.material.clippingPlanes =
          model === models[initial.indexOf("models/shared/structure.glb")] &&
          floor
            ? [plane]
            : null;
        const key = o.userData.pick;
        if (!key) return;
        if (route && key === code) {
          o.material.emissive.set("#ff162b").multiplyScalar(1.35);
          return;
        }
        const color =
          key === hover
            ? "#2089dc"
            : key === code
              ? statusColor(locations?.get(key)) || "#f0ae00"
              : statusColor(locations?.get(key));
        if (color)
          o.material.emissive
            .set(color)
            .multiplyScalar(key === hover || key === code ? 0.48 : 0.32);
        else o.material.emissive.copy(o.userData.base);
      });
    invalidate();
  }, [visible, models, cut, floor, hover, code, locations, route, invalidate]);

  useLayoutEffect(() => {
    const box = new Box3();
    for (const model of visible) {
      model.updateMatrixWorld(true);
      if (!code) box.expandByObject(model);
      else
        model.traverse((o) => {
          if (o.isMesh && o.userData.pick === code) box.expandByObject(o);
        });
    }
    if (route)
      for (const point of route.points)
        box.expandByPoint(new Vector3(...point));
    if (box.isEmpty()) box.setFromObject(visible[0]);
    const target = box.getCenter(new Vector3()),
      dim = box.getSize(new Vector3());
    const slope = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const direction = new Vector3(
      code ? 0.16 : 0.56,
      route ? 2.7 : code ? 1.85 : 0.84,
      1,
    ).normalize();
    const distance = Math.max(
      2.5,
      (Math.max(
        (dim.x + dim.z * Math.abs(direction.x)) / camera.aspect,
        dim.z + dim.y * 0.65,
      ) *
        0.59) /
        slope +
        dim.y * 0.35,
    );
    const position = direction.multiplyScalar(distance).add(target);
    controls.current.maxDistance = Math.max(200, distance * 1.45);
    if (!controls.current.userData?.started) {
      camera.position.copy(position);
      controls.current.target.copy(target);
      controls.current.userData = { started: true };
    }
    goal.current = { position, target };
    invalidate();
  }, [code, visible, reset, size, camera, invalidate, route]);

  useFrame((_, dt) => {
    const dest = goal.current;
    if (dest) {
      const alpha = 1 - Math.exp(-Math.min(dt, 0.3) * 8);
      camera.position.lerp(dest.position, alpha);
      controls.current.target.lerp(dest.target, alpha);
      controls.current.update();
      if (
        camera.position.distanceTo(dest.position) < 0.015 &&
        controls.current.target.distanceTo(dest.target) < 0.015
      )
        goal.current = null;
      else invalidate();
    }
  });
  function hit(e) {
    const match = e.intersections.find(
      (h) => h.object.visible && h.point.y <= cut && h.object.userData.pick,
    );
    if (match) e.stopPropagation();
    return match?.object.userData.pick;
  }
  return (
    <>
      <hemisphereLight args={["#fffaf2", "#d7e3f0", 1.8]} />
      <directionalLight
        ref={sun}
        shadow-autoUpdate={false}
        position={[35, 72, 44]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-65}
        shadow-camera-right={65}
        shadow-camera-top={65}
        shadow-camera-bottom={-65}
        shadow-camera-far={200}
        shadow-bias={-0.00055}
        shadow-normalBias={0.085}
        shadow-radius={0.75}
      />
      {route && (
        <>
          {route.points.length > 1 && (
            <Line
              points={route.points}
              color="#1261db"
              lineWidth={5}
              transparent
              depthTest={false}
              depthWrite={false}
              renderOrder={10}
              toneMapped={false}
              raycast={skipRaycast}
            />
          )}
          {[route.points[0], route.points.at(-1)].map((point, i) => (
            <mesh
              key={i}
              position={point}
              renderOrder={11 + i}
              raycast={skipRaycast}
            >
              <sphereGeometry args={[0.42, 16, 12]} />
              <meshBasicMaterial
                color={i ? "#e23739" : "#1261db"}
                transparent
                depthTest={false}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}
        </>
      )}
      <OrbitControls
        ref={controls}
        makeDefault
        dampingFactor={0.14}
        minDistance={0.65}
        maxPolarAngle={Math.PI * 0.495}
        onStart={() => (goal.current = null)}
      />
      <group
        dispose={null}
        onClick={(e) => {
          if (e.delta < 5) {
            const key = hit(e);
            if (key) pick(key);
          }
        }}
        onPointerMove={(e) => over(hit(e) || "")}
        onPointerLeave={() => over("")}
      >
        <Classrooms
          floor={floor}
          loadedRoom={models.length > initial.length ? items[code]?.room : null}
        />
        {visible.map((model) => (
          <primitive key={model.uuid} object={model} />
        ))}
      </group>
    </>
  );
}
class Guard extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <span className={s.notice}>
        WebGL tidak tersedia. Gunakan daftar ruangan.
      </span>
    ) : (
      this.props.children
    );
  }
}
function Viewer(props) {
  const room = items[props.code]?.room;
  const paths = useMemo(() => (room ? [items[room].file] : []), [room]);
  const base = usePackages(initial),
    extra = usePackages(paths);
  const models = useMemo(
    () => base.models && base.models.concat(extra.models || []),
    [base.models, extra.models],
  );
  return (
    <>
      {models && (
        <Guard>
          <Canvas
            fallback={
              <span className={s.notice}>
                WebGL tidak tersedia. Gunakan daftar ruangan.
              </span>
            }
            events={mapEvents}
            frameloop="demand"
            shadows={PCFShadowMap}
            dpr={[1, 1.2]}
            camera={{ fov: 42, near: 0.15, far: 1500 }}
            gl={{
              antialias: true,
              localClippingEnabled: true,
              powerPreference: "high-performance",
            }}
          >
            <World {...props} models={models} />
          </Canvas>
        </Guard>
      )}
      {base.error || extra.error ? (
        <span className={s.notice}>
          Model gagal dimuat. <button onClick={props.retry}>Coba lagi</button>
        </span>
      ) : !models ? (
        <span className={s.notice}>
          Memuat sekolah ·{" "}
          {Math.round(((base.done || 0) * 100) / initial.length)}%
        </span>
      ) : room && !extra.models ? (
        <span className={s.notice}>Memuat interior…</span>
      ) : null}
    </>
  );
}
export default function Scene(props) {
  const [key, set] = useState(0);
  return <Viewer key={key} {...props} retry={() => set((v) => v + 1)} />;
}
