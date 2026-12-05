import Phaser from 'phaser';
import { GEAR_ITEM_BY_ID, GEAR_SET_BY_ID, type GearItem } from '../data/gear';
import type { LedgeDef } from '../types';

export interface CacheMarker {
  collect: () => void;
}

const LOCK = 0xd9a52a;

function slotGlyph(scene: Phaser.Scene, item: GearItem): Phaser.GameObjects.Graphics {
  const g = scene.make.graphics({}, false);
  g.fillStyle(0xf5efe2, 1);
  if (item.slot === 'head') {
    g.fillRoundedRect(-8, -4, 16, 4, 2);
    g.fillRoundedRect(-5, -11, 10, 8, 3);
  } else if (item.slot === 'feet') {
    g.fillRoundedRect(-7, -10, 8, 12, 2);
    g.fillRoundedRect(-7, 0, 14, 4, 2);
  } else {
    g.fillTriangle(-8, -10, 8, -10, 0, 7);
  }
  return g;
}

export function createCacheMarker(scene: Phaser.Scene, def: LedgeDef): CacheMarker | null {
  if (!def.cacheId) return null;
  const item = GEAR_ITEM_BY_ID[def.cacheId];
  if (!item) return null;
  const set = GEAR_SET_BY_ID[item.setId];
  const color = set?.color ?? 0xffe9a8;

  const x = def.x + def.width / 2 - 30;
  const container = scene.add.container(x, def.topY).setDepth(4);

  const glow = scene.add
    .image(0, -34, 'glow')
    .setTint(color)
    .setScale(0.72)
    .setAlpha(0.38);

  const badgeBox = scene.add.container(0, -50);
  const badge = scene.add.graphics();
  badge.fillStyle(0x0b1420, 0.95);
  badge.fillCircle(0, 0, 12);
  badge.lineStyle(2, color, 1);
  badge.strokeCircle(0, 0, 12);
  const glyph = slotGlyph(scene, item);
  badgeBox.add([badge, glyph]);

  const chest = scene.add.graphics();
  chest.fillStyle(0x4a3524, 1);
  chest.fillRoundedRect(-24, -18, 48, 22, 6);
  chest.fillStyle(0x5a4330, 1);
  chest.fillRoundedRect(-26, -30, 52, 14, 5);
  chest.fillStyle(LOCK, 1);
  chest.fillRoundedRect(-3, -30, 6, 34, 2);
  chest.fillRoundedRect(-5, -8, 10, 8, 2);
  chest.lineStyle(1.5, 0x2a1d13, 0.7);
  chest.strokeRoundedRect(-24, -18, 48, 22, 6);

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
