// Matériaux et formes de base partagés par les machines et les accessoires 3D.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const std = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

export const MAT = {
  frame: std('#2B2F38', 0.42, 0.55),
  frameLight: std('#C9CED7', 0.38, 0.6),
  shroud: std('#ECEEF2', 0.5, 0.05),
  pad: std('#1B1D23', 0.86),
  chrome: std('#DADEE5', 0.18, 0.95),
  plate: std('#24272E', 0.55, 0.3),
  grip: std('#121418', 0.9),
  rubber: std('#2E3139', 0.92),
  cable: std('#15161A', 0.6, 0.2),
  red: std('#FF375F', 0.45, 0.1),
  green: std('#2FCB6B', 0.45, 0.1),
  blue: std('#2F7BFF', 0.45, 0.15),
  wood: std('#C99E70', 0.75),
  screen: std('#0E1116', 0.25, 0.4),
  band: std('#2FCB6B', 0.6),
  foam: std('#2F7BFF', 0.8),
  wall: new THREE.MeshStandardMaterial({ color: '#DDE1E8', roughness: 0.95, transparent: true, opacity: 0.55 })
};

const UP = new THREE.Vector3(0, 1, 0);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

function shadowed(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Tube entre deux points (montants, barres, câbles).
export function tube(a, b, r = 1.4, mat = MAT.frame, seg = 12) {
  const A = Array.isArray(a) ? V(...a) : a;
  const B = Array.isArray(b) ? V(...b) : b;
  const d = B.clone().sub(A);
  const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.max(d.length(), 0.01), seg), mat));
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}

// Met à jour un tube existant entre deux points (pour les câbles qui bougent).
export function retube(m, a, b) {
  const d = b.clone().sub(a);
  const len = Math.max(d.length(), 0.01);
  m.scale.set(1, len / m.geometry.parameters.height, 1);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
}

// Boîte arrondie (coussins, carters). size = [x, y, z], pos = centre.
export function box(size, pos, mat = MAT.frame, radius = 0.6, rot = null) {
  const r = Math.min(radius, Math.min(...size) / 2 - 0.01);
  const geo = r > 0.05 ? new RoundedBoxGeometry(size[0], size[1], size[2], 3, r) : new THREE.BoxGeometry(...size);
  const m = shadowed(new THREE.Mesh(geo, mat));
  m.position.set(...pos);
  if (rot) m.rotation.set(...rot.map((x) => (x * Math.PI) / 180));
  return m;
}

// Cylindre selon un axe ('x', 'y' ou 'z').
export function cyl(r, h, pos, axis = 'y', mat = MAT.frame, seg = 24, r2 = r) {
  const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat));
  m.position.set(...pos);
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  return m;
}

export function ball(r, pos, mat = MAT.plate) {
  const m = shadowed(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat));
  m.position.set(...pos);
  return m;
}

export function group(...children) {
  const g = new THREE.Group();
  children.flat().filter(Boolean).forEach((c) => g.add(c));
  return g;
}

// ----- Pièces de machines ------------------------------------------------------------------

// Pile de charges avec rails, plaques et goupille. Pied au sol en (x, z), hauteur h.
export function weightStack(x, z, h = 70, w = 16) {
  const g = new THREE.Group();
  const plates = 12;
  const pH = 2.1;
  for (let i = 0; i < plates; i++) {
    g.add(box([w, pH - 0.25, 7], [x, 4 + i * pH + pH / 2, z], i === 8 ? MAT.red : MAT.plate, 0.3));
  }
  g.add(box([w + 1, 1.4, 7.5], [x, 4 + plates * pH + 3, z], MAT.chrome, 0.3));
  g.add(tube([x - w / 2 + 2.5, 2, z], [x - w / 2 + 2.5, h, z], 0.6, MAT.chrome));
  g.add(tube([x + w / 2 - 2.5, 2, z], [x + w / 2 - 2.5, h, z], 0.6, MAT.chrome));
  g.add(cyl(0.5, 10, [x, 4 + 8.5 * pH, z + 4], 'z', MAT.blue));
  // Carter autour de la pile.
  g.add(box([w + 6, h, 1.4], [x, h / 2, z - 5], MAT.shroud, 0.6));
  g.add(box([1.6, h, 11], [x - w / 2 - 3, h / 2, z], MAT.frame, 0.5));
  g.add(box([1.6, h, 11], [x + w / 2 + 3, h / 2, z], MAT.frame, 0.5));
  g.add(box([w + 8, 2.4, 12], [x, h, z], MAT.frame, 0.6));
  g.add(box([w + 8, 2, 14], [x, 1, z], MAT.frame, 0.5));
  return g;
}

export function pulley(pos, r = 2.6, axis = 'z') {
  return group(cyl(r, 1.6, pos, axis, MAT.chrome), cyl(r * 0.45, 2.4, pos, axis, MAT.frame));
}

// Coussin rembourré.
export function pad(size, pos, rot = null) {
  return box(size, pos, MAT.pad, Math.min(1.8, Math.min(...size) / 2.2), rot);
}

// Poignée : barre chromée avec grip.
export function handle(a, b, r = 0.9) {
  const A = Array.isArray(a) ? V(...a) : a;
  const B = Array.isArray(b) ? V(...b) : b;
  return group(tube(A, B, r * 0.7, MAT.chrome), tube(A.clone().lerp(B, 0.15), A.clone().lerp(B, 0.85), r, MAT.grip));
}

// Disque de musculation (épaisseur selon l'axe x par défaut).
export function plateDisc(r, pos, axis = 'z', thick = 2.2, mat = MAT.plate) {
  return group(cyl(r, thick, pos, axis, mat, 32), cyl(r * 0.28, thick + 0.3, pos, axis, MAT.chrome, 20));
}

// Barre olympique selon l'axe z, centrée en pos.
export function barbell(pos, len = 52, r = 9, plates = 2) {
  const [x, y, z] = pos;
  const g = group(cyl(0.7, len, [x, y, z], 'z', MAT.chrome));
  for (const s of [-1, 1]) {
    g.add(cyl(1.2, 9, [x, y, z + s * (len / 2 - 4.5)], 'z', MAT.chrome));
    for (let i = 0; i < plates; i++) g.add(plateDisc(r - i * 2.2, [x, y, z + s * (len / 2 - 8 + i * 2.4)], 'z', 2.2, i === 0 ? MAT.plate : MAT.blue));
  }
  return g;
}

export function dumbbell(pos, axis = 'z', r = 2.8) {
  const [x, y, z] = pos;
  const off = (d) => (axis === 'z' ? [x, y, z + d] : axis === 'x' ? [x + d, y, z] : [x, y + d, z]);
  return group(
    cyl(0.75, 7, off(0), axis, MAT.chrome),
    cyl(r, 2.6, off(-4.6), axis, MAT.plate, 6),
    cyl(r, 2.6, off(4.6), axis, MAT.plate, 6)
  );
}

export function kettlebell(pos, r = 4.2) {
  const [x, y, z] = pos;
  const torus = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.6, 10, 24, Math.PI), MAT.plate);
  torus.position.set(x, y + r * 0.8, z);
  torus.rotation.y = Math.PI / 2;
  torus.castShadow = true;
  return group(ball(r, [x, y, z], MAT.plate), torus, cyl(r * 0.6, 1, [x, y - r * 0.85, z], 'y', MAT.plate));
}

// Montant vertical avec trous de réglage (look de rack).
export function upright(x, z, h, w = 3.2) {
  const g = group(box([w, h, w], [x, h / 2, z], MAT.frame, 0.3));
  for (let y = 18; y < h - 6; y += 5) g.add(cyl(0.45, w + 0.1, [x, y, z], 'x', MAT.chrome, 8));
  return g;
}

// Pied de machine (patins au sol).
export function foot(x1, x2, z, w = 4) {
  return box([Math.abs(x2 - x1), 2, w], [(x1 + x2) / 2, 1, z], MAT.frame, 0.4);
}

// Écran de console (cardio).
export function consoleScreen(pos, w = 16, h = 10, tiltDeg = -30) {
  const g = group(box([2, h, w], [0, 0, 0], MAT.frame, 0.8), box([0.3, h - 2.4, w - 2.4], [1.1, 0, 0], MAT.screen, 0.2));
  const accent = box([0.35, 0.8, w - 4], [1.2, -h / 2 + 2, 0], MAT.blue, 0.2);
  g.add(accent);
  g.position.set(...pos);
  g.rotation.z = (tiltDeg * Math.PI) / 180;
  return g;
}
