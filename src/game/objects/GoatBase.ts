import Phaser from 'phaser';
import { clamp, lerp } from '../util/math';

export type GoatState = 'idle' | 'crouch' | 'jump' | 'fall' | 'land';

/**
 * Shared goat behaviour: position and facing, the idle/crouch/jump/fall/land
 * state machine, aim input, squash-and-stretch easing, the ground shadow and
 * the perfect-landing flash. Subclasses only own their look and paint it in
 * paint(); everything here is identical between the sheet poses and the
 * painted rig.
 */
export abstract class GoatBase {
  readonly scene: Phaser.Scene;
  readonly root: Phaser.GameObjects.Container;
  protected readonly shadow: Phaser.GameObjects.Image;

  x: number;
  y: number;
  vx = 0;
  vy = 0;
  grounded = true;

  protected facing = 1;
  protected sx = 1;
  protected sy = 1;
  protected aimPower = 0;
  protected aimPullX = 0;
  protected aimPullY = 0;
  protected bobT = 0;

  protected state: GoatState = 'idle';
  protected stateTime = 0;

  /** Squash amounts while aiming; each look tunes its own feel. */
  protected readonly aimSquashX: number = 0.17;
  protected readonly aimSquashY: number = 0.24;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    this.x = x;
    this.y = y;

    this.shadow = scene.add
      .image(x, y + 1, 'goat-shadow')
      .setDepth(9)
      .setAlpha(0.72);

    this.root = scene.add.container(x, y).setDepth(10);
  }

  setAimPower(power: number): void {
    this.aimPower = clamp(power, 0, 1);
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

  launchPulse(): void {
    this.grounded = false;
    this.state = 'jump';
    this.stateTime = 0;
  }

  /** Subclasses tune their landing squash from the perfect flag. */
  landPulse(_perfect: boolean): void {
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

    // State machine: the landing pose holds for 0.2 s before easing out.
    const stillLanding = this.state === 'land' && this.stateTime < 0.2;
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
      this.onEnterState(nextState);
    }
    this.stateTime += dt;

    if (this.state === 'land' && this.stateTime > 0.2) {
      this.state = this.grounded ? (aiming ? 'crouch' : 'idle') : 'fall';
      this.stateTime = 0;
    }

    if (this.state === 'idle') this.bobT += dt;

    // Squash/stretch easing; subclasses apply sx/sy inside paint().
    if (aiming) {
      this.sx = 1 + this.aimPower * this.aimSquashX;
      this.sy = 1 - this.aimPower * this.aimSquashY;
    } else if (this.state !== 'land') {
      this.sx = lerp(this.sx, 1, dt * 11);
      this.sy = lerp(this.sy, 1, dt * 11);
    }

    this.paint(dt, aiming);
  }

  /** Hook for look-specific reactions to entering a state. */
  protected onEnterState(_next: GoatState): void {
    // No-op by default.
  }

  /** Renders the goat for this frame from the shared state above. */
  protected abstract paint(dt: number, aiming: boolean): void;

  destroy(): void {
    this.root.destroy();
    this.shadow.destroy();
  }
}
