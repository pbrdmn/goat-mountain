import Phaser from 'phaser';
import { Goat } from './Goat';
import { GoatSheet, sheetGoatAvailable } from './GoatSheet';

/** Any goat implementation shares this surface for the scenes. */
export type GoatLike = Goat | GoatSheet;

/** ?puppet forces the painted rig even when sheet poses exist. */
export const puppetForced = (): boolean =>
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('puppet');

export function createGoat(
  scene: Phaser.Scene,
  x: number,
  y: number,
  goatId: string
): GoatLike {
  if (!puppetForced() && sheetGoatAvailable(scene)) {
    return new GoatSheet(scene, x, y, goatId);
  }
  return new Goat(scene, x, y, goatId);
}
