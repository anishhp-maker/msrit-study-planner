"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Camera, RotateCcw, Play, Pause, Timer, Gauge } from "lucide-react";

type Stick = { x: number; y: number };
type BuildingBox = { x: number; z: number; w: number; d: number; h: number };

const COURSE = [
  { name: "Apex Block", position: new THREE.Vector3(-20, 13, 28) },
  { name: "Architecture Block", position: new THREE.Vector3(23, 12, -29) },
  { name: "Multi Purpose Block", position: new THREE.Vector3(8, 10, 47) },
  { name: "Return to Apex", position: new THREE.Vector3(-20, 13, 28) },
];

function makeBuilding(
  scene: THREE.Scene,
  x: number, z: number, width: number, depth: number, height: number,
  wall: THREE.Material, trim: THREE.Material, glass: THREE.Material,
  label: string,
  photoTexture?: THREE.Texture | null,
) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wall);
  base.position.y = height / 2;
  base.castShadow = false;
  base.receiveShadow = true;
  group.add(base);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.7, 0.65, depth + 0.7), trim);
  roof.position.y = height + 0.25;
  group.add(roof);

  const floorCount = Math.max(2, Math.floor(height / 3.1));
  for (let floor = 1; floor < floorCount; floor += 1) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.13, depth + 0.08), trim);
    band.position.y = (height / floorCount) * floor;
    group.add(band);
  }

  const windowRows = Math.min(6, floorCount);
  const columns = Math.min(10, Math.max(3, Math.floor(width / 2.5)));
  const windowGeo = new THREE.BoxGeometry(Math.max(0.55, width / columns * 0.54), 1.05, 0.08);
  const windows = new THREE.InstancedMesh(windowGeo, glass, windowRows * columns * 2);
  const windowTransform = new THREE.Object3D();
  let windowIndex = 0;
  for (let row = 0; row < windowRows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const y = 1.6 + row * (height / windowRows);
      windowTransform.position.set(-width / 2 + (width / (columns + 1)) * (col + 1), y, depth / 2 + 0.055);
      windowTransform.rotation.set(0, 0, 0);
      windowTransform.updateMatrix();
      windows.setMatrixAt(windowIndex++, windowTransform.matrix);

      windowTransform.position.set(width / 2 + 0.055, y, -depth / 2 + (depth / (columns + 1)) * (col + 1));
      windowTransform.rotation.set(0, Math.PI / 2, 0);
      windowTransform.updateMatrix();
      windows.setMatrixAt(windowIndex++, windowTransform.matrix);
    }
  }
  windows.instanceMatrix.needsUpdate = true;
  group.add(windows);

  if (photoTexture) {
    const photo = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(width * 0.7, 18), Math.min(height * 0.62, 11)),
      new THREE.MeshBasicMaterial({ map: photoTexture, toneMapped: false }),
    );
    photo.position.set(0, Math.min(height * 0.58, height - 2), depth / 2 + 0.12);
    group.add(photo);
  }

  const sign = new THREE.Mesh(new THREE.BoxGeometry(Math.min(width * 0.55, 10), 0.65, 0.2), trim);
  sign.position.set(0, height - 1.1, depth / 2 + 0.13);
  group.add(sign);
  sign.name = label;
  scene.add(group);
}


function AltitudeLever({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const rail = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const update = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = rail.current?.getBoundingClientRect();
    if (!rect) return;
    const normalized = 1 - ((event.clientY - rect.top) / rect.height) * 2;
    onChange(THREE.MathUtils.clamp(normalized, -1, 1));
  };
  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <div
        ref={rail}
        className="relative h-[116px] w-12 touch-none rounded-full border border-white/20 bg-slate-950/65 shadow-inner backdrop-blur-md"
        onPointerDown={(event) => { pointer.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); update(event); }}
        onPointerMove={(event) => { if (pointer.current === event.pointerId) update(event); }}
        onPointerUp={() => { pointer.current = null; }}
        onPointerCancel={() => { pointer.current = null; }}
        aria-label="Altitude throttle lever"
      >
        <span className="absolute left-1/2 top-2 -translate-x-1/2 text-[8px] font-bold text-sky-300">UP</span>
        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[8px] font-bold text-sky-300">DOWN</span>
        <span className="absolute left-1/2 top-1/2 h-[72%] w-px -translate-x-1/2 -translate-y-1/2 bg-white/25" />
        <span
          className="absolute left-1/2 h-7 w-9 rounded-lg border border-white/40 bg-gradient-to-b from-sky-300 to-blue-700 shadow-lg"
          style={{ top: `calc(50% - ${value * 42}px)`, transform: "translate(-50%, -50%)" }}
        />
      </div>
      <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/75">Altitude</span>
    </div>
  );
}

function makeApexStyleBlock(scene: THREE.Scene, x: number, z: number, wall: THREE.Material, trim: THREE.Material, glass: THREE.Material) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const addBox = (w: number, h: number, d: number, px: number, py: number, pz: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(px, py, pz);
    group.add(mesh);
  };
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x55545a, roughness: 0.92 });
  const blueGlass = new THREE.MeshStandardMaterial({ color: 0x287c9e, roughness: 0.25, metalness: 0.28 });
  // Low, wide academic wings flank the taller glazed central tower.
  addBox(19, 15, 13, -13, 7.5, 0, wall);
  addBox(19, 15, 13, 13, 7.5, 0, wall);
  addBox(12, 26, 14, 0, 13, -0.4, blueGlass);
  addBox(20, 15.5, 0.55, -13, 7.6, 6.8, darkStone);
  addBox(20, 15.5, 0.55, 13, 7.6, 6.8, darkStone);
  // Repeated horizontal floor bands and windows keep geometry moderate.
  for (let floor = 1; floor < 5; floor++) {
    const y = floor * 3;
    addBox(38, 0.16, 13.3, 0, y, 0, trim);
    addBox(11.8, 0.14, 0.12, 0, y, 6.72, trim);
  }
  for (let floor = 0; floor < 8; floor++) {
    for (let col = 0; col < 3; col++) {
      addBox(2.7, 1.35, 0.12, -3.8 + col * 3.8, 2 + floor * 2.8, 6.9, glass);
    }
  }
  for (let wing of [-1, 1]) {
    for (let floor = 0; floor < 4; floor++) {
      for (let col = 0; col < 5; col++) {
        addBox(1.9, 1.15, 0.12, wing * (5 + col * 3.1), 2.2 + floor * 3.2, 6.98, glass);
      }
    }
  }
  // Entrance portico, triangular roof and the distinctive dark arch landmark.
  addBox(13, 0.8, 5, 0, 2.8, 9.1, trim);
  for (const px of [-5.7, 5.7]) {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 3.1, 7), wall);
    column.position.set(px, 1.55, 10.6);
    group.add(column);
  }
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.24, 7, 28, Math.PI), darkStone);
  arch.position.set(0, 4.2, 10.9);
  arch.rotation.z = Math.PI;
  group.add(arch);
  const statue = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), new THREE.MeshStandardMaterial({ color: 0xb88b3d, metalness: 0.6, roughness: 0.38 }));
  statue.position.set(0, 2.7, 10.9);
  group.add(statue);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.7, 0.18), trim);
  sign.position.set(0, 23.6, 6.9);
  group.add(sign);
  scene.add(group);
}

function createTree(scene: THREE.Scene, x: number, z: number, scale: number, trunk: THREE.Material, leaves: THREE.Material) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.23 * scale, 2.1 * scale, 5), trunk);
  stem.position.y = 1.05 * scale;
  group.add(stem);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15 * scale, 1), leaves);
  crown.position.y = 2.55 * scale;
  group.add(crown);
  scene.add(group);
}


function createApexQuadrangle(scene: THREE.Scene, x: number, z: number) {
  const paving = new THREE.MeshStandardMaterial({ color: 0xaaa9a1, roughness: 0.96 });
  const joint = new THREE.MeshStandardMaterial({ color: 0x777b79, roughness: 1 });
  const terracotta = new THREE.MeshStandardMaterial({ color: 0x986d59, roughness: 1 });
  const planter = new THREE.MeshStandardMaterial({ color: 0x777d70, roughness: 1 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x594b3e, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x343e45, metalness: 0.55, roughness: 0.5 });
  const grass = new THREE.MeshStandardMaterial({ color: 0x547b4e, roughness: 1 });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(72, 48), paving);
  quad.rotation.x = -Math.PI / 2;
  quad.position.set(x, -0.105, z);
  scene.add(quad);

  // Fine paving joints give the open quadrangle a recognisable tiled surface.
  const jointGeo = new THREE.BoxGeometry(0.055, 0.018, 48);
  for (let i = -14; i <= 14; i++) {
    const line = new THREE.Mesh(jointGeo, joint);
    line.position.set(x + i * 2.5, -0.075, z);
    scene.add(line);
  }
  const crossGeo = new THREE.BoxGeometry(72, 0.018, 0.055);
  for (let i = -9; i <= 9; i++) {
    const line = new THREE.Mesh(crossGeo, joint);
    line.position.set(x, -0.074, z + i * 2.5);
    scene.add(line);
  }

  // Warm stone-coloured approach strip from the Apex entrance into the quad.
  const approach = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 34), terracotta);
  approach.rotation.x = -Math.PI / 2;
  approach.position.set(-20, -0.045, z - 7);
  scene.add(approach);
  const crossWalk = new THREE.Mesh(new THREE.PlaneGeometry(36, 3.2), terracotta);
  crossWalk.rotation.x = -Math.PI / 2;
  crossWalk.position.set(x, -0.04, z + 4);
  scene.add(crossWalk);

  // Low planted borders frame the courtyard without blocking the flight path.
  for (const side of [-1, 1]) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.65, 34), planter);
    bed.position.set(x + side * 31.5, 0.25, z + 1);
    scene.add(bed);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.16, 32), grass);
    soil.position.set(x + side * 31.5, 0.66, z + 1);
    scene.add(soil);
    for (let j = 0; j < 4; j++) createTree(scene, x + side * 31.5, z - 11 + j * 8, 0.62, new THREE.MeshStandardMaterial({ color: 0x6c4c32 }), new THREE.MeshStandardMaterial({ color: 0x39764b }));
  }

  // Benches and simple campus lamp posts along the edges.
  for (let i = 0; i < 4; i++) {
    const bx = x - 21 + i * 14;
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.18, 0.75), benchMat);
    seat.position.y = 0.72;
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.95, 0.16), benchMat);
    back.position.set(0, 1.18, 0.32);
    bench.add(seat, back);
    for (const lx of [-1.2, 1.2]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.55), metal);
      leg.position.set(lx, 0.35, 0);
      bench.add(leg);
    }
    bench.position.set(bx, 0, z + 18.5);
    scene.add(bench);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 4.2, 6), metal);
    pole.position.set(x - 27 + i * 18, 2.1, z - 17);
    scene.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.42), new THREE.MeshStandardMaterial({ color: 0xffe6a3, emissive: 0xffd27a, emissiveIntensity: 0.25 }));
    lamp.position.set(x - 27 + i * 18, 4.25, z - 17);
    scene.add(lamp);
  }

  // A low circular landscape island marks the centre of the quadrangle.
  const island = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 0.38, 20), planter);
  island.position.set(x + 9, 0.1, z + 1);
  scene.add(island);
  const islandTop = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.35, 0.12, 20), grass);
  islandTop.position.set(x + 9, 0.34, z + 1);
  scene.add(islandTop);
  const centreTree = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), new THREE.MeshStandardMaterial({ color: 0x3e7548, roughness: 1 }));
  centreTree.position.set(x + 9, 1.65, z + 1);
  scene.add(centreTree);
}

function createDrone(scene: THREE.Scene) {
  const drone = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x172235, roughness: 0.55, metalness: 0.35 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x38a5ff, roughness: 0.35, metalness: 0.3 });
  const propMat = new THREE.MeshStandardMaterial({ color: 0x9bb2c9, roughness: 0.4, metalness: 0.25 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.42, 1.15), dark);
  drone.add(body);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.36), accent);
  nose.position.set(0, 0.13, -0.58);
  drone.add(nose);
  const noseTip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 4), accent);
  noseTip.rotation.x = -Math.PI / 2;
  noseTip.position.set(0, 0.13, -0.96);
  drone.add(noseTip);
  const rotors: THREE.Group[] = [];
  const arms = [[-1.05, 0, -0.85], [1.05, 0, -0.85], [-1.05, 0, 0.85], [1.05, 0, 0.85]];
  arms.forEach(([x, y, z]) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 0.16), dark);
    arm.position.set(x * 0.45, y, z * 0.45);
    arm.rotation.y = Math.atan2(z, x);
    drone.add(arm);
    const rotor = new THREE.Group();
    rotor.position.set(x, 0.18, z);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 8), accent);
    rotor.add(hub);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.045, 0.13), propMat);
    const blade2 = blade1.clone();
    blade2.rotation.y = Math.PI / 2;
    rotor.add(blade1, blade2);
    drone.add(rotor);
    rotors.push(rotor);
  });
  drone.position.set(-20, 8, 48);
  drone.userData.rotors = rotors;
  scene.add(drone);
  return drone;
}

function createCheckpoint(scene: THREE.Scene, position: THREE.Vector3, color: number) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(4.2, 0.22, 8, 36),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.3 }),
  );
  ring.position.copy(position);
  ring.rotation.y = Math.PI / 2;
  scene.add(ring);
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 7, 6),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 }),
  );
  beacon.position.set(position.x, position.y - 5.2, position.z);
  scene.add(beacon);
  return ring;
}

function StickControl({
  label, side, value, onChange, accent,
}: {
  label: string; side: string; value: Stick; onChange: (value: Stick) => void; accent: string;
}) {
  const pad = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const update = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = pad.current?.getBoundingClientRect();
    if (!rect) return;
    const radius = rect.width * 0.34;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, radius / length);
    onChange({ x: (dx * scale) / radius, y: (dy * scale) / radius });
  };
  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      <div
        ref={pad}
        className="relative h-[116px] w-[116px] touch-none rounded-full border border-white/20 bg-slate-950/55 shadow-inner backdrop-blur-md"
        onPointerDown={(event) => { pointer.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); update(event); }}
        onPointerMove={(event) => { if (pointer.current === event.pointerId) update(event); }}
        onPointerUp={(event) => { pointer.current = null; onChange({ x: 0, y: 0 }); }}
        onPointerCancel={() => { pointer.current = null; onChange({ x: 0, y: 0 }); }}
        aria-label={label}
      >
        <span className="pointer-events-none absolute left-1/2 top-1/2 h-px w-[72%] -translate-x-1/2 bg-white/15" />
        <span className="pointer-events-none absolute left-1/2 top-1/2 h-[72%] w-px -translate-y-1/2 bg-white/15" />
        <span className="pointer-events-none absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20" />
        <span
          className="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 rounded-full border border-white/35 shadow-lg"
          style={{ background: accent, transform: "translate(calc(-50% + " + (value.x * 35) + "px), calc(-50% + " + (value.y * 35) + "px))" }}
        />
      </div>
      <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-white/75">{side}</span>
    </div>
  );
}

export function DroneRunView() {
  const host = useRef<HTMLDivElement>(null);
  const altitudeThrottle = useRef(0);
  const rightStick = useRef<Stick>({ x: 0, y: 0 });
  const keys = useRef<Set<string>>(new Set());
  const [right, setRight] = useState<Stick>({ x: 0, y: 0 });
  const [altitudeLever, setAltitudeLever] = useState(0);
  const [ready, setReady] = useState(false);
  const [running, setRunning] = useState(false);
  const [cameraMode, setCameraMode] = useState<"chase" | "wide">("chase");
  const [touchLook, setTouchLook] = useState(false);
  const [checkpoint, setCheckpoint] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [altitude, setAltitude] = useState(8);
  const [speed, setSpeed] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [message, setMessage] = useState("Tap Start Flight to begin.");
  const [finished, setFinished] = useState(false);
  const runningRef = useRef(false);
  const cameraModeRef = useRef<"chase" | "wide">("chase");
  const touchLookRef = useRef(false);
  const cameraDrag = useRef<{ id: number; x: number; y: number } | null>(null);
  const cameraOrbit = useRef({ pitch: 0.22 });
  const resetRequested = useRef(false);

  const setRightControl = useCallback((value: Stick) => { rightStick.current = value; setRight(value); }, []);
  const setAltitudeControl = useCallback((value: number) => { altitudeThrottle.current = value; setAltitudeLever(value); }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("msrit-drone3d-best");
      if (stored) setBest(Number(stored));
    } catch {}
  }, []);

  useEffect(() => {
    if (!host.current) return;
    const container = host.current;
    let disposed = false;
    let frame = 0;
    let previous = performance.now();
    let hudAt = 0;
    let timer = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9ec7e2);
    scene.fog = new THREE.Fog(0x9ec7e2, 105, 210);

    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 280);
    camera.position.set(-4, 15, 66);

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe4f4ff, 0x59694c, 2.0));
    const sun = new THREE.DirectionalLight(0xfff0d8, 2.2);
    sun.position.set(-45, 80, 35);
    scene.add(sun);

    const groundMat = new THREE.MeshStandardMaterial({ color: 0x78936a, roughness: 1 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.35;
    scene.add(ground);

    const roadMat = new THREE.MeshStandardMaterial({ color: 0x626b72, roughness: 0.95 });
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xc9bda5, roughness: 1 });
    const road1 = new THREE.Mesh(new THREE.PlaneGeometry(18, 170), roadMat);
    road1.rotation.x = -Math.PI / 2; road1.position.set(0, -0.2, 0); scene.add(road1);
    const road2 = new THREE.Mesh(new THREE.PlaneGeometry(170, 13), roadMat);
    road2.rotation.x = -Math.PI / 2; road2.position.set(0, -0.18, 20); scene.add(road2);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(8, 150), pathMat);
    path.rotation.x = -Math.PI / 2; path.position.set(-28, -0.12, 0); scene.add(path);

    const wall = new THREE.MeshStandardMaterial({ color: 0xd8c9b5, roughness: 0.92 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x555d66, roughness: 0.75 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x5d9db5, roughness: 0.28, metalness: 0.32 });
    const lightWall = new THREE.MeshStandardMaterial({ color: 0xc4cbd0, roughness: 0.9 });
    const trunk = new THREE.MeshStandardMaterial({ color: 0x6c4c32, roughness: 1 });
    const leaves = new THREE.MeshStandardMaterial({ color: 0x39764b, roughness: 1 });

    const architecture = makeBuilding(scene, 23, -16, 25, 17, 19, lightWall, trim, glass, "Architecture Block");
    const multipurpose = makeBuilding(scene, 8, 34, 23, 16, 13, wall, trim, glass, "Multi Purpose Block");
    makeBuilding(scene, 45, 22, 27, 17, 21, lightWall, trim, glass, "Lecture Hall Complex");
    makeBuilding(scene, -49, -24, 24, 16, 16, wall, trim, glass, "Engineering Science Block");
    makeBuilding(scene, -53, 31, 19, 15, 12, lightWall, trim, glass, "Workshop Block");
    void architecture; void multipurpose;


    // CC BY-SA 3.0 reference photograph: Sunithbabu78, Wikimedia Commons.
    // Used as a subtle upper-façade texture over the 3D Apex geometry.
    const apexPhotoUrl = "https://upload.wikimedia.org/wikipedia/commons/b/bb/M_S_Ramaiah_Institute_of_Technology_Apex_Block.jpg";
    const apexPhotoLoader = new THREE.TextureLoader();
    apexPhotoLoader.setCrossOrigin("anonymous");
    apexPhotoLoader.load(apexPhotoUrl, (texture) => {
      if (disposed) { texture.dispose(); return; }
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.repeat.set(1, 0.58);
      texture.offset.set(0, 0.28);
      const facadePhoto = new THREE.Mesh(
        new THREE.PlaneGeometry(39.5, 17.5),
        new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
      );
      facadePhoto.position.set(-20, 16.4, 18.64);
      facadePhoto.renderOrder = 1;
      scene.add(facadePhoto);
    }, undefined, () => {
      // The detailed procedural façade remains if the remote image is unavailable.
    });

    const collisionBoxes: BuildingBox[] = [
      { x: -20, z: 12, w: 40, d: 22, h: 27 },
      { x: 23, z: -16, w: 27, d: 19, h: 20 },
      { x: 48, z: 50, w: 25, d: 18, h: 14 },
      { x: 53, z: -22, w: 29, d: 19, h: 22 },
      { x: -49, z: -24, w: 26, d: 18, h: 17 },
      { x: -53, z: 31, w: 21, d: 17, h: 13 },
    ];

    for (let i = 0; i < 30; i += 1) {
      const x = Math.sin(i * 2.13) * 76;
      const z = Math.cos(i * 1.71) * 76;
      if (Math.abs(x) < 31 && Math.abs(z) < 45) continue;
      createTree(scene, x, z, 0.75 + (i % 4) * 0.13, trunk, leaves);
    }

    const drone = createDrone(scene);
    const checkpointMeshes = COURSE.map((item, index) => createCheckpoint(scene, item.position, index === 0 ? 0x36c7ff : 0xffc45c));
    checkpointMeshes.forEach((mesh, index) => { if (index !== 0) mesh.visible = false; });

    const state = {
      position: new THREE.Vector3(-20, 8, 48),
      velocity: new THREE.Vector3(),
      yaw: 0,
      pitch: 0,
      roll: 0,
      startedAt: 0,
      elapsed: 0,
      checkpoint: 0,
      completed: false,
    };

    const resize = () => {
      if (disposed) return;
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      renderer.setSize(width, height, false);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const keyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " ", "shift"].includes(key)) {
        event.preventDefault();
        keys.current.add(key);
      }
    };
    const keyUp = (event: KeyboardEvent) => keys.current.delete(event.key.toLowerCase());
    const clearKeys = () => keys.current.clear();
    const pointerDown = (event: PointerEvent) => {
      if (!touchLookRef.current) return;
      cameraDrag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      try { container.setPointerCapture(event.pointerId); } catch {}
    };
    const pointerMove = (event: PointerEvent) => {
      const drag = cameraDrag.current;
      if (!touchLookRef.current || !drag || drag.id !== event.pointerId) return;
      state.yaw += (event.clientX - drag.x) * 0.008;
      cameraOrbit.current.pitch = THREE.MathUtils.clamp(cameraOrbit.current.pitch + (event.clientY - drag.y) * 0.006, -0.12, 0.95);
      drag.x = event.clientX; drag.y = event.clientY;
    };
    const pointerUp = (event: PointerEvent) => { if (cameraDrag.current?.id === event.pointerId) cameraDrag.current = null; };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clearKeys);
    container.addEventListener("pointerdown", pointerDown);
    container.addEventListener("pointermove", pointerMove);
    container.addEventListener("pointerup", pointerUp);
    container.addEventListener("pointercancel", pointerUp);

    const forward = new THREE.Vector3();
    const rightVector = new THREE.Vector3();
    const cameraTarget = new THREE.Vector3();
    const cameraPosition = new THREE.Vector3();
    const previousPosition = new THREE.Vector3();

    const animate = (now: number) => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const dt = Math.min((now - previous) / 1000, 0.035);
      previous = now;

      const keyboard = keys.current;
      const rs = rightStick.current;
      const throttleInput = altitudeThrottle.current + (Number(keyboard.has(" ")) - Number(keyboard.has("shift")));
      const pitchInput = -rs.y + (Number(keyboard.has("w")) - Number(keyboard.has("s")));
      const rollInput = rs.x + (Number(keyboard.has("d")) - Number(keyboard.has("a")));

      if (resetRequested.current) {
        state.position.set(-20, 8, 48);
        state.velocity.set(0, 0, 0);
        state.yaw = 0; state.pitch = 0; state.roll = 0;
        state.elapsed = 0; state.checkpoint = 0; state.completed = false;
        resetRequested.current = false;
        checkpointMeshes.forEach((mesh, index) => { mesh.visible = index === 0; });
      }

      if (runningRef.current && !state.completed) {
        forward.set(Math.sin(state.yaw), 0, -Math.cos(state.yaw));
        rightVector.set(Math.cos(state.yaw), 0, Math.sin(state.yaw));

        const horizontalAccel = forward.clone().multiplyScalar(pitchInput * 24).add(rightVector.clone().multiplyScalar(rollInput * 22));
        state.velocity.x += horizontalAccel.x * dt;
        state.velocity.z += horizontalAccel.z * dt;
        state.velocity.y += (throttleInput * 14 - state.velocity.y * 2.8) * dt;

        state.velocity.x *= Math.max(0, 1 - 0.72 * dt);
        state.velocity.z *= Math.max(0, 1 - 0.72 * dt);
        state.position.addScaledVector(state.velocity, dt);
        state.position.y = THREE.MathUtils.clamp(state.position.y, 2.5, 42);
        state.position.x = THREE.MathUtils.clamp(state.position.x, -88, 88);
        state.position.z = THREE.MathUtils.clamp(state.position.z, -88, 88);

        let collision = false;
        for (const box of collisionBoxes) {
          const inside = Math.abs(state.position.x - box.x) < box.w / 2 + 1.1 &&
            Math.abs(state.position.z - box.z) < box.d / 2 + 1.1 &&
            state.position.y < box.h + 1.6;
          if (inside) { collision = true; break; }
        }
        if (collision) {
          state.position.copy(previousPosition);
          state.velocity.multiplyScalar(-0.18);
          setMessage("Building proximity — ease away and climb.");
        } else if (state.position.y <= 2.6) {
          state.velocity.y = Math.max(0, state.velocity.y);
        }

        state.elapsed += dt;
        const target = COURSE[state.checkpoint].position;
        if (state.position.distanceTo(target) < 5.2) {
          state.checkpoint += 1;
          if (state.checkpoint >= COURSE.length) {
            state.completed = true;
            runningRef.current = false;
            setRunning(false);
            setFinished(true);
            const time = Math.floor(state.elapsed);
            setBest((old) => {
              const next = old === null ? time : Math.min(old, time);
              try { localStorage.setItem("msrit-drone3d-best", String(next)); } catch {}
              return next;
            });
            setMessage("Course complete. Clean flight!");
          } else {
            setMessage("Checkpoint cleared — next: " + COURSE[state.checkpoint].name);
            checkpointMeshes.forEach((mesh, index) => { mesh.visible = index === state.checkpoint; });
            setCheckpoint(state.checkpoint);
          }
        }
      }

      previousPosition.copy(state.position);
      drone.position.copy(state.position);
      drone.rotation.order = "YXZ";
      drone.rotation.y = -state.yaw;
      drone.rotation.x = THREE.MathUtils.damp(drone.rotation.x, -pitchInput * 0.28, 7, dt);
      drone.rotation.z = THREE.MathUtils.damp(drone.rotation.z, -rollInput * 0.32, 7, dt);
      const rotors = drone.userData.rotors as THREE.Group[];
      rotors.forEach((rotor) => { rotor.rotation.y += dt * 34; });

      checkpointMeshes.forEach((mesh, index) => {
        mesh.rotation.z += dt * (index === state.checkpoint ? 0.65 : 0.25);
      });

      if (cameraModeRef.current === "chase") {
        const orbitYaw = state.yaw;
        const orbitPitch = touchLookRef.current ? cameraOrbit.current.pitch : 0.22;
        const horizontal = Math.cos(orbitPitch) * 18;
        cameraPosition.set(state.position.x - Math.sin(orbitYaw) * horizontal, state.position.y + 8.5 + Math.sin(orbitPitch) * 18, state.position.z + Math.cos(orbitYaw) * horizontal);
        camera.position.lerp(cameraPosition, 1 - Math.exp(-4.2 * dt));
        cameraTarget.copy(state.position).add(new THREE.Vector3(0, 0.8, 0));
        camera.lookAt(cameraTarget);
      } else {
        camera.position.lerp(new THREE.Vector3(0, 105, 90), 1 - Math.exp(-2.2 * dt));
        camera.lookAt(0, 0, 0);
      }

      if (now - hudAt > 180) {
        hudAt = now;
        if (runningRef.current) {
          setAltitude(Math.round(state.position.y));
          setSpeed(Math.round(state.velocity.length() * 3.6));
          setElapsed(Math.floor(state.elapsed));
        }
      }
      renderer.render(scene, camera);
    };

    resize();
    setReady(true);
    frame = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clearKeys);
      container.removeEventListener("pointerdown", pointerDown);
      container.removeEventListener("pointermove", pointerMove);
      container.removeEventListener("pointerup", pointerUp);
      container.removeEventListener("pointercancel", pointerUp);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if ("map" in material && material.map) material.map.dispose();
            material.dispose();
          });
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const start = () => {
    if (finished) {
      resetRequested.current = true;
      setFinished(false);
      setCheckpoint(0);
      setElapsed(0);
      setMessage("New run started.");
    }
    runningRef.current = true;
    setRunning(true);
    setMessage("Flight active — fly through the glowing rings.");
  };
  const reset = () => {
    runningRef.current = false;
    resetRequested.current = true;
    setRunning(false);
    setFinished(false);
    setCheckpoint(0);
    setElapsed(0);
    setAltitude(8);
    setSpeed(0);
    setMessage("Reset the scene. Tap Start Flight when ready.");
    setRightControl({ x: 0, y: 0 });
    setAltitudeControl(0);
  };

  return (
    <section className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-apple-border-light bg-[#101a27] shadow-apple-card dark:border-apple-border-dark">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-white sm:px-5">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-sky-300"><Gauge className="h-3.5 w-3.5" /> MSRIT 3D FLIGHT SIMULATOR</div>
            <h2 className="mt-1 text-lg font-semibold">Drone Run</h2>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-2"><Timer className="h-3.5 w-3.5 text-sky-300" /> {String(Math.floor(elapsed / 60)).padStart(2, "0")}:{String(elapsed % 60).padStart(2, "0")}</span>
            <span className="rounded-lg bg-white/10 px-2.5 py-2">ALT {altitude}m</span>
            <span className="rounded-lg bg-white/10 px-2.5 py-2">{speed} km/h</span>
          </div>
        </div>

        <div className="relative h-[min(68vh,620px)] min-h-[420px] overflow-hidden bg-sky-200">
          <div ref={host} className="absolute inset-0" />
          <div className="pointer-events-none absolute left-3 top-3 rounded-xl border border-white/15 bg-slate-950/65 px-3 py-2 text-white shadow-lg backdrop-blur-md">
            <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-sky-300">Next checkpoint</div>
            <div className="mt-0.5 text-xs font-semibold">{finished ? "Course completed" : COURSE[Math.min(checkpoint, COURSE.length - 1)].name}</div>
            <div className="mt-1 text-[10px] text-white/65">{checkpoint + 1} / {COURSE.length}</div>
          </div>
          <div className="absolute right-3 top-3 flex flex-col gap-2">
            <button type="button" onClick={() => { const next = cameraModeRef.current === "chase" ? "wide" : "chase"; cameraModeRef.current = next; setCameraMode(next); }} className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-slate-950/65 px-3 py-2 text-[11px] font-semibold text-white backdrop-blur-md"><Camera className="h-3.5 w-3.5" /> {cameraMode === "chase" ? "Wide view" : "Chase view"}</button>
            <button type="button" onClick={() => { const next = !touchLookRef.current; touchLookRef.current = next; setTouchLook(next); cameraOrbit.current = { pitch: 0.22 }; }} className={"rounded-xl border px-3 py-2 text-[11px] font-semibold text-white backdrop-blur-md " + (touchLook ? "border-sky-300 bg-sky-600/80" : "border-white/20 bg-slate-950/65")}>{touchLook ? "Touch camera: ON" : "Touch camera: OFF"}</button>
          </div>
          <div className="pointer-events-none absolute left-3 top-[86px] rounded-lg bg-slate-950/55 px-2.5 py-1.5 text-[10px] text-white/85 backdrop-blur">{message}</div>

          <div className="absolute inset-x-0 bottom-3 flex items-end justify-between gap-1 px-2 sm:px-5">
            <StickControl label="Pitch and roll joystick" side="Pitch · Roll" value={right} onChange={setRightControl} accent="linear-gradient(145deg,#6fe2b0,#15835d)" />
            <AltitudeLever value={altitudeLever} onChange={setAltitudeControl} />
          </div>
          {!ready && <div className="absolute inset-0 grid place-items-center bg-slate-950/50 text-sm font-semibold text-white">Building 3D campus…</div>}
          {finished && <div className="absolute inset-0 grid place-items-center bg-slate-950/55 p-6 text-center text-white backdrop-blur-sm"><div><div className="text-3xl font-bold">Flight complete</div><p className="mt-2 text-sm text-white/75">You cleared all campus checkpoints in {elapsed}s.</p><button onClick={start} className="mt-4 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold">Fly again</button></div></div>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-white sm:px-5">
          <p className="text-[11px] text-white/60">{best !== null ? "Personal best: " + best + "s" : "Best time will be saved on this device"} · WASD also supported</p>
          <div className="flex gap-2">
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 hover:bg-white/10"><RotateCcw className="h-3.5 w-3.5" /> Reset</button>
            <button type="button" disabled={!ready} onClick={() => { if (running) { runningRef.current = false; setRunning(false); } else { start(); } }} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}{running ? "Pause" : "Start flight"}</button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="apple-card p-4">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Phone controls</h3>
          <p className="mt-2 text-xs leading-5 text-apple-subtle-light dark:text-apple-subtle-dark">Right stick: pitch forward/back and roll left/right. The centre altitude lever controls climb and descent. Turn on Touch camera and drag horizontally to rotate the drone and chase camera together; the drone always faces the direction the chase camera faces. Drag vertically to adjust camera elevation. Use the camera toggle to switch between chase and overview views.</p>
        </div>
        <div className="apple-card p-4">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">Campus model & attribution</h3>
          <p className="mt-2 text-xs leading-5 text-apple-subtle-light dark:text-apple-subtle-dark">Medium-detail procedural building geometry is arranged as an illustrative campus layout. The Apex Block and quadrangle now use a more detailed 3D layout, tiled paving, planted borders, benches, lamps and a Wikimedia Commons façade photo texture. Photo: Sunithbabu78, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/). The surrounding campus remains an approximation, not a surveyed 3D scan.</p>
          <a className="mt-2 inline-block text-xs font-semibold text-apple-blue hover:underline" href="https://msrit.edu/assets/admissions/brochure-2026.pdf" target="_blank" rel="noreferrer">Official MSRIT campus brochure</a>
        </div>
      </div>
    </section>
  );
}
