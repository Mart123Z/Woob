// Bonhomme 3D : calcul des articulations à partir d'une pose (voir poses.js) et maillage.
import * as THREE from 'three';

export const SEG = { torso: 27, neck: 4, head: 6.2, upper: 14, fore: 13, thigh: 18, shin: 18, foot: 8 };
const SHOULDER_HALF = 8.5;
const HIP_HALF = 4.6;
const RAD = Math.PI / 180;

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const pair = (x, i) => (Array.isArray(x) ? x[i] : x ?? 0);

// Direction d'un membre : angle de profil (0 = bas, 90 = avant), puis écartements.
function limbDir(angle, side, abd = 0, hab = 0) {
  const th = angle * RAD;
  let x = Math.sin(th);
  let y = -Math.cos(th);
  let z = 0;
  if (abd) {
    // Écarte le membre du corps (rotation autour de l'axe avant-arrière), vers l'extérieur.
    const f = abd * RAD;
    z = Math.abs(y) * Math.sin(f) * side;
    y = y * Math.cos(f);
  }
  if (hab) {
    // Ouverture horizontale (rotation autour de la verticale), vers l'extérieur.
    const b = hab * RAD;
    z += Math.abs(x) * Math.sin(b) * side;
    x = x * Math.cos(b);
  }
  return v(x, y, z).normalize();
}

function rotateY(p, center, deg) {
  if (!deg) return p;
  const a = deg * RAD;
  const dx = p.x - center.x;
  const dz = p.z - center.z;
  return v(center.x + dx * Math.cos(a) + dz * Math.sin(a), p.y, center.z - dx * Math.sin(a) + dz * Math.cos(a));
}

// Calcule les articulations (coordonnées monde, unités du schéma 2D, y vers le haut).
export function solvePose(p) {
  const hip = v(p.hip?.[0] ?? 0, -(p.hip?.[1] ?? 0), 0);
  const t = p.t * RAD;
  const up = v(Math.sin(t), Math.cos(t), 0); // direction du buste
  const S = hip.clone().addScaledVector(up, SEG.torso);
  S.y += p.sh ?? 0;
  const neck = S.clone().addScaledVector(up, SEG.neck);
  const head = S.clone().addScaledVector(up, SEG.neck + SEG.head);

  const J = { P: hip, S, neck, head };
  const twist = p.twist ?? 0;
  const arms = [
    ['', 1, p.a],
    ['2', -1, p.a2 ?? p.a]
  ];
  arms.forEach(([k, side, ang], i) => {
    const sh = S.clone().add(v(0, 0, SHOULDER_HALF * side));
    const du = limbDir(ang[0], side, pair(p.au, i), pair(p.hab, i));
    const df = limbDir(ang[1], side, pair(p.af ?? p.au, i), pair(p.hab, i));
    const E = sh.clone().addScaledVector(du, SEG.upper);
    const H = E.clone().addScaledVector(df, SEG.fore);
    J['Sh' + k] = rotateY(sh, hip, twist);
    J['E' + k] = rotateY(E, hip, twist);
    J['H' + k] = rotateY(H, hip, twist);
  });
  J.S = rotateY(S, hip, twist);
  J.neck = rotateY(neck, hip, twist);
  J.head = rotateY(head, hip, twist);

  const legs = [
    ['', 1, p.l],
    ['2', -1, p.l2 ?? p.l]
  ];
  legs.forEach(([k, side, ang], i) => {
    const hp = hip.clone().add(v(0, 0, HIP_HALF * side));
    const dt = limbDir(ang[0], side, pair(p.lu, i), pair(p.lhab, i));
    const ds = limbDir(ang[1], side, pair(p.lu, i) * 0.6, pair(p.lhab, i));
    const K = hp.clone().addScaledVector(dt, SEG.thigh);
    const F = K.clone().addScaledVector(ds, SEG.shin);
    J['Hp' + k] = hp;
    J['K' + k] = K;
    J['F' + k] = F;
    // Pied : perpendiculaire au tibia vers l'avant, plus la pointe de pied (fa).
    const sa = (ang[1] + 90 - (p.fa ?? 0)) * RAD;
    J['T' + k] = F.clone().add(v(Math.sin(sa) * SEG.foot, -Math.cos(sa) * SEG.foot, 0));
  });
  return J;
}

// Deux segments qui rejoignent une cible (genou ou coude), dans le plan défini par « pole ».
function twoBone(root, target, l1, l2, pole) {
  const d = target.clone().sub(root);
  let dist = d.length();
  const maxD = l1 + l2 - 0.01;
  dist = Math.min(Math.max(dist, Math.abs(l1 - l2) + 0.01), maxD);
  const dir = d.normalize();
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
  const q = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (q.lengthSq() < 1e-6) q.set(0, 1, 0);
  q.normalize();
  const mid = root.clone().addScaledVector(dir, a).addScaledVector(q, h);
  const end = root.clone().addScaledVector(dir, dist);
  return [mid, end];
}

// Applique l'ancrage (point fixe) et les contraintes des membres (mains ou pieds posés).
export function constrain(J, anchors, root, ik, refJ) {
  if (root && anchors[root]) {
    const delta = anchors[root].clone().sub(J[root]);
    for (const key of Object.keys(J)) J[key] = J[key].clone().add(delta);
  }
  for (const eff of ik) {
    const target = anchors[eff];
    if (!target) continue;
    const isArm = eff.startsWith('H');
    const k = eff.slice(1);
    const rootKey = (isArm ? 'Sh' : 'Hp') + k;
    const midKey = (isArm ? 'E' : 'K') + k;
    const side = k === '2' ? -1 : 1;
    // Coude vers l'arrière et l'extérieur ; genou vers l'avant.
    const pole = isArm ? v(-0.7, -0.4, 0.6 * side) : v(1, 0.2, 0.15 * side);
    if (refJ) {
      // Garde le sens de pliage de la position de référence.
      const ref = refJ[midKey].clone().sub(refJ[rootKey].clone().lerp(refJ[eff], 0.5));
      if (ref.lengthSq() > 1) pole.copy(ref.normalize());
    }
    const [mid, end] = twoBone(J[rootKey], target, isArm ? SEG.upper : SEG.thigh, isArm ? SEG.fore : SEG.shin, pole);
    const shift = end.clone().sub(J[eff]);
    J[midKey] = mid;
    J[eff] = end;
    if (!isArm) J['T' + k] = J['T' + k].clone().add(shift);
  }
  return J;
}

const lerp = (a, b, t) => a + (b - a) * t;
function lerpParam(a, b, t) {
  if (Array.isArray(a) || Array.isArray(b)) {
    const aa = Array.isArray(a) ? a : [a ?? 0, a ?? 0];
    const bb = Array.isArray(b) ? b : [b ?? 0, b ?? 0];
    return aa.map((x, i) => lerp(x ?? 0, bb[i] ?? 0, t));
  }
  return lerp(a ?? 0, b ?? 0, t);
}

export function blendPose(A, B, t, follow) {
  const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
  const out = {};
  for (const k of keys) out[k] = lerpParam(A[k], B[k], t);
  if (follow === 'arms') {
    // Les bras gardent leur angle par rapport au buste (barre sur le dos, bras croisés…).
    const dt = out.t - B.t;
    out.a = B.a.map((x) => x + dt);
    out.a2 = (B.a2 ?? B.a).map((x) => x + dt);
  }
  return out;
}

// ----- Maillage -------------------------------------------------------------------------

const UP = new THREE.Vector3(0, 1, 0);

export const MUSCLE_COLORS = { primary: '#1C8C47', secondary: '#8CC4A4' }; // mêmes verts que la carte des muscles de l'app
const BODY_COLOR = '#D5DAE3';

// Segment du corps → muscles qui le colorent.
const SEGMENT_MUSCLES = {
  chest: ['chest', 'front_delts'],
  abdomen: ['abs', 'obliques', 'lower_back'],
  back: ['lats', 'upper_back', 'traps', 'lower_back'],
  pelvis: ['glutes', 'glute_med', 'abductors', 'adductors'],
  shoulder: ['front_delts', 'side_delts', 'rear_delts', 'traps'],
  neck: ['traps'],
  upper: ['biceps', 'triceps'],
  fore: ['forearms'],
  thigh: ['quads', 'hamstrings', 'adductors', 'abductors', 'glutes'],
  shin: ['calves']
};

function segmentColor(seg, primary, secondary) {
  const ms = SEGMENT_MUSCLES[seg] ?? [];
  if (ms.some((m) => primary.includes(m))) return MUSCLE_COLORS.primary;
  if (ms.some((m) => secondary.includes(m))) return MUSCLE_COLORS.secondary;
  return BODY_COLOR;
}

export class Figure {
  constructor({ primary = [], secondary = [] } = {}) {
    this.group = new THREE.Group();
    this.materials = new Map();
    this.parts = [];
    const mat = (color) => {
      if (!this.materials.has(color)) {
        this.materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.02 }));
      }
      return this.materials.get(color);
    };
    const col = (seg) => mat(segmentColor(seg, primary, secondary));

    const capsule = (r, seg, scale) => {
      const geo = new THREE.CapsuleGeometry(r, 1, 6, 14);
      const m = new THREE.Mesh(geo, col(seg));
      m.castShadow = true;
      m.userData.r = r;
      if (scale) m.userData.scale = scale;
      this.group.add(m);
      return m;
    };
    const sphere = (r, seg, sc = [1, 1, 1]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), col(seg));
      m.scale.set(...sc);
      m.castShadow = true;
      this.group.add(m);
      return m;
    };

    // Buste : poitrine/dos (haut) et ventre (bas), plus large que profond.
    this.chest = capsule(6.6, primary.some((x) => ['lats', 'upper_back', 'traps'].includes(x)) && !primary.includes('chest') ? 'back' : 'chest', [0.78, 1, 1.32]);
    this.abdomen = capsule(5.8, 'abdomen', [0.74, 1, 1.18]);
    this.pelvis = sphere(6.4, 'pelvis', [0.8, 0.72, 1.22]);
    this.neckM = capsule(2.4, 'neck');
    this.headM = sphere(5.6, 'head', [0.92, 1.08, 0.88]);
    this.limbs = [];
    for (const k of ['', '2']) {
      this.limbs.push(
        { a: 'Sh' + k, b: 'E' + k, m: capsule(2.9, 'upper') },
        { a: 'E' + k, b: 'H' + k, m: capsule(2.3, 'fore') },
        { a: 'Hp' + k, b: 'K' + k, m: capsule(3.9, 'thigh') },
        { a: 'K' + k, b: 'F' + k, m: capsule(3.0, 'shin') },
        { a: 'F' + k, b: 'T' + k, m: capsule(1.9, 'foot') }
      );
      this['shoulder' + k] = sphere(3.6, 'shoulder');
      this['hand' + k] = sphere(2.3, 'hand', [1, 1.15, 0.8]);
    }
  }

  update(J) {
    // Les capsules sont étirées sur toute leur longueur : on recalcule une géométrie à la bonne taille.
    const place = (mesh, a, b, scale) => {
      const len = a.distanceTo(b);
      if (Math.abs((mesh.userData.len ?? -1) - len) > 0.05) {
        mesh.geometry.dispose();
        mesh.geometry = new THREE.CapsuleGeometry(mesh.userData.r, Math.max(len, 0.01), 6, 14);
        mesh.userData.len = len;
      }
      mesh.position.copy(a).add(b).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
      const s = scale ?? mesh.userData.scale ?? [1, 1, 1];
      mesh.scale.set(s[0], 1, s[2]);
    };
    const mid = J.P.clone().lerp(J.S, 0.42);
    const top = J.S.clone().lerp(J.P, 0.12);
    place(this.chest, mid.clone().lerp(top, 0.35), top);
    place(this.abdomen, J.P.clone().lerp(J.S, 0.08), mid);
    place(this.neckM, J.S, J.neck);
    this.headM.position.copy(J.head);
    this.pelvis.position.copy(J.P);
    // Le buste suit la ligne des épaules (rotation du tronc) : repère local orienté.
    const basis = (yFrom, yTo, across) => {
      const yAxis = yTo.clone().sub(yFrom).normalize();
      const zAxis = across.clone().addScaledVector(yAxis, -across.dot(yAxis)).normalize();
      const xAxis = yAxis.clone().cross(zAxis).normalize();
      return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
    };
    const shoulders = J.Sh.clone().sub(J.Sh2).normalize();
    const hips = J.Hp.clone().sub(J.Hp2).normalize();
    this.chest.quaternion.copy(basis(mid, top, shoulders));
    this.abdomen.quaternion.copy(basis(J.P, mid, shoulders.clone().add(hips).normalize()));
    this.pelvis.quaternion.copy(basis(J.P, J.S, hips));
    this.headM.quaternion.copy(basis(J.neck, J.head, shoulders));
    for (const l of this.limbs) place(l.m, J[l.a], J[l.b]);
    this.shoulder.position.copy(J.Sh);
    this.shoulder2.position.copy(J.Sh2);
    this.hand.position.copy(J.H);
    this.hand2.position.copy(J.H2);
    this.hand.quaternion.setFromUnitVectors(UP, J.H.clone().sub(J.E).normalize());
    this.hand2.quaternion.setFromUnitVectors(UP, J.H2.clone().sub(J.E2).normalize());
  }

  dispose() {
    this.group.traverse((o) => o.geometry?.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
