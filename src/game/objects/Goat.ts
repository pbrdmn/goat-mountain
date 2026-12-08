import Phaser from 'phaser';
import { DEFAULT_SKIN, type GoatSkin, type Hip } from '../assets';
import { clamp, lerp } from '../util/math';
import { GoatBase, type GoatState } from './GoatBase';

/** The painted rig is authored a little larger than the old vector puppet. */
const RIG_SCALE = 1.18;

type JumpKind = 'steep' | 'diagonal' | 'flat';

interface VariantStyle {
  bounce: number;
  head: number;
  tail: number;
  phase: number;
  rare: boolean;
}

/**
 * Weighted cosmetic variants. The three commons are drawn from a shuffle bag
 * so they do not clump; rares tweak bounce and head carry.
 */
const VARIANT_STYLES: VariantStyle[] = [
  { bounce: 1.0, head: 0.8, tail: 1.0, phase: 0.0, rare: false },
  { bounce: 0.82, head: 1.15, tail: 0.75, phase: 1.7, rare: false },
  { bounce: 1.18, head: 0.65, tail: 1.3, phase: 3.1, rare: false },
  { bounce: 1.05, head: 1.5, tail: 1.6, phase: 4.4, rare: true },
  { bounce: 0.75, head: 1.9, tail: 2.0, phase: 5.2, rare: true },
  { bounce: 1.35, head: 2.2, tail: 2.4, phase: 0.9, rare: true },
];

interface LegRig {
  thighC: Phaser.GameObjects.Container;
  shinC: Phaser.GameObjects.Container;
  hip: Hip;
}

/** Thigh + shin reach below a hip when straight, in design px. */
function legReach(skin: GoatSkin): number {
  return skin.leg.thigh.h * 0.82 + skin.leg.shin.h * 0.92;
}

/**
 * The goat as a layered raster rig: body, four two-segment legs (hip ->
 * thigh -> knee -> shin), tail and an oversized storybook head. Squash/
 * stretch is anchored at the feet so the goat always feels planted.
 *
 * This is the fallback/debug look (?puppet); the sheet poses are the hero.
 */
export class Goat extends GoatBase {
  private readonly skin: GoatSkin;

  private readonly squash: Phaser.GameObjects.Container;
  private readonly rig: Phaser.GameObjects.Container;
  private readonly bodyC: Phaser.GameObjects.Container;
  private readonly torsoC: Phaser.GameObjects.Container;
  private readonly tail: Phaser.GameObjects.Image;
  private readonly headC: Phaser.GameObjects.Container;
  private readonly head: Phaser.GameObjects.Image;
  private readonly legs: LegRig[] = [];

  private tilt = 0;
  private variant = 0;
  private commonBag: number[] = [];
  private jumpKind: JumpKind = 'diagonal';
  private readonly bodyBaseY: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);

    const skin = DEFAULT_SKIN;
    this.skin = skin;
    const hips = skin.leg.hips;
    const reach = legReach(skin);
    const maxFoot = Math.max(...hips.map((h) => h.y + reach * h.scale));
    this.bodyBaseY = -maxFoot;

    this.shadow.setDisplaySize(skin.shadow.w * 0.82, skin.shadow.h * 0.86);

    this.squash = scene.add.container(0, 0);
    this.rig = scene.add.container(0, 0).setScale(RIG_SCALE);
    this.bodyC = scene.add.container(0, this.bodyBaseY);
    this.torsoC = scene.add.container(0, 0);
    this.root.add(this.squash);
    this.squash.add(this.rig);
    this.rig.add(this.bodyC);

    this.tail = scene.add
      .image(skin.tail.socketX, skin.tail.socketY, skin.tail.key)
      .setOrigin(skin.tail.originX, skin.tail.originY)
      .setDisplaySize(skin.tail.w, skin.tail.h);
    this.torsoC.add(this.tail);

    // Rear legs, then body, then front legs.
    for (const hip of hips) {
      if (hip.back) this.addLeg(hip);
    }

    this.bodyC.add(this.torsoC);

    const body = scene.add
      .image(0, 0, skin.body.key)
      .setDisplaySize(skin.body.w, skin.body.h);
    this.torsoC.add(body);

    for (const hip of hips) {
      if (!hip.back) this.addLeg(hip);
    }

    this.headC = scene.add.container(skin.head.socketX, skin.head.socketY);
    this.head = scene.add
      .image(0, 0, skin.head.key)
      .setOrigin(skin.head.originX, skin.head.originY)
      .setDisplaySize(skin.head.w, skin.head.h);
    this.headC.add(this.head);
    this.torsoC.add(this.headC);
  }

  /** Hip container carries the thigh; the shin hangs off the knee. */
  private addLeg(hip: Hip): void {
    const skin = this.skin;
    const thighC = this.scene.add
      .container(hip.x, hip.y)
      .setScale(hip.scale);
    const thigh = this.scene.add
      .image(0, 0, skin.leg.thigh.key)
      .setOrigin(0.5, 0.08)
      .setDisplaySize(skin.leg.thigh.w, skin.leg.thigh.h);
    thighC.add(thigh);

    const shinC = this.scene.add.container(0, skin.leg.thigh.h * 0.82);
    const shin = this.scene.add
      .image(0, 0, skin.leg.shin.key)
      .setOrigin(0.5, 0.1)
      .setDisplaySize(skin.leg.shin.w, skin.leg.shin.h);
    shinC.add(shin);
    thighC.add(shinC);

    this.bodyC.add(thighC);
    this.legs.push({ thighC, shinC, hip });
  }

  override launchPulse(): void {
    super.launchPulse();
    this.sx = 0.88;
    this.sy = 1.18;
    this.jumpKind =
      Math.abs(this.vy) > Math.abs(this.vx) * 0.95
        ? 'steep'
        : Math.abs(this.vx) > Math.abs(this.vy) * 1.45
          ? 'flat'
          : 'diagonal';
    this.rollVariant();
  }

  override landPulse(perfect: boolean): void {
    super.landPulse(perfect);
    this.sx = perfect ? 1.22 : 1.16;
    this.sy = perfect ? 0.78 : 0.84;
  }

  protected override onEnterState(next: GoatState): void {
    // A fresh crouch rerolls the cosmetic variant.
    if (next === 'crouch') this.rollVariant();
  }

  protected paint(dt: number, _aiming: boolean): void {
    const style = VARIANT_STYLES[this.variant] ?? VARIANT_STYLES[0];
    const t = this.stateTime;

    // Body anchor + tilt.
    let bodyY = this.bodyBaseY;
    let targetTilt = 0;
    if (!this.grounded) {
      targetTilt =
        clamp((this.vx / 1500) * 14, -16, 16) + (this.vy > 0 ? 5 : -4);
    }

    if (this.state === 'idle') {
      bodyY += Math.sin(this.bobT * 3.2 + style.phase) * 1.1 * style.bounce;
    } else if (this.state === 'crouch') {
      bodyY -= 2.4 + this.aimPower * 1.8 + Math.sin(t * 8 + style.phase) * 0.35;
      // Lean into the pull so the coil hints at where the launch goes.
      targetTilt = -clamp(this.aimPullX / 260, -1, 1) * 12 * style.head;
    } else if (this.state === 'jump') {
      targetTilt +=
        (this.jumpKind === 'steep' ? -9 : this.jumpKind === 'flat' ? 3 : -5) +
        (style.phase - 2.5) * 1.1;
    } else if (this.state === 'fall') {
      targetTilt += 3;
    } else if (this.state === 'land') {
      bodyY += 1.5;
    }

    this.tilt = lerp(this.tilt, targetTilt, dt * 9);
    this.bodyC.y = this.bodyBaseY;
    this.bodyC.setAngle(this.grounded ? 0 : this.tilt);
    this.torsoC.y = bodyY - this.bodyBaseY;
    this.torsoC.setAngle(this.grounded ? this.tilt * 0.55 : 0);

    // Legs: thigh swings at the hip, shin folds at the knee. Positive
    // rotation swings the hoof backwards (goat faces right).
    for (const leg of this.legs) {
      const back = leg.hip.back;
      const phase = leg.hip.phase + style.phase;
      let rot = 0;
      let knee = 0.1;
      if (this.state === 'idle') {
        rot = Math.sin(this.bobT * 2.4 + phase) * 0.03;
      } else if (this.state === 'crouch') {
        const load = 0.7 + this.aimPower * 0.6;
        rot = back ? -0.30 * load : 0.20 * load;
        knee = back ? 0.80 * load : -0.55 * load;
      } else if (this.state === 'jump') {
        if (this.jumpKind === 'steep') {
          rot = back ? 0.5 : -0.62;
          knee = back ? 0.42 : -1.05;
        } else if (this.jumpKind === 'flat') {
          rot = back ? 0.58 : -0.34;
          knee = back ? 0.5 : -0.6;
        } else {
          rot = back ? 0.42 : -0.48;
          knee = back ? 0.38 : -0.85;
        }
      } else if (this.state === 'fall') {
        // Gathered tuck, like the reference mid-air pose.
        rot = back ? -0.3 : -0.55;
        knee = back ? -1.05 : -1.25;
      } else if (this.state === 'land') {
        rot = back ? -0.26 : 0.26;
        knee = 0.42;
      }
      leg.thighC.rotation = rot;
      leg.shinC.rotation = knee;
    }

    // Tail: gentle wag, lifts in the air.
    let tailRot = Math.sin(this.bobT * 2.0 + style.phase) * 0.06 * style.tail;
    if (this.state === 'crouch') tailRot = -0.1;
    else if (this.state === 'jump' || this.state === 'fall') tailRot = 0.25;
    this.tail.rotation = tailRot;

    // Head: bob, lean with the pull, look into the jump.
    let headY = 0;
    let headRot = 0;
    if (this.state === 'idle') {
      headY = Math.sin(this.bobT * 2.6 + style.phase) * 0.5 * style.head;
    } else if (this.state === 'crouch') {
      headY = 1.3;
      headRot = -clamp(this.aimPullX / 260, -1, 1) * 0.12 * style.head;
    } else if (this.state === 'jump') {
      headY = -1.1;
      headRot = -0.08 + (style.head - 1) * 0.06;
    } else if (this.state === 'fall') {
      headY = 1.4;
      headRot = 0.12;
    } else if (this.state === 'land') {
      headY = 1.2;
    }
    this.headC.y = this.skin.head.socketY + headY;
    this.headC.rotation = headRot;

    // Squash/stretch is anchored at the feet (easing lives in GoatBase).
    this.squash.setScale(this.facing * this.sx, this.sy);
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
}
