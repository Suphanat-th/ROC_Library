/** The Seal (see GLOSSARY: Awakening quest) drawn with three.js: a rune circle round a sealed orb, with the four
    Stones orbiting it. A Stone the player has earned shines in its own colour, the one being worked on pulses, the
    others are dull; with every part done the seal breaks open. Loaded only after the page is shown. */
import * as THREE from "three";
import { PARTS } from "@/data/awakening";

/** The four Stones' colours, from their parts. */
export const STONE_COLORS = PARTS.slice(0, 4).map((p) => Number.parseInt(p.color.slice(1), 16));

export interface SealScene {
  /** how many parts are done (0-5) */
  setReached(reached: number): void;
  /** the Stone under a point of the canvas (in CSS pixels), or -1 */
  pick(x: number, y: number): number;
  /** where the pointer is, -1 to 1 on each side, for the tilt */
  point(x: number, y: number): void;
  /** the Stone the pointer is on, drawn larger */
  hover(index: number): void;
  resize(width: number, height: number): void;
  /** draws one frame; `moving` is false under prefers-reduced-motion, which shows a still scene */
  frame(time: number, moving: boolean): void;
  dispose(): void;
}

/** A soft round light, used for every glow. */
function glowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const ease = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

export function createSealScene(canvas: HTMLCanvasElement): SealScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
  camera.position.set(0, 2.1, 5.2);
  camera.lookAt(0, 0, 0);

  const world = new THREE.Group();
  scene.add(world);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const core = new THREE.PointLight(0xffe2a0, 6, 8, 1.6);
  scene.add(core);

  const glow = glowTexture();
  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;

  // The rune circle: two rings and the marks between them, lying flat round the orb
  const circle = new THREE.Group();
  circle.rotation.x = -Math.PI / 2;
  world.add(circle);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xf5c542, opacity: 0.55, ...additive });
  for (const r of [1.62, 1.95]) circle.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 128), ringMaterial));
  const marks: number[] = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const long = i % 3 === 0;
    const r1 = 1.66;
    const r2 = long ? 1.91 : 1.78;
    marks.push(Math.cos(a) * r1, Math.sin(a) * r1, 0, Math.cos(a) * r2, Math.sin(a) * r2, 0);
    // a small cross-stroke, so the marks read as runes rather than ticks
    if (long) {
      const b = a + 0.05;
      marks.push(Math.cos(a) * 1.84, Math.sin(a) * 1.84, 0, Math.cos(b) * 1.84, Math.sin(b) * 1.84, 0);
    }
  }
  const markGeometry = new THREE.BufferGeometry();
  markGeometry.setAttribute("position", new THREE.Float32BufferAttribute(marks, 3));
  const markMaterial = new THREE.LineBasicMaterial({ color: 0xf5c542, opacity: 0.6, ...additive });
  circle.add(new THREE.LineSegments(markGeometry, markMaterial));
  // the inner star of the seal: two squares turned against each other
  const star: number[] = [];
  for (const turn of [0, Math.PI / 4]) {
    for (let i = 0; i < 4; i++) {
      const a = turn + (i / 4) * Math.PI * 2;
      const b = turn + ((i + 1) / 4) * Math.PI * 2;
      star.push(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0, Math.cos(b) * 1.5, Math.sin(b) * 1.5, 0);
    }
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(star, 3));
  const starMaterial = new THREE.LineBasicMaterial({ color: 0xf5c542, opacity: 0.35, ...additive });
  const starLines = new THREE.LineSegments(starGeometry, starMaterial);
  circle.add(starLines);

  // The sealed orb: a dark heart in a cage of light
  const heartMaterial = new THREE.MeshStandardMaterial({
    color: 0x1a1030,
    emissive: 0x6b3fd1,
    emissiveIntensity: 0.4,
    roughness: 0.35,
    metalness: 0.2,
  });
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 2), heartMaterial);
  world.add(heart);
  const cageMaterial = new THREE.MeshBasicMaterial({ color: 0xf5c542, wireframe: true, opacity: 0.7, ...additive });
  const cage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 1), cageMaterial);
  world.add(cage);
  const heartGlowMaterial = new THREE.SpriteMaterial({ map: glow, color: 0x9b6bff, opacity: 0.6, ...additive });
  const heartGlow = new THREE.Sprite(heartGlowMaterial);
  heartGlow.scale.setScalar(2.2);
  world.add(heartGlow);

  // The four Stones
  const stones = STONE_COLORS.map((color) => {
    const material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0,
      roughness: 0.25,
      metalness: 0.1,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), material);
    mesh.scale.set(1, 1.45, 1);
    const glowMaterial = new THREE.SpriteMaterial({ map: glow, color, opacity: 0, ...additive });
    const halo = new THREE.Sprite(glowMaterial);
    halo.scale.setScalar(1.1);
    const group = new THREE.Group();
    group.add(mesh, halo);
    world.add(group);
    return { group, mesh, material, halo, glowMaterial, lit: 0, target: 0, flashAt: -1 };
  });

  // Dust drifting round the seal
  const dustCount = 260;
  const dust = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = 1 + Math.random() * 2.6;
    const a = Math.random() * Math.PI * 2;
    dust.set([Math.cos(a) * r, (Math.random() - 0.5) * 2.4, Math.sin(a) * r], i * 3);
  }
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const dustMaterial = new THREE.PointsMaterial({ map: glow, color: 0xffe7a8, size: 0.07, opacity: 0.7, ...additive });
  const dustPoints = new THREE.Points(dustGeometry, dustMaterial);
  world.add(dustPoints);

  let reached = 0;
  let openedAt = -1;
  let open = 0;
  let hovered = -1;
  let tilt = { x: 0, y: 0 };
  let tiltNow = { x: 0, y: 0 };
  let last = 0;
  let width = 1;
  let height = 1;
  const raycaster = new THREE.Raycaster();

  const place = (time: number) => {
    stones.forEach((s, i) => {
      const a = (i / 4) * Math.PI * 2 + time * 0.00018;
      s.group.position.set(Math.cos(a) * 1.25, 0.25 + Math.sin(time * 0.0012 + i * 1.7) * 0.08, Math.sin(a) * 1.25);
      s.mesh.rotation.y = time * 0.0009 + i;
    });
  };

  return {
    setReached(next) {
      const now = performance.now();
      stones.forEach((s, i) => {
        s.target = i < next ? 1 : 0;
        // a Stone just earned flashes once
        if (i < next && i >= reached) s.flashAt = now;
      });
      if (next >= 5 && reached < 5) openedAt = now;
      if (next < 5) openedAt = -1;
      reached = next;
    },
    pick(x, y) {
      raycaster.setFromCamera(new THREE.Vector2((x / width) * 2 - 1, -(y / height) * 2 + 1), camera);
      const hit = raycaster.intersectObjects(stones.map((s) => s.mesh))[0];
      return hit ? stones.findIndex((s) => s.mesh === hit.object) : -1;
    },
    point(x, y) {
      tilt = { x, y };
    },
    hover(index) {
      hovered = index;
    },
    resize(w, h) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // keep the whole circle in sight on a narrow box
      camera.position.z = width / height < 1.1 ? 6.4 : 5.2;
      camera.updateProjectionMatrix();
    },
    frame(time, moving) {
      const dt = last ? Math.min(time - last, 100) : 16;
      last = time;
      const t = moving ? time : 0;
      const k = moving ? 1 - Math.exp(-dt / 220) : 1;

      tiltNow = { x: tiltNow.x + (tilt.x - tiltNow.x) * k, y: tiltNow.y + (tilt.y - tiltNow.y) * k };
      world.rotation.set(0.12 + tiltNow.y * 0.18, tiltNow.x * 0.35, 0);
      circle.rotation.z = t * 0.00008;
      starLines.rotation.z = -t * 0.00016;
      dustPoints.rotation.y = t * 0.00004;
      cage.rotation.set(t * 0.0003, t * 0.0005, 0);
      heart.rotation.y = -t * 0.0004;
      place(t);

      stones.forEach((s, i) => {
        s.lit += (s.target - s.lit) * k;
        const current = i === reached && reached < 4;
        const pulse = current && moving ? 0.5 + 0.5 * Math.sin(time * 0.004) : current ? 0.6 : 0;
        const flash = s.flashAt >= 0 ? 1 - ease((time - s.flashAt) / 900) : 0;
        if (flash <= 0) s.flashAt = -1;
        const big = (hovered === i ? 1.3 : 1) * (1 + flash * 0.8);
        s.mesh.scale.set(big, 1.45 * big, big);
        s.material.color.setHex(s.lit > 0.5 || current ? STONE_COLORS[i] : 0x55506a);
        s.material.emissiveIntensity = s.lit * 0.9 + pulse * 0.35 + flash * 2;
        s.glowMaterial.opacity = s.lit * 0.42 + pulse * 0.3 + flash;
        s.halo.scale.setScalar(0.85 + flash * 2.2 + pulse * 0.25);
      });

      // the seal: tighter and darker the fewer Stones there are, broken open with all of them
      const power = stones.reduce((n, s) => n + s.lit, 0) / 4;
      open = openedAt >= 0 ? (moving ? ease((time - openedAt) / 1600) : 1) : open * (1 - k);
      cage.scale.setScalar(1 + open * 1.8);
      cageMaterial.opacity = 0.7 * (1 - open);
      heartMaterial.emissive.setHex(open > 0.05 ? 0xfff1c2 : 0x6b3fd1);
      heartMaterial.emissiveIntensity = 0.4 + power * 0.8 + open * 0.9;
      heartGlowMaterial.color.setHex(open > 0.05 ? 0xffe7a8 : 0x9b6bff);
      heartGlowMaterial.opacity = 0.4 + power * 0.25 - open * 0.15;
      heartGlow.scale.setScalar(2.2 + open * 1.1 + (moving ? Math.sin(time * 0.002) * 0.08 : 0));
      ringMaterial.opacity = 0.35 + power * 0.45;
      markMaterial.opacity = 0.35 + power * 0.5;
      starMaterial.opacity = 0.25 + power * 0.35 + open * 0.3;
      core.intensity = 3 + power * 4 + open * 2;

      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const m = mesh.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => x.dispose());
      });
      glow.dispose();
      renderer.dispose();
    },
  };
}
