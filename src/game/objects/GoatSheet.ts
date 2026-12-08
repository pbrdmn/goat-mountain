import Phaser from 'phaser';
import { measureFootGap } from '../util/measure';
import { GoatBase } from './GoatBase';

/**
 * The hero goat as clipped reference-sheet poses: one painted sprite per
 * state, swapped by the state machine (in GoatBase) and mirrored for
 * facing. No rig — the reference art IS the look, so the game just shows
 * the right pose.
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

/** True once gen-art has registered the clipped pose textures. */
export function sheetGoatAvailable(scene: Phaser.Scene): boolean {
  return POSE_KEYS.every((k) => scene.textures.exists(k));
}

export class GoatSheet extends GoatBase {
  private readonly img: Phaser.GameObjects.Image;

  protected readonly aimSquashX = 0.14;
  protected readonly aimSquashY = 0.18;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);

    this.shadow.setDisplaySize(60, 16);
    this.img = scene.add
      .image(0, -55, POSE_KEYS[POSE_BY_STATE.idle])
      .setOrigin(0.5, 1);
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

  override launchPulse(): void {
    super.launchPulse();
    this.sx = 0.9;
    this.sy = 1.16;
  }

  override landPulse(perfect: boolean): void {
    super.landPulse(perfect);
    this.sx = perfect ? 1.18 : 1.12;
    this.sy = perfect ? 0.82 : 0.88;
  }

  private poseIndex(): number {
    if (this.state === 'crouch' && this.aimPower > DEEP_CROUCH_POWER) {
      return DEEP_CROUCH_POSE;
    }
    return POSE_BY_STATE[this.state];
  }

  protected paint(_dt: number, _aiming: boolean): void {
    this.img.setTexture(POSE_KEYS[this.poseIndex()]);
    this.img.setFlipX(this.facing < 0);
    this.placeSprite();

    // Gentle idle bob on the sprite.
    if (this.state === 'idle') {
      this.img.y += Math.sin(this.bobT * 3.2) * 1.5;
    }
  }
}
