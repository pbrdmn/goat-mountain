import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../constants';
import { BIOME_BY_ID } from '../data/biomes';
import {
  GEAR_ITEM_BY_ID,
  GEAR_SET_BY_ID,
  GEAR_SETS,
  SLOT_LABELS,
  SLOT_ORDER,
  type GearItem,
  type GearMods,
  type GearSlot,
} from '../data/gear';
import { activeSetBonuses } from '../systems/Modifiers';
import { SaveData, type SaveState } from '../systems/SaveData';
import { makeButton } from './Button';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;

export interface LoadoutPanelOptions {
  onChange?: () => void;
  onClose?: () => void;
  depth?: number;
}

function describeMods(mods: GearMods): string {
  const out: string[] = [];
  if (mods.preview) out.push(`+${Math.round((mods.preview - 1) * 100)}% preview`);
  if (mods.grip) out.push(`+${Math.round((mods.grip - 1) * 100)}% grip`);
  if (mods.launch) out.push(`+${Math.round((mods.launch - 1) * 100)}% launch`);
  if (mods.maxHealth) out.push(`+${mods.maxHealth} vigor`);
  if (mods.fallDamage !== undefined)
    out.push(`-${Math.round((1 - mods.fallDamage) * 100)}% fall damage`);
  if (mods.safeFall) out.push(`+${mods.safeFall} m safe fall`);
  if (mods.perfectWindow) out.push(`+${mods.perfectWindow} ms perfect`);
  if (mods.perfectHeal) out.push(`+${mods.perfectHeal} perfect heal`);
  if (mods.crumbleTime) out.push(`${mods.crumbleTime}× crumble time`);
  if (mods.iceSlide !== undefined)
    out.push(mods.iceSlide === 0 ? 'no ice slide' : `-${Math.round((1 - mods.iceSlide) * 100)}% ice slide`);
  if (mods.windResist) out.push(`-${Math.round(mods.windResist * 100)}% wind push`);
  if (mods.windPreview) out.push('preview shows wind');
  if (mods.glide) out.push('hold to glide');
  if (mods.fallSave) out.push('one fall save');
  return out.join(' · ');
}

function drawSlotGlyph(
  g: Phaser.GameObjects.Graphics,
  slot: GearSlot,
  x: number,
  y: number,
  color: number
): void {
  g.fillStyle(color, 1);
  if (slot === 'head') {
    g.fillRoundedRect(x - 10, y - 2, 20, 5, 2);
    g.fillRoundedRect(x - 6, y - 12, 12, 10, 3);
  } else if (slot === 'feet') {
    g.fillRoundedRect(x - 9, y - 12, 10, 15, 3);
    g.fillRoundedRect(x - 9, y + 2, 18, 5, 2);
  } else {
    g.fillTriangle(x - 10, y - 12, x + 10, y - 12, x, y + 10);
  }
}

export class LoadoutPanel {
  private scene: Phaser.Scene;
  private save: SaveState;
  private opts: LoadoutPanelOptions;
  private container: Phaser.GameObjects.Container;
  private content: Phaser.GameObjects.Container;
  private hint?: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, save: SaveState, opts: LoadoutPanelOptions = {}) {
    this.scene = scene;
    this.save = save;
    this.opts = opts;

    this.container = scene.add
      .container(0, 0)
      .setScrollFactor(0)
      .setDepth(opts.depth ?? 4000);

    const dim = scene.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05090d, 0.78)
      .setOrigin(0)
      .setScrollFactor(0)
      .setInteractive();
    this.container.add(dim);

    const panel = scene.add.graphics();
    panel.fillStyle(0x101c27, 0.99);
    panel.fillRoundedRect(50, 150, GAME_WIDTH - 100, 980, 28);
    panel.lineStyle(2, 0xffffff, 0.1);
    panel.strokeRoundedRect(50, 150, GAME_WIDTH - 100, 980, 28);
    this.container.add(panel);

    const title = scene.add
      .text(360, 196, 'LOADOUT', {
        fontFamily: SERIF,
        fontSize: '38px',
        fontStyle: 'bold',
        color: hex(0xf5efe2),
        letterSpacing: 5,
      })
      .setOrigin(0.5)
      .setResolution(2);
    this.container.add(title);

    const sub = scene.add
      .text(360, 234, 'One item per slot. Sets reward matching pieces.', {
        fontFamily: FONT,
        fontSize: '13px',
        color: hex(0x9fb5c4),
        letterSpacing: 0.5,
      })
      .setOrigin(0.5)
      .setResolution(2);
    this.container.add(sub);

    this.content = scene.add.container(0, 0);
    this.container.add(this.content);

    const close = makeButton(
      scene,
      360,
      1066,
      'DONE',
      () => this.close(),
      { primary: true, width: 280, height: 64, fontSize: 22 }
    );
    this.container.add(close);

    this.render();
  }

  private close(): void {
    this.container.destroy();
    this.opts.onClose?.();
  }

  private render(): void {
    this.content.removeAll(true);
    this.hint = undefined;

    SLOT_ORDER.forEach((slot, index) => {
      this.renderSlot(slot, 350 + index * 215);
    });

    this.renderSetBonuses();
  }

  private renderSlot(slot: GearSlot, y: number): void {
    const scene = this.scene;
    const equippedId = this.save.equipped[slot];
    const equipped = equippedId ? GEAR_ITEM_BY_ID[equippedId] : undefined;

    const label = scene.add
      .text(90, y - 78, SLOT_LABELS[slot], {
        fontFamily: FONT,
        fontSize: '12px',
        color: hex(0xbfd2dd),
        letterSpacing: 4,
      })
      .setResolution(2)
      .setAlpha(0.85);
    this.content.add(label);

    const line = equipped
      ? `${equipped.name} — ${describeMods(equipped.mods)}`
      : 'Nothing equipped';
    const equippedText = scene.add
      .text(90, y - 60, line, {
        fontFamily: FONT,
        fontSize: '12px',
        color: hex(equipped ? 0xf5efe2 : 0x8fa6b5),
        wordWrap: { width: 540 },
      })
      .setResolution(2)
      .setAlpha(0.9);
    this.content.add(equippedText);

    const chipW = 70;
    const gap = 7;
    const totalW = 7 * chipW + 6 * gap;
    const startX = 360 - totalW / 2 + chipW / 2;

    // "None" chip.
    this.makeChip(startX, y, chipW, 'none', null, !equipped, () => {
      this.save.equipped[slot] = null;
      this.commit();
    });

    GEAR_SETS.forEach((set, i) => {
      const item = set.items[slot];
      const owned = this.save.ownedGear.includes(item.id);
      const isEquipped = equippedId === item.id;
      const x = startX + (i + 1) * (chipW + gap);
      this.makeChip(x, y, chipW, set.id, item, isEquipped, () => {
        if (!owned) {
          this.showHint(`Find ${set.name} gear in ${biomeName(item)}.`);
          return;
        }
        this.save.equipped[slot] = item.id;
        this.commit();
      }, owned);
    });
  }

  private makeChip(
    x: number,
    y: number,
    size: number,
    key: string,
    item: GearItem | null,
    equipped: boolean,
    onClick: () => void,
    owned = true
  ): void {
    const scene = this.scene;
    const chip = scene.add.container(x, y).setScrollFactor(0);
    const w = size;
    const h = 96;
    const set = item ? GEAR_SET_BY_ID[item.setId] : undefined;
    const color = set?.color ?? 0x8fa6b5;

    const g = scene.add.graphics();
    g.fillStyle(item ? color : 0x0e1a24, item ? 0.18 : 0.7);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
    g.lineStyle(equipped ? 2.5 : 1.5, equipped ? 0xffe9a8 : 0xffffff, equipped ? 1 : 0.14);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
    chip.add(g);

    if (item) {
      drawSlotGlyph(g, item.slot, 0, -22, owned ? color : 0x55606a);
      const name = scene.add
        .text(0, 2, set?.name ?? '', {
          fontFamily: FONT,
          fontSize: '10px',
          color: hex(owned ? 0xf5efe2 : 0x7d8b96),
          align: 'center',
        })
        .setOrigin(0.5)
        .setResolution(2);
      const tier = scene.add
        .text(0, 18, `Lv${item.tier}`, {
          fontFamily: FONT,
          fontSize: '8px',
          color: hex(owned ? 0xbfd2dd : 0x5c6872),
        })
        .setOrigin(0.5)
        .setResolution(2);
      chip.add([name, tier]);

      if (!owned) {
        const lock = scene.add
          .text(0, 34, 'locked', {
            fontFamily: FONT,
            fontSize: '8px',
            color: hex(0x8fa6b5),
          })
          .setOrigin(0.5)
          .setResolution(2);
        chip.add(lock);
      } else if (equipped) {
        const check = scene.add
          .text(0, 34, 'equipped', {
            fontFamily: FONT,
            fontSize: '8px',
            color: hex(0xffe9a8),
          })
          .setOrigin(0.5)
          .setResolution(2);
        chip.add(check);
      }
    } else {
      const none = scene.add
        .text(0, 0, '—', {
          fontFamily: SERIF,
          fontSize: '22px',
          color: hex(0xbfd2dd),
        })
        .setOrigin(0.5)
        .setResolution(2);
      chip.add(none);
    }

    if (!owned) chip.setAlpha(0.55);

    chip.setSize(w, h);
    chip.setInteractive(
      new Phaser.Geom.Rectangle(0, 0, w, h),
      Phaser.Geom.Rectangle.Contains
    );
    chip.on('pointerdown', () => {
      this.scene.tweens.add({ targets: chip, scaleX: 0.95, scaleY: 0.95, duration: 60 });
    });
    chip.on('pointerup', () => {
      this.scene.tweens.add({ targets: chip, scaleX: 1, scaleY: 1, duration: 80 });
      onClick();
    });
    chip.on('pointerout', () => {
      chip.setScale(1);
    });
    this.content.add(chip);
  }

  private renderSetBonuses(): void {
    const scene = this.scene;
    const title = scene.add
      .text(360, 902, 'SET BONUSES', {
        fontFamily: FONT,
        fontSize: '12px',
        color: hex(0xbfd2dd),
        letterSpacing: 4,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.85);
    this.content.add(title);

    const bonuses = activeSetBonuses(this.save);
    if (!bonuses.length) {
      const none = scene.add
        .text(360, 938, 'No set bonus active — match 2 pieces of a set.', {
          fontFamily: FONT,
          fontSize: '13px',
          color: hex(0x8fa6b5),
          align: 'center',
        })
        .setOrigin(0.5, 0)
        .setResolution(2);
      this.content.add(none);
      return;
    }

    let y = 934;
    for (const bonus of bonuses) {
      const line =
        bonus.pieces >= 3
          ? `${bonus.name} ${bonus.pieces}/3 · ${bonus.bonus2Text} · ${bonus.bonus3Text}`
          : `${bonus.name} ${bonus.pieces}/3 · ${bonus.bonus2Text}`;
      const text = scene.add
        .text(360, y, line, {
          fontFamily: FONT,
          fontSize: '12px',
          color: hex(bonus.color),
          align: 'center',
          wordWrap: { width: 540 },
        })
        .setOrigin(0.5, 0)
        .setResolution(2);
      this.content.add(text);
      y += 30;
    }
  }

  private commit(): void {
    SaveData.write(this.save);
    this.opts.onChange?.();
    this.render();
  }

  private showHint(text: string): void {
    if (this.hint) this.hint.destroy();
    const hint = this.scene.add
      .text(360, 860, text, {
        fontFamily: FONT,
        fontSize: '12px',
        color: hex(0xffe9a8),
        stroke: '#0a131c',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0);
    this.content.add(hint);
    this.hint = hint;
    this.scene.tweens.add({
      targets: hint,
      alpha: 1,
      duration: 180,
      hold: 1200,
      yoyo: true,
      onComplete: () => {
        hint.destroy();
        if (this.hint === hint) this.hint = undefined;
      },
    });
  }
}

function biomeName(item: GearItem): string {
  return BIOME_BY_ID[item.biomeId]?.name ?? 'the mountain';
}
