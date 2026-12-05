import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../constants';
import { MANIFEST } from '../assets';
import { assetStatus, resetAssetStatus } from '../assets/status';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

/**
 * Loads the raster art manifest behind a small loading screen. Missing files
 * are replaced with generated raster placeholders so the game stays playable.
 */
export default class BootScene extends Phaser.Scene {
  private barFill!: Phaser.GameObjects.Rectangle;
  private progressText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super('BootScene');
  }

  preload(): void {
    resetAssetStatus(MANIFEST.images.length);

    // Loading screen is deliberately made from plain fills + text: the art
    // assets are exactly what is still loading.
    this.cameras.main.setBackgroundColor('#0b1118');
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x162a3a, 0x162a3a, 0x0a1118, 0x0a1118, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT * 0.38, 'AN ENDLESS CLIMB', {
        fontFamily: FONT,
        fontSize: '13px',
        color: '#bfd2dd',
        letterSpacing: 7,
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0.8);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT * 0.43, 'GOAT MOUNTAIN', {
        fontFamily: SERIF,
        fontSize: '54px',
        fontStyle: 'bold',
        color: '#f5efe2',
        letterSpacing: 8,
      })
      .setOrigin(0.5)
      .setResolution(2);

    const barX = GAME_WIDTH / 2 - 150;
    const barY = GAME_HEIGHT * 0.56;
    const barBg = this.add
      .rectangle(barX, barY, 300, 10, 0x0a131c, 0.9)
      .setOrigin(0, 0.5);
    barBg.setStrokeStyle(1, 0xffffff, 0.12);
    this.barFill = this.add
      .rectangle(barX + 2, barY, 0, 6, 0xffe9a8, 0.95)
      .setOrigin(0, 0.5);

    this.progressText = this.add
      .text(GAME_WIDTH / 2, barY + 28, 'bringing the mountain to life…', {
        fontFamily: FONT,
        fontSize: '12px',
        color: '#9fb5c4',
        letterSpacing: 1,
      })
      .setOrigin(0.5)
      .setResolution(2);

    this.statusText = this.add
      .text(GAME_WIDTH / 2, barY + 54, '', {
        fontFamily: FONT,
        fontSize: '11px',
        color: '#ffb4b4',
        align: 'center',
        wordWrap: { width: 560 },
      })
      .setOrigin(0.5)
      .setResolution(2)
      .setAlpha(0);

    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      this.barFill.width = Math.max(0, 296 * progress);
      this.progressText.setText(`${Math.round(progress * 100)}%`);
    });

    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      assetStatus.failed.push(file.key);
      this.statusText
        .setText(`some artwork failed to load (${assetStatus.failed.length}) — using painted placeholders`)
        .setAlpha(0.9);
      console.warn('[art] failed to load', file.key, file.src);
    });

    for (const image of MANIFEST.images) {
      this.load.image(image.key, image.path);
    }
  }

  create(): void {
    this.makeFallbackTextures();
    this.makeUtilityTextures();

    if (assetStatus.failed.length) {
      this.statusText.setText(
        `${assetStatus.failed.length} art file${assetStatus.failed.length === 1 ? '' : 's'} missing — using placeholders.`
      );
      this.progressText.setText('ready (some art missing)');
      this.time.delayedCall(1400, () => this.scene.start('BaseCampScene'));
      return;
    }

    this.scene.start('BaseCampScene');
  }

  /**
   * A missing texture must never leave an invisible object. These placeholders
   * are raster canvases with the expected dimensions, not SVG.
   */
  private makeFallbackTextures(): void {
    for (const key of assetStatus.failed) {
      if (this.textures.exists(key)) continue;
      const meta = MANIFEST.images.find((img) => img.key === key);
      const w = Math.max(8, Math.round((meta?.w ?? 64) * (meta?.scale ?? 1)));
      const h = Math.max(8, Math.round((meta?.h ?? 64) * (meta?.scale ?? 1)));
      const texture = this.textures.createCanvas(key, w, h);
      if (!texture) continue;
      const ctx = texture.context;
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#3d4a54');
      grad.addColorStop(0.55, '#6b6153');
      grad.addColorStop(1, '#2a3036');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,235,190,0.28)';
      ctx.lineWidth = Math.max(1, w * 0.012);
      for (let x = -h; x < w; x += Math.max(8, w * 0.22)) {
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + h, 0);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.strokeRect(1, 1, w - 2, h - 2);
      texture.refresh();
    }
  }

  private makeUtilityTextures(): void {
    if (!this.textures.exists('dot')) {
      const g = this.make.graphics({}, false);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(8, 8, 8);
      g.generateTexture('dot', 16, 16);
      g.destroy();
    }

    if (!this.textures.exists('glow')) {
      const canvas = this.textures.createCanvas('glow', 128, 128);
      if (canvas) {
        const ctx = canvas.context;
        const grd = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        grd.addColorStop(0, 'rgba(255,255,255,0.95)');
        grd.addColorStop(0.32, 'rgba(255,255,255,0.4)');
        grd.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, 128, 128);
        canvas.refresh();
      }
    }
  }
}
