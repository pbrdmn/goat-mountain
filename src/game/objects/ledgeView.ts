import Phaser from 'phaser';
import { BIOME_BY_ID } from '../data/biomes';
import { GOAT_BY_ID } from '../data/goats';
import type { LedgeDef } from '../types';

/**
 * Draws a ledge as a chunky little island of rock.
 * Geometry is local: the Graphics sits at (x, topY), top surface at y = 0.
 */
export function createLedgeView(scene: Phaser.Scene, def: LedgeDef): Phaser.GameObjects.Graphics {
  const biome = BIOME_BY_ID[def.biomeId];
  const g = scene.add.graphics({ x: def.x, y: def.topY });
  g.setDepth(2);
  g.setData('ledgeId', def.id);

  const w = def.width;
  const bodyH = def.type === 'camp' ? 30 : 20;

  // Soft shadow beneath the lip.
  g.fillStyle(0x000000, 0.18);
  g.fillRoundedRect(-w / 2 + 5, 9, w, bodyH + 12, 9);

  // Rock body.
  g.fillStyle(biome.ledgeBody, 1);
  g.fillRoundedRect(-w / 2, 0, w, bodyH + 12, 8);

  // Lower shade.
  g.fillStyle(biome.ledgeShade, 0.9);
  g.fillRoundedRect(-w / 2, bodyH * 0.55, w, bodyH * 0.45 + 12, 8);

  // Top surface.
  g.fillStyle(biome.ledgeTop, 1);
  g.fillRoundedRect(-w / 2, 0, w, 10, 5);

  // Rim light.
  g.fillStyle(0xffffff, 0.2);
  g.fillRoundedRect(-w / 2 + 7, 2, Math.max(0, w - 14), 3, 2);

  if (def.type === 'ground') {
    g.fillStyle(biome.ledgeTop, 0.95);
    g.fillRoundedRect(-w / 2, -2, w, 8, 4);
    for (let i = -w / 2 + 22; i < w / 2 - 12; i += 44) {
      g.fillStyle(biome.ledgeTop, 0.9);
      g.fillTriangle(i, 0, i + 4, -9, i + 8, 0);
    }
    g.setDepth(1);
    return g;
  }

  if (def.type === 'camp') {
    // Flag pole + pennant.
    const poleX = -w / 2 + 24;
    g.lineStyle(4, 0x2d2a24, 1);
    g.lineBetween(poleX, 0, poleX, -64);
    g.fillStyle(biome.accent, 1);
    g.fillTriangle(poleX + 2, -62, poleX + 2, -38, poleX + 36, -50);

    // Logs + fire.
    const fireX = w / 2 - 40;
    g.lineStyle(7, 0x4a3524, 1);
    g.lineBetween(fireX - 16, -2, fireX + 16, -8);
    g.lineBetween(fireX - 16, -8, fireX + 16, -2);
    g.fillStyle(0xff8a3d, 1);
    g.fillTriangle(fireX - 12, -6, fireX, -38, fireX + 4, -6);
    g.fillStyle(0xffd166, 1);
    g.fillTriangle(fireX - 5, -6, fireX + 3, -28, fireX + 10, -6);
    g.fillStyle(0xfff0b3, 1);
    g.fillCircle(fireX + 1, -12, 4);

    // A little ring of stones.
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      g.fillStyle(0x3b3a38, 1);
      g.fillCircle(fireX + Math.cos(a) * 20, -3 + Math.sin(a) * 5, 4);
    }
  }

  if (def.type === 'rescue') {
    const stranded = def.rescueId ? GOAT_BY_ID[def.rescueId] : undefined;
    const scarf = stranded?.scarf ?? 0xc9524f;

    // A little cairn at one end.
    const cairnX = -w / 2 + 30;
    g.fillStyle(0x3b3a38, 1);
    g.fillEllipse(cairnX, -2, 26, 10);
    g.fillEllipse(cairnX, -9, 18, 8);
    g.fillEllipse(cairnX, -15, 10, 7);

    // A stranded goat at the other.
    const cx = w / 2 - 46;
    g.fillStyle(0xf2e9d8, 1);
    g.fillEllipse(cx, -16, 26, 17);
    g.fillEllipse(cx + 12, -25, 16, 14);
    g.lineStyle(3, 0xe8d9b8, 1);
    g.lineBetween(cx + 8, -31, cx + 4, -39);
    g.lineBetween(cx + 16, -31, cx + 20, -39);
    g.fillStyle(scarf, 1);
    g.fillTriangle(cx - 4, -14, cx + 10, -10, cx - 3, -6);
    g.fillStyle(0x1a2229, 1);
    g.fillCircle(cx + 17, -25, 1.8);

    // Help bubble.
    g.fillStyle(0xffffff, 0.92);
    g.fillCircle(cx + 28, -46, 10);
    g.fillStyle(0x2c2823, 1);
    g.fillRect(cx + 26.5, -51, 3, 7);
    g.fillCircle(cx + 28, -41, 1.8);
  }

  if (def.type === 'crumbly') {
    g.lineStyle(2, 0x2b211a, 0.7);
    g.lineBetween(-w / 2 + 14, 8, -w / 2 + 26, bodyH + 4);
    g.lineBetween(-w / 2 + 26, bodyH + 4, -w / 2 + 22, bodyH + 16);
    g.lineBetween(w / 2 - 18, 8, w / 2 - 30, bodyH + 8);
    g.lineBetween(w / 2 - 30, bodyH + 8, w / 2 - 38, bodyH + 18);
  }

  if (def.type === 'ice') {
    g.fillStyle(0xbfeaff, 0.85);
    g.fillRoundedRect(-w / 2, 0, w, 9, 4);
    g.fillStyle(0xffffff, 0.7);
    g.fillRoundedRect(-w / 2 + 10, 2, Math.max(0, w * 0.36), 3, 1);
  }

  if (def.type === 'moving') {
    g.lineStyle(2, 0xffffff, 0.35);
    g.lineBetween(-w / 2 + 12, bodyH + 4, -w / 2 + 22, bodyH + 4);
    g.lineBetween(w / 2 - 22, bodyH + 4, w / 2 - 12, bodyH + 4);
  }

  if (biome.id === 'meadow' || biome.id === 'pine') {
    for (let i = -w / 2 + 16; i < w / 2 - 10; i += 26) {
      g.fillStyle(biome.ledgeTop, 0.9);
      g.fillTriangle(i, 0, i + 3, -7, i + 6, 0);
    }
  }

  if (biome.id === 'snow' || biome.id === 'needles') {
    g.fillStyle(0xffffff, 0.85);
    g.fillRoundedRect(-w / 2 + 6, -4, Math.max(0, w - 12), 6, 3);
  }

  if (biome.id === 'rock' || biome.id === 'crown') {
    g.fillStyle(0xffffff, 0.15);
    g.fillCircle(-w / 2 + 18, 4, 3);
    g.fillCircle(w / 2 - 24, 5, 2);
  }

  return g;
}
