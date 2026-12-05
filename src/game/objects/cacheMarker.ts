import Phaser from 'phaser';
import { GEAR_ITEM_BY_ID, GEAR_SET_BY_ID, type GearItem } from '../data/gear';
import type { LedgeDef } from '../types';

export interface CacheMarker {
  collect: () => void;
}

const SLOT_ICON: Record<GearItem['slot'], string> = {
  head: 'gear-icon-head',
  hooves: 'gear-icon-hooves',
  body: 'gear-icon-body',
};

export function createCacheMarker(scene: Phaser.Scene, def: LedgeDef): CacheMarker | null {
  if (!def.cacheId) return null;
  const item = GEAR_ITEM_BY_ID[def.cacheId];
  if (!item) return null;
  const set = GEAR_SET_BY_ID[item.setId];
  const color = set?.color ?? 0xffe9a8;

  const x = def.x + def.width / 2 - 30;
  const container = scene.add.container(x, def.topY).setDepth(4);

  const glow = scene.add
    .image(0, -30, 'glow')
    .setTint(color)
    .setScale(0.72)
    .setAlpha(0.38);

  const chest = scene.add
    .image(0, 0, 'cache-chest')
    .setOrigin(0.5, 1)
    .setDisplaySize(54, 46);

  const badgeBox = scene.add.container(0, -50);
  const badge = scene.add
    .image(0, 0, 'ui-chip')
    .setDisplaySize(27, 27)
    .setTint(color);
  const icon = scene.add
    .image(0, 0, SLOT_ICON[item.slot])
    .setDisplaySize(16, 16)
    .setTint(0xffffff);
  badgeBox.add([badge, icon]);

  container.add([glow, chest, badgeBox]);

  scene.tweens.add({
    targets: glow,
    alpha: 0.62,
    scale: 0.92,
    duration: 900,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  scene.tweens.add({
    targets: badgeBox,
    y: -56,
    duration: 1200,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });

  let collected = false;
  const collect = (): void => {
    if (collected) return;
    collected = true;
    scene.tweens.killTweensOf([glow, badgeBox]);
    scene.tweens.add({
      targets: container,
      y: container.y - 26,
      alpha: 0,
      scaleX: 1.18,
      scaleY: 1.18,
      duration: 420,
      ease: 'Cubic.easeIn',
    });
    const p = scene.add.particles(x, def.topY - 34, 'dot', {
      speed: { min: 50, max: 160 },
      angle: { min: 200, max: 340 },
      gravityY: 420,
      lifespan: 520,
      frequency: -1,
      quantity: 1,
      scale: { start: 0.5, end: 0 },
      alpha: { start: 0.75, end: 0 },
      tint: color,
      emitting: false,
    });
    p.setDepth(7);
    p.explode(12);
    scene.time.delayedCall(800, () => p.destroy());
    scene.time.delayedCall(460, () => container.destroy());
  };

  return { collect };
}
