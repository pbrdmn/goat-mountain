/**
 * The hero goat's jointed skeleton: pure 3D math, no rendering.
 *
 * Joints live in goat-local space (facing +x, y up, z out of the screen).
 * Legs are two-bone chains solved with analytic IK so knees fold naturally
 * through every pose; the body axis leans toward the launch vector while
 * aiming and follows velocity in flight, which is what makes the pull read
 * as an exact promise of direction.
 *
 * Goat.ts projects these joints to 2D and places the painted part sprites;
 * nothing here knows about Phaser or art.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type PoseState = 'idle' | 'crouch' | 'jump' | 'fall' | 'land';

export interface PoseInput {
  state: PoseState;
  /** 0..1 pull strength while aiming. */
  aimPower: number;
  /** Normalised launch direction (opposite the pull), screen-y up. */
  aimX: number;
  aimY: number;
  /** Current velocity, screen-y up. */
  velX: number;
  velY: number;
  /** Idle clock for breathing/wags. */
  bobT: number;
  /** Cosmetic variant knobs. */
  bounce: number;
  headScale: number;
}

export interface LegPose {
  hip: Vec3;
  knee: Vec3;
  hoof: Vec3;
  back: boolean;
  side: 1 | -1;
}

export interface SkeletonPose {
  pelvis: Vec3;
  chest: Vec3;
  neck: Vec3;
  head: Vec3;
  /** Screen-space angle (radians) of the pelvis->chest axis. */
  bodyAng: number;
  headAng: number;
  legs: LegPose[];
  tailBase: Vec3;
  tailTip: Vec3;
  headScale: number;
}

/* Bone lengths match the painted parts' visual spans. */
const THIGH_L = 14;
const SHIN_L = 15;
const BODY_LEN = 30;
const STAND_H = 34;

const v = (x: number, y: number, z = 0): Vec3 => ({ x, y, z });
const add = (a: Vec3, b: Vec3): Vec3 => v(a.x + b.x, a.y + b.y, a.z + b.z);
const sub = (a: Vec3, b: Vec3): Vec3 => v(a.x - b.x, a.y - b.y, a.z - b.z);
const mul = (a: Vec3, s: number): Vec3 => v(a.x * s, a.y * s, a.z * s);
const rot = (p: Vec3, ang: number): Vec3 => {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return v(p.x * c - p.y * s, p.x * s + p.y * c, p.z);
};
const clamp = (x: number, lo: number, hi: number): number =>
  Math.min(hi, Math.max(lo, x));

/** Two-bone IK: knee placed on the `bend` side of the hip->hoof line. */
function solveLeg(
  hip: Vec3,
  hoofTarget: Vec3,
  bend: number
): { knee: Vec3; hoof: Vec3 } {
  const dRaw = Math.hypot(hoofTarget.x - hip.x, hoofTarget.y - hip.y);
  const d = clamp(dRaw, 4, (THIGH_L + SHIN_L) * 0.995);
  const ux = (hoofTarget.x - hip.x) / (dRaw || 1);
  const uy = (hoofTarget.y - hip.y) / (dRaw || 1);
  const hoof = v(hip.x + ux * d, hip.y + uy * d, hoofTarget.z);

  const a = (THIGH_L * THIGH_L - SHIN_L * SHIN_L + d * d) / (2 * d);
  const hSq = THIGH_L * THIGH_L - a * a;
  const h = Math.sqrt(Math.max(0, hSq));
  // Perpendicular in the sagittal plane; bend +1 pushes the knee forward.
  const px = -uy * bend;
  const py = ux * bend;
  const knee = v(hip.x + ux * a + px * h, hip.y + uy * a + py * h, (hip.z + hoof.z) / 2);
  return { knee, hoof };
}

export function computePose(input: PoseInput): SkeletonPose {
  const { state, bobT } = input;
  const breathe =
    state === 'idle' ? Math.sin(bobT * 3.2) * 1.1 * input.bounce : 0;

  // Body axis: horizontal at rest, leaning into the launch while aiming and
  // following velocity through the air. This is the direction promise.
  let axisAng = 0;
  if (state === 'crouch') {
    const want = Math.atan2(input.aimY, input.aimX || 0.0001);
    axisAng = clamp(want * 0.35, -0.30, 0.30) * input.aimPower;
  } else if (state === 'jump' || state === 'fall') {
    const speed = Math.hypot(input.velX, input.velY) || 1;
    const want = Math.atan2(input.velY / speed, input.velX / speed);
    axisAng = clamp(want, -0.55, 0.55);
  } else if (state === 'land') {
    axisAng = 0.10;
  }

  // Pelvis height per state.
  let pelvisY = STAND_H + breathe;
  let pelvisX = 0;
  if (state === 'crouch') pelvisY -= 9 + input.aimPower * 5;
  else if (state === 'jump') pelvisY += 4;
  else if (state === 'fall') pelvisY += 1;
  else if (state === 'land') pelvisY -= 6;

  const pelvis = v(pelvisX, pelvisY, 0);
  const chestOff = rot(v(BODY_LEN * 0.82, BODY_LEN * 0.30, 0), axisAng);
  const chest = add(pelvis, chestOff);
  const neckOff = rot(v(-2, 7, 0), axisAng * 0.7);
  const neck = add(chest, neckOff);
  const headOff = rot(v(3, 9, 0), axisAng * 0.4);
  const head = add(neck, headOff);

  const down = rot(v(0, -1, 0), axisAng);

  // Hoof targets per state; sides give the rig its depth ordering.
  const targets: Array<{ at: Vec3; back: boolean; side: 1 | -1 }> = [];
  const push = (ax: number, ay: number, back: boolean, side: 1 | -1): void => {
    targets.push({ at: v(ax, ay, side * 7), back, side });
  };
  if (state === 'crouch') {
    const s = 0.6 + input.aimPower * 0.5;
    push(-13 - 3 * s, 0, true, 1);
    push(-13 - 3 * s, 0, true, -1);
    push(15 + 3 * s, 0, false, 1);
    push(15 + 3 * s, 0, false, -1);
  } else if (state === 'jump') {
    // Gather under the chest, angled with the launch.
    push(-8, pelvisY - 20, true, 1);
    push(-8, pelvisY - 20, true, -1);
    push(10, pelvisY - 17, false, 1);
    push(10, pelvisY - 17, false, -1);
  } else if (state === 'fall') {
    push(-6, pelvisY - 22, true, 1);
    push(-6, pelvisY - 22, true, -1);
    push(12, pelvisY - 19, false, 1);
    push(12, pelvisY - 19, false, -1);
  } else if (state === 'land') {
    push(-17, 0, true, 1);
    push(-17, 0, true, -1);
    push(19, 0, false, 1);
    push(19, 0, false, -1);
  } else {
    push(-12, 0, true, 1);
    push(-12, 0, true, -1);
    push(15, 0, false, 1);
    push(15, 0, false, -1);
  }

  const legs: LegPose[] = targets.map((t, i) => {
    const anchorT = t.back ? 0.18 : 0.82;
    const anchor = add(pelvis, mul(rot(v(BODY_LEN * 0.82, 0, 0), axisAng), anchorT));
    const hip = add(add(anchor, mul(down, 6)), v(0, 0, t.side * 6));
    const solved = solveLeg(hip, t.at, t.back ? 1 : 1);
    return { hip, knee: solved.knee, hoof: solved.hoof, back: t.back, side: t.side };
  });

  // Tail flicks with mood and motion.
  const wag =
    state === 'idle'
      ? Math.sin(bobT * 2.0) * 0.10
      : state === 'crouch'
        ? -0.14
        : 0.28;
  const tailBase = add(pelvis, rot(v(-BODY_LEN * 0.42, 8, 0), axisAng));
  const tailTip = add(tailBase, rot(v(-11, 9 + wag * 14, 0), axisAng + wag));

  return {
    pelvis,
    chest,
    neck,
    head,
    bodyAng: axisAng,
    headAng: axisAng * 0.55,
    legs,
    tailBase,
    tailTip,
    headScale: input.headScale,
  };
}

/** Orthographic projection into screen space (y down), plus a depth key. */
export function project(j: Vec3): { x: number; y: number; z: number } {
  return { x: j.x, y: -j.y, z: j.z };
}
