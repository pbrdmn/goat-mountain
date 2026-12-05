import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, MAX_HEALTH } from '../constants';
import {
  GEAR_ITEM_BY_ID,
  GEAR_SET_BY_ID,
  SLOT_ORDER,
  type GearSlot,
} from '../data/gear';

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
  onOpenLoadout?: () => void;

  private scene: Phaser.Scene;
  private panel: Phaser.GameObjects.NineSlice;
  private hintBg!: Phaser.GameObjects.NineSlice;
  private hintLeaves: Phaser.GameObjects.Image[] = [];
  private altText: Phaser.GameObjects.Text;
  private bestText: Phaser.GameObjects.Text;
  private biomeText: Phaser.GameObjects.Text;
  private campText: Phaser.GameObjects.Text;
  private flowText: Phaser.GameObjects.Text;
  private windShaft: Phaser.GameObjects.Image;
  private windHead: Phaser.GameObjects.Image;
  private gearChips: {
    chip: Phaser.GameObjects.Image;
    icon: Phaser.GameObjects.Image;
    slot: GearSlot;
  }[] = [];
  private toastBox?: Phaser.GameObjects.Container;
  private glideText: Phaser.GameObjects.Text;
  private healthBg: Phaser.GameObjects.Image;
  private healthFill: Phaser.GameObjects.Image;
  private healthText: Phaser.GameObjects.Text;
  private hintBox: Phaser.GameObjects.Container;
  private hintText: Phaser.GameObjects.Text;
  private bannerBox: Phaser.GameObjects.Container;
  private bannerText: Phaser.GameObjects.Text;
  private bannerSub: Phaser.GameObjects.Text;
  private damageFlash: Phaser.GameObjects.Rectangle;
  private soundText: Phaser.GameObjects.Text;
  private upgradeBox?: Phaser.GameObjects.Container;

  private lastAlt = -1;
  private lastBest = -1;
  private lastHealth = -1;
  private lastFlow = -1;
  private lastWindLabel = '';
  private maxHealth = MAX_HEALTH;

  constructor(scene: Phaser.Scene, soundOn: boolean) {
    this.scene = scene;

    this.panel = scene.add
      .nineslice(360, 76, 'ui-hud', undefined, GAME_WIDTH - 48, 104, 30, 26, 30, 26)
      .setScrollFactor(0)
      .setDepth(1000)
      .setAlpha(0.98);

    this.makeText(58, 44, 'ALTITUDE', 11, 0xa9c0cf, {
      letterSpacing: 3,
      originY: 0.5,
    });

    this.altText = this.makeText(56, 76, '0 m', 42, 0xf5efe2, {
      serif: true,
      bold: true,
      originY: 0.5,
    });

    this.bestText = this.makeText(58, 110, 'BEST 0 m', 11, 0x8fa6b5, {
      letterSpacing: 1.5,
      originY: 0.5,
    });

    this.biomeText = this.makeText(285, 54, 'MEADOW', 19, 0xf5efe2, {
      serif: true,
      bold: true,
      letterSpacing: 2.5,
      originX: 0.5,
      originY: 0.5,
    });

    this.campText = this.makeText(285, 82, '', 11, 0x9fb5c4, {
      letterSpacing: 1,
      originX: 0.5,
      originY: 0.5,
    });

    this.makeText(392, 44, 'HEALTH', 11, 0xa9c0cf, {
      letterSpacing: 2.5,
      originY: 0.5,
    });

    this.healthBg = scene.add
      .image(392, 59, 'ui-bar-bg')
      .setOrigin(0, 0.5)
      .setDisplaySize(276, 10)
      .setScrollFactor(0)
      .setDepth(1002);
    this.healthFill = scene.add
      .image(392, 59, 'ui-bar-fill')
      .setOrigin(0, 0.5)
      .setDisplaySize(276, 10)
      .setScrollFactor(0)
      .setDepth(1003);
    this.healthText = this.makeText(668, 44, '100', 11, 0x9fb5c4, {
      originX: 1,
      originY: 0.5,
    });

    // Gear medallions under the health pill: tap to open the loadout.
    this.gearChips = SLOT_ORDER.map((slot, i) => {
      const chip = scene.add
        .image(392 + i * 36, 88, 'ui-chip')
        .setDisplaySize(28, 28)
        .setScrollFactor(0)
        .setDepth(1002)
        .setInteractive({ useHandCursor: true });
      const icon = scene.add
        .image(392 + i * 36 + 6.5, 88 + 6.5, `gear-icon-${slot}`)
        .setDisplaySize(15, 15)
        .setScrollFactor(0)
        .setDepth(1003);
      chip.on('pointerup', () => this.onOpenLoadout?.());
      return { chip, icon, slot };
    });

    this.flowText = this.makeText(360, 146, '', 18, 0xffe9a8, {
      bold: true,
      letterSpacing: 2,
      originX: 0.5,
      originY: 0,
    }).setAlpha(0);

    this.windShaft = scene.add
      .image(650, 88, 'ui-wind-shaft')
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(1001)
      .setTint(0xd8e9b4)
      .setAlpha(0);
    this.windHead = scene.add
      .image(656, 88, 'ui-wind-head')
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(1001)
      .setTint(0xd8e9b4)
      .setAlpha(0);

    this.glideText = this.makeText(360, 170, 'GLIDING', 11, 0xd8d0ff, {
      letterSpacing: 4,
      originX: 0.5,
      originY: 0,
    }).setAlpha(0);

    // Hint pill near the bottom.
    this.hintBox = scene.add.container(360, GAME_HEIGHT - 132).setScrollFactor(0).setDepth(1150);
    this.hintBg = scene.add.nineslice(0, 0, 'ui-hint', undefined, 620, 48, 20, 18, 20, 18);
    this.hintBox.add(this.hintBg);
    const leafL = scene.add.image(-296, 0, 'ui-leaf').setDisplaySize(18, 28).setAlpha(0.9);
    const leafR = scene.add
      .image(296, 0, 'ui-leaf')
      .setDisplaySize(18, 28)
      .setFlipX(true)
      .setAlpha(0.9);
    this.hintLeaves = [leafL, leafR];
    this.hintBox.add([leafL, leafR]);
    this.hintText = scene.add
      .text(0, 0, '', {
        fontFamily: FONT,
        fontSize: '15px',
        color: hex(0xe9f1f5),
        align: 'center',
        letterSpacing: 0.5,
        wordWrap: { width: 560 },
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

  setBiome(name: string, biomeId?: string): void {
    const label = name.toUpperCase();
    if (this.biomeText.text === label) return;
    this.biomeText.setText(label);

    const suffix = biomeId ?? 'meadow';
    const panelKey = `ui-hud-${suffix}`;
    const hintKey = `ui-hint-${suffix}`;
    if (this.scene.textures.exists(panelKey)) {
      this.panel
        .setTexture(panelKey)
        .setSlices(GAME_WIDTH - 48, 104, 30, 26, 30, 26);
    }
    if (this.scene.textures.exists(hintKey)) {
      this.hintBg.setTexture(hintKey).setSlices(620, 48, 20, 18, 20, 18);
    }
    const accents: Record<string, number> = {
      meadow: 0xfff3a0,
      pine: 0xd8e9b4,
      rock: 0xd3dbe4,
      snow: 0xffffff,
      needles: 0xbfd0f0,
      crown: 0xffd9f2,
    };
    const accent = accents[suffix] ?? 0xd8b66a;
    for (const leaf of this.hintLeaves) leaf.setTint(accent);
    this.windShaft?.setTint(accent);
    this.windHead?.setTint(accent);
  }

  setCamp(text: string): void {
    if (this.campText.text === text) return;
    this.campText.setText(text);
  }

  setHealth(value: number): void {
    const v = Math.max(0, Math.min(this.maxHealth, value));
    if (Math.round(v) === this.lastHealth) return;
    this.lastHealth = Math.round(v);
    this.drawHealth(v);
  }

  setMaxHealth(value: number): void {
    const next = Math.max(1, Math.round(value));
    if (next === this.maxHealth) return;
    this.maxHealth = next;
    const v = Math.max(0, Math.min(this.maxHealth, this.lastHealth >= 0 ? this.lastHealth : value));
    this.lastHealth = Math.round(v);
    this.drawHealth(v);
  }

  setWind(windX: number): void {
    const abs = Math.abs(windX);
    if (abs < 4) {
      if (this.lastWindLabel) {
        this.lastWindLabel = '';
        this.windShaft.setAlpha(0);
        this.windHead.setAlpha(0);
      }
      return;
    }

    // Chevron at the right end of the bar; length tracks strength.
    const right = windX > 0;
    const length = 14 + Math.min(1, abs / 80) * 34;
    const endX = 664;
    this.lastWindLabel = 'wind';
    this.windShaft
      .setOrigin(right ? 0 : 1, 0.5)
      .setPosition(right ? endX - 52 : endX, 88)
      .setDisplaySize(length, 5)
      .setAlpha(0.88);
    this.windHead
      .setPosition(right ? endX - 52 + length + 6 : endX - length - 6, 88)
      .setFlipX(!right)
      .setAlpha(0.95);
  }

  setGliding(on: boolean): void {
    const alpha = on ? 0.85 : 0;
    if (this.glideText.alpha !== alpha) this.glideText.setAlpha(alpha);
  }

  showUpgrade(name: string, detail: string, kickerText = 'NEW UPGRADE'): void {
    if (this.upgradeBox) this.upgradeBox.destroy();
    const scene = this.scene;
    const box = scene.add
      .container(360, 240)
      .setScrollFactor(0)
      .setDepth(1300)
      .setAlpha(0);

    const bg = scene.add.nineslice(0, 0, 'ui-panel-gold', undefined, 440, 92, 18, 18, 18, 18);
    const kicker = scene.add
      .text(0, -22, kickerText, {
        fontFamily: FONT,
        fontSize: '11px',
        color: '#ffe9a8',
        letterSpacing: 4,
      })
      .setOrigin(0.5)
      .setResolution(2);
    const title = scene.add
      .text(0, 3, name, {
        fontFamily: SERIF,
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#f5efe2',
      })
      .setOrigin(0.5)
      .setResolution(2);
    const sub = scene.add
      .text(0, 31, detail, {
        fontFamily: FONT,
        fontSize: '11px',
        color: '#bfd2dd',
      })
      .setOrigin(0.5)
      .setResolution(2);
    box.add([bg, kicker, title, sub]);

    this.upgradeBox = box;
    scene.tweens.add({
      targets: box,
      alpha: 1,
      y: 250,
      duration: 220,
      hold: 1500,
      yoyo: true,
      ease: 'Sine.easeOut',
      onComplete: () => {
        box.destroy();
        if (this.upgradeBox === box) this.upgradeBox = undefined;
      },
    });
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

  /** Refresh the in-bar gear medallions from the equipped loadout. */
  setGear(equipped: Record<GearSlot, string | null>): void {
    for (const g of this.gearChips) {
      const id = equipped[g.slot];
      const item = id ? GEAR_ITEM_BY_ID[id] : undefined;
      const set = item ? GEAR_SET_BY_ID[item.setId] : undefined;
      g.chip
        .setTexture(set ? 'ui-chip-selected' : 'ui-chip')
        .setTint(set ? set.color : 0xffffff)
        .setAlpha(set ? 1 : 0.4);
      g.icon.setAlpha(set ? 1 : 0.35);
    }
  }

  /**
   * Compact auto-dismissing card: slides up, holds, fades. Used for camp
   * checkpoints and rescues so neither interrupts the climb.
   */
  showToast(
    kicker: string,
    title: string,
    line: string,
    opts: { portraitKey?: string; tint?: number; hold?: number } = {}
  ): void {
    const scene = this.scene;
    if (this.toastBox) this.toastBox.destroy();

    const hold = opts.hold ?? 4000;
    const w = opts.portraitKey ? 460 : 400;
    const box = scene.add
      .container(360, GAME_HEIGHT - 236)
      .setScrollFactor(0)
      .setDepth(1300)
      .setAlpha(0);
    const bg = scene.add.nineslice(0, 0, 'ui-panel', undefined, w, 120, 20, 20, 20, 20);
    box.add(bg);

    const parts: Phaser.GameObjects.GameObject[] = [];
    const leftAligned = !!opts.portraitKey;
    if (opts.portraitKey) {
      parts.push(
        scene.add
          .image(-w / 2 + 58, 0, 'ui-chip-selected')
          .setDisplaySize(64, 64)
          .setTint(opts.tint ?? 0xffffff),
        scene.add.image(-w / 2 + 58, 0, opts.portraitKey).setDisplaySize(50, 50)
      );
    }
    const tx = leftAligned ? -w / 2 + 106 : 0;
    const originX = leftAligned ? 0 : 0.5;

    const kick = scene.add
      .text(tx, -34, kicker.toUpperCase(), {
        fontFamily: FONT,
        fontSize: '10px',
        color: '#bfd2dd',
        letterSpacing: 4,
      })
      .setOrigin(originX, 0.5)
      .setResolution(2);
    const titleText = scene.add
      .text(tx, -4, title.toUpperCase(), {
        fontFamily: SERIF,
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#f5efe2',
        letterSpacing: 2,
      })
      .setOrigin(originX, 0.5)
      .setResolution(2);
    const lineText = scene.add
      .text(tx, 28, line, {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#9fb5c4',
        align: leftAligned ? 'left' : 'center',
        wordWrap: { width: w - 130 },
      })
      .setOrigin(originX, 0.5)
      .setResolution(2);

    box.add([kick, titleText, lineText, ...parts]);
    this.toastBox = box;

    scene.tweens.add({
      targets: box,
      alpha: 1,
      y: GAME_HEIGHT - 244,
      duration: 240,
      ease: 'Sine.easeOut',
    });
    scene.tweens.add({
      targets: box,
      alpha: 0,
      delay: hold,
      duration: 320,
      ease: 'Sine.easeIn',
      onComplete: () => {
        box.destroy();
        if (this.toastBox === box) this.toastBox = undefined;
      },
    });
  }

  private drawHealth(value: number): void {
    const w = 276;
    const h = 10;
    const ratio = value / this.maxHealth;

    const color =
      ratio > 0.5
        ? lerpColor(0xf7d154, 0x7ed957, (ratio - 0.5) * 2)
        : lerpColor(0xff5d5d, 0xf7d154, ratio * 2);
    const fillW = Math.max(6, w * Math.max(0.005, ratio));
    this.healthFill
      .setDisplaySize(fillW, h)
      .setTint(color)
      .setVisible(ratio > 0.005);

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
