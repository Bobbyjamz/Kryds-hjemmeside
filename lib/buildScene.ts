/* Byggeanimationen på /3d-og-tegninger: et hus rejser sig op af sin egen plantegning.
   Alt er en funktion af tiden: setTime(t) stiller hele scenen, så man kan spole frit.
   Mål er i meter. x = langs facaden, y = op, z = mod beskueren. */
import * as THREE from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const DURATION = 12;

const W = 14, D = 8, T = 0.35, H = 2.8, BASE = 0.3, RISE = 3.2;
const EAVES = BASE + 3 * H;
const RIDGE = EAVES + RISE;
const SLOPE = Math.atan2(RISE, D / 2);
const AXES = [-5.25, -1.75, 1.75, 5.25];
const INK = 0x1a1a18;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/* Samme kurver som cubic-bezier(.23,1,.32,1) og (.77,0,.175,1) i CSS */
const easeOut = (p: number) => 1 - Math.pow(1 - p, 5);
const easeInOut = (p: number) => (p < 0.5 ? 8 * p ** 4 : 1 - Math.pow(-2 * p + 2, 4) / 2);

type Box = [w: number, h: number, d: number, x: number, y: number, z: number];
type Hole = { x: number; y: number; w: number; h: number };
type Track = (time: number) => void;

export type BuildScene = {
  /* Gør alt klar på grafikkortet, så animationen ikke hakker undervejs */
  warmUp: () => Promise<void>;
  setTime: (time: number) => void;
  setSpin: (radians: number) => void;
  resize: (width: number, height: number, split: boolean) => void;
  render: () => void;
  dispose: () => void;
};

export function createBuildScene(canvas: HTMLCanvasElement): BuildScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 200);
  const tracks: Track[] = [];

  /* ── Lys ── */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9ab95, 1.9));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.3);
  sun.position.set(-11, 20, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  /* ── Materialer ── */
  const lambert = (color: number) => new THREE.MeshLambertMaterial({ color });
  const M = {
    paper: lambert(0xfbfaf6), concrete: lambert(0xa9a69e), wall: lambert(0xe6dfce), inner: lambert(0xf3efe6),
    floor: lambert(0xd1a267), timber: lambert(0xd9ab6c), tile: lambert(0xd9512c), zinc: lambert(0x8d949a),
    brick: lambert(0x9c4a38), frame: lambert(0xffffff), door: lambert(0x23483c), rail: lambert(0x2a2a28),
    scaffold: lambert(0xf5c400), deck: lambert(0xc9b48a), leaf: lambert(0x5d7f4b), hedge: lambert(0x486a3c),
    glass: new THREE.MeshLambertMaterial({ color: 0x5f7f90, emissive: 0xffb84a, emissiveIntensity: 0 }),
    glassLit: new THREE.MeshLambertMaterial({ color: 0x5f7f90, emissive: 0xffb84a, emissiveIntensity: 0 }),
  };
  const edgeMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.55 });

  /* ── Byggeklodser ── */
  function solid(geometry: THREE.BufferGeometry, material: THREE.Material, edges = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (edges) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 25), edgeMat));
    return mesh;
  }
  function boxes(list: Box[], material: THREE.Material, edges = true) {
    const parts = list.map(([w, h, d, x, y, z]) => new THREE.BoxGeometry(w, h, d).translate(x, y, z));
    const geometry = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    return solid(geometry, material, edges);
  }
  /* Væg med huller. Ydersiden ligger i z = 0, bunden i y = 0. */
  function wall(length: number, height: number, holes: Hole[]) {
    const shape = new THREE.Shape([
      new THREE.Vector2(-length / 2, 0), new THREE.Vector2(length / 2, 0),
      new THREE.Vector2(length / 2, height), new THREE.Vector2(-length / 2, height),
    ]);
    for (const o of holes) {
      const l = o.x - o.w / 2, r = o.x + o.w / 2, b = Math.max(o.y, 0.04), t = o.y + o.h;
      shape.holes.push(new THREE.Path([
        new THREE.Vector2(l, b), new THREE.Vector2(l, t), new THREE.Vector2(r, t), new THREE.Vector2(r, b),
      ]));
    }
    return solid(new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false }).translate(0, 0, -T), M.wall);
  }
  function windowUnit(w: number, h: number, lit: boolean) {
    const g = new THREE.Group();
    const f = 0.09;
    g.add(boxes([
      [w, f, 0.12, 0, f / 2, 0], [w, f, 0.12, 0, h - f / 2, 0],
      [f, h, 0.12, -w / 2 + f / 2, h / 2, 0], [f, h, 0.12, w / 2 - f / 2, h / 2, 0],
      ...(w > 0.8 ? [[0.07, h, 0.1, 0, h / 2, 0] as Box] : []),
      [w, 0.07, 0.1, 0, h * 0.68, 0],
    ], M.frame, false));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), lit ? M.glassLit : M.glass);
    g.add(pane);
    return g;
  }

  /* ── Bevægelser ── */
  function track(object: THREE.Object3D, start: number, duration: number, apply: (e: number) => void) {
    scene.add(object);
    tracks.push((time) => {
      const p = clamp((time - start) / duration);
      object.visible = p > 0;
      if (p > 0) apply(easeOut(p));
    });
  }
  function drop(object: THREE.Object3D, start: number, duration: number, from: number) {
    const y = object.position.y;
    track(object, start, duration, (e) => { object.position.y = y + from * (1 - e); });
  }
  /* Glider ind udefra, vinkelret på væggen */
  function slideIn(object: THREE.Object3D, start: number, duration: number, normal: THREE.Vector3, from = 2.2) {
    const home = object.position.clone();
    track(object, start, duration, (e) => { object.position.copy(home).addScaledVector(normal, from * (1 - e)); });
  }
  function grow(object: THREE.Object3D, start: number, duration: number) {
    track(object, start, duration, (e) => object.scale.setScalar(0.3 + 0.7 * e));
  }
  function rise(object: THREE.Object3D, start: number, duration: number) {
    track(object, start, duration, (e) => { object.scale.y = Math.max(0.01, e); });
  }

  /* ── 1. Papir og plantegning ── */
  const paper = solid(new THREE.BoxGeometry(27, 0.08, 17.5).translate(0.6, -0.04, 0.2), M.paper, false);
  scene.add(paper);

  const pen: number[] = [];
  const line = (x1: number, z1: number, x2: number, z2: number) => {
    const steps = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / 0.25));
    for (let i = 0; i < steps; i++) {
      const a = i / steps, b = (i + 1) / steps;
      pen.push(x1 + (x2 - x1) * a, 0.02, z1 + (z2 - z1) * a, x1 + (x2 - x1) * b, 0.02, z1 + (z2 - z1) * b);
    }
  };
  const rect = (x: number, z: number, w: number, d: number) => {
    line(x, z, x + w, z); line(x + w, z, x + w, z + d); line(x + w, z + d, x, z + d); line(x, z + d, x, z);
  };
  const arc = (x: number, z: number, r: number, from: number, to: number) => {
    const n = Math.max(6, Math.round((Math.abs(to - from) * r) / 0.16));
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n;
      pen.push(x + r * Math.cos(a), 0.02, z + r * Math.sin(a), x + r * Math.cos(b), 0.02, z + r * Math.sin(b));
    }
  };
  rect(-W / 2, -D / 2, W, D);
  rect(-W / 2 + T, -D / 2 + T, W - 2 * T, D - 2 * T);
  for (const x of AXES) for (const z of [-D / 2, D / 2 - T]) {
    line(x - 0.65, z, x - 0.65, z + T); line(x + 0.65, z, x + 0.65, z + T); line(x - 0.65, z + T / 2, x + 0.65, z + T / 2);
  }
  for (const x of [-2.8, 2.6]) { line(x, -D / 2 + T, x, D / 2 - T); line(x + 0.15, -D / 2 + T, x + 0.15, D / 2 - T); }
  line(-W / 2 + T, -0.4, -2.8, -0.4); line(2.75, 0.6, W / 2 - T, 0.6);
  for (let i = 0; i < 9; i++) line(-2.4 + i * 0.28, -D / 2 + T, -2.4 + i * 0.28, -2.4);
  arc(-2.4, D / 2, 1.3, 0, Math.PI / 2); line(-2.4, D / 2, -2.4, D / 2 + 1.3);
  arc(-2.8, 1.2, 0.9, -Math.PI / 2, -Math.PI); arc(2.75, -1.4, 0.9, 0, Math.PI / 2);
  rect(-6.2, 0.9, 1.9, 1.1); rect(4.2, 2.0, 1.4, 1.4); arc(0, 1.2, 0.7, 0, Math.PI * 2);
  /* mållinjer og modullinjer */
  line(-W / 2, -5.6, W / 2, -5.6); line(-8.6, -D / 2, -8.6, D / 2);
  for (const x of [-7, ...AXES, 7]) { line(x - 0.18, -5.42, x + 0.18, -5.78); line(x, -4.3, x, -6.4); arc(x, -6.85, 0.45, 0, Math.PI * 2); }
  for (const z of [-4, 0, 4]) { line(-8.78, z + 0.18, -8.42, z - 0.18); line(-7.3, z, -9.4, z); arc(-9.85, z, 0.45, 0, Math.PI * 2); }
  /* terrasse, hæk og træer */
  for (let i = 0; i <= 8; i++) line(7.5 + i * 0.5, -1.5, 7.5 + i * 0.5, 4);
  line(7.5, -1.5, 11.5, -1.5); line(7.5, 4, 11.5, 4);
  arc(10.6, -4.6, 1.3, 0, Math.PI * 2); arc(-10.3, 6.2, 1.1, 0, Math.PI * 2);

  const penGeometry = new LineSegmentsGeometry();
  penGeometry.setPositions(pen);
  const penMaterial = new LineMaterial({ color: INK, linewidth: 1.6 });
  const drawing = new LineSegments2(penGeometry, penMaterial);
  drawing.frustumCulled = false;
  scene.add(drawing);
  const strokes = pen.length / 6;
  tracks.push((time) => {
    const p = clamp(time / 2.05);
    penGeometry.instanceCount = Math.max(1, Math.floor(strokes * (p * p * (3 - 2 * p))));
  });

  /* ── 2. Fundament ── */
  const footing = boxes([[W + 0.4, BASE, D + 0.4, 0, BASE / 2, 0]], M.concrete);
  rise(footing, 2.1, 0.9);

  /* ── 3. Vægge og etager ── */
  const sideLength = D - 2 * T;
  const sides = [
    { rot: 0, x: 0, z: D / 2, len: W, normal: new THREE.Vector3(0, 0, 1) },
    { rot: Math.PI / 2, x: W / 2, z: 0, len: sideLength, normal: new THREE.Vector3(1, 0, 0) },
    { rot: Math.PI, x: 0, z: -D / 2, len: W, normal: new THREE.Vector3(0, 0, -1) },
    { rot: -Math.PI / 2, x: -W / 2, z: 0, len: sideLength, normal: new THREE.Vector3(-1, 0, 0) },
  ];
  const WIN = { w: 1.3, h: 1.55, y: 0.8 };
  const floorStart = [2.8, 4.3, 5.3];
  const isDoor = (side: number, storey: number, x: number) => side === 0 && storey === 0 && x === AXES[1];
  const isBay = (side: number, storey: number, i: number) => side === 0 && storey > 0 && (i === 0 || i === 3);
  const isBalcony = (side: number, storey: number, i: number) => side === 0 && storey > 0 && (i === 1 || i === 2);

  let windowCount = 0;
  for (let storey = 0; storey < 3; storey++) {
    const y = BASE + storey * H;
    sides.forEach((side, s) => {
      const xs = side.len === W ? AXES : [-1.8, 1.8];
      const holes = xs.map((x, i) =>
        isDoor(s, storey, x) ? { x, y: 0, w: 1.3, h: 2.25 }
          : isBalcony(s, storey, i) ? { x, y: 0.1, w: 1.3, h: 2.25 }
          : { x, ...WIN });

      const panel = new THREE.Group();
      panel.add(wall(side.len, H, holes));
      panel.position.set(side.x, y, side.z);
      panel.rotation.order = "YXZ";
      panel.rotation.y = side.rot;
      const start = floorStart[storey] + s * (storey ? 0.09 : 0.16);
      if (storey === 0) {
        /* Første etage klapper op fra papiret */
        track(panel, start, 1.1, (e) => { panel.rotation.x = (Math.PI / 2) * (1 - e); });
      } else {
        drop(panel, start, 0.85, 7);
      }

      xs.forEach((x, i) => {
        if (isBay(s, storey, i)) return;
        const door = isDoor(s, storey, x);
        const hole = holes[i];
        const bottom = Math.max(hole.y, 0.04);
        const unit = door
          ? boxes([[1.24, 2.15, 0.1, 0, 1.075, 0], [0.5, 0.7, 0.14, 0, 1.55, 0]], M.door)
          : windowUnit(hole.w, hole.y + hole.h - bottom, (i * 7 + storey * 3 + s) % 5 < 3);
        const holder = new THREE.Group();
        holder.add(unit);
        holder.rotation.y = side.rot;
        holder.position.set(side.x, y + bottom, side.z)
          .addScaledVector(side.normal, -0.16)
          .add(new THREE.Vector3(x, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), side.rot));
        slideIn(holder, 8.2 + (windowCount++ % 24) * 0.05, 0.6, side.normal);
      });
    });

    /* Skillevægge og dæk */
    const partitions = boxes([
      [0.15, H - 0.25, sideLength, -2.72, y + (H - 0.25) / 2, 0], [0.15, H - 0.25, sideLength, 2.68, y + (H - 0.25) / 2, 0],
      [3.7, H - 0.25, 0.15, -4.75, y + (H - 0.25) / 2, -0.4], [3.8, H - 0.25, 0.15, 4.7, y + (H - 0.25) / 2, 0.6],
    ], M.inner);
    drop(partitions, floorStart[storey] + 0.45, 0.7, storey ? 6 : 4);
    const slab = boxes([[W - 2 * T, 0.2, D - 2 * T, 0, y + H - 0.1, 0]], M.floor);
    drop(slab, floorStart[storey] + 1.0, 0.75, 7);
  }

  /* ── 4. Stillads: op etage for etage, ned igen når facaden er færdig ── */
  for (let level = 0; level < 3; level++) {
    const y0 = level * H;
    const posts: Box[] = [];
    for (let x = -7.5; x <= 7.5; x += 3) for (const z of [5.35, 6.25]) posts.push([0.07, H, 0.07, x, y0 + H / 2, z]);
    for (const z of [5.35, 6.25]) for (const dy of [H - 0.15, H * 0.62]) posts.push([15.07, 0.05, 0.05, 0, y0 + dy, z]);
    for (let x = -7.5; x <= 7.5; x += 3) posts.push([0.05, 0.05, 0.9, x, y0 + H - 0.15, 5.8]);
    const g = new THREE.Group();
    g.add(boxes(posts, M.scaffold, false), boxes([[15, 0.06, 0.8, 0, y0 + H - 0.1, 5.8]], M.deck, false));
    const start = floorStart[level] + 0.45, leave = 10.1 + (2 - level) * 0.18;
    scene.add(g);
    tracks.push((time) => {
      const p = clamp((time - start) / 0.55), q = clamp((time - leave) / 0.5);
      g.visible = p > 0 && q < 1;
      g.position.y = 6 * (1 - easeOut(p)) + 9 * q ** 3;
    });
  }

  /* ── 5. Tag ── */
  for (const sx of [1, -1]) {
    const tri = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, RISE)]);
    const gable = solid(new THREE.ExtrudeGeometry(tri, { depth: T, bevelEnabled: false }).translate(0, 0, -T), M.wall);
    gable.rotation.y = (sx * Math.PI) / 2;
    gable.position.set((sx * W) / 2, EAVES, 0);
    drop(gable, 6.3, 0.7, 6);
  }
  const slopeLength = (D / 2 + 0.55) / Math.cos(SLOPE);
  const ROWS = 9, row = slopeLength / ROWS;
  for (const back of [false, true]) {
    const slope = new THREE.Group();
    slope.position.set(0, RIDGE + 0.05, 0);
    slope.rotation.order = "YXZ";
    slope.rotation.set(SLOPE, back ? Math.PI : 0, 0);
    scene.add(slope);
    const put = (object: THREE.Object3D, start: number, duration: number, from: number) => {
      const y = object.position.y;
      slope.add(object);
      tracks.push((time) => {
        const p = clamp((time - start) / duration);
        object.visible = p > 0;
        object.position.y = y + from * (1 - easeOut(p));
      });
    };
    for (let i = 0; i < 12; i++) {
      const x = -W / 2 + 0.15 + (i * (W - 0.3)) / 11;
      put(boxes([[0.12, 0.2, slopeLength - 0.1, x, -0.08, slopeLength / 2]], M.timber), 6.6 + i * 0.05, 0.55, 4);
    }
    for (let i = 0; i < ROWS; i++) {
      const z = slopeLength - (i + 0.5) * row;
      const strip = boxes([[W + 0.5, 0.09, row + 0.06, 0, 0, 0]], M.tile);
      const seams: number[] = [];
      for (let x = -W / 2; x <= W / 2; x += 0.35) seams.push(x, 0.047, -row / 2, x, 0.047, row / 2);
      const seamGeometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(seams, 3));
      strip.add(new THREE.LineSegments(seamGeometry, new THREE.LineBasicMaterial({ color: 0x8f2f17, transparent: true, opacity: 0.55 })));
      strip.position.set(0, 0.1, z);
      strip.rotation.x = 0.045;
      put(strip, 7.2 + i * 0.09, 0.55, 3);
    }
  }
  const ridge = boxes([[W + 0.55, 0.16, 0.34, 0, RIDGE + 0.17, 0]], M.tile);
  drop(ridge, 7.75, 0.45, 3);
  const chimney = boxes([[0.8, 2.4, 0.8, -4.2, RIDGE - 0.1, -1], [0.95, 0.14, 0.95, -4.2, RIDGE + 1.15, -1]], M.brick);
  drop(chimney, 8.3, 0.6, 5);

  [-3.5, 0, 3.5].forEach((x, i) => {
    const g = new THREE.Group();
    g.add(boxes([[1.6, 1.5, 2.1, 0, 0.75, -1.05]], M.zinc), boxes([[1.85, 0.1, 2.4, 0, 1.55, -1.0]], M.zinc));
    const pane = windowUnit(1.15, 1.15, i !== 1);
    pane.position.set(0, 0.2, 0.05);
    g.add(pane);
    g.position.set(x, EAVES + 0.62, 3.45);
    drop(g, 8.4 + i * 0.12, 0.65, 4);
  });

  /* ── 6. Karnapper og altaner ── */
  [AXES[0], AXES[3]].forEach((x, i) => {
    const a = 1.2, b = 0.7, depth = 0.9, height = 2 * H - 0.3;
    const foot = new THREE.Shape([
      new THREE.Vector2(-a, 0), new THREE.Vector2(-b, -depth), new THREE.Vector2(b, -depth), new THREE.Vector2(a, 0),
    ]);
    const g = new THREE.Group();
    g.add(solid(new THREE.ExtrudeGeometry(foot, { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2), M.wall));
    const cap = foot.clone();
    const lid = solid(new THREE.ExtrudeGeometry(cap, { depth: 0.12, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(1.1, 1, 1.1), M.zinc);
    lid.position.y = height;
    g.add(lid);
    const tilt = Math.atan2(depth, a - b);
    for (const storey of [0, 1]) {
      const wy = storey * H + 0.65;
      const front = windowUnit(1.1, 1.6, true);
      front.position.set(0, wy, depth + 0.03);
      g.add(front);
      for (const s of [1, -1]) {
        const w = windowUnit(0.62, 1.6, i === storey);
        w.position.set((s * (a + b)) / 2 + s * 0.03 * Math.sin(tilt), wy, depth / 2 + 0.03 * Math.cos(tilt));
        w.rotation.y = s * tilt;
        g.add(w);
      }
    }
    g.position.set(x, BASE + H + 0.15, D / 2);
    slideIn(g, 9.0 + i * 0.15, 0.8, new THREE.Vector3(0, 0, 1), 5);
  });
  [1, 2].forEach((axis) => [1, 2].forEach((storey) => {
    const w = 2.1, d = 1.05, h = 1.0;
    const bars: Box[] = [[w, 0.05, 0.05, 0, h, d], [0.05, 0.05, d, -w / 2, h, d / 2], [0.05, 0.05, d, w / 2, h, d / 2]];
    for (let i = 0; i <= 12; i++) bars.push([0.03, h, 0.03, -w / 2 + (i * w) / 12, h / 2, d]);
    for (let i = 0; i < 6; i++) for (const s of [1, -1]) bars.push([0.03, h, 0.03, (s * w) / 2, h / 2, (i * d) / 6]);
    const g = new THREE.Group();
    g.add(boxes([[w + 0.1, 0.14, d + 0.05, 0, -0.03, d / 2]], M.concrete), boxes(bars, M.rail, false));
    g.position.set(AXES[axis], BASE + storey * H + 0.06, D / 2);
    slideIn(g, 9.3 + (axis + storey * 2 - 3) * 0.1, 0.7, new THREE.Vector3(0, 0, 1), 4);
  }));

  /* ── 7. Have ── */
  for (let i = 0; i < 16; i++) {
    const plank = boxes([[0.235, 0.1, 5.5, 7.62 + i * 0.25, 0.18, 1.25]], M.timber);
    drop(plank, 10.1 + i * 0.045, 0.45, 2);
  }
  const hedge = boxes([[0.6, 1.1, 7.6, -9.4, 0.55, -0.2]], M.hedge);
  rise(hedge, 10.5, 0.7);
  [[10.6, -4.6, 1.25], [-10.3, 6.2, 1]].forEach(([x, z, s], i) => {
    const g = new THREE.Group();
    g.add(solid(new THREE.CylinderGeometry(0.1, 0.14, 1.6, 8).translate(0, 0.8, 0), M.timber, false));
    const crown = solid(new THREE.IcosahedronGeometry(1.15, 1).scale(1, 1.15, 1).translate(0, 2.5, 0), M.leaf, false);
    g.add(crown);
    const holder = new THREE.Group();
    holder.add(g);
    holder.scale.setScalar(s);
    holder.position.set(x, 0, z);
    scene.add(holder);
    grow(g, 10.7 + i * 0.2, 0.7);
    holder.add(g);
  });

  /* ── 8. Lyset bliver tændt ── */
  tracks.push((time) => { M.glassLit.emissiveIntensity = 0.95 * easeInOut(clamp((time - 11) / 1)); });

  /* ── Kamera: lige oppefra som en tegning, så ned i øjenhøjde med huset ── */
  let spin = 0, now = 0, fit = 1;
  const target = new THREE.Vector3();
  function aim() {
    const p = easeInOut(clamp((now - 1.7) / 3.6));
    const late = easeInOut(clamp((now - 5) / 6));
    const polar = 0.02 + p * 1.13;
    const angle = p * 0.42 + late * 0.2 + spin;
    const distance = fit * (1 + 0.06 * p);
    target.set(0.4, p * 3.6 + late * 0.9, 0.2 * (1 - p) - 0.6 * (1 - p));
    camera.position.set(
      target.x + distance * Math.sin(polar) * Math.sin(angle),
      target.y + distance * Math.cos(polar),
      target.z + distance * Math.sin(polar) * Math.cos(angle),
    );
    camera.lookAt(target);
  }

  const setTime = (time: number) => { now = time; tracks.forEach((apply) => apply(time)); };

  return {
    async warmUp() {
      await renderer.compileAsync(scene, camera);
      setTime(DURATION);
      aim();
      renderer.render(scene, camera);
      /* Vent, til grafikkortet er færdigt, ellers fryser de første sekunder */
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      while (done && !gl.isContextLost() && gl.clientWaitSync(done, 0, 0) === gl.TIMEOUT_EXPIRED) {
        await new Promise((next) => setTimeout(next, 60));
      }
      gl.deleteSync(done);
    },
    setTime,
    setSpin(radians) { spin = radians; },
    resize(width, height, split) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 700 ? 1.75 : 2));
      renderer.setSize(width, height, false);
      const usable = split ? width * 0.62 : width;
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      fit = Math.max((split ? 11.4 : 9.6) / tan, (14.2 / (tan * (usable / height))));
      camera.aspect = width / height;
      if (split) camera.setViewOffset(width, height, -width * 0.19, height * 0.03, width, height);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    },
    render() { aim(); renderer.render(scene, camera); },
    dispose() {
      scene.traverse((o) => {
        const item = o as THREE.Mesh;
        item.geometry?.dispose();
        const material = item.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(material) ? material : material ? [material] : []).forEach((m) => m.dispose());
      });
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };
}
