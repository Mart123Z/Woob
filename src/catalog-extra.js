// Machines et exercices ajoutés au catalogue d'origine de WOOB.
// Même format que vendor/localApi-demo.js : chaque équipement et chaque exercice a un id unique,
// des textes en français et en anglais, et une « pose » (animation 3D et schéma 2D, voir src/woob3d/poses.js).

const eq = (id, type, fr, en, dfr, den) => ({
  id,
  type,
  name: { fr, en },
  description: { fr: dfr, en: den },
  active: true
});

export const EXTRA_EQUIPMENT = [
  eq('incline-chest-press-machine', 'machine', 'Presse inclinée (machine)', 'Incline chest press machine',
    'Machine guidée pour pousser vers le haut et l’avant, dossier incliné.', 'Guided machine to press up and forward from an inclined backrest.'),
  eq('lateral-raise-machine', 'machine', 'Élévations latérales (machine)', 'Lateral raise machine',
    'Machine assise avec bras pivotants pour lever les coudes sur les côtés.', 'Seated machine with pivoting arms to raise the elbows out to the sides.'),
  eq('biceps-curl-machine', 'machine', 'Curl biceps (machine)', 'Biceps curl machine',
    'Machine assise avec pupitre et poignées pour plier les coudes.', 'Seated machine with an arm pad and handles to bend the elbows.'),
  eq('triceps-extension-machine', 'machine', 'Extension triceps (machine)', 'Triceps extension machine',
    'Machine assise pour tendre les coudes, bras posés sur un pupitre.', 'Seated machine to straighten the elbows with the arms on a pad.'),
  eq('ab-crunch-machine', 'machine', 'Crunch (machine)', 'Ab crunch machine',
    'Machine assise pour enrouler le buste contre résistance.', 'Seated machine to curl the torso forward against resistance.'),
  eq('rotary-torso-machine', 'machine', 'Rotation du buste (machine)', 'Rotary torso machine',
    'Machine assise pour tourner le buste contre résistance.', 'Seated machine to rotate the torso against resistance.'),
  eq('hip-thrust-machine', 'machine', 'Hip thrust (machine)', 'Hip thrust machine',
    'Machine avec dossier et ceinture rembourrée pour pousser le bassin vers le haut.', 'Machine with a back pad and padded belt to drive the hips up.'),
  eq('glute-kickback-machine', 'machine', 'Kickback fessiers (machine)', 'Glute kickback machine',
    'Machine avec appui pour les avant-bras et plateau pour pousser une jambe en arrière.', 'Machine with forearm support and a foot plate to push one leg back.'),
  eq('seated-calf-raise-machine', 'machine', 'Mollets assis (machine)', 'Seated calf raise machine',
    'Machine assise avec rouleaux sur les genoux pour lever les talons.', 'Seated machine with knee pads to raise the heels.'),
  eq('t-bar-row', 'machine', 'Rowing barre T', 'T-bar row',
    'Barre fixée au sol par une extrémité, avec poignées et support de poitrine.', 'Bar anchored at one end with handles and a chest support.'),
  eq('glute-ham-developer', 'bench_rack', 'Banc GHD (fessiers-ischios)', 'Glute-ham developer (GHD)',
    'Banc avec appui des cuisses et blocage des chevilles pour les extensions du dos et les relevés.', 'Bench with a thigh pad and ankle hold for back extensions and glute-ham raises.'),
  eq('preacher-bench', 'bench_rack', 'Pupitre à biceps', 'Preacher curl bench',
    'Banc avec pupitre incliné pour isoler les biceps.', 'Bench with an angled arm pad to isolate the biceps.'),
  eq('decline-bench', 'bench_rack', 'Banc déclinable', 'Decline bench',
    'Banc incliné tête en bas avec maintien des jambes.', 'Head-down bench with a leg hold.'),
  eq('trap-bar', 'free_weight', 'Barre hexagonale (trap bar)', 'Trap bar',
    'Barre hexagonale dans laquelle on se place, poignées sur les côtés.', 'Hexagonal bar you stand inside, with handles at your sides.'),
  eq('landmine', 'free_weight', 'Landmine', 'Landmine',
    'Barre dont une extrémité pivote dans un socle au sol.', 'Barbell with one end pivoting in a floor sleeve.'),
  eq('battle-ropes', 'accessory', 'Cordes ondulatoires', 'Battle ropes',
    'Corde lourde attachée à un point fixe, qu’on fait onduler.', 'Heavy rope anchored at the middle that you wave.'),
  eq('suspension-trainer', 'accessory', 'Sangles de suspension', 'Suspension trainer',
    'Sangles réglables accrochées en hauteur, avec poignées.', 'Adjustable straps anchored overhead, with handles.'),
  eq('air-bike', 'cardio', 'Air bike', 'Air bike',
    'Vélo à ventilateur avec bras mobiles : plus tu pousses, plus c’est dur.', 'Fan bike with moving arms: the harder you push, the harder it gets.'),
  eq('ski-erg', 'cardio', 'Ergomètre ski', 'Ski ergometer',
    'Machine debout où l’on tire deux poignées vers le bas, comme en ski de fond.', 'Standing machine where you pull two handles down, like cross-country skiing.')
];

// Valeurs par défaut des séries selon le type de suivi (identiques au catalogue d'origine).
const TRACKING = {
  load_reps: { sets: 3, reps: 10, durationSec: null, distanceM: null, load: null, loadUnit: 'kg' },
  reps: { sets: 3, reps: 10, durationSec: null, distanceM: null, load: null, loadUnit: 'kg' },
  duration: { sets: 2, reps: null, durationSec: 30, distanceM: null, load: null, loadUnit: 'kg' },
  cardio: { sets: 1, reps: null, durationSec: 1200, distanceM: null, load: null, loadUnit: 'kg' }
};
const T = (p) => ({ fr: p[0], en: p[1] });
const L = (list) => ({ fr: list.map((p) => p[0]), en: list.map((p) => p[1]) });

function ex(i) {
  return {
    id: i.id,
    category: i.cat,
    movement: i.mv,
    tracking: i.tr,
    equipment: i.eq,
    primary: i.p,
    secondary: i.s,
    pose: i.pose,
    name: T(i.name),
    description: T(i.desc),
    start: T(i.start),
    steps: L(i.steps),
    mistakes: L(i.mistakes),
    safety: L(i.safety),
    setup: i.setup ? T(i.setup) : undefined,
    variants: i.variants ?? [],
    defaults: { ...TRACKING[i.tr], ...i.d },
    active: true
  };
}

export const EXTRA_EXERCISES = [
  ex({
    id: 'incline-machine-press', cat: 'strength', mv: 'push_horizontal', tr: 'load_reps',
    eq: ['incline-chest-press-machine'], p: ['chest'], s: ['front_delts', 'triceps'], pose: 'incline_press_machine',
    name: ['Presse inclinée à la machine', 'Incline machine press'],
    desc: ['Développé incliné guidé pour le haut des pectoraux.', 'Guided incline press for the upper chest.'],
    start: ['Dos contre le dossier, poignées à hauteur du haut de la poitrine.', 'Back against the pad, handles level with the upper chest.'],
    steps: [
      ['Pousse les poignées vers le haut et l’avant jusqu’à tendre les bras.', 'Press the handles up and forward until the arms are straight.'],
      ['Reviens lentement jusqu’à sentir l’étirement des pectoraux.', 'Return slowly until you feel a stretch in the chest.']
    ],
    mistakes: [['Décoller le dos du dossier.', 'Lifting the back off the pad.'], ['Verrouiller brutalement les coudes.', 'Snapping the elbows straight.']],
    safety: [['Règle le siège pour que les poignées arrivent sous les épaules.', 'Set the seat so the handles start just below shoulder level.']],
    variants: ['machine-chest-press', 'incline-dumbbell-press'], d: { sets: 3, reps: 10 }
  }),
  ex({
    id: 'machine-lateral-raise', cat: 'strength', mv: 'isolation_upper', tr: 'load_reps',
    eq: ['lateral-raise-machine'], p: ['side_delts'], s: ['traps'], pose: 'lateral_raise_seated',
    name: ['Élévations latérales à la machine', 'Machine lateral raise'],
    desc: ['Élévations des bras sur les côtés, trajectoire guidée.', 'Side arm raises on a guided path.'],
    start: ['Assis, coudes contre les coussins, épaules basses.', 'Seated, elbows against the pads, shoulders down.'],
    steps: [
      ['Monte les coudes sur les côtés jusqu’à hauteur d’épaules.', 'Raise the elbows out to shoulder height.'],
      ['Redescends en contrôlant sur 2 secondes.', 'Lower under control over 2 seconds.']
    ],
    mistakes: [['Hausser les épaules.', 'Shrugging the shoulders.'], ['Prendre de l’élan avec le buste.', 'Swinging with the torso.']],
    safety: [['Aligne l’axe de la machine avec tes épaules.', 'Line up the machine’s pivot with your shoulders.']],
    variants: ['dumbbell-lateral-raise', 'cable-lateral-raise'], d: { sets: 3, reps: 12 }
  }),
  ex({
    id: 'machine-biceps-curl', cat: 'strength', mv: 'isolation_upper', tr: 'load_reps',
    eq: ['biceps-curl-machine'], p: ['biceps'], s: ['forearms'], pose: 'preacher_curl',
    name: ['Curl biceps à la machine', 'Machine biceps curl'],
    desc: ['Flexion des coudes, bras calés sur un pupitre.', 'Elbow flexion with the arms braced on a pad.'],
    start: ['Assis, dessous des bras à plat sur le pupitre, poignées en main.', 'Seated, back of the arms flat on the pad, handles in hand.'],
    steps: [
      ['Plie les coudes pour amener les poignées vers les épaules.', 'Bend the elbows to bring the handles towards the shoulders.'],
      ['Redescends jusqu’à presque tendre les bras.', 'Lower until the arms are almost straight.']
    ],
    mistakes: [['Décoller les coudes du pupitre.', 'Lifting the elbows off the pad.']],
    safety: [['Ne tends pas complètement les bras sous la charge.', 'Do not fully lock out under load.']],
    variants: ['preacher-curl', 'dumbbell-curl'], d: { sets: 3, reps: 12 }
  }),
  ex({
    id: 'preacher-curl', cat: 'strength', mv: 'isolation_upper', tr: 'load_reps',
    eq: ['preacher-bench', 'ez-bar'], p: ['biceps'], s: ['forearms'], pose: 'preacher_curl',
    name: ['Curl au pupitre', 'Preacher curl'],
    desc: ['Curl à la barre EZ, bras posés sur le pupitre : pas de triche possible.', 'EZ-bar curl with the arms on the pad: no cheating possible.'],
    start: ['Aisselles contre le haut du pupitre, barre en main, bras presque tendus.', 'Armpits against the top of the pad, bar in hand, arms almost straight.'],
    steps: [
      ['Monte la barre en pliant les coudes.', 'Curl the bar up by bending the elbows.'],
      ['Redescends lentement, sans tendre brutalement.', 'Lower slowly without snapping straight.']
    ],
    mistakes: [['Lever les fesses du siège.', 'Lifting off the seat.'], ['Descente trop rapide.', 'Lowering too fast.']],
    safety: [['Commence léger : le bas du mouvement sollicite fort le coude.', 'Start light: the bottom position loads the elbow.']],
    variants: ['machine-biceps-curl', 'ez-bar-curl'], d: { sets: 3, reps: 10 }
  }),
  ex({
    id: 'machine-triceps-extension', cat: 'strength', mv: 'isolation_upper', tr: 'load_reps',
    eq: ['triceps-extension-machine'], p: ['triceps'], s: [], pose: 'triceps_machine',
    name: ['Extension triceps à la machine', 'Machine triceps extension'],
    desc: ['Extension des coudes, bras posés sur un pupitre.', 'Elbow extension with the arms on a pad.'],
    start: ['Assis, coudes sur le pupitre, poignées près du visage.', 'Seated, elbows on the pad, handles near your face.'],
    steps: [
      ['Pousse les poignées vers le bas et l’avant jusqu’à tendre les bras.', 'Push the handles down and forward until the arms are straight.'],
      ['Reviens en contrôle.', 'Return under control.']
    ],
    mistakes: [['Écarter les coudes.', 'Flaring the elbows.']],
    safety: [['Règle le siège pour aligner tes coudes sur l’axe de rotation.', 'Set the seat so your elbows line up with the pivot.']],
    variants: ['triceps-pushdown', 'skull-crusher'], d: { sets: 3, reps: 12 }
  }),
  ex({
    id: 'machine-crunch', cat: 'strength', mv: 'core', tr: 'load_reps',
    eq: ['ab-crunch-machine'], p: ['abs'], s: ['obliques'], pose: 'machine_crunch',
    name: ['Crunch à la machine', 'Machine crunch'],
    desc: ['Enroulement du buste chargé pour les abdominaux.', 'Loaded torso curl for the abs.'],
    start: ['Assis, pieds calés, poignées ou coussins contre la poitrine.', 'Seated, feet hooked, handles or pads against the chest.'],
    steps: [
      ['Enroule le buste vers les cuisses en expirant.', 'Curl the torso towards the thighs as you breathe out.'],
      ['Reviens lentement sans relâcher la tension.', 'Return slowly without losing tension.']
    ],
    mistakes: [['Tirer avec les bras.', 'Pulling with the arms.'], ['Bouger seulement les hanches.', 'Only hinging at the hips.']],
    safety: [['Garde une amplitude confortable pour le bas du dos.', 'Keep a range that feels fine for the lower back.']],
    variants: ['crunch', 'dead-bug'], d: { sets: 3, reps: 15 }
  }),
  ex({
    id: 'machine-torso-rotation', cat: 'strength', mv: 'core', tr: 'load_reps',
    eq: ['rotary-torso-machine'], p: ['obliques'], s: ['abs'], pose: 'torso_rotation',
    name: ['Rotation du buste à la machine', 'Machine torso rotation'],
    desc: ['Rotation contrôlée du buste pour les obliques.', 'Controlled torso rotation for the obliques.'],
    start: ['Assis, jambes calées, bras contre les appuis, buste droit.', 'Seated, legs locked in, arms on the pads, torso upright.'],
    steps: [
      ['Tourne le buste d’un côté en gardant les hanches fixes.', 'Turn the torso to one side keeping the hips still.'],
      ['Reviens au centre lentement, puis change de côté.', 'Return slowly to the centre, then switch sides.']
    ],
    mistakes: [['Tourner trop vite ou trop loin.', 'Turning too fast or too far.']],
    safety: [['Choisis une charge légère et une amplitude sans douleur.', 'Use a light load and a pain-free range.']],
    variants: ['russian-twist', 'pallof-press'], d: { sets: 3, reps: 12 }
  }),
  ex({
    id: 'machine-hip-thrust', cat: 'strength', mv: 'hinge', tr: 'load_reps',
    eq: ['hip-thrust-machine'], p: ['glutes'], s: ['hamstrings'], pose: 'hip_thrust',
    name: ['Hip thrust à la machine', 'Machine hip thrust'],
    desc: ['Poussée du bassin guidée, plus simple à installer qu’avec une barre.', 'Guided hip drive, easier to set up than with a barbell.'],
    start: ['Haut du dos contre le dossier, ceinture sur les hanches, pieds à plat.', 'Upper back on the pad, belt over the hips, feet flat.'],
    steps: [
      ['Pousse le bassin vers le haut jusqu’à aligner épaules, hanches et genoux.', 'Drive the hips up until shoulders, hips and knees line up.'],
      ['Serre les fessiers une seconde puis redescends.', 'Squeeze the glutes for a second, then lower.']
    ],
    mistakes: [['Cambrer le bas du dos en haut.', 'Arching the lower back at the top.']],
    safety: [['Garde le menton rentré pendant tout le mouvement.', 'Keep the chin tucked throughout.']],
    variants: ['hip-thrust', 'glute-bridge'], d: { sets: 3, reps: 10 }
  }),
  ex({
    id: 'machine-glute-kickback', cat: 'strength', mv: 'isolation_lower', tr: 'load_reps',
    eq: ['glute-kickback-machine'], p: ['glutes'], s: ['hamstrings'], pose: 'glute_kickback',
    name: ['Kickback fessiers à la machine', 'Machine glute kickback'],
    desc: ['Extension de hanche jambe par jambe.', 'Single-leg hip extension.'],
    start: ['Avant-bras sur l’appui, un pied sur le plateau, dos plat.', 'Forearms on the support, one foot on the plate, back flat.'],
    steps: [
      ['Pousse la jambe vers l’arrière et le haut en serrant le fessier.', 'Push the leg back and up while squeezing the glute.'],
      ['Reviens sans laisser la charge retomber.', 'Return without letting the weight drop.']
    ],
    mistakes: [['Cambrer le dos pour monter plus haut.', 'Arching the back to go higher.']],
    safety: [['Garde le bassin face à la machine.', 'Keep the hips square to the machine.']],
    variants: ['glute-bridge', 'hip-thrust'], d: { sets: 3, reps: 12 }
  }),
  ex({
    id: 'seated-calf-raise', cat: 'strength', mv: 'isolation_lower', tr: 'load_reps',
    eq: ['seated-calf-raise-machine'], p: ['calves'], s: [], pose: 'seated_calf_raise',
    name: ['Mollets assis', 'Seated calf raise'],
    desc: ['Montées sur la pointe des pieds, genoux pliés.', 'Heel raises with the knees bent.'],
    start: ['Assis, avant des pieds sur la marche, coussins sur les genoux.', 'Seated, balls of the feet on the step, pads on the knees.'],
    steps: [
      ['Monte les talons le plus haut possible.', 'Raise the heels as high as you can.'],
      ['Redescends lentement sous la marche pour étirer.', 'Lower slowly below the step for a stretch.']
    ],
    mistakes: [['Rebondir en bas.', 'Bouncing at the bottom.']],
    safety: [['Relâche la sécurité seulement une fois bien installé.', 'Release the safety lever only once you are set.']],
    variants: ['standing-calf-raise'], d: { sets: 3, reps: 15 }
  }),
  ex({
    id: 't-bar-row', cat: 'strength', mv: 'pull_horizontal', tr: 'load_reps',
    eq: ['t-bar-row'], p: ['upper_back', 'lats'], s: ['biceps', 'rear_delts'], pose: 'tbar_row',
    name: ['Rowing barre T', 'T-bar row'],
    desc: ['Tirage buste penché sur une barre guidée.', 'Bent-over row on an anchored bar.'],
    start: ['Pieds sur les plateformes, buste penché à 45°, bras tendus.', 'Feet on the platforms, torso at 45°, arms straight.'],
    steps: [
      ['Tire les poignées vers le ventre en serrant les omoplates.', 'Pull the handles to your belly, squeezing the shoulder blades.'],
      ['Redescends jusqu’à tendre les bras.', 'Lower until the arms are straight.']
    ],
    mistakes: [['Arrondir le dos.', 'Rounding the back.'], ['Se redresser pour tirer.', 'Standing up to pull.']],
    safety: [['Garde le dos plat et le ventre gainé.', 'Keep the back flat and the core braced.']],
    variants: ['bent-over-barbell-row', 'seated-cable-row'], d: { sets: 4, reps: 8 }
  }),
  ex({
    id: 'landmine-press', cat: 'strength', mv: 'push_vertical', tr: 'load_reps',
    eq: ['landmine'], p: ['front_delts', 'chest'], s: ['triceps', 'abs'], pose: 'landmine_press',
    name: ['Développé landmine', 'Landmine press'],
    desc: ['Poussée en diagonale, douce pour les épaules.', 'Diagonal press that is easy on the shoulders.'],
    start: ['Debout en fente, extrémité de la barre devant l’épaule.', 'Standing in a split stance, end of the bar at the shoulder.'],
    steps: [
      ['Pousse la barre vers le haut et l’avant jusqu’à tendre le bras.', 'Press the bar up and forward until the arm is straight.'],
      ['Redescends à l’épaule en contrôle.', 'Lower to the shoulder under control.']
    ],
    mistakes: [['Cambrer le dos.', 'Arching the back.']],
    safety: [['Vérifie que la barre est bien calée dans le socle.', 'Check the bar is seated in the sleeve.']],
    variants: ['overhead-press', 'seated-dumbbell-press'], d: { sets: 3, reps: 10 }
  }),
  ex({
    id: 'trap-bar-deadlift', cat: 'strength', mv: 'hinge', tr: 'load_reps',
    eq: ['trap-bar'], p: ['glutes', 'quads', 'hamstrings'], s: ['lower_back', 'traps', 'forearms'], pose: 'deadlift',
    name: ['Soulevé de terre à la barre hexagonale', 'Trap bar deadlift'],
    desc: ['Soulevé de terre avec la charge centrée : plus simple à apprendre.', 'Deadlift with the load centred: easier to learn.'],
    start: ['Debout au centre de la barre, mains sur les poignées, dos plat.', 'Standing in the middle of the bar, hands on the handles, back flat.'],
    steps: [
      ['Pousse le sol avec les jambes et redresse-toi.', 'Push the floor away and stand up.'],
      ['Redescends en reculant les hanches.', 'Lower by sitting the hips back.']
    ],
    mistakes: [['Arrondir le dos.', 'Rounding the back.'], ['Tirer avec les bras.', 'Pulling with the arms.']],
    safety: [['Gaine fort avant chaque répétition.', 'Brace hard before each rep.']],
    variants: ['deadlift', 'romanian-deadlift'], d: { sets: 4, reps: 6 }
  }),
  ex({
    id: 'decline-bench-press', cat: 'strength', mv: 'push_horizontal', tr: 'load_reps',
    eq: ['decline-bench', 'barbell'], p: ['chest'], s: ['triceps', 'front_delts'], pose: 'decline_press',
    name: ['Développé décliné', 'Decline bench press'],
    desc: ['Développé couché tête en bas, accent sur le bas des pectoraux.', 'Head-down bench press for the lower chest.'],
    start: ['Jambes calées, barre au-dessus du bas de la poitrine.', 'Legs locked in, bar above the lower chest.'],
    steps: [
      ['Descends la barre au bas de la poitrine.', 'Lower the bar to the lower chest.'],
      ['Pousse jusqu’à tendre les bras.', 'Press until the arms are straight.']
    ],
    mistakes: [['Rebondir sur la poitrine.', 'Bouncing off the chest.']],
    safety: [['Fais-toi pareur ou utilise une charge maîtrisée.', 'Use a spotter or a load you control.']],
    variants: ['barbell-bench-press', 'chest-dip'], d: { sets: 3, reps: 8 }
  }),
  ex({
    id: 'decline-crunch', cat: 'strength', mv: 'core', tr: 'reps',
    eq: ['decline-bench'], p: ['abs'], s: ['obliques'], pose: 'decline_crunch',
    name: ['Crunch décliné', 'Decline crunch'],
    desc: ['Crunch sur banc incliné, plus difficile qu’au sol.', 'Crunch on a decline bench, harder than on the floor.'],
    start: ['Jambes calées, dos sur le banc, mains croisées sur la poitrine.', 'Legs locked in, back on the bench, hands crossed on the chest.'],
    steps: [
      ['Enroule le buste vers les genoux.', 'Curl the torso towards the knees.'],
      ['Redescends lentement sans poser les épaules.', 'Lower slowly without resting the shoulders.']
    ],
    mistakes: [['Tirer sur la nuque.', 'Pulling on the neck.']],
    safety: [['Commence avec une faible inclinaison.', 'Start with a gentle decline.']],
    variants: ['crunch', 'machine-crunch'], d: { sets: 3, reps: 12 }
  }),
  ex({
    id: 'ghd-back-extension', cat: 'strength', mv: 'hinge', tr: 'reps',
    eq: ['glute-ham-developer'], p: ['lower_back', 'glutes'], s: ['hamstrings'], pose: 'back_extension',
    name: ['Extension du dos au GHD', 'GHD back extension'],
    desc: ['Extension du buste, hanches sur le coussin, chevilles bloquées.', 'Torso extension with the hips on the pad and the ankles locked.'],
    start: ['Hanches sur le coussin, buste penché vers le sol.', 'Hips on the pad, torso leaning towards the floor.'],
    steps: [
      ['Remonte le buste jusqu’à l’aligner avec les jambes.', 'Raise the torso until it lines up with the legs.'],
      ['Redescends en contrôle.', 'Lower under control.']
    ],
    mistakes: [['Monter au-delà de l’alignement.', 'Going past a straight line.']],
    safety: [['Règle le coussin juste sous les os du bassin.', 'Set the pad just below the hip bones.']],
    variants: ['back-extension'], d: { sets: 3, reps: 12 }
  }),
  ex({
    id: 'battle-rope-waves', cat: 'cardio', mv: 'cardio', tr: 'duration',
    eq: ['battle-ropes'], p: ['front_delts', 'side_delts'], s: ['abs', 'forearms', 'quads'], pose: 'battle_ropes',
    name: ['Vagues aux cordes', 'Battle rope waves'],
    desc: ['Ondulations rapides et alternées des cordes.', 'Fast alternating rope waves.'],
    start: ['Demi-squat, une extrémité de corde dans chaque main.', 'Half squat, one rope end in each hand.'],
    steps: [
      ['Fais monter et descendre les bras en alternance, vite.', 'Raise and lower the arms alternately and fast.'],
      ['Garde les jambes fléchies et le dos droit.', 'Keep the knees bent and the back straight.']
    ],
    mistakes: [['Se redresser en fatiguant.', 'Standing up as you tire.']],
    safety: [['Arrête-toi si tu ressens une douleur à l’épaule.', 'Stop if your shoulder hurts.']],
    variants: ['jumping-jacks', 'burpee'], d: { sets: 5, durationSec: 30 }
  }),
  ex({
    id: 'suspension-row', cat: 'strength', mv: 'pull_horizontal', tr: 'reps',
    eq: ['suspension-trainer'], p: ['upper_back', 'lats'], s: ['biceps', 'rear_delts', 'abs'], pose: 'suspension_row',
    name: ['Tirage aux sangles', 'Suspension row'],
    desc: ['Tirage au poids du corps, la difficulté se règle avec l’inclinaison.', 'Bodyweight row: adjust the difficulty with your lean.'],
    start: ['Penché en arrière, bras tendus, corps gainé, talons au sol.', 'Leaning back, arms straight, body braced, heels on the floor.'],
    steps: [
      ['Tire la poitrine vers les poignées.', 'Pull your chest to the handles.'],
      ['Redescends lentement jusqu’à tendre les bras.', 'Lower slowly until the arms are straight.']
    ],
    mistakes: [['Laisser tomber les hanches.', 'Letting the hips sag.']],
    safety: [['Vérifie l’ancrage des sangles avant de te pencher.', 'Check the anchor before leaning back.']],
    variants: ['inverted-row', 'seated-cable-row'], d: { sets: 3, reps: 10 }
  }),
  ex({
    id: 'air-bike', cat: 'cardio', mv: 'cardio', tr: 'cardio',
    eq: ['air-bike'], p: ['quads'], s: ['glutes', 'calves', 'front_delts', 'triceps'], pose: 'air_bike',
    name: ['Air bike', 'Air bike'],
    desc: ['Pédalage en poussant et tirant les bras : tout le corps travaille.', 'Pedal while pushing and pulling the arms: full-body work.'],
    start: ['Assis, selle réglée, mains sur les poignées mobiles.', 'Seated, saddle adjusted, hands on the moving handles.'],
    steps: [
      ['Pédale en poussant et tirant les poignées en rythme.', 'Pedal while pushing and pulling the handles in rhythm.'],
      ['Alterne sprints courts et récupération.', 'Alternate short sprints and recovery.']
    ],
    mistakes: [['Selle trop basse.', 'Saddle too low.']],
    safety: [['Ralentis progressivement : le ventilateur continue de tourner.', 'Slow down gradually: the fan keeps spinning.']],
    variants: ['stationary-bike', 'rowing-machine'], d: { sets: 1, durationSec: 600 }
  }),
  ex({
    id: 'ski-erg', cat: 'cardio', mv: 'cardio', tr: 'cardio',
    eq: ['ski-erg'], p: ['lats', 'triceps'], s: ['abs', 'glutes', 'hamstrings'], pose: 'ski_erg',
    name: ['Ergomètre ski', 'Ski erg'],
    desc: ['Tirage des deux bras vers le bas avec flexion des hanches.', 'Two-arm pull down with a hip hinge.'],
    start: ['Debout face à la machine, poignées en main, bras en haut.', 'Standing facing the machine, handles in hand, arms up.'],
    steps: [
      ['Tire les poignées vers le bas en pliant les hanches et les genoux.', 'Pull the handles down while bending the hips and knees.'],
      ['Remonte les bras et redresse-toi pour recommencer.', 'Raise the arms and stand tall to start again.']
    ],
    mistakes: [['Tirer seulement avec les bras.', 'Pulling with the arms only.']],
    safety: [['Garde le dos plat en te penchant.', 'Keep the back flat as you hinge.']],
    variants: ['rowing-machine'], d: { sets: 1, durationSec: 600 }
  }),
  ex({
    id: 'medicine-ball-slam', cat: 'cardio', mv: 'core', tr: 'reps',
    eq: ['medicine-ball'], p: ['abs', 'lats'], s: ['front_delts', 'glutes'], pose: 'ball_slam',
    name: ['Lancer de médecine-ball au sol', 'Medicine ball slam'],
    desc: ['Lever le ballon au-dessus de la tête puis le projeter au sol.', 'Lift the ball overhead and slam it to the floor.'],
    start: ['Debout, pieds largeur d’épaules, ballon devant toi.', 'Standing, feet shoulder-width, ball in front of you.'],
    steps: [
      ['Monte le ballon au-dessus de la tête en te grandissant.', 'Raise the ball overhead and stand tall.'],
      ['Projette-le au sol devant tes pieds en pliant les hanches.', 'Slam it down in front of your feet as you hinge.']
    ],
    mistakes: [['Arrondir le dos en ramassant le ballon.', 'Rounding the back to pick up the ball.']],
    safety: [['Utilise un ballon qui ne rebondit pas.', 'Use a ball that does not bounce.']],
    variants: ['burpee', 'kettlebell-swing'], d: { sets: 3, reps: 12 }
  }),
  ex({
    id: 'landmine-squat', cat: 'strength', mv: 'squat', tr: 'load_reps',
    eq: ['landmine'], p: ['quads', 'glutes'], s: ['abs', 'adductors'], pose: 'goblet_squat',
    name: ['Squat landmine', 'Landmine squat'],
    desc: ['Squat en tenant l’extrémité de la barre contre la poitrine.', 'Squat holding the end of the bar against the chest.'],
    start: ['Debout face au socle, extrémité de la barre dans les mains à la poitrine.', 'Facing the sleeve, end of the bar held at the chest.'],
    steps: [
      ['Descends en squat en gardant le buste droit.', 'Squat down keeping the torso upright.'],
      ['Remonte en poussant le sol.', 'Drive back up through the floor.']
    ],
    mistakes: [['Talons qui décollent.', 'Heels lifting.']],
    safety: [['Garde la barre collée au buste.', 'Keep the bar against your chest.']],
    variants: ['goblet-squat', 'back-squat'], d: { sets: 3, reps: 10 }
  })
];
