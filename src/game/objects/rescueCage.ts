import Phaser from 'phaser';
import { getSkin } from '../assets';
import { GOAT_BY_ID } from '../data/goats';
import type { LedgeDef } from '../types';

export interface RescueCage {
  collapse: () => void;
  releaseGoat: () => void;
}

function makeMiniGoat(
  scene: Phaser.Scene,
  x: number,
  y: number,
  goatId: string | undefined,
  scale: number,
  depth: number
): Phaser.GameObjects.Container {
  const skin = getSkin(goatId);
  const container = scene.add.container(x, y).setScale(scale).setDepth(depth);
  const img = scene.add
    .image(0, 0, skin.miniKey)
    .setOrigin(0.5, 0.5)
    .setDisplaySize(skin.mini.w, skin.mini.h);
  container.add(img);
  return container;
}

export function createRescueCage(
  scene: Phaser.Scene,
  def: LedgeDef,
  freed: boolean
): RescueCage {
  const goat = def.rescueId ? GOAT_BY_ID[def.rescueId] : undefined;
  const cageX = def.x + def.width / 2 - 30;
  const container = scene.add.container(cageX, def.topY).setDepth(3);

  const addFreed = (): void => {
    const freedCage = scene.add
      .image(0, 0, 'cage-freed')
      .setOrigin(0.5, 1)
      .setDisplaySize(74, 68);
    container.add(freedCage);
  };

  if (freed) {
    addFreed();
    return { collapse: () => undefined, releaseGoat: () => undefined };
  }

  // Actual trapped goat skin, behind the bars.
  const inside = makeMiniGoat(scene, 0, -28, def.rescueId, 0.56, 0);
  container.add(inside);

  const cage = scene.add.image(0, 0, 'cage').setOrigin(0.5, 1).setDisplaySize(74, 88);
  container.add(cage);

  const bubble = scene.add.container(28, -88);
  const bubbleBg = scene.add.image(0, 0, 'bubble').setDisplaySize(26, 26);
  const bubbleMark = scene.add
    .text(0, -1, '!', {
      fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#1a2229',
    })
    .setOrigin(0.5)
    .setResolution(2);
  bubble.add([bubbleBg, bubbleMark]);
  container.add(bubble);

  let collapsed = false;
  let released = false;

  const collapse = (): void => {
    if (collapsed) return;
    collapsed = true;

    scene.tweens.add({
      targets: bubble,
      alpha: 0,
      scaleX: 0.6,
      scaleY: 0.6,
      duration: 180,
      ease: 'Cubic.easeIn',
    });
    scene.tweens.add({
      targets: cage,
      y: 18,
      angle: 12,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeIn',
    });
    scene.tweens.add({
      targets: inside,
      alpha: 0,
      scaleX: 0.45,
      scaleY: 0.45,
      duration: 200,
    });

    const dust = scene.add.particles(cageX, def.topY - 26, 'dot', {
      speed: { min: 50, max: 180 },
      angle: { min: 200, max: 340 },
      gravityY: 500,
      lifespan: 520,
      frequency: -1,
      quantity: 1,
      scale: { start: 0.5, end: 0 },
      alpha: { start: 0.6, end: 0 },
      tint: 0xd8d0c0,
      emitting: false,
    });
    dust.setDepth(7);
    dust.explode(14);
    scene.time.delayedCall(800, () => dust.destroy());

    scene.time.delayedCall(430, () => {
      cage.setVisible(false);
      container.setDepth(5);
      addFreed();
    });
  };

  const releaseGoat = (): void => {
    if (released) return;
    released = true;
    inside.setVisible(false);

    const leap = makeMiniGoat(scene, cageX, def.topY - 34, def.rescueId, 0.7, 12);
    scene.tweens.add({
      targets: leap,
      x: cageX - 26,
      y: def.topY - 70,
      angle: -18,
      duration: 270,
      ease: 'Quad.easeOut',
      onComplete: () => {
        scene.tweens.add({
          targets: leap,
          x: cageX - 90,
          y: def.topY + 720,
          angle: -250,
          alpha: 0,
          duration: 900,
          ease: 'Cubic.easeIn',
          onComplete: () => leap.destroy(),
        });
      },
    });
  };

  return { collapse, releaseGoat };
}
