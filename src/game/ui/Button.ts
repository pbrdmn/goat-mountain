import Phaser from 'phaser';

export interface ButtonOptions {
  width?: number;
  height?: number;
  fill?: number;
  textColor?: number;
  fontSize?: number;
  sub?: string;
  primary?: boolean;
  depth?: number;
}

export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  opts: ButtonOptions = {}
): Phaser.GameObjects.Container {
  const width = opts.width ?? 360;
  const height = opts.height ?? 82;
  const primary = opts.primary ?? true;
  const textColor = opts.textColor ?? (primary ? 0x18242e : 0xf4ead7);
  const fontSize = opts.fontSize ?? 26;
  const depth = opts.depth ?? 3000;
  const texture = primary ? 'ui-button-primary' : 'ui-button-secondary';

  const container = scene.add.container(x, y).setScrollFactor(0).setDepth(depth);

  const shadow = scene.add
    .nineslice(4, 7, texture, undefined, width, height, 24, 24, 24, 24)
    .setTint(0x000000)
    .setAlpha(0.28);
  container.add(shadow);

  const bg = scene.add.nineslice(0, 0, texture, undefined, width, height, 24, 24, 24, 24);
  if (opts.fill !== undefined) bg.setTint(opts.fill);
  container.add(bg);

  const main = scene.add
    .text(0, opts.sub ? -11 : 0, label, {
      fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color: `#${textColor.toString(16).padStart(6, '0')}`,
      align: 'center',
      letterSpacing: 2,
    })
    .setOrigin(0.5)
    .setResolution(2);
  container.add(main);

  if (opts.sub) {
    const sub = scene.add
      .text(0, 20, opts.sub, {
        fontFamily: '"Trebuchet MS", "Segoe UI", sans-serif',
        fontSize: '14px',
        color: `#${textColor.toString(16).padStart(6, '0')}`,
        align: 'center',
        letterSpacing: 1,
      })
      .setOrigin(0.5)
      .setAlpha(0.7)
      .setResolution(2);
    container.add(sub);
  }

  container.setSize(width, height);
  container.setInteractive(
    new Phaser.Geom.Rectangle(0, 0, width, height),
    Phaser.Geom.Rectangle.Contains
  );

  container.on('pointerover', () => {
    scene.tweens.add({ targets: container, scaleX: 1.035, scaleY: 1.035, duration: 120 });
  });
  container.on('pointerout', () => {
    scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 120 });
  });
  container.on('pointerdown', () => {
    scene.tweens.add({ targets: container, scaleX: 0.97, scaleY: 0.97, duration: 70 });
  });
  container.on('pointerup', () => {
    scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 90 });
    onClick();
  });

  return container;
}
