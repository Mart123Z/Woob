// Modèles 3D des machines et équipements, dessinés par le code.
// Repère : sol en y = 0, l'utilisateur regarde vers +x, z = côté. 1 unité ≈ 2,2 cm.
import * as THREE from 'three';
import {
  MAT, V, tube, box, cyl, ball, group, weightStack, pulley, pad, handle, plateDisc, barbell, dumbbell,
  kettlebell, upright, foot, consoleScreen
} from './kit.js';

// Siège + dossier réglables sur un rail (base commune à beaucoup de machines guidées).
function seatAndBack({ seatX = 0, seatY = 20, backAngle = 8, backH = 28, seatW = 18, backX = null } = {}) {
  const bx = backX ?? seatX - 9;
  const back = pad([4, backH, 17], [bx, seatY + backH / 2 + 2, 0], [0, 0, backAngle]);
  return group(
    tube([seatX, 2, 0], [seatX, seatY - 2, 0], 1.5),
    pad([seatW, 4, 17], [seatX, seatY, 0]),
    back,
    tube([bx + 2, seatY, 0], [bx + 2, seatY + 10, 0], 1.2)
  );
}

// Châssis classique : pile de charges derrière l'utilisateur à gauche, structure en L.
function stackFrame(stackX = -24, stackZ = -20, h = 76) {
  return group(
    weightStack(stackX, stackZ, h),
    foot(stackX - 6, 30, -20),
    foot(stackX - 6, 30, 20),
    box([4, 2, 44], [28, 1, 0], MAT.frame, 0.4)
  );
}

const B = {};

// ----- Machines guidées ---------------------------------------------------------------------

B['lat-pulldown'] = () =>
  group(
    weightStack(-22, 0, 92),
    foot(-28, 26, 0, 8),
    box([3.5, 96, 3.5], [-14, 48, 0], MAT.frame, 0.4),
    tube([-14, 96, 0], [18, 96, 0], 1.8),
    pulley([18, 93, 0]),
    tube([18, 90, 0], [18, 72, 0], 0.25, MAT.cable),
    handle([18, 72, -26], [18, 72, 26], 1),
    tube([12, 70, -24], [18, 72, -26], 0.8, MAT.chrome),
    tube([12, 70, 24], [18, 72, 26], 0.8, MAT.chrome),
    tube([8, 2, 0], [8, 22, 0], 1.8),
    pad([16, 4, 18], [6, 22, 0]),
    tube([8, 22, 0], [18, 30, 0], 1.4),
    pad([6, 5, 18], [20, 34, 0], [0, 0, 0]),
    box([30, 2, 6], [-2, 1, 0], MAT.frame, 0.4)
  );

B['seated-row-machine'] = () =>
  group(
    box([90, 3, 12], [0, 1.5, 0], MAT.frame, 0.6),
    pad([18, 4, 16], [-16, 18, 0]),
    tube([-16, 3, 0], [-16, 16, 0], 1.6),
    box([3, 22, 28], [26, 12, 0], MAT.frame, 0.6),
    box([10, 2, 10], [22, 16, -9], MAT.rubber, 0.3, [0, 0, 25]),
    box([10, 2, 10], [22, 16, 9], MAT.rubber, 0.3, [0, 0, 25]),
    weightStack(40, 0, 70),
    pulley([30, 22, 0]),
    tube([30, 22, 0], [8, 24, 0], 0.25, MAT.cable),
    handle([8, 24, -6], [8, 24, 6], 1.1)
  );

B['chest-press-machine'] = () =>
  group(
    stackFrame(-24, -20, 80),
    seatAndBack({ seatX: 0, seatY: 20, backAngle: 6, backH: 34, backX: -8 }),
    box([4, 80, 4], [-14, 40, 14], MAT.frame, 0.4),
    tube([-14, 78, 14], [-14, 78, -14], 1.6),
    tube([-14, 76, 14], [6, 46, 22], 1.6, MAT.frameLight),
    tube([-14, 76, -14], [6, 46, -22], 1.6, MAT.frameLight),
    handle([6, 50, 22], [6, 40, 22]),
    handle([6, 50, -22], [6, 40, -22])
  );

B['incline-chest-press-machine'] = () =>
  group(
    stackFrame(-26, -20, 82),
    seatAndBack({ seatX: 2, seatY: 20, backAngle: 26, backH: 34, backX: -10 }),
    box([4, 84, 4], [-18, 42, 16], MAT.frame, 0.4),
    tube([-18, 80, 16], [-18, 80, -16], 1.6),
    tube([-18, 80, 16], [10, 62, 20], 1.6, MAT.frameLight),
    tube([-18, 80, -16], [10, 62, -20], 1.6, MAT.frameLight),
    handle([10, 66, 20], [10, 56, 20]),
    handle([10, 66, -20], [10, 56, -20])
  );

B['pec-deck'] = () =>
  group(
    stackFrame(-26, -20, 82),
    seatAndBack({ seatX: 0, seatY: 20, backAngle: 4, backH: 36, backX: -8 }),
    box([4, 84, 4], [-14, 42, 0], MAT.frame, 0.4),
    tube([-14, 82, -18], [-14, 82, 18], 1.6),
    tube([-14, 82, 18], [-2, 82, 30], 1.4, MAT.frameLight),
    tube([-14, 82, -18], [-2, 82, -30], 1.4, MAT.frameLight),
    tube([-2, 82, 30], [-2, 48, 30], 1.4, MAT.frameLight),
    tube([-2, 82, -30], [-2, 48, -30], 1.4, MAT.frameLight),
    pad([4, 20, 7], [0, 60, 28]),
    pad([4, 20, 7], [0, 60, -28])
  );

B['shoulder-press-machine'] = () =>
  group(
    stackFrame(-24, -20, 86),
    seatAndBack({ seatX: 0, seatY: 20, backAngle: 4, backH: 38, backX: -8 }),
    box([4, 88, 4], [-16, 44, 0], MAT.frame, 0.4),
    tube([-16, 86, 0], [4, 86, 0], 1.6),
    tube([4, 86, 0], [4, 66, 16], 1.4, MAT.frameLight),
    tube([4, 86, 0], [4, 66, -16], 1.4, MAT.frameLight),
    handle([0, 66, 16], [8, 66, 16]),
    handle([0, 66, -16], [8, 66, -16])
  );

B['lateral-raise-machine'] = () =>
  group(
    stackFrame(-26, -20, 72),
    pad([16, 4, 16], [0, 20, 0]),
    tube([0, 2, 0], [0, 18, 0], 1.6),
    pad([6, 14, 22], [14, 36, 0], [0, 0, -10]),
    tube([12, 18, 0], [14, 30, 0], 1.4),
    tube([2, 48, 12], [2, 48, 30], 1.4, MAT.frameLight),
    tube([2, 48, -12], [2, 48, -30], 1.4, MAT.frameLight),
    pad([4, 4, 12], [2, 44, 24]),
    pad([4, 4, 12], [2, 44, -24]),
    box([4, 60, 4], [-6, 30, 0], MAT.frame, 0.4),
    tube([-6, 58, 0], [2, 50, 10], 1.2),
    tube([-6, 58, 0], [2, 50, -10], 1.2)
  );

B['biceps-curl-machine'] = () =>
  group(
    stackFrame(-26, -20, 70),
    pad([16, 4, 16], [-4, 20, 0]),
    tube([-4, 2, 0], [-4, 18, 0], 1.6),
    pad([14, 4, 30], [12, 38, 0], [0, 0, -38]),
    tube([10, 2, 0], [10, 34, 0], 2),
    tube([18, 32, -18], [18, 32, 18], 1.4),
    tube([18, 32, 18], [22, 46, 18], 1.4, MAT.frameLight),
    tube([18, 32, -18], [22, 46, -18], 1.4, MAT.frameLight),
    handle([22, 46, 12], [22, 46, 20]),
    handle([22, 46, -12], [22, 46, -20])
  );

B['triceps-extension-machine'] = () =>
  group(
    stackFrame(-26, -20, 70),
    pad([16, 4, 16], [-4, 20, 0]),
    tube([-4, 2, 0], [-4, 18, 0], 1.6),
    pad([4, 22, 16], [-12, 32, 0], [0, 0, 6]),
    pad([12, 4, 30], [12, 36, 0], [0, 0, 12]),
    tube([10, 2, 0], [10, 34, 0], 2),
    tube([20, 38, 18], [24, 52, 18], 1.4, MAT.frameLight),
    tube([20, 38, -18], [24, 52, -18], 1.4, MAT.frameLight),
    tube([20, 38, -18], [20, 38, 18], 1.4),
    handle([24, 52, 12], [24, 52, 20]),
    handle([24, 52, -12], [24, 52, -20])
  );

B['ab-crunch-machine'] = () =>
  group(
    stackFrame(-26, -20, 74),
    seatAndBack({ seatX: 0, seatY: 20, backAngle: 2, backH: 32, backX: -8 }),
    tube([-8, 52, 0], [10, 52, 0], 1.6),
    pad([6, 8, 14], [12, 46, 8]),
    pad([6, 8, 14], [12, 46, -8]),
    handle([10, 54, 12], [16, 50, 12]),
    handle([10, 54, -12], [16, 50, -12]),
    pad([5, 5, 16], [16, 8, 0]),
    tube([10, 2, 0], [16, 8, 0], 1.2)
  );

B['rotary-torso-machine'] = () =>
  group(
    stackFrame(-26, -20, 70),
    cyl(9, 4, [0, 20, 0], 'y', MAT.pad, 28),
    tube([0, 2, 0], [0, 18, 0], 2),
    pad([6, 18, 6], [12, 12, 5], [0, 0, 20]),
    pad([6, 18, 6], [12, 12, -5], [0, 0, 20]),
    tube([-4, 22, 0], [-4, 54, 0], 1.6),
    pad([4, 16, 30], [-6, 46, 0]),
    tube([-4, 54, 0], [8, 54, 0], 1.4),
    pad([10, 4, 6], [10, 50, 14]),
    pad([10, 4, 6], [10, 50, -14])
  );

B['leg-press'] = () =>
  group(
    box([110, 3, 30], [0, 1.5, 0], MAT.frame, 0.6),
    tube([-40, 3, -14], [40, 52, -14], 1.8, MAT.chrome),
    tube([-40, 3, 14], [40, 52, 14], 1.8, MAT.chrome),
    box([4, 40, 4], [40, 24, -14], MAT.frame),
    box([4, 40, 4], [40, 24, 14], MAT.frame),
    pad([22, 4, 20], [-20, 16, 0], [0, 0, 8]),
    pad([4, 28, 20], [-34, 30, 0], [0, 0, 32]),
    tube([-20, 3, 0], [-20, 14, 0], 2),
    box([3, 24, 26], [16, 40, 0], MAT.frameLight, 0.6, [0, 0, -30]),
    box([10, 6, 30], [22, 36, 0], MAT.frame, 0.6, [0, 0, 32]),
    cyl(1.2, 10, [24, 40, 19], 'z', MAT.chrome),
    cyl(1.2, 10, [24, 40, -19], 'z', MAT.chrome),
    plateDisc(9, [24, 40, 25], 'z'),
    plateDisc(9, [24, 40, -25], 'z')
  );

B['hack-squat'] = () =>
  group(
    box([70, 3, 34], [0, 1.5, 0], MAT.frame, 0.6),
    pad([20, 2, 26], [18, 6, 0], [0, 0, 18]),
    tube([-22, 3, -14], [6, 96, -14], 2, MAT.chrome),
    tube([-22, 3, 14], [6, 96, 14], 2, MAT.chrome),
    box([3, 50, 18], [-10, 58, 0], MAT.pad, 1.2, [0, 0, -16]),
    pad([10, 4, 8], [-2, 86, 8], [0, 0, -16]),
    pad([10, 4, 8], [-2, 86, -8], [0, 0, -16]),
    box([4, 60, 4], [-24, 30, 0], MAT.frame),
    cyl(1.2, 10, [-12, 44, 22], 'z', MAT.chrome),
    cyl(1.2, 10, [-12, 44, -22], 'z', MAT.chrome),
    plateDisc(10, [-12, 44, 26], 'z'),
    plateDisc(10, [-12, 44, -26], 'z')
  );

B['leg-extension'] = () =>
  group(
    stackFrame(-28, -22, 70),
    seatAndBack({ seatX: 0, seatY: 22, backAngle: 4, backH: 30, backX: -8 }),
    tube([10, 22, 0], [12, 14, 0], 1.6),
    tube([12, 14, -10], [12, 14, 10], 1.2),
    cyl(3.2, 16, [18, 6, 0], 'z', MAT.pad, 20),
    tube([12, 14, 0], [18, 6, 0], 1.4, MAT.frameLight),
    handle([2, 22, 12], [10, 20, 12]),
    handle([2, 22, -12], [10, 20, -12])
  );

B['seated-leg-curl'] = () =>
  group(
    stackFrame(-28, -22, 70),
    seatAndBack({ seatX: 0, seatY: 22, backAngle: 10, backH: 30, backX: -8 }),
    pad([12, 4, 18], [14, 30, 0]),
    tube([14, 32, 0], [10, 44, 0], 1.2),
    cyl(3.2, 18, [26, 22, 0], 'z', MAT.pad, 20),
    tube([12, 22, 0], [26, 22, 0], 1.4, MAT.frameLight),
    tube([12, 2, 0], [12, 22, 0], 1.6)
  );

B['lying-leg-curl'] = () =>
  group(
    box([70, 2, 10], [0, 1, 0], MAT.frame, 0.5),
    tube([-24, 2, 0], [-24, 26, 0], 2),
    tube([16, 2, 0], [16, 26, 0], 2),
    pad([30, 4, 18], [-14, 30, 0], [0, 0, -6]),
    pad([22, 4, 18], [12, 28, 0], [0, 0, 6]),
    tube([24, 28, 0], [30, 20, 0], 1.4, MAT.frameLight),
    cyl(3, 16, [32, 22, 0], 'z', MAT.pad, 20),
    handle([-30, 30, 10], [-30, 26, 14]),
    handle([-30, 30, -10], [-30, 26, -14]),
    cyl(1.2, 8, [30, 14, 8], 'z', MAT.chrome),
    plateDisc(8, [30, 14, 13], 'z')
  );

B['hip-abduction-machine'] = () =>
  group(
    stackFrame(-26, -24, 70),
    seatAndBack({ seatX: 0, seatY: 22, backAngle: 14, backH: 30, backX: -8 }),
    tube([10, 22, 10], [24, 22, 14], 1.4, MAT.frameLight),
    tube([10, 22, -10], [24, 22, -14], 1.4, MAT.frameLight),
    pad([12, 12, 3], [20, 26, 15]),
    pad([12, 12, 3], [20, 26, -15]),
    box([12, 2, 10], [24, 8, 8], MAT.rubber, 0.4),
    box([12, 2, 10], [24, 8, -8], MAT.rubber, 0.4)
  );
B['hip-adduction-machine'] = () => {
  const g = B['hip-abduction-machine']();
  g.add(pad([12, 12, 3], [20, 26, 10]), pad([12, 12, 3], [20, 26, -10]));
  return g;
};

B['calf-raise-machine'] = () =>
  group(
    box([40, 3, 30], [0, 1.5, 0], MAT.frame, 0.6),
    box([12, 4, 24], [6, 5, 0], MAT.rubber, 0.6),
    box([4, 86, 4], [-14, 43, 0], MAT.frame),
    tube([-14, 70, 0], [-2, 74, 0], 1.6),
    pad([8, 4, 8], [-2, 72, 8]),
    pad([8, 4, 8], [-2, 72, -8]),
    weightStack(-30, 0, 86),
    handle([-4, 78, 14], [2, 82, 14]),
    handle([-4, 78, -14], [2, 82, -14])
  );

B['seated-calf-raise-machine'] = () =>
  group(
    box([46, 3, 22], [0, 1.5, 0], MAT.frame, 0.6),
    pad([16, 4, 16], [-8, 20, 0]),
    tube([-8, 3, 0], [-8, 18, 0], 1.6),
    box([10, 4, 18], [12, 5, 0], MAT.rubber, 0.6),
    tube([16, 3, 10], [16, 30, 10], 1.6),
    tube([16, 3, -10], [16, 30, -10], 1.6),
    tube([-2, 30, 0], [26, 30, 0], 1.6, MAT.frameLight),
    pad([10, 4, 18], [6, 28, 0]),
    cyl(1.2, 8, [26, 30, 6], 'z', MAT.chrome),
    plateDisc(9, [26, 30, 11], 'z')
  );

B['assisted-pullup-machine'] = () =>
  group(
    weightStack(-24, 0, 96),
    foot(-32, 26, -18),
    foot(-32, 26, 18),
    box([4, 100, 4], [-12, 50, -16], MAT.frame),
    box([4, 100, 4], [-12, 50, 16], MAT.frame),
    tube([-12, 98, -24], [-12, 98, 24], 1.6),
    handle([-4, 98, -22], [-4, 98, -12]),
    handle([-4, 98, 22], [-4, 98, 12]),
    tube([-12, 98, -22], [-4, 98, -22], 1.2),
    tube([-12, 98, 22], [-4, 98, 22], 1.2),
    pad([12, 4, 20], [2, 42, 0]),
    tube([-12, 40, 0], [2, 40, 0], 1.6, MAT.frameLight),
    box([6, 3, 10], [-8, 20, 18], MAT.rubber, 0.4),
    box([6, 3, 10], [-8, 20, -18], MAT.rubber, 0.4)
  );

B['smith-machine'] = () =>
  group(
    box([60, 2, 4], [0, 1, -32], MAT.frame),
    box([60, 2, 4], [0, 1, 32], MAT.frame),
    ...[-26, 26].flatMap((x) => [-32, 32].map((z) => upright(x, z, 100))),
    tube([-26, 100, -32], [26, 100, -32], 1.6),
    tube([-26, 100, 32], [26, 100, 32], 1.6),
    tube([0, 2, -30], [0, 98, -30], 0.9, MAT.chrome),
    tube([0, 2, 30], [0, 98, 30], 0.9, MAT.chrome),
    barbell([0, 60, 0], 76, 10, 2),
    box([4, 3, 4], [0, 60, -30], MAT.red, 0.4),
    box([4, 3, 4], [0, 60, 30], MAT.red, 0.4)
  );

B['t-bar-row'] = () =>
  group(
    box([70, 2, 26], [0, 1, 0], MAT.frame, 0.4),
    box([12, 3, 10], [-6, 4, -9], MAT.rubber, 0.3),
    box([12, 3, 10], [-6, 4, 9], MAT.rubber, 0.3),
    cyl(3, 6, [-34, 4, 0], 'y', MAT.frame),
    tube([-34, 5, 0], [16, 30, 0], 1.1, MAT.chrome),
    handle([14, 30, -10], [14, 30, 10]),
    plateDisc(11, [12, 30, 4], 'z'),
    plateDisc(11, [12, 30, -4], 'z'),
    tube([4, 2, 0], [4, 40, 0], 1.8),
    pad([6, 14, 16], [8, 44, 0], [0, 0, -40])
  );

B['hip-thrust-machine'] = () =>
  group(
    box([70, 3, 30], [0, 1.5, 0], MAT.frame, 0.6),
    pad([8, 8, 26], [-22, 18, 0]),
    tube([-22, 3, 0], [-22, 14, 0], 2),
    box([20, 2, 26], [20, 4, 0], MAT.rubber, 0.4),
    tube([-26, 22, 16], [6, 30, 16], 1.6, MAT.frameLight),
    tube([-26, 22, -16], [6, 30, -16], 1.6, MAT.frameLight),
    pad([8, 4, 30], [4, 28, 0]),
    weightStack(-38, 0, 52)
  );

B['glute-kickback-machine'] = () =>
  group(
    box([60, 3, 30], [0, 1.5, 0], MAT.frame, 0.6),
    box([4, 60, 4], [18, 30, 0], MAT.frame),
    pad([14, 4, 24], [16, 50, 0], [0, 0, -12]),
    handle([22, 56, -12], [22, 56, 12]),
    box([12, 2, 20], [8, 4, 0], MAT.rubber, 0.4),
    tube([18, 24, 6], [-6, 30, 6], 1.4, MAT.frameLight),
    box([2, 10, 10], [-8, 30, 6], MAT.rubber, 0.4),
    weightStack(32, -12, 66)
  );

B['cable-station'] = () =>
  group(
    ...[-34, 34].map((z) =>
      group(
        weightStack(0, z, 96),
        box([3, 96, 3], [-6, 48, z * 0.86], MAT.frame),
        pulley([-6, 92, z * 0.86 - Math.sign(z) * 3], 2.6, 'x'),
        pulley([-6, 10, z * 0.86 - Math.sign(z) * 3], 2.6, 'x'),
        tube([-6, 90, z * 0.86 - Math.sign(z) * 3], [6, 70, z * 0.6], 0.25, MAT.cable),
        handle([6, 70, z * 0.6 - 3], [6, 66, z * 0.6 + 3])
      )
    ),
    tube([-6, 98, -30], [-6, 98, 30], 1.8),
    handle([-4, 92, -10], [-4, 92, 10], 1.2),
    box([12, 2, 80], [-2, 1, 0], MAT.frame)
  );

// ----- Poids libres ----------------------------------------------------------------------

B.dumbbells = () => {
  const g = new THREE.Group();
  g.add(box([46, 3, 10], [0, 18, 0], MAT.frame, 0.4), box([46, 3, 10], [0, 30, -8], MAT.frame, 0.4));
  for (const [x, y, z] of [[-16, 2, 0], [16, 2, 0], [-16, 2, -8], [16, 2, -8]]) g.add(tube([x, y, z], [x, y + 28, z], 1.2));
  [-15, -5, 5, 15].forEach((x, i) => g.add(dumbbell([x, 22, 0], 'z', 2.4 + i * 0.35)));
  [-15, -5, 5, 15].forEach((x, i) => g.add(dumbbell([x, 34, -8], 'z', 3.6 + i * 0.35)));
  return g;
};

B.barbell = () => {
  const g = barbell([0, 10, 0], 100, 10, 2);
  g.rotation.y = Math.PI / 2;
  return group(g);
};

B['ez-bar'] = () => {
  const pts = [[-24, 0], [-14, 0], [-10, 1.6], [-6, -1.2], [-2, 1], [2, 1], [6, -1.2], [10, 1.6], [14, 0], [24, 0]];
  const g = new THREE.Group();
  for (let i = 0; i < pts.length - 1; i++) g.add(tube([pts[i][0], 8 + pts[i][1], 0], [pts[i + 1][0], 8 + pts[i + 1][1], 0], 0.7, MAT.chrome));
  g.add(plateDisc(7, [-20, 8, 0], 'x'), plateDisc(7, [20, 8, 0], 'x'), plateDisc(5, [-22.5, 8, 0], 'x', 2, MAT.blue), plateDisc(5, [22.5, 8, 0], 'x', 2, MAT.blue));
  return g;
};

B['trap-bar'] = () => {
  const y = 10;
  const hex = [[-14, -9], [-7, -16], [7, -16], [14, -9], [14, 9], [7, 16], [-7, 16], [-14, 9]];
  const g = new THREE.Group();
  hex.forEach((p, i) => {
    const q = hex[(i + 1) % hex.length];
    g.add(tube([p[0], y, p[1]], [q[0], y, q[1]], 0.9, MAT.frame));
  });
  g.add(handle([-4, y + 2, -12], [4, y + 2, -12]), handle([-4, y + 2, 12], [4, y + 2, 12]));
  g.add(tube([-4, y, -12], [-4, y + 2, -12], 0.6, MAT.chrome), tube([4, y, -12], [4, y + 2, -12], 0.6, MAT.chrome));
  g.add(tube([-4, y, 12], [-4, y + 2, 12], 0.6, MAT.chrome), tube([4, y, 12], [4, y + 2, 12], 0.6, MAT.chrome));
  g.add(tube([0, y, -16], [0, y, -30], 1, MAT.chrome), tube([0, y, 16], [0, y, 30], 1, MAT.chrome));
  g.add(plateDisc(10, [0, y, -24], 'z'), plateDisc(10, [0, y, 24], 'z'));
  return g;
};

B.landmine = () =>
  group(
    box([14, 1.6, 14], [-30, 0.8, 0], MAT.frame, 0.3),
    cyl(1.8, 8, [-30, 4, 0], 'y', MAT.frame),
    tube([-30, 4, 0], [26, 30, 0], 0.9, MAT.chrome),
    plateDisc(10, [16, 25.5, 0], 'x'),
    cyl(1.3, 8, [22, 28, 0], 'x', MAT.chrome)
  );

B.kettlebell = () => group(kettlebell([-8, 4.2, 0], 4.2), kettlebell([6, 5.2, 0], 5.2));

// ----- Bancs et racks ------------------------------------------------------------------------

function benchBase(len = 46, h = 18) {
  return group(
    box([4, 2, 22], [-len / 2 + 4, 1, 0], MAT.frame),
    box([4, 2, 22], [len / 2 - 4, 1, 0], MAT.frame),
    tube([-len / 2 + 4, 2, 0], [len / 2 - 4, 2, 0], 1.5),
    tube([-len / 2 + 6, 2, 0], [-len / 2 + 6, h - 2, 0], 1.6),
    tube([len / 2 - 6, 2, 0], [len / 2 - 6, h - 2, 0], 1.6)
  );
}

B['flat-bench'] = () => group(benchBase(), pad([52, 4, 12], [0, 19, 0]));

B['adjustable-bench'] = () =>
  group(
    benchBase(50),
    pad([18, 4, 12], [14, 19, 0]),
    pad([30, 4, 12], [-6, 30, 0], [0, 0, -40]),
    tube([-10, 3, 0], [-12, 20, 0], 1.2, MAT.chrome)
  );

B['decline-bench'] = () =>
  group(
    benchBase(56, 26),
    pad([52, 4, 12], [-2, 22, 0], [0, 0, 18]),
    tube([24, 2, 0], [26, 32, 0], 1.6),
    cyl(2.8, 14, [27, 34, 0], 'z', MAT.pad),
    cyl(2.8, 14, [22, 28, 0], 'z', MAT.pad)
  );

B['preacher-bench'] = () =>
  group(
    benchBase(36),
    pad([14, 4, 14], [-8, 19, 0]),
    tube([8, 2, 0], [8, 32, 0], 1.8),
    pad([4, 18, 26], [12, 36, 0], [0, 0, -35]),
    tube([18, 30, -12], [18, 42, -12], 1, MAT.chrome),
    tube([18, 30, 12], [18, 42, 12], 1, MAT.chrome)
  );

B['squat-rack'] = () =>
  group(
    ...[-16, 16].flatMap((x) => [-26, 26].map((z) => upright(x, z, 96))),
    ...[-26, 26].map((z) => tube([-16, 96, z], [16, 96, z], 1.5)),
    tube([-16, 96, -26], [-16, 96, 26], 1.5),
    tube([16, 96, -26], [16, 96, 26], 1.5),
    ...[-26, 26].map((z) => box([40, 2, 4], [0, 1, z], MAT.frame)),
    ...[-26, 26].map((z) => tube([16, 30, z], [26, 30, z], 1, MAT.chrome)),
    barbell([18, 62, 0], 92, 10, 2)
  );

B['pullup-bar'] = () =>
  group(
    upright(0, -26, 100),
    upright(0, 26, 100),
    box([30, 2, 4], [0, 1, -26], MAT.frame),
    box([30, 2, 4], [0, 1, 26], MAT.frame),
    tube([0, 98, -26], [0, 98, 26], 1, MAT.chrome),
    handle([0, 98, -20], [0, 98, -12]),
    handle([0, 98, 12], [0, 98, 20])
  );

B['dip-station'] = () =>
  group(
    ...[-12, 12].map((z) => tube([-14, 52, z], [14, 52, z], 1.3, MAT.chrome)),
    ...[-12, 12].flatMap((z) => [-12, 12].map((x) => tube([x, 2, z * 1.3], [x, 52, z], 1.6))),
    ...[-12, 12].map((z) => box([30, 2, 4], [0, 1, z * 1.3], MAT.frame)),
    ...[-12, 12].map((z) => handle([8, 52, z], [14, 52, z], 1.4))
  );

B['back-extension-bench'] = () =>
  group(
    box([52, 2, 18], [0, 1, 0], MAT.frame),
    tube([-20, 2, 0], [14, 38, 0], 2),
    pad([12, 4, 18], [14, 42, 0], [0, 0, 45]),
    cyl(2.6, 14, [-14, 12, 0], 'z', MAT.pad),
    box([10, 2, 16], [-20, 4, 0], MAT.rubber, 0.3, [0, 0, 45])
  );

B['glute-ham-developer'] = () =>
  group(
    box([70, 2, 20], [0, 1, 0], MAT.frame),
    tube([-26, 2, 0], [-26, 30, 0], 2),
    tube([16, 2, 0], [16, 34, 0], 2),
    tube([-26, 30, 0], [16, 34, 0], 1.6),
    cyl(5, 18, [12, 38, 6], 'z', MAT.pad),
    cyl(5, 18, [12, 38, -6], 'z', MAT.pad),
    box([4, 14, 16], [-26, 36, 0], MAT.rubber, 0.4),
    cyl(2.4, 16, [-22, 40, 0], 'z', MAT.pad),
    cyl(2.4, 16, [-22, 34, 0], 'z', MAT.pad)
  );

// ----- Accessoires ---------------------------------------------------------------------------

B['resistance-band'] = () => {
  const g = new THREE.Group();
  [[MAT.green, 10], [MAT.blue, 8.5], [MAT.red, 7]].forEach(([m, r], i) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.7, 10, 48), m);
    t.rotation.x = Math.PI / 2;
    t.position.set(i * 4 - 4, 0.8 + i * 1.5, i * 2);
    t.castShadow = true;
    g.add(t);
  });
  return g;
};

B['ab-wheel'] = () => group(cyl(6, 4, [0, 6, 0], 'z', MAT.rubber, 32), cyl(3, 4.4, [0, 6, 0], 'z', MAT.red), handle([0, 6, -10], [0, 6, -2.5]), handle([0, 6, 2.5], [0, 6, 10]));

B['foam-roller'] = () => group(cyl(4.5, 28, [0, 4.5, 0], 'z', MAT.foam, 28));

B['jump-rope'] = () => {
  const curve = new THREE.CatmullRomCurve3([V(-14, 2, -4), V(-6, 0.6, 6), V(6, 0.6, 8), V(14, 1, -2), V(10, 0.6, -10), V(-4, 0.6, -10)]);
  const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.4, 8, false), MAT.cable);
  rope.castShadow = true;
  return group(rope, handle([-14, 2, -4], [-20, 2, -8], 1.1), handle([-4, 0.9, -10], [-10, 0.9, -14], 1.1));
};

B['medicine-ball'] = () => {
  const b = ball(6.5, [0, 6.5, 0], MAT.rubber);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(6.55, 0.35, 8, 48), MAT.red);
  stripe.position.set(0, 6.5, 0);
  return group(b, stripe);
};

B['plyo-box'] = () => group(box([24, 20, 30], [0, 10, 0], MAT.wood, 0.8), box([24.2, 1.2, 30.2], [0, 19.8, 0], MAT.rubber, 0.3));

B['battle-ropes'] = () => {
  const g = group(box([8, 6, 8], [-34, 3, 0], MAT.frame, 0.5));
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const x = -34 + i * 3.2;
      pts.push(V(x, 1.4 + Math.sin(i * 0.9) * (i / 20) * 3, s * (2 + i * 0.5)));
    }
    const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 1.2, 10, false), MAT.cable);
    rope.castShadow = true;
    g.add(rope, cyl(1.5, 5, [30.8, 1.4, s * 12], 'x', MAT.grip));
  }
  return g;
};

B['suspension-trainer'] = () =>
  group(
    tube([-10, 100, 0], [10, 100, 0], 1.2, MAT.frame),
    tube([0, 100, 0], [0, 84, 0], 0.5, MAT.cable),
    tube([0, 84, 0], [4, 46, -6], 0.45, MAT.green),
    tube([0, 84, 0], [4, 46, 6], 0.45, MAT.green),
    handle([4, 46, -9], [4, 46, -3]),
    handle([4, 46, 3], [4, 46, 9]),
    box([3, 3, 3], [0, 84, 0], MAT.red, 0.4)
  );

// ----- Cardio ---------------------------------------------------------------------------------

B.treadmill = () =>
  group(
    box([80, 6, 30], [-4, 4, 0], MAT.frame, 1.2),
    box([72, 1, 22], [-6, 7.4, 0], MAT.rubber, 0.3),
    cyl(3, 24, [-42, 4, 0], 'z', MAT.frame),
    tube([28, 6, -14], [34, 50, -14], 1.8),
    tube([28, 6, 14], [34, 50, 14], 1.8),
    handle([26, 50, -14], [34, 50, -14], 1.2),
    handle([26, 50, 14], [34, 50, 14], 1.2),
    tube([34, 50, -14], [34, 50, 14], 1.5),
    consoleScreen([34, 56, 0], 24, 10, -30)
  );

B['stationary-bike'] = () =>
  group(
    box([40, 2, 6], [0, 1, 0], MAT.frame),
    box([4, 2, 24], [-16, 1, 0], MAT.frame),
    box([4, 2, 24], [16, 1, 0], MAT.frame),
    tube([-10, 2, 0], [-6, 38, 0], 2.2),
    tube([12, 2, 0], [12, 44, 0], 2.2),
    cyl(10, 4, [8, 14, 0], 'z', MAT.shroud, 32),
    cyl(10.2, 1.4, [8, 14, 0], 'z', MAT.blue, 32),
    box([12, 3, 8], [-6, 40, 0], MAT.pad, 1.4),
    handle([10, 46, -10], [16, 48, -10], 1.1),
    handle([10, 46, 10], [16, 48, 10], 1.1),
    tube([12, 44, -10], [12, 44, 10], 1.4),
    consoleScreen([14, 52, 0], 12, 8, -20),
    tube([-2, 14, -5], [4, 10, -5], 0.8, MAT.chrome),
    tube([-2, 14, 5], [-8, 18, 5], 0.8, MAT.chrome)
  );

B['air-bike'] = () => {
  const fan = new THREE.Group();
  fan.add(cyl(14, 6, [0, 0, 0], 'z', MAT.shroud, 36), cyl(14.2, 1.2, [0, 0, 3.2], 'z', MAT.red, 36), cyl(14.2, 1.2, [0, 0, -3.2], 'z', MAT.red, 36));
  fan.position.set(22, 20, 0);
  return group(
    box([56, 2, 6], [4, 1, 0], MAT.frame),
    box([4, 2, 26], [-18, 1, 0], MAT.frame),
    box([4, 2, 26], [26, 1, 0], MAT.frame),
    tube([-14, 2, 0], [-8, 38, 0], 2.2),
    tube([-8, 14, 0], [22, 20, 0], 2),
    fan,
    box([12, 3, 8], [-8, 40, 0], MAT.pad, 1.4),
    tube([6, 18, -8], [14, 54, -12], 1.2, MAT.frameLight),
    tube([6, 18, 8], [14, 54, 12], 1.2, MAT.frameLight),
    handle([14, 50, -12], [14, 58, -12], 1.1),
    handle([14, 50, 12], [14, 58, 12], 1.1),
    consoleScreen([22, 44, 0], 10, 7, -20)
  );
};

B['rowing-machine'] = () =>
  group(
    box([100, 2.4, 6], [0, 9, 0], MAT.chrome, 0.6),
    box([4, 9, 18], [-48, 4.5, 0], MAT.frame, 0.6),
    box([12, 14, 16], [44, 7, 0], MAT.frame, 1),
    cyl(10, 8, [48, 14, 0], 'z', MAT.shroud, 36),
    cyl(10.2, 1.2, [48, 14, 4.2], 'z', MAT.blue, 36),
    pad([12, 3, 12], [-10, 12.5, 0]),
    box([8, 2, 7], [32, 14, -5], MAT.rubber, 0.3, [0, 0, 40]),
    box([8, 2, 7], [32, 14, 5], MAT.rubber, 0.3, [0, 0, 40]),
    tube([44, 18, 0], [38, 20, 0], 0.25, MAT.cable),
    handle([38, 20, -8], [38, 20, 8], 1.1),
    tube([40, 14, 0], [46, 40, 0], 1.2, MAT.frame),
    consoleScreen([46, 44, 0], 10, 7, -20)
  );

B.elliptical = () =>
  group(
    box([70, 4, 24], [0, 2, 0], MAT.frame, 1),
    cyl(10, 8, [-28, 16, 0], 'z', MAT.shroud, 32),
    box([20, 2, 7], [-2, 14, -6], MAT.rubber, 0.3),
    box([20, 2, 7], [-2, 10, 6], MAT.rubber, 0.3),
    tube([-26, 16, -6], [-2, 14, -6], 1.2, MAT.frameLight),
    tube([-26, 16, 6], [-2, 10, 6], 1.2, MAT.frameLight),
    tube([22, 4, 0], [24, 52, 0], 2.2),
    tube([24, 40, -9], [18, 70, -11], 1.2, MAT.frameLight),
    tube([24, 40, 9], [22, 70, 11], 1.2, MAT.frameLight),
    handle([18, 60, -11], [18, 72, -11], 1.1),
    handle([22, 60, 11], [22, 72, 11], 1.1),
    tube([4, 14, -6], [24, 40, -9], 1, MAT.frameLight),
    tube([4, 10, 6], [24, 40, 9], 1, MAT.frameLight),
    consoleScreen([26, 58, 0], 12, 8, -25)
  );

B['stair-climber'] = () => {
  const g = group(box([44, 4, 34], [0, 2, 0], MAT.frame, 0.8));
  for (let i = 0; i < 4; i++) g.add(box([10, 2.4, 26], [-14 + i * 9, 8 + i * 9, 0], MAT.rubber, 0.4), box([10, 9, 1], [-9 + i * 9, 4 + i * 9, 0], MAT.frame, 0.3));
  g.add(box([4, 70, 34], [24, 35, 0], MAT.shroud, 1));
  g.add(tube([22, 34, -16], [6, 56, -16], 1.3), tube([22, 34, 16], [6, 56, 16], 1.3));
  g.add(handle([6, 56, -16], [-2, 56, -16], 1.1), handle([6, 56, 16], [-2, 56, 16], 1.1));
  g.add(consoleScreen([22, 66, 0], 14, 9, -30));
  return g;
};

B['ski-erg'] = () =>
  group(
    box([40, 2, 30], [6, 1, 0], MAT.frame, 0.6),
    box([12, 1.4, 22], [-4, 2.6, 0], MAT.rubber, 0.3),
    box([8, 96, 8], [20, 48, 0], MAT.frame, 1.2),
    cyl(9, 6, [20, 70, 0], 'x', MAT.shroud, 32),
    cyl(9.2, 1, [16.6, 70, 0], 'x', MAT.green, 32),
    tube([16, 92, -4], [10, 76, -8], 0.25, MAT.cable),
    tube([16, 92, 4], [10, 76, 8], 0.25, MAT.cable),
    handle([10, 76, -8], [10, 68, -8], 1.1),
    handle([10, 76, 8], [10, 68, 8], 1.1),
    consoleScreen([16, 86, 0], 10, 7, -10)
  );

// ----- Modèle générique si une machine n'a pas encore de dessin -------------------------------
function generic(type) {
  if (type === 'cardio') return B.treadmill();
  if (type === 'free_weight') return B.dumbbells();
  if (type === 'accessory') return B['medicine-ball']();
  if (type === 'bench_rack') return B['flat-bench']();
  return group(stackFrame(-24, -20, 76), seatAndBack({ seatX: 0, seatY: 20, backAngle: 6, backH: 32, backX: -8 }));
}

export function buildMachine(id, type) {
  const g = (B[id] ?? (() => generic(type)))();
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

export const MACHINE_IDS = Object.keys(B);
