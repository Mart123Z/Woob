// Accessoires autour du bonhomme dans la scène d'un exercice (banc, barre, câble…).
// Ils viennent du schéma 2D de la pose, adaptés à l'équipement réel de l'exercice.
import * as THREE from 'three';
import { MAT, V, tube, retube, box, cyl, ball, group, barbell, dumbbell, kettlebell, pulley, handle, plateDisc } from './kit.js';

const P2 = (x, y) => V(x, -y, 0);
const mid = (a, b) => a.clone().add(b).multiplyScalar(0.5);

// Point d'accroche : 'H' = entre les deux mains, sinon l'articulation nommée.
function anchorPoint(J, at) {
  if (at === 'H') return mid(J.H, J.H2);
  if (at === 'F') return mid(J.F, J.F2);
  if (at === 'S') return mid(J.Sh, J.Sh2);
  if (at === 'P') return J.P.clone();
  return J[at]?.clone() ?? J.P.clone();
}

// Choisit l'accessoire tenu en main selon l'équipement de l'exercice.
function implementKind(equipment, poseProp) {
  const eq = new Set(equipment ?? []);
  if (eq.has('trap-bar')) return 'hexbar';
  if (eq.has('landmine') || eq.has('t-bar-row')) return 'landmine';
  if (eq.has('barbell') || eq.has('ez-bar') || eq.has('smith-machine')) return 'barbell';
  if (eq.has('dumbbells')) return 'dumbbells';
  if (eq.has('kettlebell')) return 'kettlebell';
  if (eq.has('medicine-ball')) return 'ball';
  if (poseProp && eq.size === 0) return null; // poids du corps
  return null;
}

export function buildProps({ props, motion, exercise, floorY, framesJ }) {
  const statics = new THREE.Group();
  const dynamic = [];
  const eq = new Set(exercise?.equipment ?? []);
  const kind = implementKind(exercise?.equipment, true);
  const BJ = framesJ.B;
  const attach = motion.attach ?? {};
  const toFloor = (x, z, yTop) => (yTop - floorY > 3 ? tube([x, floorY, z], [x, yTop, z], 1.2) : null);
  let hasImplement = false;
  let hasCable = false;
  let hasBand = false;

  const follow = (obj, at, offset = V(0, 0, 0)) => {
    const base = obj.position.clone();
    dynamic.push((J) => obj.position.copy(anchorPoint(J, at)).add(offset).add(base));
    statics.add(obj);
  };

  for (const p of props) {
    switch (p.k) {
      case 'bench': {
        const h = p.h ?? 4;
        const c = P2(p.x + p.w / 2, p.y + h / 2);
        if (attach.bench) {
          const seat = box([p.w, h, 14], [0, 0, 0], MAT.pad, 1.4);
          const off = c.clone().sub(BJ.P);
          follow(seat, attach.bench, off);
          break;
        }
        statics.add(box([p.w, h, 14], [c.x, c.y, 0], MAT.pad, 1.4));
        const bottom = c.y - h / 2;
        if (bottom - floorY > 3) {
          statics.add(tube([p.x + 4, floorY, 0], [p.x + 4, bottom, 0], 1.4), tube([p.x + p.w - 4, floorY, 0], [p.x + p.w - 4, bottom, 0], 1.4));
          statics.add(box([4, 1.6, 20], [p.x + 4, floorY + 0.8, 0], MAT.frame, 0.3), box([4, 1.6, 20], [p.x + p.w - 4, floorY + 0.8, 0], MAT.frame, 0.3));
        }
        break;
      }
      case 'pad':
      case 'box': {
        const c = P2(p.x + p.w / 2, p.y + p.h / 2);
        const isPlyo = p.k === 'box' && (eq.has('plyo-box') || eq.size === 0 || eq.has('flat-bench'));
        const mat = p.k === 'pad' ? MAT.pad : isPlyo ? MAT.wood : MAT.frameLight;
        const depth = p.k === 'pad' ? 14 : isPlyo ? 24 : 26;
        const m = box([p.w, p.h, depth], [c.x, c.y, 0], mat, p.k === 'pad' ? 1.4 : 0.8);
        if (attach.box && p.k === 'box') {
          m.position.set(0, 0, 0);
          follow(m, attach.box, c.clone().sub(anchorPoint(BJ, attach.box)));
        } else {
          statics.add(m);
          if (p.k === 'pad') {
            const post = toFloor(c.x, 0, c.y - p.h / 2);
            if (post) statics.add(post);
          }
        }
        break;
      }
      case 'roller': {
        const r = 4.5;
        const isFoam = eq.has('foam-roller');
        const m = cyl(r, isFoam ? 28 : 18, [0, 0, 0], 'z', isFoam ? MAT.foam : MAT.pad, 24);
        if (attach.roller) {
          const off = P2(p.x, p.y).sub(anchorPoint(BJ, attach.roller));
          follow(m, attach.roller, off);
        } else {
          m.position.copy(P2(p.x, p.y));
          statics.add(m);
        }
        break;
      }
      case 'wheel': {
        if (attach.wheel) {
          const w = group(cyl(4, 3, [0, 0, 0], 'z', MAT.rubber, 28), cyl(2, 3.4, [0, 0, 0], 'z', MAT.red));
          follow(w, attach.wheel, V(0, -2.4, 0));
        } else {
          statics.add(cyl(p.r, 3, [P2(p.x, p.y).x, P2(p.x, p.y).y, 0], 'z', MAT.shroud, 36), cyl(p.r + 0.2, 1, [P2(p.x, p.y).x, P2(p.x, p.y).y, 1.8], 'z', MAT.blue, 36));
        }
        break;
      }
      case 'wall': {
        // Jambes contre le mur : le mur se place juste derrière elles.
        const x = exercise?.pose === 'legs_up_wall' ? Math.max(BJ.F.x, BJ.K.x, BJ.Hp.x) + 3.6 : p.x;
        statics.add(box([1.5, 110, 80], [x + 0.75, floorY + 55, 0], MAT.wall, 0.2));
        break;
      }
      case 'cable': {
        hasCable = true;
        const A = P2(...p.from);
        statics.add(pulley([A.x, A.y, 0], 2.4, 'x'));
        statics.add(box([4, Math.max(A.y - floorY, 4) + 10, 6], [A.x + (A.x >= 0 ? 4 : -4), (A.y + floorY) / 2 + 5, 0], MAT.frame, 0.5));
        const line = tube(V(0, 0, 0), V(0, 1, 0), 0.3, MAT.cable);
        const grip = handle(V(0, 0, -4), V(0, 0, 4), 0.9);
        statics.add(line, grip);
        dynamic.push((J) => {
          const h = anchorPoint(J, 'H');
          retube(line, A, h);
          grip.position.copy(h);
        });
        break;
      }
      case 'band': {
        hasBand = true;
        const line = tube(V(0, 0, 0), V(0, 1, 0), 0.6, MAT.band);
        statics.add(line);
        dynamic.push((J) => retube(line, J[p.from] ?? J.H, J[p.to] ?? J.H2));
        break;
      }
      case 'bar': {
        const fixed = motion.root === 'H' || motion.ik.includes('H');
        if (fixed) {
          const h1 = BJ.H;
          const h2 = BJ.H2;
          const y = (h1.y + h2.y) / 2 + 1;
          const x = (h1.x + h2.x) / 2;
          if (exercise?.pose === 'dip' || (eq.has('dip-station') && !eq.has('pullup-bar'))) {
            for (const z of [h1.z, h2.z]) {
              statics.add(tube([x - 14, y, z], [x + 14, y, z], 1.3, MAT.chrome));
              statics.add(tube([x - 10, floorY, z * 1.2], [x - 10, y, z], 1.5), tube([x + 10, floorY, z * 1.2], [x + 10, y, z], 1.5));
            }
          } else {
            statics.add(tube([x, y, -28], [x, y, 28], 1, MAT.chrome));
            statics.add(tube([x, floorY, -28], [x, y, -28], 1.8), tube([x, floorY, 28], [x, y, 28], 1.8));
          }
        } else if (kind === 'barbell') {
          hasImplement = true;
          const bar = barbell([0, 0, 0], 44, 6, 1);
          follow(bar, 'H');
        } else {
          // Poignées de machine (presse, pupitre).
          for (const k of ['H', 'H2']) {
            const hdl = handle(V(0, -3, 0), V(0, 3, 0), 1);
            follow(hdl, k);
          }
        }
        break;
      }
      case 'plate':
      case 'db':
      case 'kb': {
        if (hasImplement && p.k === 'db') break;
        const at = attach.plate && p.k === 'plate' ? attach.plate : p.at ?? 'H';
        const k = kind ?? (p.k === 'kb' ? 'kettlebell' : null);
        if (!k) break;
        hasImplement = true;
        if (k === 'barbell') {
          const r = Math.max(7, (p.r ?? 7) * 1.15);
          const bar = barbell([0, 0, 0], 50, r, 2);
          follow(bar, at === 'H2' ? 'H' : at, at === 'S' ? V(-3, 2, 0) : at === 'P' ? V(0, 4, 0) : V(0, 0, 0));
        } else if (k === 'hexbar') {
          const hex = group(
            tube([-9, 0, -13], [9, 0, -13], 0.8, MAT.frame), tube([-9, 0, 13], [9, 0, 13], 0.8, MAT.frame),
            tube([-9, 0, -13], [-15, 0, 0], 0.8, MAT.frame), tube([-9, 0, 13], [-15, 0, 0], 0.8, MAT.frame),
            tube([9, 0, -13], [15, 0, 0], 0.8, MAT.frame), tube([9, 0, 13], [15, 0, 0], 0.8, MAT.frame),
            tube([0, 0, -13], [0, 0, -30], 0.9, MAT.chrome), tube([0, 0, 13], [0, 0, 30], 0.9, MAT.chrome),
            plateDisc(9, [0, 0, -24], 'z'), plateDisc(9, [0, 0, 24], 'z')
          );
          follow(hex, 'H');
        } else if (k === 'landmine') {
          const pivot = V(BJ.H.x - 60, floorY + 2, 0);
          statics.add(box([12, 1.6, 12], [pivot.x, floorY + 0.8, 0], MAT.frame, 0.3));
          const bar = tube(V(0, 0, 0), V(0, 1, 0), 0.9, MAT.chrome);
          const plate = plateDisc(9, [0, 0, 0], 'x');
          statics.add(bar, plate);
          dynamic.push((J) => {
            const h = exercise?.pose === 'landmine_press' ? J.H.clone() : anchorPoint(J, 'H');
            retube(bar, pivot, h);
            plate.position.copy(pivot.clone().lerp(h, 0.82));
            plate.quaternion.setFromUnitVectors(V(1, 0, 0), h.clone().sub(pivot).normalize());
          });
        } else if (k === 'dumbbells') {
          const both = p.at === 'H' && !['row_one_arm', 'goblet_squat', 'overhead_extension', 'landmine_press'].includes(exercise?.pose);
          if (exercise?.pose === 'goblet_squat' || exercise?.pose === 'overhead_extension') {
            follow(dumbbell([0, 0, 0], 'y', 3), 'H', V(0, exercise.pose === 'overhead_extension' ? 3 : 0, 0));
          } else {
            follow(dumbbell([0, 0, 0], 'z', 3), at === 'H2' ? 'H2' : at === 'H' ? 'H' : at, V(0, 0, 0));
            if (both) follow(dumbbell([0, 0, 0], 'z', 3), 'H2');
          }
        } else if (k === 'kettlebell') {
          follow(kettlebell([0, 0, 0], 4.2), 'H', V(0, -5, 0));
        } else if (k === 'ball') {
          follow(ball(5.5, [0, 0, 0], MAT.rubber), 'H', V(2, 0, 0));
        }
        break;
      }
      default:
        break;
    }
  }

  // Objets attachés par l'animation (médecine-ball, disque sur les hanches…).
  if (attach.ball && !hasImplement) follow(ball(5.5, [0, 0, 0], MAT.rubber), attach.ball, V(2, 0, 0));
  if (!hasImplement && (kind === 'dumbbells' || kind === 'barbell' || kind === 'kettlebell') && !props.some((p) => ['plate', 'db', 'kb', 'bar'].includes(p.k))) {
    if (kind === 'barbell') follow(barbell([0, 0, 0], 50, 8, 2), 'H');
    else if (kind === 'kettlebell') follow(kettlebell([0, 0, 0], 4.2), 'H', V(0, -5, 0));
    else {
      follow(dumbbell([0, 0, 0], 'z', 3), 'H');
      follow(dumbbell([0, 0, 0], 'z', 3), 'H2');
    }
  }
  if (!hasCable && eq.has('cable-station')) {
    const A = V(BJ.H.x + 34, floorY + 6, 0);
    statics.add(pulley([A.x, A.y, 0], 2.4, 'x'), box([5, 100, 8], [A.x + 5, floorY + 50, 0], MAT.frame, 0.6));
    const line = tube(V(0, 0, 0), V(0, 1, 0), 0.3, MAT.cable);
    statics.add(line);
    dynamic.push((J) => retube(line, A, anchorPoint(J, 'H')));
  }
  if (!hasBand && eq.has('resistance-band') && !props.some((p) => p.k === 'band')) {
    for (const [h, f] of [['H', 'F'], ['H2', 'F2']]) {
      const line = tube(V(0, 0, 0), V(0, 1, 0), 0.55, MAT.band);
      statics.add(line);
      dynamic.push((J) => retube(line, J[h], J[f]));
    }
  }

  // ----- Machine de l'exercice autour du bonhomme (quand le schéma 2D ne la montre pas) -----
  const AJ = framesJ.A ?? BJ;
  const UP = V(0, 1, 0);
  // Pièce rembourrée qui suit un segment du corps (dos, épaules).
  const segPad = (size, fn) => {
    const m = box(size, [0, 0, 0], MAT.pad, 1.4);
    statics.add(m);
    dynamic.push((J) => {
      const { pos, dir } = fn(J);
      m.position.copy(pos);
      m.quaternion.setFromUnitVectors(UP, dir.normalize());
    });
    return m;
  };
  const shoulderPads = (dy = 3.4) => {
    for (const k of ['Sh', 'Sh2']) {
      const m = box([7, 3, 6], [0, 0, 0], MAT.pad, 1.2);
      follow(m, k, V(-0.5, dy, 0));
    }
  };
  if (eq.has('smith-machine')) {
    // Glissières verticales aux deux bouts de la barre.
    const x = (AJ.H.x + AJ.H2.x + BJ.H.x + BJ.H2.x) / 4;
    const top = Math.max(AJ.H.y, BJ.H.y) + 34;
    for (const z of [-31, 31]) {
      statics.add(tube([x, floorY, z], [x, top, z], 1.5, MAT.chrome), box([12, 1.6, 6], [x, floorY + 0.8, z], MAT.frame, 0.3));
      statics.add(tube([x - 8, floorY, z * 1.06], [x - 8, top, z * 1.06], 1.8));
    }
    statics.add(tube([x - 8, top, -33], [x - 8, top, 33], 1.8));
  }
  if (eq.has('hack-squat')) {
    // Dossier qui glisse sur deux rails inclinés, épaulières, plateau sous les pieds.
    const back = (J) => {
      const s = mid(J.Sh, J.Sh2);
      const dir = s.clone().sub(J.P);
      const n = V(-dir.y, dir.x, 0).normalize(); // vers le dos
      if (n.x > 0) n.multiplyScalar(-1);
      return { pos: J.P.clone().lerp(s, 0.5).add(n.multiplyScalar(5.6)), dir };
    };
    segPad([3, 30, 14], back);
    shoulderPads(3.6);
    const f = mid(BJ.F, BJ.F2);
    statics.add(box([20, 2, 30], [f.x + 2, floorY + 1, 0], MAT.frame, 0.4, [0, 0, 12]));
    const pA = back(AJ).pos, pB = back(BJ).pos;
    const d = pB.clone().sub(pA).normalize();
    const r0 = pA.clone().sub(d.clone().multiplyScalar(18)), r1 = pB.clone().add(d.clone().multiplyScalar(26));
    for (const z of [-9, 9]) {
      statics.add(tube([r0.x - 2.5, Math.max(r0.y, floorY + 1), z], [r1.x - 2.5, r1.y, z], 1.3, MAT.chrome));
      statics.add(tube([r1.x - 2.5, floorY, z], [r1.x - 2.5, r1.y, z], 1.6));
    }
  }
  if (eq.has('calf-raise-machine')) {
    shoulderPads(3.4);
    const x = (BJ.Sh.x + BJ.Sh2.x) / 2 - 6;
    for (const z of [-13, 13]) {
      const post = tube(V(0, 0, 0), V(0, 1, 0), 1.6);
      statics.add(post);
      dynamic.push((J) => retube(post, V(x, floorY, z), V(x, J.Sh.y + 4, z)));
    }
    statics.add(box([30, 1.6, 34], [x + 6, floorY + 0.8, 0], MAT.frame, 0.3));
  }
  if (eq.has('assisted-pullup-machine')) {
    // Plateau sous les genoux, porté par une colonne : il aide à remonter.
    const kp = box([10, 2.4, 24], [0, 0, 0], MAT.pad, 1);
    follow(kp, 'K', V(0, -4.4, -BJ.K.z));
    const col = tube(V(0, 0, 0), V(0, 1, 0), 1.8);
    statics.add(col);
    dynamic.push((J) => retube(col, V(J.K.x - 6, floorY, 0), V(J.K.x - 6, J.K.y - 5, 0)));
    statics.add(box([30, 1.6, 40], [BJ.K.x, floorY + 0.8, 0], MAT.frame, 0.3));
  }
  return { statics, update: (J) => dynamic.forEach((fn) => fn(J)) };
}
