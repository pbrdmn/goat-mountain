import type Phaser from 'phaser';

/** Fade to black, then run a callback — the standard scene hand-off. */
export function fadeOutAndRun(scene: Phaser.Scene, run: () => void): void {
  scene.cameras.main.fadeOut(220, 11, 17, 24);
  scene.time.delayedCall(230, run);
}
