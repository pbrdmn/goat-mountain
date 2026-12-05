import Phaser from 'phaser';
import './style.css';
import { GAME_HEIGHT, GAME_WIDTH } from './game/constants';
import BaseCampScene from './game/scenes/BaseCampScene';
import BootScene from './game/scenes/BootScene';
import ClimbScene from './game/scenes/ClimbScene';
import { sfx } from './game/util/audio';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#0b1118',
  disableContextMenu: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  input: {
    activePointers: 1,
  },
  render: {
    antialias: true,
    roundPixels: false,
  },
  scene: [BootScene, BaseCampScene, ClimbScene],
};

new Phaser.Game(config);

// Browsers require a gesture before audio can start.
window.addEventListener(
  'pointerdown',
  () => {
    sfx.unlock();
  },
  { once: true }
);
