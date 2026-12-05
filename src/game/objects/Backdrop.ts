import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../constants';
import { MANIFEST } from '../assets';
import type { Biome } from '../types';

interface SkyPalette {
  skyTop: number;
  skyBottom: number;
  sun: number;
  far: number;
  near: number;
}

function lerpColor(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | bl;
}

function paletteFor(b: Biome): SkyPalette {
  return {
    skyTop: b.skyTop,
    skyBottom: b.skyBottom,
    sun: b.sun,
    far: b.far,
    near: b.near,
  };
}

function hillsTint(b: Biome): number {
  switch (b.id) {
    case 'meadow':
    case 'pine':
      return lerpColor(b.near, 0x9fd36a, 0.45);
    case 'rock':
      return lerpColor(b.near, 0x7a8f70, 0.30);
    case 'snow':
      return lerpColor(b.near, 0xe8f4ff, 0.38);
    case 'needles':
      return lerpColor(b.near, 0x3f5f6a, 0.22);
    default:
      return lerpColor(b.near, 0x6a4f9a, 0.24);
  }
}

function treelineY(b: Biome): number {
  return b.id === 'meadow' || b.id === 'pine' ? GAME_HEIGHT - 660 : GAME_HEIGHT - 420;
}

function treeTint(b: Biome): number {
  if (b.id === 'meadow' || b.id === 'pine') {
    return lerpColor(b.near, 0x123324, 0.42);
  }
  return lerpColor(b.near, 0x0b1520, 0.28);
}

function treeAlpha(b: Biome): number {
  switch (b.id) {
    case 'meadow':
      return 0.95;
    case 'pine':
      return 0.85;
    case 'rock':
      return 0.36;
    case 'snow':
      return 0.26;
    case 'needles':
      return 0.12;
    default:
      return 0;
  }
}

/**
 * Separable painted backdrop layers: sky, clouds, sun, two mountain ranges and
 * a pine treeline. Each layer can parallax independently and every biome has
 * its own baked ridge art, so the mountain can change character as you climb.
 */
export class Backdrop {
  private scene: Phaser.Scene;
  private skyA: Phaser.GameObjects.Image;
  private skyB: Phaser.GameObjects.Image;
  private clouds: Phaser.GameObjects.Image;
  private sunGlow: Phaser.GameObjects.Image;
  private sunDisk: Phaser.GameObjects.Image;
  private far: Phaser.GameObjects.Image;
  private near: Phaser.GameObjects.Image;
  private hills: Phaser.GameObjects.Image;
  private treeline: Phaser.GameObjects.Image;
  private treelineBaseY: number;
  private weather: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private paused = false;

  private biome: Biome;
  private from: SkyPalette;
  private to: SkyPalette;
  private t = 1;

  constructor(scene: Phaser.Scene, biome: Biome) {
    this.scene = scene;
    this.biome = biome;
    this.from = paletteFor(biome);
    this.to = paletteFor(biome);

    const skyKey = MANIFEST.env.sky[biome.id] ?? MANIFEST.env.sky.meadow;
    this.skyA = scene.add
      .image(0, 0, skyKey)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-100)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT);

    this.skyB = scene.add
      .image(0, 0, skyKey)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-99.8)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setAlpha(0);

    this.clouds = scene.add
      .image(-20, 90, 'bg-clouds')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-99.4)
      .setDisplaySize(GAME_WIDTH + 40, 430)
      .setAlpha(0.62);

    this.sunGlow = scene.add
      .image(GAME_WIDTH * 0.79, GAME_HEIGHT * 0.13, 'glow')
      .setScrollFactor(0)
      .setDepth(-98.6)
      .setScale(3.4)
      .setAlpha(0.48)
      .setTint(biome.sun);

    this.sunDisk = scene.add
      .image(GAME_WIDTH * 0.79, GAME_HEIGHT * 0.13, 'sun')
      .setScrollFactor(0)
      .setDepth(-98.4)
      .setDisplaySize(116, 116)
      .setTint(biome.sun)
      .setAlpha(0.95);

    const ridge = MANIFEST.env.ridge[biome.id];
    this.far = this.makeRidgeLayer(ridge?.far ?? 'ridge-meadow-far', -96);
    this.near = this.makeRidgeLayer(ridge?.near ?? 'ridge-meadow-near', -94);

    this.hills = scene.add
      .image(-20, GAME_HEIGHT - 460, 'bg-hills')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-90)
      .setDisplaySize(GAME_WIDTH + 40, 460)
      .setTint(hillsTint(biome));

    this.treelineBaseY = treelineY(biome);
    this.treeline = scene.add
      .image(-20, this.treelineBaseY, 'bg-treeline')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-89.5)
      .setDisplaySize(GAME_WIDTH + 40, 420)
      .setTint(treeTint(biome))
      .setAlpha(treeAlpha(biome));

    this.makeWeather(biome);
  }

  private makeRidgeLayer(key: string, depth: number): Phaser.GameObjects.Image {
    return this.scene.add
      .image(0, -60, key)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(depth)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT + 120);
  }

  setBiome(biome: Biome): void {
    if (biome.id === this.biome.id) return;
    this.from = this.currentPalette();
    this.to = paletteFor(biome);
    this.t = 0;
    this.biome = biome;

    const skyKey = MANIFEST.env.sky[biome.id] ?? MANIFEST.env.sky.meadow;
    this.skyB.setTexture(skyKey).setAlpha(0);

    const ridge = MANIFEST.env.ridge[biome.id];
    if (ridge) {
      this.crossfadeRidge(this.far, ridge.far, -96);
      this.crossfadeRidge(this.near, ridge.near, -94);
    }

    this.hills.setTint(hillsTint(biome));
    this.treelineBaseY = treelineY(biome);
    this.treeline
      .setTint(treeTint(biome))
      .setAlpha(treeAlpha(biome));
    this.makeWeather(biome);
  }

  private crossfadeRidge(
    target: Phaser.GameObjects.Image,
    key: string,
    depth: number
  ): void {
    const ghost = this.scene.add
      .image(target.x, target.y, key)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(depth + 0.4)
      .setDisplaySize(target.displayWidth, target.displayHeight)
      .setAlpha(0);
    this.scene.tweens.add({
      targets: ghost,
      alpha: 1,
      duration: 1100,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        target.setTexture(key);
        ghost.destroy();
      },
    });
  }

  /** Called by the climb scene while aiming, so the world visibly holds still. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.weather) return;
    if (paused) this.weather.pause();
    else this.weather.resume();
  }

  update(dt: number, scrollY: number): void {
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / 2.6);
      this.skyB.setAlpha(this.t);
      if (this.t >= 1) {
        const skyKey = MANIFEST.env.sky[this.biome.id] ?? MANIFEST.env.sky.meadow;
        this.skyA.setTexture(skyKey);
        this.skyB.setAlpha(0);
        this.from = this.to;
      }
    }

    const p = this.currentPalette();
    this.sunGlow.setTint(p.sun);
    this.sunDisk.setTint(p.sun);
    this.clouds.setTint(lerpColor(0xfff1d0, p.skyBottom, 0.22));

    // Bounded parallax drift keeps every layer covering the viewport.
    const driftFar = Phaser.Math.Wrap(scrollY * 0.035, -34, 34);
    const driftNear = Phaser.Math.Wrap(scrollY * 0.085, -34, 34);
    const driftHills = Phaser.Math.Wrap(scrollY * 0.14, -22, 22);
    const driftTrees = Phaser.Math.Wrap(scrollY * 0.20, -18, 18);
    this.far.setY(-60 + driftFar);
    this.near.setY(-60 + driftNear);
    this.hills.setY(GAME_HEIGHT - 460 + driftHills);
    this.treeline.setY(this.treelineBaseY + driftTrees);
    this.clouds.setX(-20 + Math.sin(scrollY * 0.0007) * 18);
  }

  private currentPalette(): SkyPalette {
    return {
      skyTop: lerpColor(this.from.skyTop, this.to.skyTop, this.t),
      skyBottom: lerpColor(this.from.skyBottom, this.to.skyBottom, this.t),
      sun: lerpColor(this.from.sun, this.to.sun, this.t),
      far: lerpColor(this.from.far, this.to.far, this.t),
      near: lerpColor(this.from.near, this.to.near, this.t),
    };
  }

  private weatherTexture(): string {
    switch (this.biome.weather) {
      case 'petals':
        return MANIFEST.env.weather.petal;
      case 'wind':
        return MANIFEST.env.weather.wind;
      case 'dust':
        return MANIFEST.env.weather.dust;
      case 'snow':
        return MANIFEST.env.weather.snow;
      case 'sparks':
        return MANIFEST.env.weather.spark;
      default:
        return MANIFEST.env.weather.dust;
    }
  }

  private makeWeather(biome: Biome): void {
    if (this.weather) {
      this.weather.destroy();
      this.weather = null;
    }

    const texture = this.weatherTexture();
    const common: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig = {
      x: { min: -30, max: GAME_WIDTH + 30 },
      y: -40,
      lifespan: 8000,
      quantity: 1,
      scale: { start: 0.55, end: 0.08 },
      alpha: { start: 0.55, end: 0 },
      tint: biome.weatherColor,
      emitting: true,
    };

    let cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig = common;

    switch (biome.weather) {
      case 'petals':
        cfg = {
          ...common,
          speedY: { min: 18, max: 52 },
          speedX: { min: -22, max: 22 },
          lifespan: 9500,
          frequency: 190,
          rotate: { min: 0, max: 360 },
          scale: { start: 0.8, end: 0.16 },
        };
        break;
      case 'wind':
        cfg = {
          ...common,
          speedY: { min: 45, max: 95 },
          speedX: { min: 40, max: 120 },
          lifespan: 4200,
          frequency: 110,
          scale: { start: 0.9, end: 0.2 },
          alpha: { start: 0.35, end: 0 },
        };
        break;
      case 'dust':
        cfg = {
          ...common,
          speedY: { min: 8, max: 34 },
          speedX: { min: -12, max: 26 },
          lifespan: 7000,
          frequency: 180,
          scale: { start: 0.65, end: 0.1 },
          alpha: { start: 0.32, end: 0 },
        };
        break;
      case 'snow':
        cfg = {
          ...common,
          speedY: { min: 35, max: 100 },
          speedX: { min: -18, max: 18 },
          lifespan: 8500,
          frequency: 70,
          scale: { start: 0.9, end: 0.2 },
          alpha: { start: 0.75, end: 0 },
        };
        break;
      case 'sparks':
        cfg = {
          ...common,
          speedY: { min: -18, max: 18 },
          speedX: { min: -14, max: 14 },
          lifespan: 6500,
          frequency: 180,
          scale: { start: 0.7, end: 0 },
          alpha: { start: 0.7, end: 0 },
        };
        break;
    }

    const emitter = this.scene.add
      .particles(0, 0, texture, cfg)
      .setScrollFactor(0)
      .setDepth(-60);
    this.weather = emitter;

    if (this.paused) emitter.pause();
  }
}
