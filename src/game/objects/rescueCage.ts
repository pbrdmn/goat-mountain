import Phaser from 'phaser';
import { GOAT_BY_ID } from '../data/goats';
import type { LedgeDef } from '../types';

export interface RescueCage {
  collapse: () => void;
  releaseGoat: () => void;
}

const IRON = 0x30343a;
const IRON_LIGHT = 0x59606a;
const WOOD = 0x4a3524;
const LOCK = 0xd9a52a;

function makeMiniGoat(
  scene: Phaser.Scene,
  x: number,
  y: number,
  scarf: number,
  scale: number,
  depth: number
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y).setScale(scale).setDepth(depth);
  const g = scene.make.graphics({}, false);

  g.fillStyle(0xf2e9d8, 1);
  g.fillEllipse(0, 0, 32, 19);
  g.fillEllipse(12, -8, 19, 15);
  g.lineStyle(3.5, 0xe8d9b8, 1);
  g.lineBetween(7, -16, 3, -25);
  g.lineBetween(16, -16, 20, -25);
  g.fillStyle(scarf, 1);
  g.fillTriangle(-9, 2, 8, 7, -7, 9);
  g.fillStyle(0x1a2229, 1);
  g.fillCircle(17, -8, 1.9);

  container.add(g);
  return container;
}

function drawFreed(scene: Phaser.Scene, container: Phaser.GameObjects.Container, scarf: number): void {
  const g = scene.make.graphics({}, false);

  // Broken base.
  g.fillStyle(WOOD, 0.85);
  g.fillRoundedRect(-32, -7, 26, 7, 2);
  g.fillRoundedRect(8, -7, 24, 7, 2);

  // Bent bars on the ground.
  g.lineStyle(4, IRON, 0.9);
  g.lineBetween(-30, -2, -16, -10);
  g.lineBetween(-22, -2, -8, -6);
  g.lineBetween(-4, -2, 12, -11);
  g.lineBetween(10, -2, 26, -7);
  g.lineBetween(2, -4, 16, -3);

  // The lock, abandoned.
  g.fillStyle(LOCK, 1);
  g.fillRoundedRect(15, -11, 10, 8, 2);
  g.lineStyle(2, LOCK, 1);
  g.strokeCircle(20, -13, 4);

  // Scarf-coloured freed badge with a check.
  g.fillStyle(0x0b1420, 1);
  g.fillCircle(0, -42, 10);
  g.lineStyle(2.5, scarf, 1);
  g.strokeCircle(0, -42, 10);
  g.lineStyle(3, 0xf5efe2, 1);
  g.lineBetween(-4, -42, -1, -39);
  g.lineBetween(-1, -39, 5, -47);

  container.add(g);
}

export function createRescueCage(
  scene: Phaser.Scene,
  def: LedgeDef,
  freed: boolean
): RescueCage {
  const goat = def.rescueId ? GOAT_BY_ID[def.rescueId] : undefined;
  const scarf = goat?.scarf ?? 0xc9524f;
  const cageX = def.x + def.width / 2 - 30;
  const container = scene.add.container(cageX, def.topY).setDepth(3);

  if (freed) {
    drawFreed(scene, container, scarf);
    return { collapse: () => undefined, releaseGoat: () => undefined };
  }

  // Base + frame.
  const base = scene.add.rectangle(0, -4, 68, 8, WOOD, 1);
  const top = scene.add.rectangle(0, -66, 68, 5, IRON, 1);
  const postL = scene.add.rectangle(-32, -36, 5, 58, IRON, 1);
  const postR = scene.add.rectangle(32, -36, 5, 58, IRON, 1);
  const bars: Phaser.GameObjects.Rectangle[] = [];
  for (const bx of [-24, -12, 0, 12, 24]) {
    bars.push(scene.add.rectangle(bx, -37, 3, 56, IRON, 1));
  }
  const highlights: Phaser.GameObjects.Rectangle[] = [];
  for (const bx of [-24, -12, 0, 12, 24]) {
    highlights.push(scene.add.rectangle(bx - 0.6, -37, 1, 54, IRON_LIGHT, 0.7));
  }

  // Lock on the door.
  const lock = scene.add.graphics();
  lock.setPosition(0, -30);
  lock.fillStyle(LOCK, 1);
  lock.fillRoundedRect(-5, -2, 10, 9, 2);
  lock.lineStyle(2.5, LOCK, 1);
  lock.strokeCircle(0, -4, 4.5);

  // Goat inside.
  const inside = makeMiniGoat(scene, 0, -31, scarf, 0.82, 0);

  // Help bubble.
  const bubble = scene.add.container(29, -86);
  const bubbleBg = scene.add.circle(0, 0, 11, 0xfff3d0, 0.95);
  const bubbleMark = scene.add
    .text(0, -1, '!', {
      fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#1a2229',
    })
    .setOrigin(0.5)
    .setResolution(2);
  bubble.add([bubbleBg, bubbleMark]);

  container.add([base, ...bars, ...highlights, top, postL, postR, inside, lock, bubble]);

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
      targets: lock,
      x: 14,
      y: -58,
      angle: 220,
      alpha: 0,
      duration: 320,
      ease: 'Cubic.easeOut',
    });
    scene.tweens.add({
      targets: inside,
      alpha: 0,
      scaleX: 0.6,
      scaleY: 0.6,
      duration: 200,
    });
    scene.tweens.add({
      targets: top,
      y: -52,
      angle: 14,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeIn',
    });
    for (const [i, bar] of [...bars, ...highlights].entries()) {
      scene.tweens.add({
        targets: bar,
        x: bar.x + Phaser.Math.Between(-26, 26),
        y: bar.y + 34 + (i % 3) * 4,
        angle: Phaser.Math.Between(-60, 60),
        alpha: 0,
        duration: 420 + (i % 3) * 60,
        delay: (i % 5) * 18,
        ease: 'Cubic.easeIn',
      });
    }
    scene.tweens.add({
      targets: [base, postL, postR],
      alpha: 0.15,
      duration: 300,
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

    scene.time.delayedCall(620, () => {
      container.setDepth(5);
      drawFreed(scene, container, scarf);
    });
  };

  const releaseGoat = (): void => {
    if (released) return;
    released = true;
    inside.setVisible(false);

    const leap = makeMiniGoat(scene, cageX, def.topY - 34, scarf, 1.05, 12);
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
