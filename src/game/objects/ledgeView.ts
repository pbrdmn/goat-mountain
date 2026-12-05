import Phaser from 'phaser';
import { MANIFEST } from '../assets';
import { BIOME_BY_ID } from '../data/biomes';
import { measureTop } from '../util/measure';
import type { LedgeDef } from '../types';

/**
 * A raster ledge: soft shadow, painted 9-slice rock, and a separate overlay
 * for ice / cracks / movement. Geometry stays local to (x, topY) with the top
 * surface at y = 0, exactly like the old vector view.
 */
export function createLedgeView(
  scene: Phaser.Scene,
  def: LedgeDef
): Phaser.GameObjects.Container {
  const biome = BIOME_BY_ID[def.biomeId];
  const container = scene.add
    .container(def.x, def.topY)
    .setDepth(def.type === 'ground' ? 1 : 2);
  container.setData('ledgeId', def.id);

  if (def.type === 'ground') {
    // The start is connected land, not another floating island. The tall
    // foreground terrain runs under the gameplay and scrolls away as you climb.
    const terrain = scene.add
      .image(0, -20, 'ground-terrain')
      .setOrigin(0.5, 0)
      .setDisplaySize(Math.max(def.width, 760), 600);
    container.add(terrain);
    return container;
  }

  const w = def.width;
  const bodyH = def.type === 'camp' ? 94 : 84;

  const rockKey = MANIFEST.env.ledge[biome.id] ?? MANIFEST.env.ledge.meadow;
  const TOP_INSET = 22;
  const BOTTOM_INSET = 24;
  // Measure the painted cap top (first row solid across the width, so stray
  // blades don't count) and place the 9-slice so it lands on the physics line.
  const probe = measureTop(scene, rockKey);
  const capTop = probe ? (probe.topWide >= 0 ? probe.topWide : probe.top) : 16;
  let capTopY = capTop;
  if (probe && capTop > TOP_INSET) {
    capTopY =
      TOP_INSET +
      ((capTop - TOP_INSET) * (bodyH - TOP_INSET - BOTTOM_INSET)) /
        (probe.h - TOP_INSET - BOTTOM_INSET);
  }
  // Sink the visual surface a few px below the physics line so hooves and
  // camp props read as planted in the cap rather than perched on its edge.
  const LEDGE_SINK = 5;
  const surfaceY = -capTopY - LEDGE_SINK;

  // The painted rock texture has soft padding above the visible surface.
  // Offset the 9-slice so the cap top lands exactly on y = 0.
  const shadow = scene.add
    .image(0, bodyH * 0.58 + surfaceY, 'ledge-shadow')
    .setOrigin(0.5, 0.5)
    .setDisplaySize(w + 28, 42)
    .setAlpha(0.75);
  container.add(shadow);

  const body = scene.add
    .nineslice(0, surfaceY, rockKey, undefined, Math.max(48, w), bodyH, 22, 22, 16, 24)
    .setOrigin(0.5, 0);
  container.add(body);

  // Hanging roots/vines make the islands feel like torn-away meadow.
  if (biome.id === 'meadow' || biome.id === 'pine') {
    const seed = Math.abs(Math.sin(def.id * 12.9898) * 43758.5453) % 1;
    const count = 1 + (def.id % 2);
    for (let i = 0; i < count; i += 1) {
      const frac = 0.28 + ((seed * 7.31 + i * 0.29) % 0.44);
      const vine = scene.add
        .image(-w / 2 + w * frac, bodyH - 18, 'ledge-vines')
        .setOrigin(0.5, 0)
        .setDisplaySize(24 + (i % 2) * 5, 38 + (i % 3) * 5)
        .setAlpha(0.78);
      container.add(vine);
    }
  }

  if (def.type === 'ice') {
    const ice = scene.add
      .nineslice(0, 0, 'ledge-overlay-ice', undefined, Math.max(48, w), 20, 8, 8, 4, 6)
      .setOrigin(0.5, 0)
      .setAlpha(0.9);
    container.add(ice);
  }

  if (def.type === 'crumbly') {
    const cracks = scene.add
      .tileSprite(0, 2, Math.max(48, w), 38, 'ledge-overlay-crack')
      .setOrigin(0.5, 0)
      .setAlpha(0.7);
    container.add(cracks);
  }

  if (def.type === 'moving') {
    const arrows = scene.add
      .tileSprite(0, bodyH - 18, Math.max(48, w), 20, 'ledge-overlay-move')
      .setOrigin(0.5, 0)
      .setAlpha(0.8);
    container.add(arrows);
  }

  if (def.type === 'camp') {
    const flagKey = MANIFEST.env.campFlag[biome.id] ?? MANIFEST.env.campFlag.meadow;
    const flag = scene.add
      .image(-w / 2 + 30, 0, flagKey)
      .setOrigin(0.5, 1)
      .setDisplaySize(56, 74);
    container.add(flag);

    const fire = scene.add
      .image(w / 2 - 42, 0, MANIFEST.env.campFire[0])
      .setOrigin(0.5, 1)
      .setDisplaySize(50, 64);
    container.add(fire);

    let frame = 0;
    const timer = scene.time.addEvent({
      delay: 150,
      loop: true,
      callback: () => {
        frame = (frame + 1) % MANIFEST.env.campFire.length;
        if (fire.active) fire.setTexture(MANIFEST.env.campFire[frame]);
      },
    });
    container.once(Phaser.GameObjects.Events.DESTROY, () => timer.remove());
  }

  return container;
}
