// Animations des exercices pour le bonhomme 3D.
//
// Chaque pose part de la pose 2D de l'app (poses2d.json : vue de profil, angles en degrés) :
//   t       angle du buste (0 = debout, 90 = penché en avant à l'horizontale, -90 = allongé sur le dos)
//   a, a2   bras proche / bras éloigné : [angle du bras, angle de l'avant-bras], absolus
//           (0 = vers le bas, 90 = vers l'avant, 180 = vers le haut, -90 = vers l'arrière)
//   l, l2   jambe proche / éloignée : [cuisse, tibia], mêmes conventions
//   hip     position du bassin [x, y] (y vers le bas)
// Paramètres 3D en plus (nombre pour les deux côtés, ou [proche, éloigné]) :
//   au, af  écartement des bras / avant-bras sur les côtés (abduction, degrés)
//   hab     ouverture horizontale des bras (écarté de la poitrine, degrés)
//   lu      écartement des cuisses vers le côté (debout), lhab : ouverture des cuisses (assis)
//   twist   rotation du buste autour de la verticale ; sh : haussement d'épaules ; fa : pointe de pied
//
// Mouvement : la pose 2D est la position « B » ; « a » décrit l'autre extrémité du mouvement (position A).
//   b       corrections de la position B
//   root    point qui ne bouge pas (F pied proche, F2, H main proche, H2, S épaules, K genou ; défaut : bassin)
//   ik      points qui restent fixes et que les membres rejoignent (ex. ['H', 'H2'] : mains au sol)
//   follow  'arms' : les bras suivent l'inclinaison du buste
//   cycle   mouvement continu (course, vélo) ; mirror : le côté éloigné est en décalage d'une demi-période
//   hold    posture tenue (étirements, gainage) : simple respiration
//   speed   durée d'un aller-retour en secondes
//   attach  accessoires accrochés à un point du corps (ex. { box: 'F' })

import POSES_2D from './poses2d.json';

const swapSides = (p) => ({ a: p.a2, a2: p.a, l: p.l2, l2: p.l });

const SEATED_LEGS = { l: [88, 2], l2: [92, 4] };
const SEAT = [
  { k: 'pad', x: -7, y: -30, w: 5, h: 32 },
  { k: 'bench', x: -6, y: 2, w: 16 },
  { k: 'floor' }
];

// Nouvelles poses (servent aussi de schéma 2D dans les listes de l'app).
export const NEW_POSES_2D = {
  incline_press_machine: { t: -25, a: [84, 96], a2: [88, 98], ...SEATED_LEGS, props: [{ k: 'pad', x: -18, y: -30, w: 5, h: 32 }, { k: 'bench', x: -6, y: 2, w: 16 }, { k: 'bar', at: 'H', vertical: true, len: 14 }, { k: 'floor' }] },
  lateral_raise_seated: { t: -4, a: [40, 50], a2: [36, 46], ...SEATED_LEGS, props: SEAT },
  preacher_curl: { t: 22, a: [62, 160], a2: [66, 164], ...SEATED_LEGS, props: [{ k: 'pad', x: 14, y: -26, w: 10, h: 14 }, { k: 'bench', x: -6, y: 2, w: 16 }, { k: 'bar', at: 'H', vertical: true, len: 12 }, { k: 'floor' }] },
  triceps_machine: { t: -2, a: [72, 72], a2: [76, 76], ...SEATED_LEGS, props: [{ k: 'pad', x: 12, y: -24, w: 12, h: 6 }, { k: 'bench', x: -6, y: 2, w: 16 }, { k: 'floor' }] },
  machine_crunch: { t: 32, a: [120, 60], a2: [124, 64], ...SEATED_LEGS, props: SEAT },
  torso_rotation: { t: -2, a: [80, 92], a2: [84, 96], ...SEATED_LEGS, props: [{ k: 'bench', x: -6, y: 2, w: 16 }, { k: 'floor' }] },
  seated_calf_raise: { t: -2, a: [30, 60], a2: [34, 64], l: [88, 0], l2: [92, 2], props: [{ k: 'bench', x: -6, y: 2, w: 16 }, { k: 'pad', x: 12, y: -6, w: 14, h: 4 }, { k: 'box', x: 14, y: 20, w: 12, h: 4 }, { k: 'floor' }] },
  tbar_row: { t: 50, a: [-30, 40], a2: [-34, 36], l: [30, -10], l2: [24, -12], props: [{ k: 'plate', at: 'H', r: 9 }, { k: 'floor' }] },
  landmine_press: { t: 6, a: [140, 148], a2: [-8, -4], l: [26, 0], l2: [-22, -8], props: [{ k: 'plate', at: 'H', r: 7 }, { k: 'floor' }] },
  decline_press: { t: -104, a: [178, 180], a2: [182, 180], l: [60, 10], l2: [66, 12], props: [{ k: 'bench', x: -36, y: 4, w: 42 }, { k: 'plate', at: 'H', r: 6 }, { k: 'floor' }] },
  decline_crunch: { t: -70, a: [140, 60], a2: [144, 64], l: [60, 10], l2: [66, 12], props: [{ k: 'bench', x: -36, y: 4, w: 42 }, { k: 'floor' }] },
  battle_ropes: { t: 18, a: [70, 80], a2: [20, 30], l: [44, -20], l2: [38, -22], props: [{ k: 'band', from: 'H', to: 'H2' }, { k: 'floor' }] },
  suspension_row: { t: -30, a: [118, 120], a2: [122, 124], l: [30, 30], l2: [32, 32], props: [{ k: 'cable', at: 'H', from: [56, -96] }, { k: 'floor' }] },
  air_bike: { t: 24, a: [60, 80], a2: [30, 60], l: [72, -10], l2: [36, -24], props: [{ k: 'bench', x: -6, y: 0, w: 12 }, { k: 'wheel', x: 26, y: 18, r: 14 }, { k: 'floor' }] },
  ski_erg: { t: 4, a: [168, 176], a2: [172, 178], l: [6, 0], l2: [-4, 0], props: [{ k: 'cable', at: 'H', from: [22, -70] }, { k: 'floor' }] },
  ball_slam: { t: -4, a: [172, 180], a2: [176, 182], l: [6, 0], l2: [-6, 0], props: [{ k: 'floor' }] },
  glute_kickback: { t: 68, a: [70, 160], a2: [74, 164], l: [-60, -50], l2: [8, 0], props: [{ k: 'pad', x: 26, y: -22, w: 14, h: 6 }, { k: 'floor' }] }
};

const M = {
  stand: { hold: true },

  // Pectoraux
  bench_press: { a: { a: [14, 178], a2: [16, 178] }, attach: { plate: 'H' } },
  incline_press: { a: { a: [-18, 166], a2: [-16, 168] } },
  incline_press_machine: { a: { a: [-40, 100], a2: [-38, 102] } },
  chest_press_seated: { a: { a: [-48, 88], a2: [-46, 90] } },
  decline_press: { a: { a: [24, 178], a2: [26, 178] } },
  pec_deck: { b: { a: [90, 90], a2: [90, 90] }, a: { hab: 80 } },
  cable_fly: { b: { a: [80, 86], a2: [80, 86] }, a: { a: [95, 100], a2: [95, 100], hab: 75 } },
  fly_lying: { b: { a: [180, 180], a2: [180, 180] }, a: { au: 72, af: 80 } },
  pushup: { root: 'F', ik: ['H', 'H2'], a: { t: 86, l: [-86, -86], l2: [-87, -87] } },
  pushup_incline: { root: 'F', ik: ['H', 'H2'], a: { t: 74, l: [-74, -74], l2: [-75, -75] } },
  dip: { root: 'H', a: { a: [2, 2], a2: [0, 0], t: 8 } },

  // Dos
  pulldown: { a: { a: [-6, 168], a2: [-8, 166], t: -16 } },
  pullup: { root: 'H', a: { a: [6, 176], a2: [4, 174], l: [20, -10], l2: [14, -16] } },
  row_seated: { a: { a: [82, 84], a2: [80, 82], t: 12 } },
  row_bent: { a: { a: [2, 2], a2: [0, 0] } },
  tbar_row: { a: { a: [0, 0], a2: [-2, -2] } },
  row_one_arm: { a: { a: [0, 2] } },
  row_inverted: { root: 'F', ik: ['H', 'H2'], a: { t: -58, l: [122, 122], l2: [124, 124] } },
  suspension_row: { root: 'F', ik: ['H', 'H2'], a: { t: -12, l: [12, 12], l2: [14, 14] } },
  straight_arm_pulldown: { a: { a: [-6, -6], a2: [-8, -8] } },
  face_pull: { a: { a: [92, 92], a2: [90, 90] } },
  back_extension: { follow: 'arms', a: { t: 150 } },
  deadlift: { root: 'F', a: { t: 2, l: [2, 0], l2: [0, 0], a: [-2, -2], a2: [-4, -4] } },
  rdl: { root: 'F', a: { t: 4, l: [4, 0], l2: [2, 0], a: [-2, 0], a2: [-4, -2] } },
  band_pull_apart: { b: { a2: [90, 90] }, a: { hab: 85 } },
  shrug: { b: { sh: 4 }, a: { sh: 0 } },

  // Épaules et bras
  overhead_press: { a: { a: [26, 172], a2: [24, 170] } },
  seated_press: { b: { a: [176, 180], a2: [176, 180], au: 12 }, a: { a: [0, 180], a2: [0, 180], au: 82, af: 0 } },
  landmine_press: { a: { a: [24, 170] } },
  lateral_raise: { b: { a: [0, 0], a2: [0, 0], au: 84, af: 80 }, a: { au: 8, af: 8 } },
  lateral_raise_seated: { b: { a: [0, 0], a2: [0, 0], au: 84, af: 60 }, a: { au: 8, af: 20 } },
  front_raise: { b: { a: [90, 90], a2: [90, 90] }, a: { a: [4, 4], a2: [4, 4] } },
  rear_fly: { b: { a: [0, 0], a2: [0, 0], au: 80, af: 80 }, a: { au: 6, af: 6 } },
  reverse_fly_seated: { b: { a: [90, 90], a2: [90, 90], hab: 82 }, a: { hab: 0 } },
  curl: { b: { a2: [2, 150] }, a: { a: [2, 6], a2: [0, 6] } },
  preacher_curl: { a: { a: [62, 72], a2: [66, 76] } },
  triceps_pushdown: { a: { a: [6, 150], a2: [4, 148] } },
  triceps_machine: { a: { a: [72, 168], a2: [76, 170] } },
  overhead_extension: { a: { a: [172, 330], a2: [176, 334] } },
  skullcrusher: { a: { a: [165, 180], a2: [168, 180] } },
  bench_dip: { root: 'H', a: { a: [-8, -4], a2: [-10, -6] } },
  wrist_curl: { a: { a: [30, 80], a2: [26, 76] }, speed: 1.8 },

  // Jambes
  squat: { root: 'F', follow: 'arms', a: { t: 6, l: [4, 0], l2: [2, 0] } },
  goblet_squat: { root: 'F', follow: 'arms', a: { t: 2, l: [4, 0], l2: [2, 0] } },
  bw_squat: { root: 'F', a: { t: 2, l: [4, 0], l2: [2, 0] } },
  deep_squat: { hold: true },
  leg_press: { a: { l: [118, 116], l2: [120, 118] }, attach: { box: 'F' } },
  leg_extension: { b: { l2: [90, 80] }, a: { l: [90, 4], l2: [90, 4] }, attach: { roller: 'F' } },
  leg_curl_lying: { b: { l2: [92, 210] }, a: { l: [92, 92], l2: [92, 92] }, attach: { roller: 'F' } },
  leg_curl_seated: { b: { l2: [90, -20] }, a: { l: [90, 82], l2: [90, 82] }, attach: { roller: 'F' } },
  lunge: { root: 'F', ik: ['F2'], a: { t: 2, l: [24, 8], l2: [-16, -12] } },
  split_squat: { root: 'F', ik: ['F2'], a: { t: 4, l: [26, 6], l2: [-22, -40] } },
  step_up: { root: 'F', a: { t: 2, l: [2, 0], l2: [60, -6] } },
  hip_thrust: { root: 'S', ik: ['F', 'F2'], a: { t: -55 }, attach: { plate: 'P' } },
  glute_bridge: { root: 'S', ik: ['F', 'F2'], follow: 'arms', a: { t: -92 } },
  glute_kickback: { root: 'F2', a: { l: [40, -70] } },
  calf_raise: { b: { fa: 34 }, a: { hip: [0, 0], fa: 0 } },
  seated_calf_raise: { b: { fa: 30 }, a: { fa: -12 } },
  hip_abduction: { a: { lhab: 32 } },
  lateral_walk: { b: { lu: [4, 4] }, a: { lu: [20, 4] }, speed: 1.6 },
  swing: { root: 'F', a: { t: 62, l: [28, -14], l2: [22, -16], a: [-22, -18], a2: [-26, -22] } },
  jump: { a: { t: 34, hip: [-4, 16], l: [80, -30], l2: [76, -32], a: [-40, -30], a2: [-44, -34] }, speed: 1.4 },

  // Gainage et abdominaux
  plank: { hold: true },
  side_plank: { hold: true },
  crunch: { follow: 'arms', a: { t: -86 } },
  machine_crunch: { follow: 'arms', a: { t: -4 } },
  decline_crunch: { follow: 'arms', a: { t: -108 } },
  hanging_knee_raise: { root: 'H', a: { l: [6, 0], l2: [2, -4] } },
  dead_bug: { b: { a: [180, 180], a2: [180, 180], l: [180, 90], l2: [180, 90] }, a: { a: [246, 246], l2: [104, 100] } },
  bird_dog: { a: { a2: [2, 2], l2: [0, -90] } },
  ab_rollout: { root: 'K', a: { t: 76, a: [150, 150], a2: [148, 148] }, attach: { wheel: 'H' } },
  russian_twist: { b: { twist: 38 }, a: { twist: -38 } },
  torso_rotation: { b: { twist: 40 }, a: { twist: -40 } },
  pallof: { a: { a: [-24, 128], a2: [-26, 126] } },

  // Cardio et échauffement
  run: { cycle: true, mirror: true, speed: 0.7, a: swapSides(POSES_2D.run) },
  walk: { cycle: true, mirror: true, speed: 1.2, a: swapSides(POSES_2D.walk) },
  carry: { cycle: true, mirror: true, speed: 1.2, a: { l: [-16, -10], l2: [24, -6] }, b: { a: [4, 4], a2: [-4, -4] } },
  bike: { cycle: true, mirror: true, speed: 0.9, a: { l: [36, -24], l2: [72, -10] } },
  air_bike: { cycle: true, mirror: true, speed: 0.9, a: { l: [36, -24], l2: [72, -10], a: [30, 60], a2: [60, 80] } },
  elliptical: { cycle: true, mirror: true, speed: 1.1, a: swapSides(POSES_2D.elliptical) },
  stairs: { cycle: true, mirror: true, speed: 1.1, a: { l: [-4, 0], l2: [60, -10] } },
  high_knees: { cycle: true, mirror: true, speed: 0.6, a: swapSides(POSES_2D.high_knees) },
  mountain_climber: { cycle: true, mirror: true, speed: 0.7, root: 'H', a: { l: [-72, -72], l2: [40, -70] } },
  battle_ropes: { cycle: true, mirror: true, speed: 0.5, a: { a: [20, 30], a2: [70, 80] } },
  rower: { root: 'F', a: { t: -30, l: [90, 88], l2: [92, 90], a: [-40, 100], a2: [-42, 98] }, attach: { bench: 'P' }, speed: 2.2 },
  ski_erg: { root: 'F', a: { t: 52, l: [30, -10], l2: [26, -12], a: [-6, -4], a2: [-8, -6] }, speed: 1.6 },
  ball_slam: { root: 'F', a: { t: 62, l: [40, -16], l2: [36, -18], a: [40, 40], a2: [38, 38] }, attach: { ball: 'H' }, speed: 1.4 },
  jump_rope: { a: { hip: [0, 0] }, speed: 0.5 },
  jumping_jack: { b: { a: [0, 0], a2: [0, 0], au: 160, af: 166, lu: 16, l: [0, 0], l2: [0, 0], hip: [0, -3] }, a: { au: 8, af: 8, lu: 3, hip: [0, 0] }, speed: 0.9 },
  burpee: { root: 'H', a: { t: 40, l: [70, -40], l2: [66, -42] }, speed: 1.6 },
  arm_circles: { cycle: true, b: { a: [0, 0], a2: [0, 0], au: 88, af: 88 }, a: { a: [24, 24], a2: [24, 24], au: 80, af: 80 }, speed: 0.8 },
  leg_swing: { root: 'F2', a: { l: [-34, -34] } },
  inchworm: { root: 'F', a: { t: 78, a: [2, 0], a2: [0, -2], l: [-78, -78], l2: [-79, -79] }, speed: 2.6 },
  cat_cow: { a: { t: 82 }, speed: 3 },
  lunge_twist: { b: { twist: 30 }, a: { a2: [24, 24], twist: 0 }, speed: 2.6 },
  open_book: { a: { a2: [92, 92] }, speed: 3 },
  band_dislocate: { b: { a: [240, 240], a2: [240, 240], au: 28 }, a: { a: [70, 70], a2: [70, 70], au: 28 }, speed: 2.4 },
  ankle_mobility: { a: { l: [76, 40] }, speed: 2 },

  // Récupération (le rouleau reste au sol, le corps roule dessus)
  foam_roll_quads: { a: { hip: [-8, 0] }, speed: 2.4 },
  foam_roll_back: { a: { hip: [-8, 0] }, speed: 2.4 },
  foam_roll_calves: { a: { hip: [-8, 0] }, speed: 2.4 }
};

const DEFAULT_SPEED = 2.4;

export function getMotion(poseKey) {
  const base = POSES_2D[poseKey] ?? NEW_POSES_2D[poseKey] ?? POSES_2D.stand;
  const motion = M[poseKey] ?? { hold: true };
  const { props = [], ...b2d } = base;
  const B = { hip: [0, 0], ...b2d, ...(motion.b ?? {}) };
  const A = motion.hold
    ? { ...B, t: B.t + (B.t < -45 ? -2 : 2) }
    : { ...B, ...(motion.a ?? {}) };
  return {
    A,
    B,
    props,
    root: motion.root ?? null,
    ik: motion.ik ?? [],
    follow: motion.follow ?? null,
    cycle: Boolean(motion.cycle),
    mirror: Boolean(motion.mirror),
    hold: Boolean(motion.hold),
    attach: motion.attach ?? {},
    speed: motion.speed ?? (motion.hold ? 4 : DEFAULT_SPEED)
  };
}

export const ALL_POSES_2D = { ...POSES_2D, ...NEW_POSES_2D };
