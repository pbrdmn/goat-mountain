import Phaser from 'phaser';
import {
  GRAVITY,
  MAX_LAUNCH_SPEED,
  MAX_PULL,
  MIN_AIM_HOLD_MS,
  MIN_PULL,
} from '../constants';
import { biomeAtAltitude } from '../data/biomes';
import type { Backdrop } from '../objects/Backdrop';
import type { GoatBase } from '../objects/GoatBase';

/** The launch vector a completed drag turns into. */
export interface AimLaunch {
  vx: number;
  vy: number;
  dirX: number;
  dirY: number;
  power: number;
}

export interface AimDeps {
  goat: GoatBase;
  backdrop: Backdrop;
  /** Full-screen veil faded in while the world holds still. */
  focus: Phaser.GameObjects.Rectangle;
  /** Current altitude in metres, for wind selection. */
  altitude: () => number;
  /** Launch power multiplier from the perfect-flow streak (1.05^flow). */
  launchMultiplier: () => number;
  /** World freeze follows the aim; the accumulator resets with it. */
  setFrozen: (frozen: boolean) => void;
  onLaunch: (launch: AimLaunch) => void;
}

/**
 * Slingshot aiming: pointer tracking, pull clamping, the held wind for the
 * next jump, the trajectory preview and the freeze-while-aiming feel. The
 * scene decides what a launch means; the controller turns a drag into a
 * launch vector.
 */
export class AimController {
  private readonly scene: Phaser.Scene;
  private readonly goat: GoatBase;
  private readonly backdrop: Backdrop;
  private readonly focus: Phaser.GameObjects.Rectangle;
  private readonly altitude: () => number;
  private readonly launchMultiplier: () => number;
  private readonly setFrozen: (frozen: boolean) => void;
  private readonly onLaunch: (launch: AimLaunch) => void;

  private readonly gfx: Phaser.GameObjects.Graphics;

  private aiming = false;
  private pointerDown = false;
  private pullX = 0;
  private pullY = 0;
  private startX = 0;
  private startY = 0;
  private startedAt = 0;
  private pointerX = 0;
  private pointerY = 0;

  /** Wind for the upcoming jump; re-rolled at aim start and held after, so
      the preview and the flight always agree on a single number. */
  private windHold = 0;

  /** Wall-clock time of the last tap, for the perfect-landing window. */
  private tapAt: number | null = null;

  constructor(scene: Phaser.Scene, deps: AimDeps) {
    this.scene = scene;
    this.goat = deps.goat;
    this.backdrop = deps.backdrop;
    this.focus = deps.focus;
    this.altitude = deps.altitude;
    this.launchMultiplier = deps.launchMultiplier;
    this.setFrozen = deps.setFrozen;
    this.onLaunch = deps.onLaunch;
    this.gfx = scene.add.graphics().setDepth(20);
  }

  get isAiming(): boolean {
    return this.aiming;
  }

  get isPointerDown(): boolean {
    return this.pointerDown;
  }

  /** Vertical pull component; the camera leans back with it while aiming. */
  get pullDown(): number {
    return this.pullY;
  }

  get windX(): number {
    return this.windHold;
  }

  get lastTapAt(): number | null {
    return this.tapAt;
  }

  /** Every press: records the tap and starts an aim when the goat is grounded. */
  press(x: number, y: number): void {
    this.pointerX = x;
    this.pointerY = y;
    this.pointerDown = true;
    this.tapAt = performance.now();
    this.begin(x, y);
  }

  move(x: number, y: number): void {
    this.pointerX = x;
    this.pointerY = y;
    if (!this.aiming) return;

    let dx = x - this.startX;
    let dy = y - this.startY;
    const len = Math.hypot(dx, dy);
    if (len > MAX_PULL) {
      dx = (dx / len) * MAX_PULL;
      dy = (dy / len) * MAX_PULL;
    }
    this.pullX = dx;
    this.pullY = dy;
    this.goat.setAimPower(Math.min(1, Math.hypot(dx, dy) / MAX_PULL));
    this.goat.setAimPull(dx, dy);
  }

  /** Every release: a held, pulled-back drag launches; anything else cancels. */
  release(): void {
    this.pointerDown = false;
    if (!this.aiming) return;
    // A tap too brief to be a deliberate pull never launches.
    if (performance.now() - this.startedAt < MIN_AIM_HOLD_MS) {
      this.endAim();
      return;
    }
    if (Math.hypot(this.pullX, this.pullY) >= MIN_PULL) this.fire();
    else this.endAim();
  }

  /** Tab-away or death: drop any in-flight aim. */
  cancel(): void {
    this.pointerDown = false;
    if (this.aiming) this.endAim();
  }

  /** Land while the pointer is still held: pick the aim straight back up. */
  beginIfHeld(): void {
    if (this.pointerDown) this.begin(this.pointerX, this.pointerY);
  }

  begin(x: number, y: number): void {
    if (this.aiming || !this.goat.grounded) return;
    this.aiming = true;
    this.rerollWind();
    this.startedAt = performance.now();
    this.setFrozen(true);
    this.startX = x;
    this.startY = y;
    this.pullX = 0;
    this.pullY = 0;
    this.goat.setAimPower(0);
    this.goat.setAimPull(0, 0);
    this.backdrop.setPaused(true);
    this.scene.tweens.add({ targets: this.focus, alpha: 0.12, duration: 180 });
  }

  private endAim(): void {
    this.aiming = false;
    this.pointerDown = false;
    this.pullX = 0;
    this.pullY = 0;
    this.setFrozen(false);
    this.goat.setAimPower(0);
    this.goat.setAimPull(0, 0);
    this.backdrop.setPaused(false);
    this.gfx.clear();
    this.scene.tweens.add({ targets: this.focus, alpha: 0, duration: 150 });
  }

  private fire(): void {
    const len = Math.hypot(this.pullX, this.pullY);
    const power = Math.min(1, len / MAX_PULL);
    const speed = power * MAX_LAUNCH_SPEED * this.launchMultiplier();
    const dirX = -this.pullX / len;
    const dirY = -this.pullY / len;
    this.tapAt = null;
    this.endAim();
    this.onLaunch({ vx: dirX * speed, vy: dirY * speed, dirX, dirY, power });
  }

  /** Pick a fresh wind from the current biome's range for the next jump. */
  rerollWind(): void {
    const biome = biomeAtAltitude(this.altitude());
    if (!biome.wind) {
      this.windHold = 0;
      return;
    }
    const strength = biome.wind * (0.4 + Math.random() * 0.6);
    this.windHold = Math.random() < 0.5 ? -strength : strength;
  }

  /** Wipe the aim graphics when not aiming. */
  clearGfx(): void {
    this.gfx.clear();
  }

  /** Elastic band, short trajectory preview, direction arrow and power ring. */
  draw(): void {
    const g = this.gfx;
    g.clear();

    const len = Math.hypot(this.pullX, this.pullY);
    const power = Math.min(1, len / MAX_PULL);
    const gx = this.goat.x + this.pullX;
    const gy = this.goat.y + this.pullY;

    // Elastic band + ghost pull ring.
    g.lineStyle(7, 0xf5e6c8, 0.45);
    g.lineBetween(this.goat.x, this.goat.y - 24, gx, gy);
    g.lineStyle(2, 0xffffff, 0.28);
    g.lineBetween(this.goat.x, this.goat.y, gx, gy);
    g.fillStyle(0xfff3d0, 0.16);
    g.fillCircle(gx, gy, 16);
    g.lineStyle(2.5, 0xfff3d0, 0.6);
    g.strokeCircle(gx, gy, 16);

    if (len > 4) {
      const ux = -this.pullX / len;
      const uy = -this.pullY / len;
      // Same multiplied speed as fire(), so the preview shows the true
      // boosted arc while the flow streak is running.
      const speed = power * MAX_LAUNCH_SPEED * this.launchMultiplier();
      const vx = ux * speed;
      const vy = uy * speed;

      // Short trajectory preview — deliberately not the whole arc. Wind is
      // held for the jump, so the dots show the true drift.
      const steps = 26;
      for (let i = 0; i < steps; i += 1) {
        const t = i * 0.028;
        const x = this.goat.x + vx * t + 0.5 * this.windHold * t * t;
        const y = this.goat.y + vy * t + 0.5 * GRAVITY * t * t;
        const a = 0.68 * (1 - i / (steps + 1));
        g.fillStyle(0xfff3d0, a);
        g.fillCircle(x, y, Math.max(1.8, 5.2 - i * 0.13));
      }

      // Direction arrow.
      const ax = this.goat.x;
      const ay = this.goat.y - 24;
      const tx = ax + ux * (54 + power * 46);
      const ty = ay + uy * (54 + power * 46);
      g.lineStyle(4, 0xffe9a8, 0.85);
      g.lineBetween(ax, ay, tx, ty);
      const angle = Math.atan2(ty - ay, tx - ax);
      g.fillStyle(0xffe9a8, 0.9);
      g.fillTriangle(
        tx,
        ty,
        tx - Math.cos(angle - 0.42) * 14,
        ty - Math.sin(angle - 0.42) * 14,
        tx - Math.cos(angle + 0.42) * 14,
        ty - Math.sin(angle + 0.42) * 14
      );
    }

    // Power ring around the goat.
    g.lineStyle(3, 0xffe9a8, 0.28);
    g.strokeCircle(this.goat.x, this.goat.y - 18, 36);
    if (power > 0.01) {
      g.lineStyle(4, 0xffe9a8, 0.85);
      g.beginPath();
      g.arc(
        this.goat.x,
        this.goat.y - 18,
        36,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * power,
        false
      );
      g.strokePath();
    }
  }
}
