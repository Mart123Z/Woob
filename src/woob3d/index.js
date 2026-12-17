// Visionneuse 3D de WOOB : machines et bonhomme animé des exercices.
// Chargé à la demande par l'app (assets/woob3d.js) :
//   mount(element, 'exercise' | 'equipment', objet, onReady) → fonction pour démonter
//   thumbnail('equipment', objet) → image (data URL) pour les listes
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Figure, solvePose, constrain, blendPose } from './figure.js';
import { getMotion } from './poses.js';
import { buildProps } from './props.js';
import { buildMachine } from './machines.js';

const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'fr');
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const TEXT = {
  fr: { rotate: 'Fais tourner avec le doigt', primary: 'Muscles principaux', secondary: 'Secondaires', pause: 'Mettre en pause', play: 'Lancer l’animation', noGl: 'La 3D n’est pas disponible sur cet appareil.' },
  en: { rotate: 'Drag to rotate', primary: 'Main muscles', secondary: 'Secondary', pause: 'Pause', play: 'Play animation', noGl: '3D is not available on this device.' }
};

// ----- Scène commune ----------------------------------------------------------------------

function makeRenderer(canvas, { preserve = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: preserve });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  return renderer;
}

let envTexture = null;
function environment(renderer) {
  if (!envTexture) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }
  return envTexture;
}

function groundTexture(dark) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  const base = dark ? '40,44,54' : '214,219,228';
  grad.addColorStop(0, `rgba(${base},0.95)`);
  grad.addColorStop(0.65, `rgba(${base},0.55)`);
  grad.addColorStop(1, `rgba(${base},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function baseScene(renderer, bounds, floorY) {
  const scene = new THREE.Scene();
  scene.environment = environment(renderer);
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xaab2c0, 1.25));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  const size = bounds.getSize(new THREE.Vector3());
  const r = Math.max(size.x, size.y, size.z) * 0.9 + 20;
  const c = bounds.getCenter(new THREE.Vector3());
  sun.position.set(c.x + r * 0.5, c.y + r * 1.6, c.z + r * 0.9);
  sun.target.position.copy(c);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -r;
  sun.shadow.camera.right = r;
  sun.shadow.camera.top = r;
  sun.shadow.camera.bottom = -r;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = r * 5;
  sun.shadow.bias = -0.0005;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.6);
  fill.position.set(c.x - r, c.y + r * 0.4, c.z - r);
  scene.add(fill);

  const groundR = Math.max(size.x, size.z) * 0.85 + 24;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(groundR, 64), new THREE.MeshBasicMaterial({ map: groundTexture(isDark()), transparent: true, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(c.x, floorY - 0.05, c.z);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(groundR, 64), new THREE.ShadowMaterial({ opacity: isDark() ? 0.45 : 0.22 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(c.x, floorY, c.z);
  shadow.receiveShadow = true;
  scene.add(disc, shadow);
  return scene;
}

function frameCamera(camera, bounds, dir, margin = 1.08) {
  const sphere = bounds.getBoundingSphere(new THREE.Sphere());
  const fov = (camera.fov * Math.PI) / 180;
  const fit = Math.min(fov, 2 * Math.atan(Math.tan(fov / 2) * camera.aspect));
  const dist = (sphere.radius * margin) / Math.sin(fit / 2);
  camera.position.copy(sphere.center).addScaledVector(dir.clone().normalize(), dist);
  camera.near = dist / 50;
  camera.far = dist * 6;
  camera.updateProjectionMatrix();
  camera.lookAt(sphere.center);
  return { target: sphere.center, dist };
}

// ----- Exercice : bonhomme animé ------------------------------------------------------------

// Angle de vue de départ : de trois quarts face, sauf quand ça cache le geste.
const VIEWS = {
  quad_stretch: [-0.2, 0.35, 1.4], // le pied tenu dans le dos se voit de côté
  legs_up_wall: [-0.9, 0.5, 1.1] // le mur derrière les jambes, pas devant
};
function viewDir(kind, item) {
  if (kind !== 'exercise') return new THREE.Vector3(1.15, 0.62, 1.35);
  return new THREE.Vector3(...(VIEWS[item.pose] ?? [0.75, 0.42, 1.25]));
}

function exerciseModel(exercise) {
  let motion = getMotion(exercise.pose);
  // Adducteurs : même machine que les abducteurs, mouvement inverse (on serre les cuisses).
  if ((exercise.equipment ?? []).includes('hip-adduction-machine')) motion = { ...motion, A: motion.B, B: motion.A };
  const JB0 = solvePose(motion.B);
  const anchors = { H: JB0.H, H2: JB0.H2, F: JB0.F, F2: JB0.F2, S: JB0.S, K: JB0.K, P: JB0.P };
  const frame = (u) => {
    const p = blendPose(motion.A, motion.B, u, motion.follow);
    const free = solvePose(p);
    const J = solvePose(p);
    const out = constrain(J, anchors, motion.root, motion.ik, free);
    // Étirement des quadriceps : la main tient vraiment le pied replié.
    if (exercise.pose === 'quad_stretch') {
      const k = out.F.y > out.F2.y ? '' : '2';
      constrain(out, { ['H' + k]: out['F' + k].clone().add(new THREE.Vector3(-1.5, 0.5, 0)) }, null, ['H' + k], null);
    }
    return out;
  };
  // Sol : sous le point le plus bas du mouvement.
  const R = { T: 1.9, F: 2.6, H: 2.3, K: 3.9, P: 5, S: 6, head: 6, E: 2.9 };
  let floorY = Infinity;
  for (let i = 0; i <= 12; i++) {
    const J = frame(i / 12);
    for (const [k, r] of Object.entries(R)) {
      for (const key of [k, k + '2']) if (J[key]) floorY = Math.min(floorY, J[key].y - r);
    }
  }
  for (const p of motion.props) {
    if (p.k === 'box' || p.k === 'pad' || p.k === 'bench') floorY = Math.min(floorY, -(p.y + (p.h ?? 4)));
    if (p.k === 'roller') floorY = Math.min(floorY, -p.y - 4.5);
    if (p.k === 'wheel') floorY = Math.min(floorY, -p.y - p.r);
  }
  const figure = new Figure({ primary: exercise.primary ?? [], secondary: exercise.secondary ?? [] });
  const props = buildProps({ props: motion.props, motion: { ...motion }, exercise, floorY, framesJ: { A: frame(0), B: frame(1) } });
  const group = new THREE.Group();
  group.add(figure.group, props.statics);

  const apply = (u) => {
    const J = frame(u);
    figure.update(J);
    props.update(J);
  };
  // Encadrement : toutes les positions du mouvement.
  const bounds = new THREE.Box3();
  for (let i = 0; i <= 6; i++) {
    apply(i / 6);
    group.updateMatrixWorld(true);
    bounds.expandByObject(group);
  }
  apply(1);
  return { group, bounds, floorY, motion, apply, dispose: () => figure.dispose() };
}

function phaseToU(phase, motion) {
  if (motion.cycle) return 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
  const s = phase % 1;
  const ease = (x) => x * x * (3 - 2 * x);
  if (s < 0.12) return 0;
  if (s < 0.5) return ease((s - 0.12) / 0.38);
  if (s < 0.62) return 1;
  return 1 - ease((s - 0.62) / 0.38);
}

// ----- Machine ---------------------------------------------------------------------------------

function equipmentModel(eq) {
  const group = buildMachine(eq.id, eq.type);
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(group);
  return { group, bounds, floorY: 0 };
}

// ----- Montage dans la page ---------------------------------------------------------------------

function overlay(el, kind, model, t, controlsApi) {
  const box = document.createElement('div');
  box.className = 'w3d__ui';
  const hint = document.createElement('span');
  hint.className = 'w3d__hint';
  hint.textContent = '⟲ ' + t.rotate;
  box.appendChild(hint);
  if (kind === 'exercise') {
    if (!model.motion.hold) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'w3d__play';
      const sync = () => {
        btn.textContent = controlsApi.playing() ? '❚❚' : '▶';
        btn.setAttribute('aria-label', controlsApi.playing() ? t.pause : t.play);
      };
      btn.addEventListener('click', () => {
        controlsApi.toggle();
        sync();
      });
      sync();
      box.appendChild(btn);
    }
  }
  el.appendChild(box);
  return box;
}

export function mount(el, kind, item, onReady) {
  if (!el || !item) return () => {};
  const t = TEXT[lang()];
  const canvas = document.createElement('canvas');
  canvas.className = 'w3d__canvas';
  el.appendChild(canvas);
  let renderer;
  try {
    renderer = makeRenderer(canvas);
  } catch {
    canvas.remove();
    return () => {};
  }
  const model = kind === 'exercise' ? exerciseModel(item) : equipmentModel(item);
  const scene = baseScene(renderer, model.bounds, model.floorY);
  scene.add(model.group);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
  const dir = viewDir(kind, item);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.autoRotate = !reducedMotion();
  controls.autoRotateSpeed = kind === 'exercise' ? 0.6 : 1.1;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.addEventListener('start', () => (controls.autoRotate = false));

  let width = 0;
  let height = 0;
  const resize = () => {
    const w = el.clientWidth || 300;
    const h = el.clientHeight || w;
    if (w === width && h === height) return;
    width = w;
    height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const { target, dist } = frameCamera(camera, model.bounds, dir);
    controls.target.copy(target);
    controls.minDistance = dist * 0.45;
    controls.maxDistance = dist * 1.8;
    controls.update();
  };

  let playing = kind === 'exercise' && !reducedMotion();
  let phase = 0;
  let last = performance.now();
  let visible = true;
  let raf = 0;
  const loop = (now) => {
    raf = 0;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (kind === 'exercise' && playing) {
      phase += dt / model.motion.speed;
      model.apply(phaseToU(phase, model.motion));
    }
    controls.update();
    renderer.render(scene, camera);
    if (visible && !document.hidden) raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (!raf && visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };
  const ro = new ResizeObserver(() => {
    resize();
    start();
  });
  ro.observe(el);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    start();
  });
  io.observe(el);
  const onVis = () => start();
  document.addEventListener('visibilitychange', onVis);
  resize();
  if (kind === 'exercise' && !playing) model.apply(1);
  start();
  const ui = overlay(el, kind, model, t, { playing: () => playing, toggle: () => ((playing = !playing), start()) });
  onReady?.();

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    controls.dispose();
    scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry?.dispose();
        if (o.material?.map) o.material.map.dispose();
      }
    });
    model.dispose?.();
    renderer.dispose();
    canvas.remove();
    ui.remove();
  };
}

// ----- Vignettes (une seule zone de dessin partagée) -----------------------------------------------

let thumbRenderer = null;
const thumbCache = new Map();
let queue = Promise.resolve();

// Image fixe d'une machine ou d'un exercice (u : position dans le mouvement, 1 = pose de référence).
export function renderStill(kind, item, { size = 192, u = 1 } = {}) {
  if (!thumbRenderer) {
    const canvas = document.createElement('canvas');
    thumbRenderer = makeRenderer(canvas, { preserve: true });
    thumbRenderer.setPixelRatio(1);
  }
  thumbRenderer.setSize(size, size, false);
  const model = kind === 'exercise' ? exerciseModel(item) : equipmentModel(item);
  if (kind === 'exercise') model.apply(u);
  const scene = baseScene(thumbRenderer, model.bounds, model.floorY);
  scene.add(model.group);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
  const dir = viewDir(kind, item);
  frameCamera(camera, model.bounds, dir, 1.0);
  thumbRenderer.render(scene, camera);
  const url = thumbRenderer.domElement.toDataURL('image/png');
  scene.traverse((o) => o.isMesh && o.geometry?.dispose());
  model.dispose?.();
  return url;
}

export function thumbnail(kind, item) {
  const key = `${kind}:${item.id}:${isDark() ? 'd' : 'l'}`;
  if (thumbCache.has(key)) return thumbCache.get(key);
  const job = (queue = queue.then(
    () =>
      new Promise((resolve) => {
        (window.requestIdleCallback ?? ((fn) => setTimeout(fn, 16)))(() => {
          try {
            resolve(renderStill(kind, item));
          } catch {
            resolve(null);
          }
        });
      })
  ));
  thumbCache.set(key, job);
  return job;
}
