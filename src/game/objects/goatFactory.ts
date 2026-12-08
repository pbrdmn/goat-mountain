import Phaser from 'phaser';
import { GoatBase } from './GoatBase';
import { Goat } from './Goat';
import { GoatSheet, sheetGoatAvailable } from './GoatSheet';

/** ?puppet forces the painted rig even when sheet poses exist. */
export const puppetForced = (): boolean =>
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('puppet');

export function createGoat(scene: Phaser.Scene, x: number, y: number): GoatBase {
  if (!puppetForced() && sheetGoatAvailable(scene)) {
    return new GoatSheet(scene, x, y);
  }
  return new Goat(scene, x, y);
}
