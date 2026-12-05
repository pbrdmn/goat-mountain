import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, MAX_HEALTH } from '../constants';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

const hex = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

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

interface TextOpts {
  serif?: boolean;
  bold?: boolean;
  originX?: number;
  originY?: number;
  letterSpacing?: number;
  wrap?: number;
  depth?: number;
  stroke?: number;
  strokeThickness?: number;
}

export class Hud {
  onToggleSound?: () => boolean;

  private scene: Phaser.Scene;
  private altText: Phaser.GameObjects.Text;
  private bestText: Phaser.GameObjects.Text;
  private biomeText: Phaser.GameObjects.Text;
  private campText: Phaser.GameObjects.Text;
  private flowText: Phaser.GameObjects.Text;
  private healthGfx: Phaser.GameObjects.Graphics;
  private healthText: Phaser.GameObjects.Text;
  private hintBox: Phaser.GameObjects.Container;
  private hintText: Phaser.GameObjects.Text;
  private bannerBox: Phaser.GameObjects.Container;
  private bannerText: Phaser.GameObjects.Text;
  private bannerSub: Phaser.GameObjects.Text;
  private damageFlash: Phaser.GameObjects.Rectangle;
  private soundText: Phaser.GameObjects.Text;

  private lastAlt = -1;
  private lastBest = -1;
  private lastHealth = -1;
  private lastFlow = -1;

  constructor(scene: Phaser.Scene, soundOn: boolean) {
    this.scene = scene;

    const panel = scene.add.graphics().setScrollFactor(0).setDepth(1000);
    panel.fillStyle(0x0a131c, 0.93);
    panel.fillRoundedRect(24, 24, GAME_WIDTH - 48, 128, 20);
    panel.lineStyle(1.5, 0xffffff, 0.08);
    panel.strokeRoundedRect(24, 24, GAME_WIDTH - 48, 128, 20);

    this.makeText(46, 36, 'ALTITUDE', 14, 0xa9c0cf, { letterSpacing: 3 });

    this.altText = this.makeText(42, 52, '0 m', 54, 0xf5efe2, {
      serif: true,
      bold: true,
    });

    this.bestText = this.makeText(46, 116, 'BEST 0 m', 13, 0x8fa6b5, {
      letterSpacing: 1.5,
    });

    this.biomeText = this.makeText(360, 46, 'MEADOW', 22, 0xf5efe2, {
      bold: true,
      letterSpacing: 4,
      originX: 0.5,
      originY: 0,
    });

    this.campText = this.makeText(360, 78, '', 13, 0x9fb5c4, {
      letterSpacing: 1,
      originX: 0.5,
      originY: 0,
    });

    this.makeText(470, 38, 'VIGOR', 13, 0xa9c0cf, { letterSpacing: 2.5 });

    this.healthGfx = scene.add.graphics().setScrollFactor(0).setDepth(1002);
    this.healthText = this.makeText(672, 38, '100', 13, 0x9fb5c4, {
      originX: 1,
      originY: 0,
    });

    this.flowText = this.makeText(360, 108, '', 18, 0xffe9a8, {
      bold: true,
      letterSpacing: 2,
      originX: 0.5,
      originY: 0,
    }).setAlpha(0);

    // Hint pill near the bottom.
    this.hintBox = scene.add.container(360, GAME_HEIGHT - 138).setScrollFactor(0).setDepth(1150);
    const hintBg = scene.add.graphics();
    hintBg.fillStyle(0x0a131c, 0.62);
    hintBg.fillRoundedRect(-310, -30, 620, 60, 18);
    hintBg.lineStyle(1.5, 0xffffff, 0.08);
    hintBg.strokeRoundedRect(-310, -30, 620, 60, 18);
    this.hintBox.add(hintBg);
    this.hintText = scene.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '17px',
        color: hex(0xe9f1f5),
        align: 'center',
        letterSpacing: 0.5,
        wordWrap: { width: 570 },
      })
      .setOrigin(0.5)
      .setResolution(2);
    this.hintBox.add(this.hintText);
    this.hintBox.setAlpha(0);

    // Biome banner.
    this.bannerBox = scene.add.container(360, 320).setScrollFactor(0).setDepth(1100).setAlpha(0);
    this.bannerText = scene.add
      .text(0, 0, '', {
        fontFamily: SERIF,
        fontSize: '46px',
        fontStyle: 'bold',
        color: hex(0xf5efe2),
        align: 'center',
        letterSpacing: 6,
        stroke: '#0a131c',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setResolution(2);
    this.bannerSub = scene.add
      .text(0, 44, '', {
        fontFamily: FONT,
        fontSize: '15px',
        color: hex(0xd8e6ee),
        align: 'center',
        letterSpacing: 3,
        stroke: '#0a131c',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.85);
    this.bannerBox.add([this.bannerText, this.bannerSub]);

    this.damageFlash = scene.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xff3b3b, 0)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(1500);

    this.soundText = scene.add
      .text(GAME_WIDTH - 26, GAME_HEIGHT - 16, '', {
        fontFamily: FONT,
        fontSize: '13px',
        color: hex(0x8fa6b5),
        letterSpacing: 1,
      })
      .setOrigin(1, 1)
      .setScrollFactor(0)
      .setDepth(1001)
      .setResolution(2)
      .setInteractive({ useHandCursor: true });

    this.soundText.on('pointerup', () => {
      if (!this.onToggleSound) return;
      const on = this.onToggleSound();
      this.setSound(on);
    });
    this.setSound(soundOn);

    this.drawHealth(MAX_HEALTH);
  }

  setAltitude(altitudeM: number, bestM: number): void {
    const alt = Math.max(0, Math.floor(altitudeM));
    if (alt !== this.lastAlt) {
      this.lastAlt = alt;
      this.altText.setText(`${alt} m`);
    }
    const best = Math.max(0, Math.floor(bestM));
    if (best !== this.lastBest) {
      this.lastBest = best;
      this.bestText.setText(`BEST ${best} m`);
    }
  }

  setBiome(name: string): void {
    const label = name.toUpperCase();
    if (this.biomeText.text === label) return;
    this.biomeText.setText(label);
  }

  setCamp(text: string): void {
    if (this.campText.text === text) return;
    this.campText.setText(text);
  }

  setHealth(value: number): void {
    const v = Math.max(0, Math.min(MAX_HEALTH, value));
    if (Math.round(v) === this.lastHealth) return;
    this.lastHealth = Math.round(v);
    this.drawHealth(v);
  }

  setFlow(streak: number): void {
    if (streak === this.lastFlow) return;
    this.lastFlow = streak;
    if (streak <= 0) {
      this.flowText.setAlpha(0);
      return;
    }
    this.flowText.setText(streak > 1 ? `PERFECT ×${streak}` : 'PERFECT');
    this.flowText.setAlpha(1);
  }

  showPerfect(worldX: number, worldY: number, streak: number): void {
    const label = streak > 1 ? `PERFECT ×${streak}` : 'PERFECT';
    const x = Phaser.Math.Clamp(worldX, 112, GAME_WIDTH - 112);
    const text = this.scene.add
      .text(x, worldY - 84, label, {
        fontFamily: SERIF,
        fontSize: '27px',
        fontStyle: 'bold',
        color: hex(0xffe9a8),
        letterSpacing: 2,
        stroke: '#241d0a',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(1200)
      .setResolution(2);

    this.scene.tweens.add({
      targets: text,
      y: text.y - 66,
      alpha: 0,
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => text.destroy(),
    });
  }

  flashDamage(amount: number): void {
    this.scene.tweens.killTweensOf(this.damageFlash);
    this.damageFlash.setAlpha(Math.min(0.55, 0.22 + amount / 140));
    this.scene.tweens.add({
      targets: this.damageFlash,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
    });
  }

  showBanner(title: string, sub = ''): void {
    this.bannerText.setText(title.toUpperCase());
    this.bannerSub.setText(sub);
    this.scene.tweens.killTweensOf(this.bannerBox);
    this.bannerBox.setAlpha(0);
    this.scene.tweens.add({
      targets: this.bannerBox,
      alpha: { from: 0, to: 1 },
      duration: 380,
      hold: 1050,
      yoyo: true,
      ease: 'Sine.easeOut',
      onComplete: () => this.bannerBox.setAlpha(0),
    });
  }

  showHint(text: string): void {
    this.hintText.setText(text);
    this.scene.tweens.killTweensOf(this.hintBox);
    this.scene.tweens.add({
      targets: this.hintBox,
      alpha: 1,
      duration: 280,
      ease: 'Sine.easeOut',
    });
  }

  hideHint(): void {
    this.scene.tweens.killTweensOf(this.hintBox);
    this.scene.tweens.add({
      targets: this.hintBox,
      alpha: 0,
      duration: 320,
      ease: 'Sine.easeIn',
    });
  }

  hideBanner(): void {
    this.scene.tweens.killTweensOf(this.bannerBox);
    this.bannerBox.setAlpha(0);
  }

  setSound(on: boolean): void {
    this.soundText.setText(on ? 'SOUND ON' : 'SOUND OFF');
    this.soundText.setAlpha(on ? 0.75 : 0.5);
  }

  private drawHealth(value: number): void {
    const x = 470;
    const y = 66;
    const w = 200;
    const h = 18;
    const ratio = value / MAX_HEALTH;

    this.healthGfx.clear();
    this.healthGfx.fillStyle(0x000000, 0.35);
    this.healthGfx.fillRoundedRect(x, y, w, h, 9);

    if (ratio > 0.005) {
      const color =
        ratio > 0.5
          ? lerpColor(0xf7d154, 0x7ed957, (ratio - 0.5) * 2)
          : lerpColor(0xff5d5d, 0xf7d154, ratio * 2);
      const fillW = Math.max(10, w * ratio);
      this.healthGfx.fillStyle(color, 1);
      this.healthGfx.fillRoundedRect(x, y, fillW, h, Math.min(9, fillW / 2));
      this.healthGfx.fillStyle(0xffffff, 0.2);
      this.healthGfx.fillRoundedRect(x + 4, y + 3, Math.max(0, fillW - 8), 4, 2);
    }

    this.healthText.setText(`${Math.ceil(value)}`);
  }

  private makeText(
    x: number,
    y: number,
    content: string,
    size: number,
    color: number,
    opts: TextOpts = {}
  ): Phaser.GameObjects.Text {
    const text = this.scene.add
      .text(x, y, content, {
        fontFamily: opts.serif ? SERIF : FONT,
        fontSize: `${size}px`,
        fontStyle: opts.bold ? 'bold' : 'normal',
        color: hex(color),
        align: 'left',
        letterSpacing: opts.letterSpacing ?? 0,
        wordWrap: opts.wrap ? { width: opts.wrap } : undefined,
        stroke: opts.stroke !== undefined ? hex(opts.stroke) : undefined,
        strokeThickness: opts.strokeThickness ?? 0,
      })
      .setScrollFactor(0)
      .setDepth(opts.depth ?? 1001)
      .setResolution(2);

    if (opts.originX !== undefined || opts.originY !== undefined) {
      text.setOrigin(opts.originX ?? 0, opts.originY ?? 0);
    }

    return text;
  }
}
