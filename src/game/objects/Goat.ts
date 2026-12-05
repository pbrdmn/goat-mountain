import Phaser from 'phaser';
import { gearArt, getSkin, type GoatSkin, type Hip } from '../assets';
import type { GearSetId } from '../data/gear';
import { measureBottom } from '../util/measure';

const lerp = (a: number, b: number, t: number): number => a + (b - a) * Math.min(1, Math.max(0, t));
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** The painted rig is authored a little larger than the old vector puppet. */
const RIG_SCALE = 1.18;

export interface GoatLook {
  hat?: GearSetId;
  body?: GearSetId;
  hooves?: GearSetId;
}

type GoatState = 'idle' | 'crouch' | 'jump' | 'fall' | 'glide' | 'land';
type JumpKind = 'steep' | 'diagonal' | 'flat';

interface VariantStyle {
  bounce: number;
  head: number;
  tail: number;
  leg: number;
  phase: number;
  rare: boolean;
}

/**
 * Weighted cosmetic variants. The requested mix is 30/30/30/9/0.9/0.1%.
 * The three commons are drawn from a shuffle bag so they do not clump.
 */
const VARIANT_STYLES: VariantStyle[] = [
  { bounce: 1.0, head: 0.8, tail: 1.0, leg: 1.0, phase: 0.0, rare: false },
  { bounce: 0.82, head: 1.15, tail: 0.75, leg: 1.25, phase: 1.7, rare: false },
  { bounce: 1.18, head: 0.65, tail: 1.3, leg: 0.8, phase: 3.1, rare: false },
  { bounce: 1.05, head: 1.5, tail: 1.6, leg: 1.1, phase: 4.4, rare: true },
  { bounce: 0.75, head: 1.9, tail: 2.0, leg: 0.7, phase: 5.2, rare: true },
  { bounce: 1.35, head: 2.2, tail: 2.4, leg: 1.5, phase: 0.9, rare: true },
];

interface LegRig {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  boot: Phaser.GameObjects.Image;
  hip: Hip;
}

/**
 * The goat is a layered raster rig: body, four legs, tail, head, scarf and
 * gear overlays. Squash/stretch is anchored at the feet so the goat always
 * feels planted. Animation is a small state machine with weighted variants.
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
  private readonly rig: Phaser.GameObjects.Container;
  private readonly bodyC: Phaser.GameObjects.Container;
  private readonly torsoC: Phaser.GameObjects.Container;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly cape: Phaser.GameObjects.Image;
  private readonly tail: Phaser.GameObjects.Image;
  private readonly scarf: Phaser.GameObjects.Image;
  private readonly bell: Phaser.GameObjects.Image;
  private readonly headC: Phaser.GameObjects.Container;
  private readonly head: Phaser.GameObjects.Image;
  private readonly hat: Phaser.GameObjects.Image;
  private readonly legs: LegRig[] = [];

  private look: GoatLook;
  private facing = 1;
  private sx = 1;
  private sy = 1;
  private aimPower = 0;
  private aimPullX = 0;
  private aimPullY = 0;
  private tilt = 0;
  private bobT = 0;

  private state: GoatState = 'idle';
  private stateTime = 0;
  private variant = 0;
  private commonBag: number[] = [];
  private jumpKind: JumpKind = 'diagonal';
  private readonly bodyBaseY: number;
  private capeBaseX: number;
  private capeBaseY: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    goatId: string,
    look: GoatLook = {}
  ) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.look = look;
    this.skin = getSkin(goatId);

    const skin = this.skin;
    const hips = skin.leg.hips;
    // Rendered hoof bottom from the actual leg pixels, in leg-local space.
    const legProbe = measureBottom(this.scene, skin.leg.key);
    const footLocal = legProbe
      ? (legProbe.bottom / legProbe.h - skin.leg.originY) * skin.leg.h
      : skin.leg.h * 0.94;
    const maxFoot = Math.max(...hips.map((h) => h.y + footLocal * h.scale));
    this.bodyBaseY = -maxFoot;

    this.shadow = scene.add
      .image(x, y + 1, skin.shadow.key)
      .setDepth(9)
      .setDisplaySize(skin.shadow.w * 0.82, skin.shadow.h * 0.86)
      .setAlpha(0.72);

    this.root = scene.add.container(x, y).setDepth(10);
    this.squash = scene.add.container(0, 0);
    this.rig = scene.add.container(0, 0).setScale(RIG_SCALE);
    this.bodyC = scene.add.container(0, this.bodyBaseY);
    this.torsoC = scene.add.container(0, 0);
    this.root.add(this.squash);
    this.squash.add(this.rig);
    this.rig.add(this.bodyC);

    // Body gear is created here but layered over the torso after the body.
    const gear = skin.gear;
    this.cape = scene.add
      .image(gear.cape.socketX ?? 0, gear.cape.socketY ?? 0, gear.cape.key)
      .setOrigin(0.5, 0.1)
      .setDisplaySize(gear.cape.w, gear.cape.h);
    this.capeBaseX = this.cape.scaleX;
    this.capeBaseY = this.cape.scaleY;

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
    this.torsoC.add(this.cape);

    for (const hip of hips) {
      if (!hip.back) this.addLeg(hip);
    }

    this.scarf = scene.add
      .image(gear.scarf.socketX ?? 0, gear.scarf.socketY ?? 0, gear.scarf.key)
      .setOrigin(0.5, 0.4)
      .setDisplaySize(gear.scarf.w, gear.scarf.h)
      .setTint(Number.parseInt(skin.scarf.slice(1), 16));

    this.bell = scene.add
      .image(gear.bell.x ?? 0, gear.bell.y ?? 0, gear.bell.key)
      .setOrigin(0.5, 0.5)
      .setDisplaySize(gear.bell.w, gear.bell.h);

    this.headC = scene.add.container(skin.head.socketX, skin.head.socketY);
    this.head = scene.add
      .image(0, 0, skin.head.key)
      .setOrigin(skin.head.originX, skin.head.originY)
      .setDisplaySize(skin.head.w, skin.head.h);
    this.headC.add(this.head);

    this.hat = scene.add
      .image(gear.hat.x ?? 0, gear.hat.y ?? 0, gear.hat.key)
      .setOrigin(0.5, 0.9)
      .setDisplaySize(gear.hat.w, gear.hat.h);
    this.headC.add(this.hat);
    this.torsoC.add(this.headC);
    this.torsoC.add(this.scarf);
    this.torsoC.add(this.bell);

    this.applyLook();
  }

  private addLeg(hip: Hip): void {
    const skin = this.skin;
    const container = this.scene.add
      .container(hip.x, hip.y)
      .setScale(hip.scale);
    const sprite = this.scene.add
      .image(0, 0, skin.leg.key)
      .setOrigin(skin.leg.originX, skin.leg.originY)
      .setDisplaySize(skin.leg.w, skin.leg.h);
    const boot = this.scene.add
      .image(0, skin.gear.boot.y ?? 0, skin.gear.boot.key)
      .setOrigin(0.5, 0.5)
      .setDisplaySize(skin.gear.boot.w, skin.gear.boot.h)
      .setVisible(false);
    container.add(sprite);
    container.add(boot);
    this.bodyC.add(container);
    this.legs.push({ container, sprite, boot, hip });
  }

  private applyLook(): void {
    const scarf = Number.parseInt(this.skin.scarf.slice(1), 16);
    this.scarf.setTint(scarf);

    // Gear art is authored against Bramble's proportions; scale it with the goat
    // so Boulder's broad chest and Ibex's tall head stay covered.
    const bodyScale = this.skin.body.w / 60;
    const hoofScale = this.skin.leg.w / 18;

    const bodyArt = gearArt('body', this.look.body);
    this.cape.setVisible(bodyArt !== undefined);
    if (bodyArt) {
      this.cape
        .setTexture(bodyArt.key)
        .setDisplaySize(bodyArt.w * bodyScale, bodyArt.h * bodyScale)
        .clearTint();
    }
    this.capeBaseX = this.cape.scaleX;
    this.capeBaseY = this.cape.scaleY;

    const hatArt = gearArt('hat', this.look.hat);
    this.hat.setVisible(hatArt !== undefined);
    if (hatArt) {
      // Anchors are head-canvas fractions: caps perch on the skull top,
      // goggles sit on the eye line. Convert to head-container space.
      const head = this.skin.head;
      const hs = head.w / 74;
      const fx = hatArt.fx ?? 0.52;
      const fy = hatArt.fy ?? 0.32;
      this.hat
        .setTexture(hatArt.key)
        .setOrigin(0.5, 0.85)
        .setPosition((fx - head.originX) * head.w, (fy - head.originY) * head.h)
        .setDisplaySize(hatArt.w * hs, hatArt.h * hs)
        .clearTint();
    }

    const hoofArt = gearArt('hooves', this.look.hooves);
    for (const leg of this.legs) {
      leg.boot.setVisible(hoofArt !== undefined);
      if (hoofArt) {
        leg.boot
          .setTexture(hoofArt.key)
          .setDisplaySize(hoofArt.w * hoofScale, hoofArt.h * hoofScale)
          .clearTint();
      }
    }
  }

  setLook(look: GoatLook): void {
    this.look = look;
    this.applyLook();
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

  launchPulse(vx = this.vx, vy = this.vy): void {
    this.sx = 0.88;
    this.sy = 1.18;
    this.grounded = false;
    this.state = 'jump';
    this.stateTime = 0;
    this.jumpKind =
      Math.abs(vy) > Math.abs(vx) * 0.95
        ? 'steep'
        : Math.abs(vx) > Math.abs(vy) * 1.45
          ? 'flat'
          : 'diagonal';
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

  update(dt: number, aiming: boolean, gliding = false): void {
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
        ? gliding
          ? 'glide'
          : this.vy > 35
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
    const t = this.stateTime;

    // Body anchor + tilt.
    let bodyY = this.bodyBaseY;
    let targetTilt = 0;
    if (!this.grounded) {
      targetTilt =
        clamp((this.vx / 1500) * 14, -16, 16) + (this.vy > 0 ? 5 : -4);
    }

    if (this.state === 'idle') {
      this.bobT += dt;
      bodyY += Math.sin(this.bobT * 3.2 + style.phase) * 1.1 * style.bounce;
    } else if (this.state === 'crouch') {
      bodyY -= 2.4 + this.aimPower * 1.8 + Math.sin(t * 8 + style.phase) * 0.35;
      targetTilt = -clamp(this.aimPullX / 260, -1, 1) * 7 * style.head;
    } else if (this.state === 'jump') {
      targetTilt +=
        (this.jumpKind === 'steep' ? -9 : this.jumpKind === 'flat' ? 3 : -5) +
        (style.phase - 2.5) * 1.1;
    } else if (this.state === 'fall') {
      targetTilt += 3;
    } else if (this.state === 'glide') {
      targetTilt = -15;
    } else if (this.state === 'land') {
      bodyY += 1.5;
    }

    this.tilt = lerp(this.tilt, targetTilt, dt * 9);
    this.bodyC.y = this.bodyBaseY;
    this.bodyC.setAngle(this.grounded ? 0 : this.tilt);
    this.torsoC.y = bodyY - this.bodyBaseY;
    this.torsoC.setAngle(this.grounded ? this.tilt * 0.55 : 0);

    // Legs.
    for (const leg of this.legs) {
      const phase = leg.hip.phase + style.phase;
      let rot = 0;
      let yOff = 0;
      if (this.state === 'idle') {
        rot = Math.sin(this.bobT * 2.4 + phase) * 0.028 * style.leg;
      } else if (this.state === 'crouch') {
        rot = (leg.hip.back ? 0.16 : -0.16) + Math.sin(t * 9 + phase) * 0.025 * style.leg;
        yOff = 1.4;
      } else if (this.state === 'jump') {
        const back = leg.hip.back;
        if (this.jumpKind === 'steep') rot = back ? 0.46 : -0.38;
        else if (this.jumpKind === 'flat') rot = back ? 0.68 : -0.68;
        else rot = back ? 0.30 : -0.56;
        rot += (style.leg - 1) * (back ? 0.16 : -0.20);
        rot += Math.sin(t * 20 + phase) * 0.08 * style.leg;
      } else if (this.state === 'fall') {
        rot = (leg.hip.back ? 0.16 : -0.13) + Math.sin(t * 9 + phase) * 0.16 * style.leg;
        yOff = Math.sin(t * 7 + phase) * 0.8;
      } else if (this.state === 'glide') {
        rot = leg.hip.back ? 0.55 : 0.22;
        rot += Math.sin(t * 5 + phase) * 0.06 * style.leg;
      } else if (this.state === 'land') {
        rot = leg.hip.back ? 0.2 : -0.2;
      }
      leg.container.rotation = rot;
      leg.container.y = leg.hip.y + yOff;
    }

    // Tail: gentle wag, lifts in the air.
    let tailRot = Math.sin(this.bobT * 2.0 + style.phase) * 0.06 * style.tail;
    if (this.state === 'crouch') tailRot = -0.1;
    else if (this.state === 'jump' || this.state === 'fall') tailRot = 0.25;
    else if (this.state === 'glide') tailRot = 0.45;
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
    } else if (this.state === 'glide') {
      headY = -0.4;
      headRot = -0.16;
    } else if (this.state === 'land') {
      headY = 1.2;
    }
    this.headC.y = this.skin.head.socketY + headY;
    this.headC.rotation = headRot;

    // Scarf: base tilt follows the neck slope (mirrored with the rig flip),
    // and trails a little in the air.
    this.scarf.rotation =
      this.state === 'glide' || this.state === 'fall'
        ? -0.18 + Math.sin(t * 6 + style.phase) * 0.06
        : -0.16 + Math.sin(this.bobT * 2.2 + style.phase) * 0.035;

    // Cape spreads into a glide wing.
    const glideT = this.state === 'glide' ? 1 : 0;
    const capeSpread = 1 + glideT * 0.65;
    this.cape.setScale(
      this.capeBaseX * capeSpread,
      this.capeBaseY * (1 + glideT * 0.28)
    );
    this.cape.rotation = glideT ? -0.18 : 0;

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
