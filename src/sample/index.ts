import type { DeckFile } from '../model/types';
import { grammar } from './grammar';
import { words } from './words';

/** 問題データを読み込むまで使う見本。Claude が書いた文だけなので、公開しても権利の問題が起きない */
export const sampleDeck: DeckFile = {
  format: 'eigo-app-data',
  version: 1,
  name: '見本データ',
  madeAt: '2026-12-15',
  words,
  grammar,
};
