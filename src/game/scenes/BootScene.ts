import Phaser from 'phaser';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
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

    this.scene.start('BaseCampScene');
  }
}
