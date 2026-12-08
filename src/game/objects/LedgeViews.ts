import Phaser from 'phaser';
import { GAME_HEIGHT } from '../constants';
import type { LedgeGenerator } from '../systems/LedgeGenerator';
import type { LedgeDef } from '../types';
import { createLedgeView } from './ledgeView';

/**
 * Ledge geometry lives in the generator, but painted views only exist near
 * the camera. At the Crown that keeps ~20 live containers instead of ~300.
 */
export class LedgeViews {
  private readonly scene: Phaser.Scene;
  private readonly gen: LedgeGenerator;
  private readonly views = new Map<number, Phaser.GameObjects.Container>();

  constructor(scene: Phaser.Scene, gen: LedgeGenerator) {
    this.scene = scene;
    this.gen = gen;
  }

  /** Live painted views (diagnostics). */
  get count(): number {
    return this.views.size;
  }

  /** Create views for ledges near the camera, destroy the ones far away. */
  sync(scrollY: number): void {
    const top = scrollY - 700;
    const bottom = scrollY + GAME_HEIGHT + 700;

    for (const def of this.gen.ledges) {
      const inRange = def.topY >= top && def.topY <= bottom;
      const view = this.views.get(def.id);

      if (!inRange) {
        if (view) {
          this.scene.tweens.killTweensOf(view);
          view.destroy();
          this.views.delete(def.id);
        }
        continue;
      }

      if (def.broken) continue;
      if (!view) {
        this.views.set(def.id, createLedgeView(this.scene, def));
      }
    }
  }

  /** Keep a moving ledge's painted view glued to its geometry. */
  setX(ledgeId: number, x: number): void {
    const view = this.views.get(ledgeId);
    if (view && view.active) view.x = x;
  }

  /** Shake crumbly ledges just before they give way; snap to geometry otherwise. */
  animateCrumbling(simTime: number, frozen: boolean): void {
    for (const l of this.gen.ledges) {
      if (l.type !== 'crumbly' || l.broken) continue;
      const view = this.views.get(l.id);
      if (!view || !view.active) continue;
      if (!frozen && l.crumbleT !== undefined && l.crumbleT < 0.55) {
        view.x = l.x + Math.sin(simTime * 58) * 3.5;
      } else {
        view.x = l.x;
      }
    }
  }

  /** Tumble a broken ledge's view out of the world. */
  animateBreak(ledge: LedgeDef): void {
    const view = this.views.get(ledge.id);
    if (view && view.active) {
      this.scene.tweens.add({
        targets: view,
        y: view.y + 760,
        angle: 18,
        alpha: 0,
        duration: 850,
        ease: 'Cubic.easeIn',
      });
    }
  }
}
