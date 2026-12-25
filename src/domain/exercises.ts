import type { Equipment, RoutineItem } from './types'

export type Point = [number, number]
export type Group = 'legs' | 'push' | 'pull' | 'core' | 'full body' | 'flexibility'
type Bend = 1 | -1

/**
 * One key position. The figure is 200 units wide and stands on a floor at y = 140, facing right.
 * Hands and feet (ankles) are targets; elbows and knees are worked out from them.
 */
export interface Pose {
  hip: Point
  /** Degrees. 0 is upright, positive leans forward, -90 is lying on the back. */
  torso: number
  hands: [Point, Point]
  feet: [Point, Point]
  /** Bulge of the back: positive is rounded, negative is arched. */
  spine?: number
  /** Extra head tilt in degrees relative to the torso. */
  neck?: number
  /** Direction of each foot in degrees. 0 points right, 90 down. */
  footAngle?: [number, number]
}
export interface Prop { kind: 'kettlebell' | 'dumbbell'; hands: (0 | 1)[]; hold: 'hang' | 'along' | 'rack' }
export interface Exercise {
  id: string
  name: string
  group: Group
  equipment: Equipment
  view: 'side' | 'front'
  steps: string[]
  avoid: string
  defaults: Omit<RoutineItem, 'exerciseId'>
  weights?: 1 | 2
  /** Reps are counted for each side. */
  perSide?: boolean
  poses: Pose[]
  loop: 'there-and-back' | 'cycle'
  secondsPerPose: number
  elbows?: [Bend, Bend]
  prop?: Prop
}

const rad = (d: number) => (d * Math.PI) / 180
const both = (p: Point, gap = 0): [Point, Point] => [p, [p[0] - gap, p[1]]]
const STAND: [Point, Point] = [[100, 136], [96, 136]]
const mirror = (p: Pose): Pose => {
  const m = ([x, y]: Point): Point => [200 - x, y]
  return { ...p, hip: m(p.hip), torso: -p.torso, hands: [m(p.hands[1]), m(p.hands[0])], feet: [m(p.feet[1]), m(p.feet[0])] }
}

/** Straight body from ankles to shoulders, tilted `deg` up from the floor. */
const plank = (deg: number, hands: [Point, Point], feet: [Point, Point] = [[40, 130], [39.5, 130]]): Pose => ({
  hip: [40 + 60 * Math.cos(rad(deg)), 130 - 60 * Math.sin(rad(deg))], torso: 90 - deg, hands, feet, footAngle: [80, 80], neck: 8,
})
const kneePlank = (deg: number): Pose => ({
  hip: [70 + 30 * Math.cos(rad(deg)), 135 - 30 * Math.sin(rad(deg))], torso: 90 - deg,
  hands: both([131, 137], 3), feet: [[42, 125], [40, 125]], footAngle: [200, 200], neck: 8,
})
const PLANK_HANDS = both([134, 137], 3)

/** Lying on the back with the shoulders at x = 72 and the hips lifted `deg`. */
const lying = (deg: number, hands: [Point, Point], feet: [Point, Point], footAngle?: [number, number]): Pose => ({
  hip: [72 + 40 * Math.cos(rad(deg)), 131 - 40 * Math.sin(rad(deg))], torso: -90 - deg, neck: deg, hands, feet, footAngle,
})
const BENT: [Point, Point] = [[142, 136], [139, 136]]

const FOURS: Pose = {
  hip: [80, 105], torso: 80, hands: [[120, 137], [117, 137]], feet: [[52, 136], [50, 136]], footAngle: [172, 172],
}

export const EXERCISES: Exercise[] = [
  // Kettlebell
  {
    id: 'kb-goblet-squat', name: 'Knebøy med kettlebell', group: 'legs', equipment: 'kettlebell', view: 'side',
    steps: ['Hold kettlebellen tett inntil brystet med begge hender.', 'Sett hoftene bak og ned til lårene er omtrent vannrette.', 'Press gjennom hele foten og reis deg.'],
    avoid: 'Ikke la knærne falle innover eller hælene løfte seg.',
    defaults: { sets: 3, reps: 10, kg: 16, restSeconds: 75 }, loop: 'there-and-back', secondsPerPose: 1.3,
    prop: { kind: 'kettlebell', hands: [0], hold: 'hang' },
    poses: [
      { hip: [100, 77], torso: 0, hands: both([113, 50], 2), feet: STAND },
      { hip: [82, 112], torso: 32, hands: both([119, 88], 2), feet: STAND, neck: -14 },
    ],
  },
  {
    id: 'kb-deadlift', name: 'Markløft med kettlebell', group: 'legs', equipment: 'kettlebell', view: 'side',
    steps: ['Stå med kettlebellen mellom føttene.', 'Skyv hoftene bak med rett rygg og ta tak i håndtaket.', 'Press hoftene frem til du står rett.'],
    avoid: 'Ikke rund korsryggen. Løftet kommer fra hoftene.',
    defaults: { sets: 3, reps: 12, kg: 16, restSeconds: 75 }, loop: 'there-and-back', secondsPerPose: 1.4,
    prop: { kind: 'kettlebell', hands: [0], hold: 'hang' },
    poses: [
      { hip: [100, 77], torso: 0, hands: both([106, 76], 2), feet: STAND },
      { hip: [82, 92], torso: 64, hands: both([112, 113], 2), feet: STAND, neck: -16 },
    ],
  },
  {
    id: 'kb-swing', name: 'Kettlebellsving', group: 'full body', equipment: 'kettlebell', view: 'side',
    steps: ['Skyv hoftene bak og sving kettlebellen mellom beina.', 'Skyt hoftene kraftig frem så den svinger opp til brysthøyde.', 'La den falle tilbake og følg med hoftene.'],
    avoid: 'Ikke løft med armene. De holder bare fast.',
    defaults: { sets: 4, reps: 15, kg: 16, restSeconds: 60 }, loop: 'there-and-back', secondsPerPose: 0.42,
    prop: { kind: 'kettlebell', hands: [0], hold: 'along' },
    poses: [
      { hip: [84, 91], torso: 60, hands: both([88, 95], 2), feet: STAND, neck: -14 },
      { hip: [92, 82], torso: 30, hands: both([113, 87], 2), feet: STAND, neck: -6 },
      { hip: [101, 77], torso: -3, hands: both([137, 44], 2), feet: STAND },
    ],
  },
  {
    id: 'kb-row', name: 'Enarms roing med kettlebell', group: 'pull', equipment: 'kettlebell', view: 'side', perSide: true,
    steps: ['Len deg frem med rett rygg og støtt den ene hånden på låret.', 'Trekk kettlebellen mot hoften med albuen tett inntil kroppen.', 'Senk den rolig ned igjen.'],
    avoid: 'Ikke vri overkroppen for å få den opp.',
    defaults: { sets: 3, reps: 10, kg: 16, restSeconds: 60 }, loop: 'there-and-back', secondsPerPose: 1.1,
    prop: { kind: 'kettlebell', hands: [0], hold: 'hang' },
    poses: [
      { hip: [84, 88], torso: 62, hands: [[120, 108], [112, 103]], feet: [[92, 136], [110, 136]], neck: -12 },
      { hip: [84, 88], torso: 62, hands: [[102, 92], [112, 103]], feet: [[92, 136], [110, 136]], neck: -12 },
    ],
  },
  {
    id: 'kb-press', name: 'Enarms press med kettlebell', group: 'push', equipment: 'kettlebell', view: 'side', perSide: true,
    steps: ['Hold kettlebellen ved skulderen, hvilende mot underarmen.', 'Stram magen og sete, og press rett opp.', 'Senk den rolig tilbake til skulderen.'],
    avoid: 'Ikke svai i korsryggen. Er 16 kg for tungt, bruk en håndvekt.',
    defaults: { sets: 3, reps: 5, kg: 16, restSeconds: 90 }, loop: 'there-and-back', secondsPerPose: 1.3,
    prop: { kind: 'kettlebell', hands: [0], hold: 'rack' },
    poses: [
      { hip: [100, 77], torso: 0, hands: [[111, 41], [98, 72]], feet: STAND },
      { hip: [100, 77], torso: 0, hands: [[101, -2], [98, 72]], feet: STAND },
    ],
  },
  {
    id: 'kb-march', name: 'Marsj med kettlebell', group: 'core', equipment: 'kettlebell', view: 'side',
    steps: ['Hold kettlebellen i den ene hånden og stå rett.', 'Løft ett kne om gangen til hoftehøyde.', 'Bytt hånd halvveis.'],
    avoid: 'Ikke len deg bort fra vekten.',
    defaults: { sets: 3, seconds: 40, kg: 16, restSeconds: 45 }, loop: 'cycle', secondsPerPose: 0.55,
    prop: { kind: 'kettlebell', hands: [0], hold: 'hang' },
    poses: [
      { hip: [100, 77], torso: 0, hands: [[101, 76], [98, 72]], feet: STAND },
      { hip: [100, 77], torso: 0, hands: [[101, 76], [98, 72]], feet: [[100, 136], [118, 104]], footAngle: [0, 15] },
      { hip: [100, 77], torso: 0, hands: [[101, 76], [98, 72]], feet: STAND },
      { hip: [100, 77], torso: 0, hands: [[101, 76], [98, 72]], feet: [[118, 104], [96, 136]], footAngle: [15, 0] },
    ],
  },

  // Hand weights
  {
    id: 'db-press', name: 'Skulderpress med håndvekter', group: 'push', equipment: 'dumbbells', weights: 2, view: 'front',
    steps: ['Hold vektene ved skuldrene med håndflatene frem.', 'Press begge rett opp til armene er strake.', 'Senk rolig til skulderhøyde.'],
    avoid: 'Ikke svai i ryggen når du presser.',
    defaults: { sets: 3, reps: 10, kg: 5, restSeconds: 60 }, loop: 'there-and-back', secondsPerPose: 1.2, elbows: [-1, 1],
    prop: { kind: 'dumbbell', hands: [0, 1], hold: 'hang' },
    poses: [
      { hip: [100, 76.2], torso: 0, hands: [[73, 31], [127, 31]], feet: [[91, 136], [109, 136]] },
      { hip: [100, 76.2], torso: 0, hands: [[86, -3], [114, -3]], feet: [[91, 136], [109, 136]] },
    ],
  },
  {
    id: 'db-curl', name: 'Bicepscurl med håndvekter', group: 'pull', equipment: 'dumbbells', weights: 2, view: 'side',
    steps: ['Stå rett med armene ned langs siden.', 'Bøy albuene og løft vektene mot skuldrene.', 'Senk rolig hele veien ned.'],
    avoid: 'Ikke sving med kroppen. Hold albuene i ro.',
    defaults: { sets: 3, reps: 12, kg: 6, restSeconds: 45 }, loop: 'there-and-back', secondsPerPose: 0.7,
    prop: { kind: 'dumbbell', hands: [0, 1], hold: 'hang' },
    poses: [
      { hip: [100, 77], torso: 0, hands: both([102, 76], 3), feet: STAND },
      { hip: [100, 77], torso: 0, hands: both([119, 61], 3), feet: STAND },
      { hip: [100, 77], torso: 0, hands: both([113, 43], 3), feet: STAND },
    ],
  },
  {
    id: 'db-lateral-raise', name: 'Sidehev med håndvekter', group: 'push', equipment: 'dumbbells', weights: 2, view: 'front',
    steps: ['Stå med vektene langs siden og litt bøy i albuene.', 'Løft armene ut til skulderhøyde.', 'Senk rolig.'],
    avoid: 'Ikke trekk skuldrene opp mot ørene.',
    defaults: { sets: 3, reps: 12, kg: 3, restSeconds: 45 }, loop: 'there-and-back', secondsPerPose: 0.8,
    prop: { kind: 'dumbbell', hands: [0, 1], hold: 'hang' },
    poses: [
      { hip: [100, 76.2], torso: 0, hands: [[82, 75], [118, 75]], feet: [[91, 136], [109, 136]] },
      { hip: [100, 76.2], torso: 0, hands: [[61, 64], [139, 64]], feet: [[91, 136], [109, 136]] },
      { hip: [100, 76.2], torso: 0, hands: [[50, 39], [150, 39]], feet: [[91, 136], [109, 136]] },
    ],
  },
  {
    id: 'db-row', name: 'Foroverbøyd roing med håndvekter', group: 'pull', equipment: 'dumbbells', weights: 2, view: 'side',
    steps: ['Len deg frem fra hoftene med rett rygg.', 'Trekk begge vektene mot nederste ribbein.', 'Klem skulderbladene sammen og senk rolig.'],
    avoid: 'Ikke rett deg opp underveis.',
    defaults: { sets: 3, reps: 12, kg: 6, restSeconds: 60 }, loop: 'there-and-back', secondsPerPose: 1.1,
    prop: { kind: 'dumbbell', hands: [0, 1], hold: 'hang' },
    poses: [
      { hip: [84, 87], torso: 65, hands: both([120, 109], 3), feet: STAND, neck: -12 },
      { hip: [84, 87], torso: 65, hands: both([103, 91], 3), feet: STAND, neck: -12 },
    ],
  },
  {
    id: 'db-floor-press', name: 'Gulvpress med håndvekter', group: 'push', equipment: 'dumbbells', weights: 2, view: 'side',
    steps: ['Ligg på ryggen med bøyde knær og albuene i gulvet.', 'Press vektene rett opp over brystet.', 'Senk til albuene så vidt berører gulvet.'],
    avoid: 'Ikke slipp albuene hardt i gulvet.',
    defaults: { sets: 3, reps: 12, kg: 6, restSeconds: 60 }, loop: 'there-and-back', secondsPerPose: 1.1,
    prop: { kind: 'dumbbell', hands: [0, 1], hold: 'hang' },
    poses: [lying(0, both([86, 113], 3), BENT), lying(0, both([75, 92], 3), BENT)],
  },
  {
    id: 'db-triceps', name: 'Tricepspress over hodet', group: 'push', equipment: 'dumbbells', weights: 1, view: 'side',
    steps: ['Hold én håndvekt med begge hender over hodet.', 'Bøy albuene og senk vekten bak hodet.', 'Strekk armene opp igjen.'],
    avoid: 'Ikke la albuene sprike ut til siden.',
    defaults: { sets: 3, reps: 12, kg: 5, restSeconds: 45 }, loop: 'there-and-back', secondsPerPose: 1.1,
    prop: { kind: 'dumbbell', hands: [0], hold: 'hang' },
    poses: [
      { hip: [100, 77], torso: 0, hands: both([101, -1], 2), feet: STAND },
      { hip: [100, 77], torso: 0, hands: both([84, 22], 2), feet: STAND, neck: 6 },
    ],
  },
  {
    id: 'db-reverse-lunge', name: 'Utfall bakover med håndvekter', group: 'legs', equipment: 'dumbbells', weights: 2, view: 'side', perSide: true,
    steps: ['Stå rett med vektene langs siden.', 'Ta et langt steg bak og senk bakre kne mot gulvet.', 'Press gjennom fremre hæl og kom tilbake.'],
    avoid: 'Ikke len overkroppen langt frem.',
    defaults: { sets: 3, reps: 8, kg: 6, restSeconds: 60 }, loop: 'there-and-back', secondsPerPose: 1.3,
    prop: { kind: 'dumbbell', hands: [0, 1], hold: 'hang' },
    poses: [
      { hip: [119, 77], torso: 0, hands: both([121, 76], 3), feet: [[120, 136], [116, 136]] },
      { hip: [93, 105], torso: 4, hands: both([97, 104], 3), feet: [[120, 136], [62, 131]], footAngle: [0, 62] },
    ],
  },
  {
    id: 'db-rdl', name: 'Rumensk markløft med håndvekter', group: 'legs', equipment: 'dumbbells', weights: 2, view: 'side',
    steps: ['Stå med vektene foran lårene.', 'Skyv hoftene bak og før vektene langs beina til midt på leggen.', 'Kjenn strekken bak på låret og press hoftene frem.'],
    avoid: 'Ikke bøy mer i knærne når du senker.',
    defaults: { sets: 3, reps: 12, kg: 6, restSeconds: 60 }, loop: 'there-and-back', secondsPerPose: 1.5,
    prop: { kind: 'dumbbell', hands: [0, 1], hold: 'hang' },
    poses: [
      { hip: [100, 77], torso: 0, hands: both([106, 75], 3), feet: STAND },
      { hip: [83, 83], torso: 72, hands: both([113, 109], 3), feet: STAND, neck: -14 },
    ],
  },

  // Body weight
  {
    id: 'squat', name: 'Knebøy', group: 'legs', equipment: 'none', view: 'side',
    steps: ['Stå med føttene i skulderbredde.', 'Sett hoftene bak og ned, med armene frem for balanse.', 'Reis deg gjennom hele foten.'],
    avoid: 'Ikke la knærne falle innover.',
    defaults: { sets: 3, reps: 15, restSeconds: 45 }, loop: 'there-and-back', secondsPerPose: 1.1,
    poses: [
      { hip: [100, 77], torso: 0, hands: both([103, 76], 3), feet: STAND },
      { hip: [82, 112], torso: 32, hands: both([141, 72], 3), feet: STAND, neck: -14 },
    ],
  },
  {
    id: 'push-up', name: 'Armhevinger', group: 'push', equipment: 'none', view: 'side',
    steps: ['Stå i plankestilling med hendene under skuldrene.', 'Senk brystet mot gulvet med kroppen som en rett linje.', 'Press deg opp igjen.'],
    avoid: 'Ikke la hoftene henge ned.',
    defaults: { sets: 3, reps: 8, restSeconds: 75 }, loop: 'there-and-back', secondsPerPose: 1,
    poses: [plank(19, PLANK_HANDS), plank(6, PLANK_HANDS)],
  },
  {
    id: 'knee-push-up', name: 'Armhevinger på knær', group: 'push', equipment: 'none', view: 'side',
    steps: ['Støtt på knær og hender, med rett linje fra knær til hode.', 'Senk brystet mot gulvet.', 'Press deg opp igjen.'],
    avoid: 'Ikke skyv setet opp eller bak.',
    defaults: { sets: 3, reps: 10, restSeconds: 60 }, loop: 'there-and-back', secondsPerPose: 1,
    poses: [kneePlank(33), kneePlank(13)],
  },
  {
    id: 'plank', name: 'Planke', group: 'core', equipment: 'none', view: 'side',
    steps: ['Støtt på underarmer og tær med albuene under skuldrene.', 'Stram mage og sete så kroppen er helt rett.', 'Pust rolig og hold.'],
    avoid: 'Ikke hold pusten eller la magen synke.',
    defaults: { sets: 3, seconds: 30, restSeconds: 45 }, loop: 'there-and-back', secondsPerPose: 1.8,
    poses: [plank(9, both([156, 137], 3)), plank(9.8, both([156, 137], 3))],
  },
  {
    id: 'glute-bridge', name: 'Seteløft', group: 'legs', equipment: 'none', view: 'side',
    steps: ['Ligg på ryggen med bøyde knær og føttene i gulvet.', 'Press hoftene opp til kroppen er rett fra skuldre til knær.', 'Klem i setet ett sekund og senk rolig.'],
    avoid: 'Ikke svai i korsryggen på toppen.',
    defaults: { sets: 3, reps: 15, restSeconds: 45 }, loop: 'there-and-back', secondsPerPose: 1.1,
    elbows: [-1, -1],
    poses: [lying(0, both([110, 137], 3), BENT), lying(33, both([110, 137], 3), BENT)],
  },
  {
    id: 'dead-bug', name: 'Dead bug', group: 'core', equipment: 'none', view: 'side', perSide: true,
    steps: ['Ligg på ryggen med armene opp og knærne over hoftene.', 'Senk motsatt arm og bein mot gulvet.', 'Kom tilbake og bytt side.'],
    avoid: 'Ikke la korsryggen slippe gulvet.',
    defaults: { sets: 3, reps: 8, restSeconds: 45 }, loop: 'cycle', secondsPerPose: 1.1,
    poses: [
      lying(0, both([73, 92], 3), [[141, 103], [138, 103]], [-60, -60]),
      lying(0, [[73, 92], [34, 124]], [[170, 125], [138, 103]], [-60, -60]),
      lying(0, both([73, 92], 3), [[141, 103], [138, 103]], [-60, -60]),
      lying(0, [[34, 124], [70, 92]], [[141, 103], [170, 125]], [-60, -60]),
    ],
  },
  {
    id: 'bird-dog', name: 'Bird dog', group: 'core', equipment: 'none', view: 'side', perSide: true,
    steps: ['Stå på alle fire med rett rygg.', 'Strekk motsatt arm og bein ut til de er vannrette.', 'Hold et øyeblikk, kom tilbake og bytt side.'],
    avoid: 'Ikke vri hoftene eller svai i ryggen.',
    defaults: { sets: 3, reps: 8, restSeconds: 45 }, loop: 'cycle', secondsPerPose: 1.2,
    poses: [
      FOURS,
      { ...FOURS, hands: [[120, 137], [157, 89]], feet: [[21, 100], [50, 136]], footAngle: [120, 172] },
      FOURS,
      { ...FOURS, hands: [[157, 89], [117, 137]], feet: [[52, 136], [21, 100]], footAngle: [172, 120] },
    ],
  },
  {
    id: 'mountain-climber', name: 'Fjellklatrer', group: 'full body', equipment: 'none', view: 'side',
    steps: ['Stå i høy planke med hendene under skuldrene.', 'Trekk ett kne frem mot brystet.', 'Bytt bein i jevnt tempo.'],
    avoid: 'Ikke sprett opp med setet.',
    defaults: { sets: 3, seconds: 30, restSeconds: 45 }, loop: 'cycle', secondsPerPose: 0.45,
    poses: [
      { ...plank(19, PLANK_HANDS, [[40, 130], [98, 129]]) },
      { ...plank(19, PLANK_HANDS, [[98, 129], [40, 130]]) },
    ],
  },
  {
    id: 'side-lunge', name: 'Sideutfall', group: 'legs', equipment: 'none', view: 'front', perSide: true,
    steps: ['Stå bredt med tærne lett utover.', 'Sett deg over på det ene beinet og hold det andre strakt.', 'Press tilbake til midten og bytt side.'],
    avoid: 'Ikke løft hælen på beinet du sitter over.',
    defaults: { sets: 3, reps: 8, restSeconds: 45 }, loop: 'cycle', secondsPerPose: 1.2,
    poses: (() => {
      const mid: Pose = { hip: [100, 88], torso: 0, hands: [[96, 62], [104, 62]], feet: [[66, 136], [134, 136]] }
      const left: Pose = { hip: [78, 107], torso: -6, hands: [[72, 82], [80, 82]], feet: [[66, 136], [134, 136]] }
      return [mid, left, mid, mirror(left)]
    })(),
  },
  {
    id: 'jumping-jack', name: 'Sprellemann', group: 'full body', equipment: 'none', view: 'front',
    steps: ['Stå med samlede bein og armene ned.', 'Hopp ut med beina samtidig som armene går over hodet.', 'Hopp tilbake i jevn rytme.'],
    avoid: 'Ikke land på strake knær.',
    defaults: { sets: 3, seconds: 40, restSeconds: 30 }, loop: 'there-and-back', secondsPerPose: 0.28,
    poses: [
      { hip: [100, 78], torso: 0, hands: [[80, 75], [120, 75]], feet: [[94, 136], [106, 136]] },
      { hip: [100, 74], torso: 0, hands: [[49, 36], [151, 36]], feet: [[82, 131], [118, 131]] },
      { hip: [100, 83], torso: 0, hands: [[80, 5], [120, 5]], feet: [[70, 136], [130, 136]] },
    ],
  },

  // Flexibility
  {
    id: 'cat-cow', name: 'Katt og ku', group: 'flexibility', equipment: 'none', view: 'side',
    steps: ['Stå på alle fire.', 'Pust ut og rund ryggen opp mot taket.', 'Pust inn, senk magen og løft blikket.'],
    avoid: 'Ikke press nakken langt bak.',
    defaults: { sets: 2, seconds: 45, restSeconds: 15 }, loop: 'there-and-back', secondsPerPose: 2.4,
    poses: [{ ...FOURS, spine: 13, neck: 45 }, { ...FOURS, spine: -9, neck: -40 }],
  },
  {
    id: 'hip-flexor', name: 'Hofteleddsstrekk', group: 'flexibility', equipment: 'none', view: 'side', perSide: true,
    steps: ['Stå på ett kne med det andre beinet foran deg.', 'Stram setet og skyv hoftene rolig frem.', 'Kjenn strekken foran på hoften og hold.'],
    avoid: 'Ikke svai i korsryggen for å komme lenger frem.',
    defaults: { sets: 2, seconds: 40, restSeconds: 15 }, loop: 'there-and-back', secondsPerPose: 2.6,
    poses: [
      { hip: [92, 102], torso: 0, hands: both([112, 93], 3), feet: [[120, 136], [62, 135]], footAngle: [0, 170] },
      { hip: [103, 107], torso: -2, hands: both([122, 98], 3), feet: [[120, 136], [62, 135]], footAngle: [0, 170] },
    ],
  },
  {
    id: 'down-dog', name: 'Nedovervendt hund', group: 'flexibility', equipment: 'none', view: 'side',
    steps: ['Start på alle fire og løft hoftene høyt.', 'Skyv brystet mot lårene med strake armer.', 'Senk hælene mot gulvet og hold.'],
    avoid: 'Ikke rund ryggen. Bøy heller litt i knærne.',
    defaults: { sets: 2, seconds: 40, restSeconds: 20 }, loop: 'there-and-back', secondsPerPose: 2.4,
    poses: [
      { hip: [87, 93], torso: 126, hands: both([149, 137], 3), feet: [[60, 131], [57, 131]], footAngle: [55, 55] },
      { hip: [92, 82], torso: 133, hands: both([149, 137], 3), feet: [[61, 133], [60.5, 133]], footAngle: [25, 25] },
    ],
  },
  {
    id: 'child-pose', name: 'Barnets stilling', group: 'flexibility', equipment: 'none', view: 'side',
    steps: ['Sitt på knærne og len deg frem.', 'Strekk armene langt frem og senk hoftene mot hælene.', 'Pust rolig og hold.'],
    avoid: 'Ikke press deg ned hvis det gjør vondt i knærne.',
    defaults: { sets: 2, seconds: 45, restSeconds: 15 }, loop: 'there-and-back', secondsPerPose: 2.8,
    poses: [
      { hip: [74, 107], torso: 84, hands: both([136, 137], 3), feet: [[55, 136], [53, 136]], footAngle: [172, 172], neck: 10 },
      { hip: [60, 120], torso: 97, hands: both([136, 137], 3), feet: [[56, 136], [54, 136]], footAngle: [172, 172], spine: 5, neck: 14 },
    ],
  },
  {
    id: 'cobra', name: 'Kobra', group: 'flexibility', equipment: 'none', view: 'side',
    steps: ['Ligg på magen med hendene ved brystet.', 'Løft brystet rolig med hoftene i gulvet.', 'Senk skuldrene, hold og pust.'],
    avoid: 'Ikke press høyere enn at hoftene blir liggende.',
    defaults: { sets: 2, seconds: 30, restSeconds: 15 }, loop: 'there-and-back', secondsPerPose: 2.4,
    poses: [
      { hip: [86, 132], torso: 86, hands: both([122, 137], 3), feet: [[27, 134], [26.5, 134]], footAngle: [172, 172] },
      { hip: [86, 132], torso: 50, hands: both([124, 137], 3), feet: [[27, 134], [26.5, 134]], footAngle: [172, 172], spine: -8, neck: -34 },
    ],
  },
  {
    id: 'forward-fold', name: 'Sittende foroverbøy', group: 'flexibility', equipment: 'none', view: 'side',
    steps: ['Sitt med strake bein og rett rygg.', 'Len deg frem fra hoftene og strekk hendene mot tærne.', 'Hold der du kjenner et rolig strekk.'],
    avoid: 'Ikke rykk deg lenger frem.',
    defaults: { sets: 2, seconds: 40, restSeconds: 15 }, loop: 'there-and-back', secondsPerPose: 2.8,
    poses: [
      { hip: [64, 131], torso: 2, hands: both([92, 118], 3), feet: [[123, 134], [121, 134]], footAngle: [-80, -80] },
      { hip: [64, 131], torso: 58, hands: both([128, 122], 3), feet: [[123, 134], [121, 134]], footAngle: [-80, -80], spine: 7, neck: 12 },
    ],
  },
  {
    id: 'quad-stretch', name: 'Stående lårstrekk', group: 'flexibility', equipment: 'none', view: 'side', perSide: true,
    steps: ['Stå på ett bein, gjerne med en hånd mot veggen.', 'Ta tak rundt ankelen og trekk hælen mot setet.', 'Hold knærne samlet og hoftene frem.'],
    avoid: 'Ikke la kneet gli ut til siden.',
    defaults: { sets: 2, seconds: 30, restSeconds: 15 }, loop: 'there-and-back', secondsPerPose: 2.4,
    poses: [
      { hip: [100, 77], torso: 0, hands: [[84, 73], [133, 56]], feet: [[78, 88], [98, 136]], footAngle: [-110, 0] },
      { hip: [101, 77], torso: -2, hands: [[85, 71], [133, 56]], feet: [[86, 82], [98, 136]], footAngle: [-110, 0] },
    ],
  },
]

export const exerciseById = new Map(EXERCISES.map(e => [e.id, e]))

export const GROUP_NAMES: Record<Group, string> = {
  legs: 'Bein', push: 'Press', pull: 'Trekk', core: 'Mage og rygg', 'full body': 'Hele kroppen', flexibility: 'Bevegelighet',
}
export const EQUIPMENT_NAMES: Record<Equipment, string> = {
  none: 'Uten utstyr', kettlebell: 'Kettlebell', dumbbells: 'Håndvekter',
}
