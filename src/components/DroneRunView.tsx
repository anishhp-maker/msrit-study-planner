"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { Camera, RotateCcw, Play, Pause, Timer, Gauge } from "lucide-react";

type Stick = { x: number; y: number };
type BuildingBox = { x: number; z: number; w: number; d: number; h: number };

const COURSE = [
  { name: "Apex Block", position: new THREE.Vector3(12, 13, 25) },
  { name: "Architecture Block", position: new THREE.Vector3(-64, 12, 86) },
  { name: "Multi Purpose Block", position: new THREE.Vector3(8, 10, 47) },
  { name: "Return to Apex", position: new THREE.Vector3(12, 13, 25) },
];


function makeDetailedCampusBlock(
  scene: THREE.Scene,
  x: number, z: number, width: number, depth: number, height: number,
  wall: THREE.Material, trim: THREE.Material, glass: THREE.Material,
  label: string, style: "glass" | "stone" | "terracotta" | "heritage" | "industrial" = "stone",
) {
  // All dimensions in this scene are metres. Footprints are estimates derived
  // from published built-up areas and visual references, not surveyed plans.
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const detail = new THREE.MeshStandardMaterial({
    color: style === "terracotta" ? 0x9c6650 : style === "heritage" ? 0xb99b73 : style === "industrial" ? 0x68747b : 0x777f86,
    roughness: 0.88,
  });
  const darkGlass = new THREE.MeshStandardMaterial({ color: 0x244e68, roughness: 0.24, metalness: 0.28 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x454c52, roughness: 0.9 });
  const add = (w: number, h: number, d: number, px: number, py: number, pz: number, mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(px, py, pz);
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  add(width, height, depth, 0, height / 2, 0, wall);
  // A proper plinth, floor bands, parapet and corner piers give each block depth.
  add(width + 0.8, 0.55, depth + 0.8, 0, 0.28, 0, trim);
  const floors = Math.max(2, Math.round(height / 3.4));
  for (let floor = 1; floor < floors; floor++) {
    const y = floor * height / floors;
    add(width + 0.35, 0.16, depth + 0.35, 0, y, 0, detail);
  }
  for (const sx of [-1, 1]) {
    add(0.65, height, depth + 0.28, sx * (width / 2 - 0.33), height / 2, 0, trim);
  }
  add(width + 0.9, 0.7, depth + 0.9, 0, height + 0.22, 0, roofMat);
  // Raised roof plant room and ventilation housings.
  add(width * 0.28, 1.5, depth * 0.3, -width * 0.22, height + 1.25, -depth * 0.18, trim);
  for (let i = 0; i < 3; i++) {
    add(1.1, 0.55, 1.1, width * 0.18 + i * 1.6, height + 0.85, -depth * 0.2, detail);
  }

  // Instanced windows on all four elevations keep the model detailed but light.
  const rows = Math.max(2, floors - 1);
  const frontCols = Math.max(4, Math.floor(width / 2.6));
  const sideCols = Math.max(3, Math.floor(depth / 2.8));
  const windowGeo = new THREE.BoxGeometry(1.55, 1.55, 0.12);
  const windows = new THREE.InstancedMesh(windowGeo, style === "glass" ? darkGlass : glass, rows * (frontCols + sideCols) * 2);
  const dummy = new THREE.Object3D();
  let wi = 0;
  for (let row = 0; row < rows; row++) {
    const y = 2.0 + row * (height - 3.5) / rows;
    for (let col = 0; col < frontCols; col++) {
      const px = -width / 2 + (col + 1) * width / (frontCols + 1);
      dummy.position.set(px, y, depth / 2 + 0.08);
      dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); windows.setMatrixAt(wi++, dummy.matrix);
      dummy.position.set(px, y, -depth / 2 - 0.08);
      dummy.updateMatrix(); windows.setMatrixAt(wi++, dummy.matrix);
    }
    for (let col = 0; col < sideCols; col++) {
      const pz = -depth / 2 + (col + 1) * depth / (sideCols + 1);
      dummy.position.set(width / 2 + 0.08, y, pz);
      dummy.rotation.set(0, Math.PI / 2, 0); dummy.updateMatrix(); windows.setMatrixAt(wi++, dummy.matrix);
      dummy.position.set(-width / 2 - 0.08, y, pz);
      dummy.updateMatrix(); windows.setMatrixAt(wi++, dummy.matrix);
    }
  }
  windows.instanceMatrix.needsUpdate = true;
  group.add(windows);

  // Vertical sun-breakers / façade fins vary by building type.
  const finCount = Math.max(4, Math.floor(width / 6));
  for (let i = 0; i <= finCount; i++) {
    const px = -width / 2 + i * width / finCount;
    if (style === "glass") {
      add(0.18, height - 1, 0.22, px, height / 2, depth / 2 + 0.16, trim);
    } else if (style === "terracotta") {
      add(0.24, height - 1, 0.28, px, height / 2, depth / 2 + 0.18, detail);
    }
  }

  // Ground-floor glazed lobby, entrance canopy, columns and access steps.
  const lobbyW = Math.min(width * 0.34, 11);
  add(lobbyW, 2.5, 0.18, 0, 1.55, depth / 2 + 0.12, darkGlass);
  add(lobbyW + 2.2, 0.42, 4.2, 0, 3.0, depth / 2 + 2.0, trim);
  for (const px of [-lobbyW / 2 - 0.65, lobbyW / 2 + 0.65]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.9, 8), wall);
    pillar.position.set(px, 1.48, depth / 2 + 3.45);
    group.add(pillar);
  }
  for (let step = 0; step < 4; step++) {
    add(lobbyW + 3.2 - step * 0.65, 0.22, 0.8, 0, 0.11 + step * 0.22, depth / 2 + 4.5 + step * 0.65, detail);
  }
  const sign = add(Math.min(width * 0.5, 10), 0.72, 0.22, 0, height - 1.35, depth / 2 + 0.2, trim);
  sign.name = label;
  scene.add(group);
}

function campusTexture(kind: string, rx: number, ry: number) {
  const canvas = document.createElement("canvas"); canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext("2d"); if (!ctx) return null;
  const base: Record<string, string> = { plaster: "#d8d2c7", stone: "#656b6d", glass: "#245a73", paver: "#aaa99f", asphalt: "#383e41", grass: "#536e49" };
  ctx.fillStyle = base[kind] || "#888888"; ctx.fillRect(0, 0, 256, 256);
  let seed = kind.length * 971; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 2600; i++) { ctx.globalAlpha = 0.08 + rnd() * 0.13; ctx.fillStyle = rnd() > 0.5 ? "#ffffff" : "#17232a"; const x = rnd() * 256, y = rnd() * 256; ctx.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2); }
  ctx.globalAlpha = 1;
  if (kind === "paver") { ctx.strokeStyle = "rgba(65,68,64,.35)"; ctx.lineWidth = 2; for (let y = 0; y <= 256; y += 32) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(256,y); ctx.stroke(); } for (let x = 0; x <= 256; x += 32) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,256); ctx.stroke(); } }
  if (kind === "glass") { const g = ctx.createLinearGradient(0,0,256,256); g.addColorStop(0,"rgba(190,225,240,.3)"); g.addColorStop(1,"rgba(10,35,55,.15)"); ctx.fillStyle=g; ctx.fillRect(0,0,256,256); }
  if (kind === "grass") { ctx.strokeStyle="rgba(170,190,120,.25)"; for(let i=0;i<300;i++){const x=rnd()*256,y=rnd()*256;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2,y-5);ctx.stroke();} }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(rx,ry); map.anisotropy=4; return map;
}
function useCampusTexture(mat: THREE.MeshStandardMaterial, kind: string, rx: number, ry: number) {
  const map = campusTexture(kind, rx, ry);
  mat.name = kind;
  if (map) { mat.map = map; mat.color.set(0xffffff); mat.needsUpdate = true; }
}

/**
 * Replace the colour-only procedural placeholders with real photographic
 * PBR maps from Poly Haven (CC0). Keep the lightweight canvas maps as a
 * fallback while the image files load or if a CDN request fails.
 */
function loadPhotographicCampusMaps(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const loader = new THREE.TextureLoader();
  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const assets = {
    plaster: {
      base: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_wall_001/concrete_wall_001_diff_1k.jpg",
      normal: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_wall_001/concrete_wall_001_nor_gl_1k.jpg",
      rough: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_wall_001/concrete_wall_001_rough_1k.jpg",
    },
    stone: {
      base: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_wall_008/concrete_wall_008_diff_1k.jpg",
      normal: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_wall_008/concrete_wall_008_nor_gl_1k.jpg",
      rough: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_wall_008/concrete_wall_008_rough_1k.jpg",
    },
    asphalt: {
      base: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/clean_asphalt/clean_asphalt_diff_1k.jpg",
      normal: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/clean_asphalt/clean_asphalt_nor_gl_1k.jpg",
      rough: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/clean_asphalt/clean_asphalt_rough_1k.jpg",
    },
    paver: {
      base: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_pavement/concrete_pavement_diff_1k.jpg",
      normal: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_pavement/concrete_pavement_nor_gl_1k.jpg",
      rough: "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/concrete_pavement/concrete_pavement_rough_1k.jpg",
    },
  } as const;

  const materials = new Map<string, THREE.MeshStandardMaterial[]>();
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const list = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of list) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue;
      if (!assets[material.name as keyof typeof assets]) continue;
      const group = materials.get(material.name) ?? [];
      if (!group.includes(material)) group.push(material);
      materials.set(material.name, group);
    }
  });

  for (const [kind, urls] of Object.entries(assets)) {
    const targets = materials.get(kind) ?? [];
    if (!targets.length) continue;
    const loadMap = (url: string, color: boolean, apply: (map: THREE.Texture) => void) => {
      loader.load(url, (texture) => {
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = maxAnisotropy;
        texture.generateMipmaps = true;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        texture.needsUpdate = true;
        apply(texture);
      });
    };
    loadMap(urls.base, true, (map) => targets.forEach((mat) => {
      const repeat = mat.map?.repeat.clone() ?? new THREE.Vector2(2, 2);
      map.repeat.copy(repeat);
      mat.map = map;
      mat.color.set(0xffffff);
      mat.needsUpdate = true;
    }));
    loadMap(urls.normal, false, (map) => targets.forEach((mat) => {
      const repeat = mat.normalMap?.repeat.clone() ?? mat.map?.repeat.clone() ?? new THREE.Vector2(2, 2);
      map.repeat.copy(repeat);
      mat.normalMap = map;
      mat.normalScale.set(kind === "asphalt" ? 0.32 : 0.42, kind === "asphalt" ? 0.32 : 0.42);
      mat.needsUpdate = true;
    }));
    loadMap(urls.rough, false, (map) => targets.forEach((mat) => {
      const repeat = mat.roughnessMap?.repeat.clone() ?? mat.map?.repeat.clone() ?? new THREE.Vector2(2, 2);
      map.repeat.copy(repeat);
      mat.roughnessMap = map;
      mat.needsUpdate = true;
    }));
  }
}


/**
 * Adds subtle, tileable micro-surface variation to the campus materials.
 * The textures are deliberately low-contrast so they enrich highlights
 * without making the architecture look noisy at the drone's flight distance.
 */
function createPbrMicroMaps() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Deterministic, tileable height field: broad mineral mottling plus fine grain.
  const height = new Float32Array(size * size);
  let seed = 0x6d2b79f5;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const noise = new Float32Array(size * size);
  for (let i = 0; i < noise.length; i++) noise[i] = random() - 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const broad = Math.sin((x / size) * Math.PI * 12) * Math.sin((y / size) * Math.PI * 10);
      const mid = Math.sin((x / size) * Math.PI * 34 + 0.7) * Math.cos((y / size) * Math.PI * 29);
      height[i] = broad * 0.11 + mid * 0.045 + noise[i] * 0.10;
    }
  }

  const roughnessPixels = ctx.createImageData(size, size);
  const normalPixels = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const left = y * size + ((x + size - 1) % size);
      const right = y * size + ((x + 1) % size);
      const up = ((y + size - 1) % size) * size + x;
      const down = ((y + 1) % size) * size + x;
      const dx = (height[right] - height[left]) * 3.2;
      const dy = (height[down] - height[up]) * 3.2;
      let nx = -dx, ny = -dy, nz = 1;
      const invLength = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLength; ny *= invLength; nz *= invLength;
      const p = i * 4;
      normalPixels.data[p] = Math.round((nx * 0.5 + 0.5) * 255);
      normalPixels.data[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalPixels.data[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalPixels.data[p + 3] = 255;
      const rough = 190 + Math.round((noise[i] + 0.5) * 36) + Math.round(Math.abs(height[i]) * 40);
      roughnessPixels.data[p] = rough;
      roughnessPixels.data[p + 1] = rough;
      roughnessPixels.data[p + 2] = rough;
      roughnessPixels.data[p + 3] = 255;
    }
  }

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext("2d");
  if (!roughCtx) return null;
  roughCtx.putImageData(roughnessPixels, 0, 0);
  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = normalCanvas.height = size;
  const normalCtx = normalCanvas.getContext("2d");
  if (!normalCtx) return null;
  normalCtx.putImageData(normalPixels, 0, 0);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.colorSpace = THREE.NoColorSpace;
  for (const texture of [roughnessMap, normalMap]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 3);
    texture.anisotropy = 4;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
  }
  return { roughnessMap, normalMap };
}

function applyPbrSurfacePass(scene: THREE.Scene) {
  const maps = createPbrMicroMaps();
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    // Only substantial solid geometry casts shadows. The previous blanket
    // setting made every window, trim piece and tiny detail a shadow caster,
    // creating an expensive shadow pass that can stall mobile/software GPUs.
    const isInstanced = object instanceof THREE.InstancedMesh;
    if (!object.geometry.boundingSphere) object.geometry.computeBoundingSphere();
    const geometryRadius = object.geometry.boundingSphere?.radius ?? 0;
    object.castShadow = isInstanced || (object.geometry.type !== "PlaneGeometry" && geometryRadius >= 2.5);
    object.receiveShadow = true;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => {
      if (!(material instanceof THREE.MeshStandardMaterial)) return;
      const isGlass = material.roughness < 0.42;
      const isMetal = material.metalness > 0.48;
      material.envMapIntensity = isGlass ? 1.35 : isMetal ? 1.05 : 0.82;
      if (maps && !isGlass && !isMetal && material.roughness > 0.5) {
        material.roughnessMap ??= maps.roughnessMap;
        material.normalMap ??= maps.normalMap;
        // Subtle tangent-space detail; keep it restrained to avoid a bumpy,
        // plastic appearance on large architectural surfaces.
        material.normalScale.set(0.24, 0.24);
      }
      if (isGlass) {
        material.roughness = Math.max(0.18, material.roughness);
        material.metalness = Math.min(material.metalness, 0.32);
      } else if (!isMetal) {
        material.roughness = THREE.MathUtils.clamp(material.roughness, 0.68, 0.96);
        material.metalness = Math.min(material.metalness, 0.12);
      }
      material.needsUpdate = true;
    });
  });
}


/**
 * Broad, stationary atmospheric fog banks. These are overlapping world-space
 * ellipsoids with animated 3D noise, not camera-facing sprites or drone-following
 * particles. The existing distance fog continues to handle far-field haze.
 */
function createVolumetricFogBanks(scene: THREE.Scene) {
  const geometry = new THREE.SphereGeometry(1, 28, 18);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xdce6e9) },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      varying vec3 vLocalPosition;
      void main() {
        vLocalPosition = position;
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec3 vWorldPosition;
      varying vec3 vLocalPosition;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0,0.0,0.0));
        float n100 = hash31(i + vec3(1.0,0.0,0.0));
        float n010 = hash31(i + vec3(0.0,1.0,0.0));
        float n110 = hash31(i + vec3(1.0,1.0,0.0));
        float n001 = hash31(i + vec3(0.0,0.0,1.0));
        float n101 = hash31(i + vec3(1.0,0.0,1.0));
        float n011 = hash31(i + vec3(0.0,1.0,1.0));
        float n111 = hash31(i + vec3(1.0,1.0,1.0));
        return mix(
          mix(mix(n000,n100,f.x),mix(n010,n110,f.x),f.y),
          mix(mix(n001,n101,f.x),mix(n011,n111,f.x),f.y), f.z
        );
      }
      void main() {
        vec3 drift = vec3(uTime * 0.012, uTime * 0.002, -uTime * 0.009);
        vec3 p = vWorldPosition * vec3(0.034, 0.055, 0.034) + drift;
        float broad = noise3(p);
        float detail = noise3(p * 2.7 + vec3(7.1, 2.4, 4.8));
        float cloud = broad * 0.72 + detail * 0.28;
        float verticalFade = 1.0 - smoothstep(0.48, 1.0, abs(vLocalPosition.y));
        float edgeFade = 1.0 - smoothstep(0.72, 1.0, length(vLocalPosition.xz));
        float density = smoothstep(0.36, 0.76, cloud) * verticalFade * edgeFade;
        float alpha = density * 0.22;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(uColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
    toneMapped: true,
  });

  const banks: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [
    { x: -35, y: 4.2, z: 5, sx: 54, sy: 10, sz: 34 },
    { x: 38, y: 5.0, z: 48, sx: 48, sy: 9, sz: 32 },
    { x: -55, y: 3.5, z: 78, sx: 38, sy: 8, sz: 30 },
    { x: 55, y: 6.0, z: -35, sx: 42, sy: 9, sz: 28 },
    { x: 0, y: 8.5, z: 92, sx: 66, sy: 12, sz: 26 },
  ];
  const meshes = banks.map((bank) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(bank.x, bank.y, bank.z);
    mesh.scale.set(bank.sx, bank.sy, bank.sz);
    mesh.renderOrder = 2;
    mesh.frustumCulled = true;
    scene.add(mesh);
    return mesh;
  });

  return {
    update: (time: number) => { material.uniforms.uTime.value = time; },
    dispose: () => { geometry.dispose(); material.dispose(); },
  };
}

function createScalePerson(scene: THREE.Scene, x: number, z: number) {
  // 1.72 m reference figure beside the buildings, useful for judging drone scale.
  const person = new THREE.Group();
  const clothes = new THREE.MeshStandardMaterial({ color: 0x315b72, roughness: 0.9 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb98768, roughness: 0.9 });
  const legs = new THREE.MeshStandardMaterial({ color: 0x303944, roughness: 0.9 });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.72, 7), clothes);
  torso.position.y = 1.12; person.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), skin);
  head.position.y = 1.62; person.add(head);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.58, 6), legs);
    leg.position.set(side * 0.11, 0.36, 0); person.add(leg);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.58, 6), skin);
    arm.position.set(side * 0.25, 1.13, 0); arm.rotation.z = side * -0.12; person.add(arm);
  }
  person.position.set(x, 0, z);
  scene.add(person);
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
  group.rotation.y = -0.62;
  group.scale.set(1, 1, 1.55);
  const addBox = (w: number, h: number, d: number, px: number, py: number, pz: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(px, py, pz);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const stone = new THREE.MeshStandardMaterial({ color: 0x55565b, roughness: 0.92 });
  const pale = new THREE.MeshStandardMaterial({ color: 0xd8c6b6, roughness: 0.94 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x246b8d, roughness: 0.24, metalness: 0.32 });
  const darkBlue = new THREE.MeshStandardMaterial({ color: 0x153d58, roughness: 0.25, metalness: 0.28 });
  const black = new THREE.MeshStandardMaterial({ color: 0x202329, roughness: 0.78 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0xb58a43, metalness: 0.62, roughness: 0.4 });
  useCampusTexture(stone, "stone", 2, 2);
  useCampusTexture(pale, "plaster", 2, 2);
  useCampusTexture(blue, "glass", 2, 3);
  useCampusTexture(darkBlue, "glass", 2, 3);

  // Distinctive central glazed tower, set back from the lower wings.
  addBox(12.8, 25.5, 14.5, 0, 13.1, -0.2, pale);
  addBox(12.1, 20.8, 0.22, 0, 15.1, 7.18, blue);
  for (let row = 0; row < 8; row++) {
    addBox(12.15, 0.12, 0.12, 0, 5.2 + row * 2.55, 7.34, trim);
  }
  for (let col = 0; col < 5; col++) {
    addBox(0.12, 20.7, 0.12, -4.85 + col * 2.42, 15.1, 7.34, darkBlue);
  }
  // Broad four-storey wings with grey stone end panels and pale window bays.
  for (const side of [-1, 1]) {
    addBox(19.5, 15.8, 14.2, side * 15.9, 7.9, 0.1, pale);
    addBox(19.7, 3.0, 0.42, side * 15.9, 1.65, 7.25, stone);
    addBox(19.7, 1.05, 0.42, side * 15.9, 7.8, 7.25, stone);
    addBox(19.7, 0.38, 0.42, side * 15.9, 15.45, 7.25, trim);
    for (let floor = 0; floor < 4; floor++) {
      for (let col = 0; col < 5; col++) {
        const wx = side * (7.8 + col * 3.25);
        const wy = 3.0 + floor * 3.25;
        addBox(1.72, 1.45, 0.14, wx, wy, 7.36, glass);
        addBox(0.09, 1.55, 0.16, wx - 0.9, wy, 7.39, trim);
      }
    }
    // Dark stone end piers and visible side-wall window rhythm.
    addBox(1.2, 15.6, 14.35, side * 25.5, 7.8, 0, stone);
    for (let floor = 0; floor < 4; floor++) {
      for (let col = 0; col < 2; col++) {
        addBox(0.12, 1.35, 2.0, side * 25.5, 2.8 + floor * 3.2, -3.5 + col * 5.5, glass);
      }
    }
  }
  // Roofline and the large projecting entrance canopy.
  addBox(39.5, 0.7, 15.1, 0, 16.0, 0, trim);
  addBox(14.2, 0.65, 6.2, 0, 3.15, 10.4, pale);
  for (const px of [-6.2, -2.1, 2.1, 6.2]) {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 3.0, 8), pale);
    column.position.set(px, 1.65, 12.5);
    group.add(column);
  }
  // Triangular canopy pediment, modelled as real geometry rather than a photo.
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-7.1, 0);
  pedimentShape.lineTo(7.1, 0);
  pedimentShape.lineTo(0, 3.0);
  pedimentShape.closePath();
  const pediment = new THREE.Mesh(new THREE.ExtrudeGeometry(pedimentShape, { depth: 0.35, bevelEnabled: false }), pale);
  pediment.position.set(0, 3.5, 13.2);
  group.add(pediment);

  // Black pointed memorial arch and a simple low-poly standing statue.
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.22, 7, 32, Math.PI), black);
  arch.position.set(0, 4.0, 14.0);
  arch.rotation.z = Math.PI;
  group.add(arch);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 1.2), stone);
  plinth.position.set(0, 0.35, 14.0);
  group.add(plinth);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 1.45, 7), bronze);
  torso.position.set(0, 1.42, 14.0);
  group.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), bronze);
  head.position.set(0, 2.32, 14.0);
  group.add(head);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.0, 6), bronze);
    arm.position.set(side * 0.43, 1.55, 14.0);
    arm.rotation.z = side * -0.25;
    group.add(arm);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.95, 6), bronze);
    leg.position.set(side * 0.19, 0.55, 14.0);
    group.add(leg);
  }
  // Institute sign above the entrance and a dark triangular glass feature.
  addBox(8.8, 0.82, 0.28, 0, 20.8, 7.48, pale);
  addBox(7.2, 4.0, 0.18, 0, 19.1, 7.5, darkBlue);
  const sign = addBox(8.6, 0.78, 0.22, 0, 23.0, 7.55, pale);
  sign.name = "Ramaiah Institute of Technology";
  scene.add(group);
}


function createInstancedTrees(
  scene: THREE.Scene,
  trees: Array<{ x: number; z: number; scale: number }>,
  trunk: THREE.Material,
  leaves: THREE.Material,
) {
  // Batch the campus vegetation into three GPU instanced draws instead of
  // creating a separate mesh for every trunk, crown cluster and shrub.
  const trunkGeo = new THREE.CylinderGeometry(0.15, 0.25, 2.25, 7);
  const crownGeo = new THREE.IcosahedronGeometry(0.82, 1);
  const shrubGeo = new THREE.SphereGeometry(0.32, 7, 5);
  const trunks = new THREE.InstancedMesh(trunkGeo, trunk, trees.length);
  const crowns = new THREE.InstancedMesh(crownGeo, leaves, trees.length * 6);
  const shrubs = new THREE.InstancedMesh(shrubGeo, leaves, trees.length * 3);
  const dummy = new THREE.Object3D();
  let trunkIndex = 0;
  let crownIndex = 0;
  let shrubIndex = 0;
  const clusters = [
    [0, 2.55, 0, 1], [-0.52, 2.35, 0.12, 0.76],
    [0.5, 2.42, -0.08, 0.82], [-0.18, 3.08, -0.18, 0.72],
    [0.22, 2.9, 0.42, 0.7], [0.08, 2.18, -0.48, 0.68],
  ];
  trees.forEach(({ x, z, scale }) => {
    dummy.position.set(x, 1.12 * scale, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(trunkIndex++, dummy.matrix);

    clusters.forEach(([ox, oy, oz, size], i) => {
      dummy.position.set(x + ox * scale, oy * scale, z + oz * scale);
      dummy.rotation.set(i * 0.21, i * 0.73, i * 0.13);
      dummy.scale.setScalar(scale * size);
      dummy.updateMatrix();
      crowns.setMatrixAt(crownIndex++, dummy.matrix);
    });

    for (let i = 0; i < 3; i++) {
      const angle = i * Math.PI * 2 / 3;
      dummy.position.set(
        x + Math.cos(angle) * 0.72 * scale,
        0.28 * scale,
        z + Math.sin(angle) * 0.72 * scale,
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(scale, scale * 0.72, scale);
      dummy.updateMatrix();
      shrubs.setMatrixAt(shrubIndex++, dummy.matrix);
    }
  });
  trunks.castShadow = true;
  crowns.castShadow = true;
  shrubs.castShadow = false;
  trunks.receiveShadow = true;
  crowns.receiveShadow = true;
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  shrubs.instanceMatrix.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  shrubs.computeBoundingSphere();
  scene.add(trunks, crowns, shrubs);
}


function makeDESBlock(scene: THREE.Scene, x: number, z: number, wall: THREE.Material, trim: THREE.Material) {
  // Dedicated four-storey DES wing: long academic bar, pale plaster panels,
  // dark floor bands/end piers, repeated blue-grey windows and roof services.
  // Estimated geometry pending measured architectural elevations.
  const g=new THREE.Group(); g.position.set(x,0,z);
  const pale=new THREE.MeshStandardMaterial({color:0xd7d2c8,roughness:0.9});
  const stone=new THREE.MeshStandardMaterial({color:0x62696d,roughness:0.92});
  const blue=new THREE.MeshStandardMaterial({color:0x315f76,roughness:0.28,metalness:0.22});
  const dark=new THREE.MeshStandardMaterial({color:0x263d4a,roughness:0.3});
  useCampusTexture(pale,"plaster",2,8); useCampusTexture(stone,"stone",2,8); useCampusTexture(blue,"glass",1,6);
  const W=24,D=88,H=18.2,F=4;
  const add=(w:number,h:number,d:number,px:number,py:number,pz:number,m:THREE.Material)=>{
    const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); o.position.set(px,py,pz); o.castShadow=true; o.receiveShadow=true; g.add(o); return o;
  };
  add(W,H,D,0,H/2,0,pale); add(W+0.8,0.6,D+0.8,0,0.3,0,trim);
  for(let f=1;f<F;f++) add(W+0.5,0.34,D+0.5,0,f*H/F,0,stone);
  add(W+1,0.65,D+1,0,H+0.25,0,stone);
  for(const side of [-1,1]){
    add(0.9,H,D+0.25,side*(W/2-0.45),H/2,0,stone);
    for(let b=0;b<=10;b++) add(0.22,H-1,0.38,side*(W/2-0.16),H/2,-D/2+b*D/10,trim);
  }
  const geo=new THREE.BoxGeometry(0.14,1.55,1.95);
  const inst=new THREE.InstancedMesh(geo,blue,(F-1)*2*25); const dummy=new THREE.Object3D(); let n=0;
  for(let f=0;f<F-1;f++) for(const side of [-1,1]) for(let b=0;b<25;b++){
    dummy.position.set(side*(W/2+0.09),2.8+f*4.05,-D/2+2.1+b*3.5); dummy.updateMatrix(); inst.setMatrixAt(n++,dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate=true; g.add(inst);
  for(const end of [-1,1]) for(let f=0;f<F-1;f++) for(let b=0;b<5;b++)
    add(1.7,1.5,0.13,-8.2+b*4.1,2.8+f*4.05,end*(D/2+0.08),blue);
  // Recessed side entrance, canopy, columns and steps.
  add(8.5,2.9,0.16,-W/2-0.1,1.65,8.5,dark);
  add(10.2,0.42,4.8,-W/2-1.2,3.05,8.5,trim);
  for(const zz of [6.6,10.4]){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.22,3,8),pale);c.position.set(-W/2-1.2,1.5,zz);g.add(c);}
  for(let i=0;i<3;i++) add(10.8-i*0.6,0.2,0.75,-W/2-1.2,0.1+i*0.2,11.3+i*0.62,stone);
  add(5.4,2.6,0.16,W/2+0.1,1.5,-23,dark); add(7.2,0.38,3.2,W/2+1,2.9,-23,trim);
  add(7.5,1.5,10,-4,H+1.05,-27,trim);
  for(let i=0;i<5;i++) add(1.1,0.75,1.2,3+i*1.5,H+0.75,27,stone);
  add(6.8,0.7,0.18,-W/2-0.2,4.9,8.5,stone).name="DES Block";
  scene.add(g);
  // Covered pedestrian link physically joins the DES entrance to Apex-side circulation.
  const link=new THREE.Group();
  const deck=new THREE.Mesh(new THREE.BoxGeometry(7.5,0.35,5.2),pale); deck.position.set(0,2.9,0); link.add(deck);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(7.8,0.28,5.5),stone); roof.position.set(0,5,0); link.add(roof);
  for(const px of [-3.35,3.35]) for(const pz of [-2.25,2.25]){
    const c=new THREE.Mesh(new THREE.BoxGeometry(0.2,2,0.2),trim); c.position.set(px,3.9,pz); link.add(c);
  }
  const glazing=new THREE.Mesh(new THREE.BoxGeometry(7.2,1.45,0.08),blue); glazing.position.set(0,3.95,-2.52); link.add(glazing);
  link.position.set(39.2,0,12.5); scene.add(link);
}


function createApexQuadrangle(scene: THREE.Scene, x: number, z: number) {
  const paver = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  useCampusTexture(paver, "paver", 2, 2);
  const red = new THREE.MeshStandardMaterial({ color: 0x9b5148, roughness: 1 });
  const kerb = new THREE.MeshStandardMaterial({ color: 0x666c68, roughness: 1 });
  const planter = new THREE.MeshStandardMaterial({ color: 0x777d70, roughness: 1 });
  const soil = new THREE.MeshStandardMaterial({ color: 0x456c43, roughness: 1 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x594b3e, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x343e45, metalness: 0.45, roughness: 0.55 });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(84, 84), paver);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(x, -0.12, z);
  scene.add(ground);

  // Interlocking rectangular paver joints, kept subtle at flight-camera distance.
  const seam = new THREE.MeshStandardMaterial({ color: 0x777d78, roughness: 1 });
  for (let row = -21; row <= 21; row++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(84, 0.018, 0.045), seam);
    line.position.set(x, -0.075, z + row);
    scene.add(line);
  }
  for (let col = -21; col <= 21; col++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.018, 84), seam);
    line.position.set(x + col * 2, -0.075, z);
    scene.add(line);
  }

  // The red brick walkway runs from the Apex memorial into the quadrangle.
  const centralWalk = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 83), red);
  centralWalk.rotation.x = -Math.PI / 2;
  centralWalk.position.set(x, -0.045, z + 0.5);
  scene.add(centralWalk);
  const crossWalk = new THREE.Mesh(new THREE.PlaneGeometry(84, 2.6), red);
  crossWalk.rotation.x = -Math.PI / 2;
  crossWalk.position.set(x, -0.04, z + 8);
  scene.add(crossWalk);

  // Low boundary kerbs and landscaped edges; keep the central flight corridor clear.
  const perimeterTrees: Array<{ x: number; z: number; scale: number }> = [];
  for (const side of [-1, 1]) {
    const bx = x + side * 38;
    const border = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.42, 68), kerb);
    border.position.set(bx, 0.18, z + 1);
    scene.add(border);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, 66), soil);
    bed.position.set(bx, 0.48, z + 1);
    scene.add(bed);
    for (let j = 0; j < 4; j++) perimeterTrees.push({ x: bx, z: z - 24 + j * 16, scale: 0.7 });
  }
  createInstancedTrees(
    scene,
    perimeterTrees,
    new THREE.MeshStandardMaterial({ color: 0x6c4c32, roughness: 1 }),
    new THREE.MeshStandardMaterial({ color: 0x39764b, roughness: 1 }),
  );

  // Simple campus benches and slim bollard lights around the perimeter.
  for (let i = 0; i < 4; i++) {
    const bx = x - 30 + i * 20;
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 0.7), benchMat);
    seat.position.y = 0.72;
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.85, 0.15), benchMat);
    back.position.set(0, 1.14, 0.3);
    bench.add(seat, back);
    for (const lx of [-1.15, 1.15]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.5), metal);
      leg.position.set(lx, 0.35, 0);
      bench.add(leg);
    }
    bench.position.set(bx, 0, z + 31);
    scene.add(bench);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.8, 6), metal);
    pole.position.set(x - 34 + i * 22, 1.9, z - 32);
    scene.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.38), new THREE.MeshStandardMaterial({ color: 0xffe6a3, emissive: 0xffd27a, emissiveIntensity: 0.2 }));
    lamp.position.set(x - 34 + i * 22, 3.85, z - 32);
    scene.add(lamp);
  }
}


function makeQuadrantThreeReferenceBlock(scene: THREE.Scene, x: number, z: number) {
  // Photo-led reconstruction of the visible academic-block elevation:
  // pale wall panels, dark horizontal stone bands, repeated window bays,
  // and a projecting blue-glass upper volume supported by white columns.
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const wall = new THREE.MeshStandardMaterial({ color: 0xd8d7d0, roughness: 0.88 });
  const pale = new THREE.MeshStandardMaterial({ color: 0xe5e2d9, roughness: 0.9 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x656b6d, roughness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x276b8b, roughness: 0.2, metalness: 0.35 });
  const darkGlass = new THREE.MeshStandardMaterial({ color: 0x142f42, roughness: 0.22, metalness: 0.3 });
  const shadow = new THREE.MeshStandardMaterial({ color: 0x333b40, roughness: 0.92 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x8c5540, roughness: 0.95 });
  useCampusTexture(wall, "plaster", 2, 2);
  useCampusTexture(pale, "plaster", 2, 2);
  useCampusTexture(stone, "stone", 2, 2);
  useCampusTexture(glass, "glass", 2, 2);
  useCampusTexture(darkGlass, "glass", 2, 2);
  const add = (w: number, h: number, d: number, px: number, py: number, pz: number, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(px, py, pz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const width = 40;
  const depth = 27;
  const height = 17.2;
  add(width, height, depth, 0, height / 2, 0, wall);
  // Broad charcoal stone courses divide the pale façade into clear storeys.
  for (const y of [0.65, 4.35, 8.15, 11.95, 16.7]) {
    add(width + 0.45, 0.42, depth + 0.4, 0, y, 0, stone);
  }
  add(width + 0.9, 0.5, depth + 0.8, 0, 17.35, 0, pale);

  // Left-hand elevation: four rows of paired rectangular windows with pale piers.
  const leftStart = -18.2;
  for (let floor = 0; floor < 4; floor++) {
    const y = 2.45 + floor * 3.78;
    for (let bay = 0; bay < 5; bay++) {
      const px = leftStart + bay * 3.35;
      add(2.25, 1.72, 0.16, px, y, depth / 2 + 0.1, glass);
      add(0.1, 1.9, 0.18, px - 1.18, y, depth / 2 + 0.18, stone);
      add(0.1, 1.9, 0.18, px + 1.18, y, depth / 2 + 0.18, stone);
      add(2.3, 0.12, 0.2, px, y - 0.94, depth / 2 + 0.18, pale);
      add(2.3, 0.12, 0.2, px, y + 0.94, depth / 2 + 0.18, pale);
      add(0.09, 1.65, 0.22, px, y, depth / 2 + 0.2, pale);
    }
  }

  // Right side is the characteristic cantilevered glass volume.
  add(18.6, 4.15, 9.2, 10.3, 13.65, -1.2, glass);
  add(18.9, 0.24, 9.45, 10.3, 11.55, -1.2, pale);
  add(19.2, 0.34, 9.7, 10.3, 15.82, -1.2, pale);
  for (let i = 0; i <= 8; i++) {
    const px = 1.1 + i * 2.3;
    add(0.13, 4.0, 0.18, px, 13.65, 3.48, darkGlass);
  }
  add(18.6, 0.16, 0.2, 10.3, 13.65, 3.55, pale);
  add(18.6, 0.16, 0.2, 10.3, 15.55, 3.55, pale);

  // Open ground-level bay below the projecting volume, with structural columns.
  add(18.5, 0.35, 9.6, 10.3, 11.35, -1.2, pale);
  for (const px of [2.2, 8.3, 14.4, 18.5]) {
    add(0.62, 10.9, 0.72, px, 5.45, 2.65, pale);
  }
  add(18.7, 0.35, 9.8, 10.3, 0.55, -1.2, stone);
  // Dark recessed lobby and wide stair flight.
  add(10.5, 3.1, 0.22, 10.2, 2.15, depth / 2 + 0.14, darkGlass);
  for (let step = 0; step < 5; step++) {
    add(13.5 - step * 0.7, 0.2, 0.75, 9.7, 0.1 + step * 0.2, depth / 2 + 1.0 + step * 0.72, stone);
  }

  // Side elevation repeats the window rhythm rather than leaving blank boxes.
  for (const side of [-1, 1]) {
    for (let floor = 0; floor < 4; floor++) {
      for (let bay = 0; bay < 3; bay++) {
        const pz = -8.4 + bay * 8.2;
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 2.35), glass);
        win.position.set(side * (width / 2 + 0.09), 2.45 + floor * 3.78, pz);
        group.add(win);
      }
    }
    add(0.32, height, 0.38, side * (width / 2 - 0.18), height / 2, 0, pale);
  }

  // Rooftop parapet, service housings and ventilation units.
  add(width + 0.5, 0.5, depth + 0.5, 0, 17.55, 0, stone);
  add(9.0, 1.55, 7.0, -11.5, 18.55, -4.0, pale);
  for (let i = 0; i < 4; i++) add(1.1, 0.8, 1.2, 5 + i * 3.2, 18.2, -7.5, shadow);

  // Low red-tiled campus pavilion roofs and planted edge visible in the reference.
  for (const px of [-14, 15]) {
    const hut = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.2, 4.4), pale);
    base.position.y = 1.1;
    hut.add(base);
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-3.3, 0); roofShape.lineTo(0, 1.8); roofShape.lineTo(3.3, 0); roofShape.closePath();
    const roofMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 4.9, bevelEnabled: false }), roof);
    roofMesh.position.set(0, 2.2, -2.45);
    hut.add(roofMesh);
    hut.position.set(px, 0, -20);
    group.add(hut);
  }

  scene.add(group);
}

function createDrone(scene: THREE.Scene) {
  const drone = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x172235, roughness: 0.55, metalness: 0.35 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x38a5ff, roughness: 0.35, metalness: 0.3 });
  const propMat = new THREE.MeshStandardMaterial({ color: 0x9bb2c9, roughness: 0.4, metalness: 0.25 });
  const carbon = new THREE.MeshStandardMaterial({ color: 0x29384a, roughness: 0.48, metalness: 0.52 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xaebdca, roughness: 0.32, metalness: 0.72 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x081522, roughness: 0.12, metalness: 0.35 });
  const redLed = new THREE.MeshStandardMaterial({ color: 0xff354d, emissive: 0xff142c, emissiveIntensity: 1.3 });
  const greenLed = new THREE.MeshStandardMaterial({ color: 0x3cffad, emissive: 0x0acb75, emissiveIntensity: 1.1 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.34, 1.02), dark);
  body.castShadow = true;
  drone.add(body);
  // Raised centre deck, battery pack, cooling slots and protective top plate.
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.72), carbon);
  deck.position.y = 0.23; drone.add(deck);
  const battery = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.78), silver);
  battery.position.set(0, 0.43, 0.12); drone.add(battery);
  for (let i = 0; i < 4; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.34), dark);
    vent.position.set(-0.22 + i * 0.145, 0.58, 0.12); drone.add(vent);
  }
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
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 1.22, 8), carbon);
    arm.position.set(x * 0.48, 0.02, z * 0.48);
    arm.rotation.z = Math.atan2(x, z);
    drone.add(arm);
    // Motor mount, bell housing and rotor shaft.
    const motorMount = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.16, 10), dark);
    motorMount.position.set(x, 0.13, z); drone.add(motorMount);
    const rotor = new THREE.Group();
    rotor.position.set(x, 0.28, z);
    const motorBell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 12), silver);
    rotor.add(motorBell);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 8), accent);
    rotor.add(hub);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.045, 0.13), propMat);
    const blade2 = blade1.clone();
    blade2.rotation.y = Math.PI / 2;
    rotor.add(blade1, blade2);
    drone.add(rotor);
    rotors.push(rotor);
  });
  // Four shock-isolated landing struts and skids.
  for (const side of [-1, 1]) {
    const frontLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.48, 7), silver);
    frontLeg.position.set(side * 0.52, -0.34, -0.46);
    frontLeg.rotation.z = side * -0.18; drone.add(frontLeg);
    const rearLeg = frontLeg.clone();
    rearLeg.position.z = 0.46; drone.add(rearLeg);
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.28, 7), carbon);
    skid.rotation.z = Math.PI / 2;
    skid.position.set(side * 0.57, -0.58, 0);
    drone.add(skid);
  }
  // Front-mounted 3-axis camera pod and lens.
  const gimbalStem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.26, 8), silver);
  gimbalStem.position.set(0, -0.28, -0.48); drone.add(gimbalStem);
  const cameraPod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.34), carbon);
  cameraPod.position.set(0, -0.43, -0.56); drone.add(cameraPod);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 12), lensMat);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, -0.43, -0.76); drone.add(lens);
  const lensGlass = new THREE.Mesh(new THREE.CircleGeometry(0.075, 12), accent);
  lensGlass.position.set(0, -0.43, -0.815); drone.add(lensGlass);
  // GNSS antenna and front/rear navigation lights.
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.32, 6), silver);
  antenna.position.set(0.42, 0.38, 0.18); drone.add(antenna);
  const ledFront = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), greenLed);
  ledFront.position.set(0, 0.12, -0.63); drone.add(ledFront);
  for (const side of [-1, 1]) {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), redLed);
    led.position.set(side * 1.05, 0.1, 0.85); drone.add(led);
  }
  drone.position.set(-20, 8, 49);
  drone.scale.setScalar(0.35);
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
  const [renderDebug, setRenderDebug] = useState("");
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
    let debugAt = 0;
    let timer = 0;

    // Surface browser-side failures in the game HUD so rendering problems can
    // be diagnosed on devices where the developer console is unavailable.
    const reportRuntimeError = (event: ErrorEvent) => {
      const detail = event.message || event.error?.message || "Unknown browser error";
      setMessage("3D runtime error: " + detail.slice(0, 150));
    };
    const reportUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const detail = reason instanceof Error ? reason.message : String(reason);
      setMessage("3D async error: " + detail.slice(0, 150));
    };
    window.addEventListener("error", reportRuntimeError);
    window.addEventListener("unhandledrejection", reportUnhandledRejection);

    const scene = new THREE.Scene();
    // Atmospheric scattering dome: a compact Rayleigh/Mie approximation gives
    // the horizon a natural daylight glow while the HDRI remains available
    // for PBR reflections. It is camera-centred and rendered behind campus.
    scene.background = new THREE.Color(0xb6cbd8);
    scene.fog = new THREE.Fog(0xb6cbd8, 135, 255);
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(480, 40, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
        uniforms: {
          sunDirection: { value: new THREE.Vector3(-0.42, 0.72, 0.34).normalize() },
          skyTop: { value: new THREE.Color(0x397eb5) },
          horizon: { value: new THREE.Color(0xe2d9c4) },
          sunColor: { value: new THREE.Color(0xffe3b5) },
        },
        vertexShader: `
          varying vec3 vWorldDirection;
          void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldDirection = normalize(worldPosition.xyz - cameraPosition);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vWorldDirection;
          uniform vec3 sunDirection;
          uniform vec3 skyTop;
          uniform vec3 horizon;
          uniform vec3 sunColor;
          void main() {
            vec3 ray = normalize(vWorldDirection);
            float elevation = clamp(ray.y * 0.5 + 0.5, 0.0, 1.0);
            float horizonBand = exp(-abs(ray.y) * 7.0);
            float mu = max(dot(ray, normalize(sunDirection)), 0.0);
            float rayleighPhase = 0.75 * (1.0 + mu * mu);
            float miePhase = pow(max(1.0 - 0.92 * mu, 0.02), -1.35) * 0.012;
            vec3 sky = mix(horizon, skyTop, smoothstep(0.02, 0.82, elevation));
            sky += vec3(0.16, 0.24, 0.34) * rayleighPhase * (0.18 + horizonBand * 0.24);
            sky += sunColor * miePhase * (0.35 + horizonBand);
            float sunDisk = smoothstep(0.9992, 0.99985, mu);
            sky += sunColor * sunDisk * 1.8;
            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      }),
    );
    atmosphere.renderOrder = -1000;
    scene.add(atmosphere);

    const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 280);
    camera.position.set(-4, 15, 66);

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Use the outdoor HDRI for both visible sky and physically based
    // reflections. A procedural environment remains as an instant fallback.
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const roomEnvironment = new RoomEnvironment();
    const fallbackEnvironment = pmrem.fromScene(roomEnvironment, 0.04);
    scene.environment = fallbackEnvironment.texture;
    scene.environmentIntensity = 0.9;
    roomEnvironment.dispose();

    let hdriEnvironment: THREE.WebGLRenderTarget | null = null;
    let hdriBackground: THREE.DataTexture | null = null;
    const hdriLoader = new RGBELoader();
    hdriLoader.setDataType(THREE.HalfFloatType);
    hdriLoader.load(
      "https://threejs.org/examples/textures/equirectangular/royal_esplanade_1k.hdr",
      (hdrTexture) => {
        if (disposed) {
          hdrTexture.dispose();
          return;
        }
        hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
        hdriEnvironment = pmrem.fromEquirectangular(hdrTexture);
        // Keep the original equirectangular texture alive for the visible sky;
        // PMREM is the optimized version used for material reflections.
        hdriBackground = hdrTexture;
        scene.background = hdrTexture;
        scene.backgroundIntensity = 0.82;
        scene.environment = hdriEnvironment.texture;
        scene.environmentIntensity = 1.18;
        fallbackEnvironment.dispose();
      },
      undefined,
      (error) => {
        console.warn("Outdoor HDRI could not be loaded; using procedural environment lighting.", error);
      },
    );
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);

    // Mobile-conscious post stack: restrained temporal afterimage blur,
    // cinematic colour correction, then the final tone/output transform.
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    // Speed streaks are a HUD-like optical cue, not temporal screen blur:
    // they appear only at the viewport edges and scale with actual flight speed.
    const speedStreakPass = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        speed: { value: 0 },
        time: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float speed;
        uniform float time;
        varying vec2 vUv;
        void main() {
          vec4 base = texture2D(tDiffuse, vUv);
          vec2 p = (vUv - 0.5) * vec2(1.0, 0.88);
          float radius = length(p);
          float angle = atan(p.y, p.x);
          float edge = smoothstep(0.34, 0.78, radius);
          float angular = abs(sin(angle * 43.0 + sin(angle * 11.0) * 1.8));
          float streaks = smoothstep(0.94, 0.995, angular);
          float radialFade = smoothstep(0.42, 0.9, radius);
          float pulse = 0.88 + 0.12 * sin(time * 8.0 + angle * 5.0);
          float amount = streaks * edge * radialFade * speed * 0.105 * pulse;
          vec3 streakColour = mix(vec3(0.62, 0.82, 0.96), vec3(0.94, 0.97, 1.0), radialFade);
          gl_FragColor = vec4(mix(base.rgb, streakColour, amount), base.a);
        }
      `,
    });
    composer.addPass(speedStreakPass);
    const colourGradePass = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, contrast: { value: 1.055 }, saturation: { value: 1.075 }, warmth: { value: 0.018 }, vignette: { value: 0.16 } },
      vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float contrast;
        uniform float saturation;
        uniform float warmth;
        uniform float vignette;
        varying vec2 vUv;
        void main() {
          vec4 source = texture2D(tDiffuse, vUv);
          vec3 colour = (source.rgb - 0.5) * contrast + 0.5;
          float luminance = dot(colour, vec3(0.2126, 0.7152, 0.0722));
          colour = mix(vec3(luminance), colour, saturation);
          colour.r += warmth * (0.55 + luminance * 0.45);
          colour.b -= warmth * (0.35 + luminance * 0.25);
          vec2 centred = (vUv - 0.5) * vec2(1.0, 0.88);
          float edge = smoothstep(0.92, 0.22, dot(centred, centred) * 1.55);
          colour *= 1.0 - vignette * (1.0 - edge);
          gl_FragColor = vec4(max(colour, 0.0), source.a);
        }
      `,
    });
    composer.addPass(colourGradePass);
    composer.addPass(new OutputPass());

    scene.add(new THREE.HemisphereLight(0xe4f4ff, 0x59694c, 1.35));
    // A stronger, warm directional key light makes the campus geometry and
    // soft cast shadows read clearly against the HDRI's ambient illumination.
    const sun = new THREE.DirectionalLight(0xffedcf, 2.8);
    sun.position.set(-45, 80, 35);
    sun.castShadow = true;
    // Higher-resolution shadow atlas and a tighter fit reduce stair-stepping
    // on roofs, tree canopies and the quadrangle at mobile viewing distances.
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.camera.left = -96;
    sun.shadow.camera.right = 96;
    sun.shadow.camera.top = 96;
    sun.shadow.camera.bottom = -96;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 190;
    // PCFSoftShadowMap plus a modest radius gives soft penumbrae without
    // washing out contact shadows on the phone-sized render target.
    sun.shadow.radius = 2.2;
    sun.shadow.bias = -0.00012;
    sun.shadow.normalBias = 0.022;
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun);

    // Camera-facing, soft-edged light cards create broad atmospheric shafts.
    // Unlike hollow cones, each card shades its full surface with a radial
    // Gaussian falloff and feathered ends, so the beam reads as diffuse light.
    const shaftGroup = new THREE.Group();
    const shaftMaterial = new THREE.ShaderMaterial({
      uniforms: {
        shaftColor: { value: new THREE.Color(0xffe7bd) },
        shaftOpacity: { value: 0.22 },
        time: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying float vDepth;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 shaftColor;
        uniform float shaftOpacity;
        uniform float time;
        varying vec2 vUv;
        varying float vDepth;
        void main() {
          float x = (vUv.x - 0.5) * 2.0;
          float sideFalloff = exp(-x * x * 3.2);
          float edgeFade = smoothstep(0.0, 0.18, vUv.y)
                         * (1.0 - smoothstep(0.78, 1.0, vUv.y));
          float softVariation = 0.92 + 0.08 * sin(vUv.y * 17.0 + time * 0.12);
          float distanceFade = 1.0 - smoothstep(95.0, 190.0, vDepth);
          float alpha = sideFalloff * edgeFade * softVariation
                      * distanceFade * shaftOpacity;
          if (alpha < 0.003) discard;
          gl_FragColor = vec4(shaftColor, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const shaftSpecs = [
      { x: -26, y: 31, z: 8, width: 24, height: 105 },
      { x: 4, y: 34, z: -18, width: 19, height: 112 },
      { x: 31, y: 29, z: 22, width: 27, height: 98 },
      { x: -48, y: 26, z: -35, width: 17, height: 88 },
    ];
    const shaftMeshes: THREE.Mesh[] = [];
    shaftSpecs.forEach((spec) => {
      const shaft = new THREE.Mesh(
        new THREE.PlaneGeometry(spec.width, spec.height),
        shaftMaterial,
      );
      shaft.position.set(spec.x, spec.y, spec.z);
      shaft.renderOrder = 2;
      shaftGroup.add(shaft);
      shaftMeshes.push(shaft);
    });
    scene.add(shaftGroup);

    const groundMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    useCampusTexture(groundMat, "grass", 7, 7);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.35;
    scene.add(ground);

    const roadMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    const pathMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    useCampusTexture(roadMat, "asphalt", 2, 18);
    useCampusTexture(pathMat, "paver", 1, 18);
    const road1 = new THREE.Mesh(new THREE.PlaneGeometry(18, 170), roadMat);
    road1.rotation.x = -Math.PI / 2; road1.position.set(0, -0.2, 0); scene.add(road1);
    const road2 = new THREE.Mesh(new THREE.PlaneGeometry(170, 13), roadMat);
    road2.rotation.x = -Math.PI / 2; road2.position.set(0, -0.18, 20); scene.add(road2);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(8, 150), pathMat);
    path.rotation.x = -Math.PI / 2; path.position.set(-28, -0.12, 0); scene.add(path);

    const wall = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
    const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.42 });
    useCampusTexture(wall, "plaster", 2, 2);
    useCampusTexture(trim, "stone", 2, 2);
    useCampusTexture(glass, "glass", 2, 2);
    const lightWall = new THREE.MeshStandardMaterial({ color: 0xc4cbd0, roughness: 0.9 });
    const trunk = new THREE.MeshStandardMaterial({ color: 0x6c4c32, roughness: 1 });
    const leaves = new THREE.MeshStandardMaterial({ color: 0x39764b, roughness: 1 });

    // Campus is laid out in metres around an 84 m square central quadrangle.
    // Apex sits at the upper-right corner of that square, not in its centre.
    makeApexStyleBlock(scene, 12, 4, wall, trim, glass);
    createApexQuadrangle(scene, -20, 49);

    // Distinct block footprints, heights and façade treatments. Dimensions are
    // estimated from published built-up areas and photo references.
    makeDetailedCampusBlock(scene, -62, 4, 42, 27, 22, wall, trim, glass, "Engineering Sciences Block (ESB)", "glass");
    // Dedicated DES Block model and covered connection to Apex.
    makeDESBlock(scene, 55, 40, lightWall, trim);
    makeDetailedCampusBlock(scene, 82, 112, 42, 29, 20, wall, trim, glass, "Lecture Hall Complex (LHC)", "terracotta");
    makeDetailedCampusBlock(scene, -64, 73, 29, 23, 16, lightWall, trim, glass, "Architecture Block", "terracotta");
    makeDetailedCampusBlock(scene, 12, 101, 34, 25, 17, wall, trim, glass, "Research & Development Block", "glass");
    makeQuadrantThreeReferenceBlock(scene, -67, -43);
    makeDetailedCampusBlock(scene, 48, -43, 23, 19, 9, wall, trim, glass, "Heritage Block", "heritage");
    makeDetailedCampusBlock(scene, -5, -91, 44, 30, 12, lightWall, trim, glass, "Sports & Fitness Block", "industrial");
    makeDetailedCampusBlock(scene, 82, -76, 18, 16, 10, wall, trim, glass, "Bhaskara Block", "heritage");
    createScalePerson(scene, 43, 23);

    const collisionBoxes: BuildingBox[] = [
      { x: 12, z: 4, w: 54, d: 31, h: 28 },
      { x: -62, z: 4, w: 44, d: 29, h: 23 },
      { x: 55, z: 40, w: 26, d: 90, h: 19 },
      { x: 39.2, z: 12.5, w: 8.5, d: 6.2, h: 5.5 },
      { x: 82, z: 112, w: 44, d: 31, h: 21 },
      { x: -64, z: 73, w: 31, d: 25, h: 17 },
      { x: 12, z: 101, w: 36, d: 27, h: 18 },
      { x: -67, z: -43, w: 42, d: 30, h: 19 },
      { x: 48, z: -43, w: 25, d: 21, h: 10 },
      { x: -5, z: -91, w: 46, d: 32, h: 13 },
      { x: 82, z: -76, w: 20, d: 18, h: 11 },
    ];

    // Campus circulation: asphalt service roads, kerbs, parking bays and crossings.
    const asphalt = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    useCampusTexture(asphalt, "asphalt", 2, 18);
    const roadLine = new THREE.MeshStandardMaterial({ color: 0xe7e3d5, roughness: 1 });
    const yellowLine = new THREE.MeshStandardMaterial({ color: 0xd7b84c, roughness: 1 });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(13, 190), asphalt);
    road.rotation.x = -Math.PI / 2; road.position.set(101, -0.08, 12); scene.add(road);
    const roadEdgeA = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 190), roadLine);
    roadEdgeA.position.set(94.5, -0.035, 12); scene.add(roadEdgeA);
    const roadEdgeB = roadEdgeA.clone(); roadEdgeB.position.x = 107.5; scene.add(roadEdgeB);
    for (let zMark = -76; zMark <= 100; zMark += 12) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 5.5), yellowLine);
      dash.position.set(101, -0.03, zMark); scene.add(dash);
    }
    // Parking lot with individual bay stripes and a pedestrian zebra crossing.
    const parking = new THREE.Mesh(new THREE.PlaneGeometry(28, 20), asphalt);
    parking.rotation.x = -Math.PI / 2; parking.position.set(-92, -0.075, 8); scene.add(parking);
    for (let i = 0; i <= 8; i++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 17), roadLine);
      stripe.position.set(-105 + i * 3.25, -0.035, 8); scene.add(stripe);
    }
    for (let i = 0; i < 7; i++) {
      const zebra = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.035, 0.55), roadLine);
      zebra.position.set(82 + i * 3.1, -0.025, 3); scene.add(zebra);
    }
    // Outdoor multi-use court with boundary lines and centre markings.
    const courtSurface = new THREE.MeshStandardMaterial({ color: 0x526d73, roughness: 0.95 });
    const courtLine = new THREE.MeshStandardMaterial({ color: 0xe9e8d8, roughness: 1 });
    const court = new THREE.Mesh(new THREE.PlaneGeometry(25, 14), courtSurface);
    court.rotation.x = -Math.PI / 2; court.position.set(-49, -0.06, -89); scene.add(court);
    for (const [cx, cz, w, d] of [[-49, -96, 25, 0.12], [-49, -82, 25, 0.12], [-61.5, -89, 0.12, 14], [-36.5, -89, 0.12, 14], [-49, -89, 0.12, 14]] as const) {
      const marking = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, d), courtLine);
      marking.position.set(cx, -0.015, cz); scene.add(marking);
    }
    // Pedestrian paths connect the main blocks without cutting through the square.
    const footpathMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    useCampusTexture(footpathMat, "paver", 1, 8);
    for (const [px, pz, w, d] of [[-62, 25, 4, 34], [38.5, 38, 3, 88], [70, 40, 4, 94], [-64, 49, 4, 28], [12, 66, 4, 24], [-5, -65, 4, 42], [55, -8, 30, 3.5], [55, 89, 30, 3.5], [39.2, 12.5, 7.5, 5.2]] as const) {
      const walk = new THREE.Mesh(new THREE.PlaneGeometry(w, d), footpathMat);
      walk.rotation.x = -Math.PI / 2; walk.position.set(px, -0.045, pz); scene.add(walk);
    }

    const treePositions: Array<{ x: number; z: number; scale: number }> = [];
    for (let i = 0; i < 30; i += 1) {
      const x = Math.sin(i * 2.13) * 76;
      const z = Math.cos(i * 1.71) * 76;
      if (Math.abs(x) < 31 && Math.abs(z) < 45) continue;
      treePositions.push({ x, z, scale: 0.75 + (i % 4) * 0.13 });
    }
    createInstancedTrees(scene, treePositions, trunk, leaves);

    // Load real photographic albedo, normal and roughness maps for campus
    // plaster, stone, asphalt and paving. Procedural maps remain instant fallbacks.
    loadPhotographicCampusMaps(scene, renderer);

    // Run once after campus construction so all existing and future façade
    // materials share the same physically based lighting response.
    applyPbrSurfacePass(scene);

    // High-altitude atmospheric haze: use Three.js scene fog rather than
    // billboard particles, so distant buildings and terrain dissolve smoothly
    // into the air instead of showing individual dots around the aircraft.
    const altitudeFog = scene.fog as THREE.Fog;
    const fogColor = new THREE.Color(0xc5d4dc);
    altitudeFog.color.copy(fogColor);

    // Low-lying, world-anchored volumetric-style fog banks with slow internal
    // density movement. They remain fixed in the campus as the drone flies.
    const volumetricFog = createVolumetricFogBanks(scene);

    const drone = createDrone(scene);
    const checkpointMeshes = COURSE.map((item, index) => createCheckpoint(scene, item.position, index === 0 ? 0x36c7ff : 0xffc45c));
    checkpointMeshes.forEach((mesh, index) => { if (index !== 0) mesh.visible = false; });

    const state = {
      position: new THREE.Vector3(-20, 8, 49),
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
      composer.setSize(width, height);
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
      try {
      const dt = Math.min((now - previous) / 1000, 0.035);
      previous = now;

      const keyboard = keys.current;
      const rs = rightStick.current;
      const throttleInput = altitudeThrottle.current + (Number(keyboard.has(" ")) - Number(keyboard.has("shift")));
      const pitchInput = -rs.y + (Number(keyboard.has("w")) - Number(keyboard.has("s")));
      const rollInput = rs.x + (Number(keyboard.has("d")) - Number(keyboard.has("a")));

      if (resetRequested.current) {
        state.position.set(-20, 8, 49);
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

      // Keep the translucent light cards facing the active camera so their
      // broad soft gradients remain visible from chase and overview views.
      shaftMaterial.uniforms.time.value = now * 0.001;
      shaftMeshes.forEach((shaft) => shaft.quaternion.copy(camera.quaternion));
      volumetricFog.update(now * 0.001);
      atmosphere.position.copy(camera.position);
      speedStreakPass.uniforms["speed"].value = THREE.MathUtils.clamp(state.velocity.length() / 22, 0, 1);
      speedStreakPass.uniforms["time"].value = now * 0.001;

      // Blend in real distance fog as the drone climbs. The fog is part of
      // the scene, not attached to the drone, and softly veils distant campus
      // geometry while leaving nearby objects readable.
      const highAltitude = THREE.MathUtils.smoothstep(state.position.y, 18, 40);
      altitudeFog.near = THREE.MathUtils.lerp(135, 52, highAltitude);
      altitudeFog.far = THREE.MathUtils.lerp(255, 150, highAltitude);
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
        const horizontal = Math.cos(orbitPitch) * 6.2;
        cameraPosition.set(state.position.x - Math.sin(orbitYaw) * horizontal, state.position.y + 2.6 + Math.sin(orbitPitch) * 6.2, state.position.z + Math.cos(orbitYaw) * horizontal);
        camera.position.lerp(cameraPosition, 1 - Math.exp(-8.5 * dt));
        cameraTarget.copy(state.position).add(new THREE.Vector3(0, 0.35, 0));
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
      composer.render();
      if (now - debugAt > 1000) {
        debugAt = now;
        const gl = renderer.getContext();
        const glError = gl.getError();
        const canvas = renderer.domElement;
        setRenderDebug(
          `Canvas ${canvas.width}×${canvas.height} · draws ${renderer.info.render.calls} · tris ${renderer.info.render.triangles} · GL ${glError === gl.NO_ERROR ? "OK" : "0x" + glError.toString(16)}`,
        );
      }
      } catch (error) {
        // Keep the React app alive and surface the exact animation-frame
        // exception instead of letting one bad frame take down Drone Run.
        runningRef.current = false;
        setRunning(false);
        const detail = error instanceof Error
          ? (error.stack || error.message)
          : String(error);
        setMessage("3D frame halted: " + detail.slice(0, 170));
        setRenderDebug(detail.slice(0, 420));
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    resize();
    setReady(true);
    frame = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("error", reportRuntimeError);
      window.removeEventListener("unhandledrejection", reportUnhandledRejection);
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
      shaftMeshes.forEach((shaft) => shaft.geometry.dispose());
      shaftMaterial.dispose();
      volumetricFog.dispose();
      atmosphere.geometry.dispose();
      (atmosphere.material as THREE.Material).dispose();
      composer.dispose();
      hdriEnvironment?.dispose();
      hdriBackground?.dispose();
      fallbackEnvironment.dispose();
      pmrem.dispose();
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
    // Clear every held input before the animation loop applies the reset.
    // This prevents stale keyboard thrust or an in-progress camera drag from
    // carrying over into the next run (especially after focus changes).
    runningRef.current = false;
    keys.current.clear();
    cameraDrag.current = null;
    altitudeThrottle.current = 0;
    rightStick.current = { x: 0, y: 0 };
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
          {renderDebug && <div className="pointer-events-none absolute left-3 top-[118px] rounded bg-slate-950/55 px-2 py-1 text-[9px] font-mono text-white/70">{renderDebug}</div>}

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
          <p className="mt-2 text-xs leading-5 text-apple-subtle-light dark:text-apple-subtle-dark">The chase camera now sits close behind the aircraft with smoother tracking. The drone has a carbon-frame quad layout, motor bells, landing skids, gimbal camera, battery pack, antenna and navigation LEDs. The campus uses metre-based estimated footprints and heights, with a 0.7 m-class drone model and a 1.72 m human scale reference. Apex is placed at the upper-right edge of the square quadrangle and its entrance is rotated diagonally toward the quadrangle centre. ESB, DES, LHC, Architecture, R&D, The bottom-left quadrant academic block now has a photo-led façade reconstruction with repeated window bays, dark horizontal stone bands, a projecting blue-glass upper volume, open structural columns, recessed lobby, broad stairs and roof details. Heritage, Sports & Fitness and Bhaskara retain distinct 3D façades. Dimensions are informed by published block areas and online photographs, not surveyed architectural drawings.</p>
          <a className="mt-2 inline-block text-xs font-semibold text-apple-blue hover:underline" href="https://msrit.edu/assets/admissions/brochure-2026.pdf" target="_blank" rel="noreferrer">Official MSRIT campus brochure</a>
        </div>
      </div>
    </section>
  );
}