import Phaser from 'phaser';
import { measureFootGap } from '../util/measure';

/**
 * The hero goat as clipped reference-sheet poses: one painted sprite per
 * state, swapped by the state machine and mirrored for facing. No rig —
 * the reference art IS the look, so the game just shows the right pose.
 *
 * Pose files (tools/art-source/goat-pose-*.png) are copied into
 * public/art/goats/ and registered in the manifest by tools/gen-art.mjs.
 */

/** State -> pose index (row-major sheet order). Deep crouch uses pose 4. */
const POSE_BY_STATE: Record<string, number> = {
  idle: 0,
  crouch: 1,
  jump: 2,
  fall: 6,
  land: 7,
};
const DEEP_CROUCH_POSE = 4;
const DEEP_CROUCH_POWER = 0.55;
/** On-screen height of the goat sprite. */
const FIT_HEIGHT = 104;

const POSE_COUNT = 8;
const POSE_KEYS = Array.from({ length: POSE_COUNT }, (_, i) => `goat-pose-${i}`);

type GoatState = 'idle' | 'crouch' | 'jump' | 'fall' | 'land';

/** True once gen-art has registered the clipped pose textures. */
export function sheetGoatAvailable(scene: Phaser.Scene): boolean {
  return POSE_KEYS.every((k) => scene.textures.exists(k));
}

export class GoatSheet {
  readonly scene: Phaser.Scene;
  readonly root: Phaser.GameObjects.Container;
  readonly skinId: string;

  x: number;
  y: number;
  vx = 0;
  vy = 0;
  grounded = true;

  private readonly img: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;

  private facing = 1;
  private sx = 1;
  private sy = 1;
  private aimPower = 0;
  private aimPullX = 0;
  private aimPullY = 0;
  private bobT = 0;

  private state: GoatState = 'idle';
  private stateTime = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, goatId: string) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.skinId = goatId;

    this.shadow = scene.add
      .image(x, y + 1, 'goat-shadow')
      .setDepth(9)
      .setDisplaySize(60, 16)
      .setAlpha(0.72);

    this.root = scene.add.container(x, y).setDepth(10);
    this.img = scene.add.image(0, -55, POSE_KEYS[POSE_BY_STATE.idle]).setOrigin(0.5, 1);
    this.placeSprite();
    this.root.add(this.img);
  }

  /**
   * Scale to FIT_HEIGHT and drop the sprite so the measured hoof bottom
   * (above the clipper's transparent padding) sits exactly on the root line:
   * origin (0.5, 1) puts the canvas bottom at img.y, so img.y equals the
   * padded gap below the hooves.
   */
  private placeSprite(): void {
    const texH = this.img.height || 1;
    const base = FIT_HEIGHT / texH;
    this.img.setScale(this.sx * base, this.sy * base);
    const gap = measureFootGap(this.scene, this.img.texture.key) * base * this.sy;
    this.img.y = gap;
  }

  setAimPower(power: number): void {
    this.aimPower = Math.min(1, Math.max(0, power));
  }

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
    this.sx = 0.9;
    this.sy = 1.16;
    this.grounded = false;
    this.state = 'jump';
    this.stateTime = 0;
  }

  landPulse(perfect: boolean): void {
    this.sx = perfect ? 1.18 : 1.12;
    this.sy = perfect ? 0.82 : 0.88;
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

  private poseIndex(): number {
    if (this.state === 'crouch' && this.aimPower > DEEP_CROUCH_POWER) {
      return DEEP_CROUCH_POSE;
    }
    return POSE_BY_STATE[this.state];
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
    }
    this.stateTime += dt;
    if ((this.state as GoatState) === 'land' && this.stateTime > 0.2) {
      this.state = this.grounded ? (aiming ? 'crouch' : 'idle') : 'fall';
      this.stateTime = 0;
    }

    if (this.state === 'idle') this.bobT += dt;

    this.img.setTexture(POSE_KEYS[this.poseIndex()]);
    this.img.setFlipX(this.facing < 0);

    if (aiming) {
      this.sx = 1 + this.aimPower * 0.14;
      this.sy = 1 - this.aimPower * 0.18;
    } else if ((this.state as GoatState) !== 'land') {
      this.sx += (1 - this.sx) * Math.min(1, dt * 11);
      this.sy += (1 - this.sy) * Math.min(1, dt * 11);
    }
    this.placeSprite();

    // Gentle idle bob on the sprite.
    if (this.state === 'idle') {
      this.img.y += Math.sin(this.bobT * 3.2) * 1.5;
    }
  }

  destroy(): void {
    this.root.destroy();
    this.shadow.destroy();
  }
}
