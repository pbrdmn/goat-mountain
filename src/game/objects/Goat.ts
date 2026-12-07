import Phaser from 'phaser';
import { getSkin, type GoatSkin } from '../assets';
import { computePose, project, type SkeletonPose } from './goatSkeleton';

const lerp = (a: number, b: number, t: number): number => a + (b - a) * Math.min(1, Math.max(0, t));
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** The painted rig is authored a little larger than the old vector puppet. */
const RIG_SCALE = 1.18;

type GoatState = 'idle' | 'crouch' | 'jump' | 'fall' | 'land';

interface VariantStyle {
  bounce: number;
  head: number;
  rare: boolean;
}

/** Weighted cosmetic variants; commons come from a shuffle bag. */
const VARIANT_STYLES: VariantStyle[] = [
  { bounce: 1.0, head: 0.8, rare: false },
  { bounce: 0.82, head: 1.15, rare: false },
  { bounce: 1.18, head: 0.65, rare: false },
  { bounce: 1.05, head: 1.5, rare: true },
  { bounce: 0.75, head: 1.9, rare: true },
  { bounce: 1.35, head: 2.2, rare: true },
];

interface LegSprites {
  thigh: Phaser.GameObjects.Image;
  shin: Phaser.GameObjects.Image;
  back: boolean;
  side: 1 | -1;
}

/** Screen-space rotation that aligns a hanging sprite's +y with a bone. */
const boneAngle = (ax: number, ay: number, bx: number, by: number): number => {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  return Math.atan2(-dx / len, dy / len);
};

/**
 * The hero goat, rendered from its jointed skeleton: each frame the pure-math
 * pose in goatSkeleton.ts is projected to screen space and the painted parts
 * (body, oversized head, four two-segment legs, tail) are placed on the bones.
 * Squash/stretch stays anchored at the feet.
 */
export class Goat {
  readonly scene: Phaser.Scene;
  readonly root: Phaser.GameObjects.Container;
  readonly skin: GoatSkin;

  x: number;
  y: number;
  vx = 0;
  vy = 0;
  grounded = true;

  private readonly squash: Phaser.GameObjects.Container;
  private readonly inner: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly bodyImg: Phaser.GameObjects.Image;
  private readonly headImg: Phaser.GameObjects.Image;
  private readonly tailImg: Phaser.GameObjects.Image;
  private readonly legs: LegSprites[] = [];

  private facing = 1;
  private sx = 1;
  private sy = 1;
  private aimPower = 0;
  private aimPullX = 0;
  private aimPullY = 0;
  private bobT = 0;

  private state: GoatState = 'idle';
  private stateTime = 0;
  private variant = 0;
  private commonBag: number[] = [];

  constructor(scene: Phaser.Scene, x: number, y: number, goatId: string) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.skin = getSkin(goatId);
    const skin = this.skin;

    this.shadow = scene.add
      .image(x, y + 1, skin.shadow.key)
      .setDepth(9)
      .setDisplaySize(skin.shadow.w * 0.82, skin.shadow.h * 0.86)
      .setAlpha(0.72);

    this.root = scene.add.container(x, y).setDepth(10);
    this.squash = scene.add.container(0, 0);
    this.root.add(this.squash);

    const inner = scene.add.container(0, 0).setScale(RIG_SCALE);
    this.squash.add(inner);
    this.inner = inner;

    this.tailImg = scene.add.image(0, 0, skin.tail.key).setOrigin(skin.tail.originX, skin.tail.originY);
    this.bodyImg = scene.add.image(0, 0, skin.body.key).setDisplaySize(skin.body.w, skin.body.h);
    this.headImg = scene.add
      .image(0, 0, skin.head.key)
      .setOrigin(skin.head.originX, skin.head.originY)
      .setDisplaySize(skin.head.w, skin.head.h);

    let backSeen = 0;
    let frontSeen = 0;
    for (const hip of skin.leg.hips) {
      const side: 1 | -1 = hip.back ? (backSeen++ === 0 ? 1 : -1) : frontSeen++ === 0 ? 1 : -1;
      const thigh = scene.add
        .image(0, 0, skin.leg.thigh.key)
        .setOrigin(0.5, 0.08)
        .setDisplaySize(skin.leg.thigh.w, skin.leg.thigh.h);
      const shin = scene.add
        .image(0, 0, skin.leg.shin.key)
        .setOrigin(0.5, 0.1)
        .setDisplaySize(skin.leg.shin.w, skin.leg.shin.h);
      inner.add(thigh);
      inner.add(shin);
      this.legs.push({ thigh, shin, back: hip.back, side });
    }

    inner.add([this.tailImg, this.bodyImg, this.headImg]);
  }

  setAimPower(power: number): void {
    this.aimPower = Math.min(1, Math.max(0, power));
  }

  /** Local drag vector; the goat faces the launch (opposite the pull). */
  setAimPull(pullX: number, pullY: number): void {
    this.aimPullX = pullX;
    this.aimPullY = pullY;
    if (pullX > 6) this.facing = -1;
    else if (pullX < -6) this.facing = 1;
  }

  face(direction: -1 | 1): void {
    this.facing = direction;
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
  }

  launchPulse(): void {
    this.sx = 0.88;
    this.sy = 1.18;
    this.grounded = false;
    this.state = 'jump';
    this.stateTime = 0;
    this.rollVariant();
  }

  landPulse(perfect: boolean): void {
    this.sx = perfect ? 1.22 : 1.16;
    this.sy = perfect ? 0.78 : 0.84;
    this.grounded = true;
    this.aimPower = 0;
    this.state = 'land';
    this.stateTime = 0;
    this.aimPullX = 0;
    this.aimPullY = 0;
  }

  perfectFlash(): void {
    const flash = this.scene.add
      .image(this.x, this.y - 26, 'glow')
      .setTint(0xffe9a8)
      .setDepth(11)
      .setScale(0.3)
      .setAlpha(0.9);

    this.scene.tweens.add({
      targets: flash,
      scale: 1.8,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => flash.destroy(),
    });
  }

  update(dt: number, aiming: boolean): void {
    this.root.setPosition(this.x, this.y);

    this.shadow.setVisible(this.grounded);
    if (this.grounded) this.shadow.setPosition(this.x, this.y + 1);

    if (!this.grounded) {
      if (this.vx > 40) this.facing = 1;
      else if (this.vx < -40) this.facing = -1;
    }

    const stillLanding = (this.state as GoatState) === 'land' && this.stateTime < 0.2;
    const nextState: GoatState = stillLanding
      ? 'land'
      : !this.grounded
        ? this.vy > 35
          ? 'fall'
          : 'jump'
        : aiming
          ? 'crouch'
          : 'idle';

    if (nextState !== this.state) {
      this.state = nextState;
      this.stateTime = 0;
      if (nextState === 'crouch' && aiming) this.rollVariant();
    }
    this.stateTime += dt;

    if ((this.state as GoatState) === 'land' && this.stateTime > 0.2) {
      this.state = this.grounded ? (aiming ? 'crouch' : 'idle') : 'fall';
      this.stateTime = 0;
    }

    const style = VARIANT_STYLES[this.variant] ?? VARIANT_STYLES[0];
    if (this.state === 'idle') this.bobT += dt;

    // Launch direction (world y-up) while aiming; velocity in flight.
    const pullLen = Math.hypot(this.aimPullX, this.aimPullY);
    const aimX = pullLen > 1 ? -this.aimPullX / pullLen : 0;
    const aimY = pullLen > 1 ? this.aimPullY / pullLen : 0;

    const pose = computePose({
      state: this.state,
      aimPower: this.aimPower,
      aimX,
      aimY,
      velX: this.vx,
      velY: -this.vy,
      bobT: this.bobT,
      bounce: style.bounce,
      headScale: 1 + (style.head - 1) * 0.05,
    });

    this.applyPose(pose);

    // Squash/stretch, mirrored around the feet.
    if (aiming) {
      this.sx = 1 + this.aimPower * 0.17;
      this.sy = 1 - this.aimPower * 0.24;
    } else if ((this.state as GoatState) !== 'land') {
      this.sx = lerp(this.sx, 1, dt * 11);
      this.sy = lerp(this.sy, 1, dt * 11);
    }
    this.squash.setScale(this.facing * this.sx, this.sy);
  }

  /** Project joints and hang the painted parts off the bones. */
  private applyPose(pose: SkeletonPose): void {
    const pel = project(pose.pelvis);
    const chest = project(pose.chest);
    const neck = project(pose.neck);
    const headJ = project(pose.head);

    this.bodyImg.setPosition((pel.x + chest.x) / 2, (pel.y + chest.y) / 2);
    this.bodyImg.rotation = -pose.bodyAng;

    this.headImg.setPosition(neck.x, neck.y + 8);
    this.headImg.rotation = -pose.headAng;
    this.headImg.setScale(pose.headScale);

    const tb = project(pose.tailBase);
    const tt = project(pose.tailTip);
    this.tailImg.setPosition(tb.x, tb.y);
    this.tailImg.rotation = Math.atan2(tt.y - tb.y, tt.x - tb.x) + 2.5;

    // Far side first, then body, then near side; mirroring swaps which side
    // reads as far, so depth follows the facing.
    const farSign = this.facing > 0 ? -1 : 1;
    pose.legs.forEach((lp) => {
      const sprites = this.legs.find((l) => l.back === lp.back && l.side === lp.side);
      if (!sprites) return;
      const hipS = project(lp.hip);
      const kneeS = project(lp.knee);
      const hoofS = project(lp.hoof);
      sprites.thigh.setPosition(hipS.x, hipS.y);
      sprites.thigh.rotation = boneAngle(hipS.x, hipS.y, kneeS.x, kneeS.y);
      sprites.shin.setPosition(kneeS.x, kneeS.y);
      sprites.shin.rotation = boneAngle(kneeS.x, kneeS.y, hoofS.x, hoofS.y);
      const far = lp.side * farSign < 0;
      const tint = far ? 0xe8dfcf : 0xffffff;
      sprites.thigh.setTint(tint);
      sprites.shin.setTint(tint);
      sprites.thigh.setDepth(depthFor(far, 0));
      sprites.shin.setDepth(depthFor(far, 1));
    });

    this.tailImg.setDepth(2);
    this.bodyImg.setDepth(3);
    this.headImg.setDepth(5);
  }

  private rollVariant(): void {
    const roll = Math.random() * 10000;
    if (roll < 9000) {
      if (!this.commonBag.length) {
        this.commonBag = [0, 1, 2];
        for (let i = this.commonBag.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [this.commonBag[i], this.commonBag[j]] = [this.commonBag[j], this.commonBag[i]];
        }
      }
      this.variant = this.commonBag.pop() ?? 0;
    } else if (roll < 9900) {
      this.variant = 3;
    } else if (roll < 9990) {
      this.variant = 4;
    } else {
      this.variant = 5;
      this.rareFlourish();
    }
  }

  /** The 0.1% flourish gets a tiny cosmetic sparkle, never a gameplay effect. */
  private rareFlourish(): void {
    const spark = this.scene.add
      .image(this.x, this.y - 42, 'glow')
      .setTint(0xffe9a8)
      .setDepth(11)
      .setScale(0.18)
      .setAlpha(0.7);
    this.scene.tweens.add({
      targets: spark,
      y: spark.y - 34,
      scale: 0.55,
      alpha: 0,
      duration: 700,
      ease: 'Cubic.easeOut',
      onComplete: () => spark.destroy(),
    });
  }

  destroy(): void {
    this.root.destroy();
    this.shadow.destroy();
  }
}

/** Depth lanes: far legs behind the body, near legs in front. */
function depthFor(far: boolean, part: number): number {
  return far ? 1 + part * 0.1 : 4 + part * 0.1;
}
