import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../constants';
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

export class Backdrop {
  private scene: Phaser.Scene;
  private sky: Phaser.GameObjects.Graphics;
  private sunGlow: Phaser.GameObjects.Image;
  private sunDisk: Phaser.GameObjects.Image;
  private far: Phaser.GameObjects.Graphics;
  private near: Phaser.GameObjects.Graphics;
  private closer: Phaser.GameObjects.Graphics;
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

    this.sky = scene.add.graphics().setScrollFactor(0).setDepth(-100);

    this.sunGlow = scene.add
      .image(GAME_WIDTH * 0.73, GAME_HEIGHT * 0.16, 'glow')
      .setScrollFactor(0)
      .setDepth(-99)
      .setScale(2.9)
      .setAlpha(0.5)
      .setTint(biome.sun);

    this.sunDisk = scene.add
      .image(GAME_WIDTH * 0.73, GAME_HEIGHT * 0.16, 'dot')
      .setScrollFactor(0)
      .setDepth(-98)
      .setScale(6.5)
      .setTint(biome.sun);

    this.far = scene.add.graphics().setScrollFactor(0).setDepth(-96);
    this.near = scene.add.graphics().setScrollFactor(0).setDepth(-94);
    this.closer = scene.add.graphics().setScrollFactor(0).setDepth(-92);

    this.makeWeather(biome);
  }

  setBiome(biome: Biome): void {
    if (biome.id === this.biome.id) return;
    this.from = this.currentPalette();
    this.to = paletteFor(biome);
    this.t = 0;
    this.biome = biome;
    this.makeWeather(biome);
  }

  /** Called by the climb scene while aiming, so the world visibly holds still. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.weather) return;
    if (paused) this.weather.pause();
    else this.weather.resume();
  }

  update(dt: number, scrollY: number): void {
    if (this.t < 1) this.t = Math.min(1, this.t + dt / 2.6);
    const p = this.currentPalette();

    this.sky.clear();
    this.sky.fillGradientStyle(p.skyTop, p.skyTop, p.skyBottom, p.skyBottom, 1);
    this.sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.sunGlow.setTint(p.sun);
    this.sunDisk.setTint(p.sun);

    this.far.clear();
    this.drawRidge(this.far, scrollY, 0.055, 340, 200, p.far, 0.36, 0.42);
    this.far.fillStyle(p.far, 0.36);
    this.far.fillRect(0, GAME_HEIGHT - 240, GAME_WIDTH, 240);

    this.near.clear();
    this.drawRidge(this.near, scrollY, 0.13, 270, 250, p.near, 0.5, 0.62);
    this.near.fillStyle(p.near, 0.5);
    this.near.fillRect(0, GAME_HEIGHT - 190, GAME_WIDTH, 190);

    this.closer.clear();
    this.drawRidge(this.closer, scrollY, 0.24, 220, 300, p.near, 0.34, 0.86);
    this.closer.fillStyle(p.near, 0.34);
    this.closer.fillRect(0, GAME_HEIGHT - 130, GAME_WIDTH, 130);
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

  private drawRidge(
    g: Phaser.GameObjects.Graphics,
    scrollY: number,
    factor: number,
    spacing: number,
    amp: number,
    color: number,
    alpha: number,
    baseRatio: number
  ): void {
    const phase = Phaser.Math.Wrap(-scrollY * factor, 0, spacing);
    const step = spacing / 4;
    const base = GAME_HEIGHT * baseRatio;

    g.fillStyle(color, alpha);
    for (let row = -1; row <= 2; row += 1) {
      const baseY = base + phase + row * spacing;
      g.beginPath();
      g.moveTo(-spacing, baseY);
      for (let x = -spacing; x <= GAME_WIDTH + spacing; x += step) {
        const n =
          Math.sin(x * 0.012 + row * 7.13 + this.biome.startM * 0.01) * 0.5 + 0.5;
        const n2 = Math.sin(x * 0.031 + row * 2.7) * 0.5 + 0.5;
        const y = baseY - amp * (0.22 + n * 0.55 + n2 * 0.23);
        g.lineTo(x, y);
      }
      g.lineTo(GAME_WIDTH + spacing, GAME_HEIGHT + 400);
      g.lineTo(-spacing, GAME_HEIGHT + 400);
      g.closePath();
      g.fillPath();
    }
  }

  private makeWeather(biome: Biome): void {
    if (this.weather) {
      this.weather.destroy();
      this.weather = null;
    }

    const color = biome.weatherColor;
    const common: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig = {
      x: { min: -30, max: GAME_WIDTH + 30 },
      y: -40,
      lifespan: 8000,
      quantity: 1,
      scale: { start: 0.35, end: 0.05 },
      alpha: { start: 0.55, end: 0 },
      tint: color,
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
          frequency: 170,
          scale: { start: 0.4, end: 0.08 },
        };
        break;
      case 'wind':
        cfg = {
          ...common,
          speedY: { min: 45, max: 95 },
          speedX: { min: 40, max: 120 },
          lifespan: 4200,
          frequency: 70,
          scale: { start: 0.3, end: 0.03 },
          alpha: { start: 0.4, end: 0 },
        };
        break;
      case 'dust':
        cfg = {
          ...common,
          speedY: { min: 8, max: 34 },
          speedX: { min: -12, max: 26 },
          lifespan: 7000,
          frequency: 150,
          scale: { start: 0.28, end: 0.04 },
          alpha: { start: 0.32, end: 0 },
        };
        break;
      case 'snow':
        cfg = {
          ...common,
          speedY: { min: 35, max: 100 },
          speedX: { min: -18, max: 18 },
          lifespan: 8500,
          frequency: 55,
          scale: { start: 0.55, end: 0.14 },
          alpha: { start: 0.75, end: 0 },
        };
        break;
      case 'sparks':
        cfg = {
          ...common,
          speedY: { min: -18, max: 18 },
          speedX: { min: -14, max: 14 },
          lifespan: 6500,
          frequency: 160,
          scale: { start: 0.55, end: 0 },
          alpha: { start: 0.7, end: 0 },
        };
        break;
    }

    this.weather = this.scene.add
      .particles(0, 0, 'dot', cfg)
      .setScrollFactor(0)
      .setDepth(-60);

    if (this.paused) this.weather.pause();
  }
}
