import { ANIMALS } from './animals.js';

const countCollected = (save) => ANIMALS.filter((a) => save.collected[a.id]).length;

// check(stats, save) … stats は今回のプレイ結果、save は更新後のセーブデータ
export const ACHIEVEMENTS = [
  { id: 'h50', icon: '🌱', name: 'はじめの一歩', desc: '50mまで登る', check: (s) => s.height >= 50 },
  { id: 'h200', icon: '☁️', name: '雲の上へ', desc: '200mまで登る', check: (s) => s.height >= 200 },
  { id: 'h400', icon: '🌇', name: '夕焼けクライマー', desc: '400mまで登る', check: (s) => s.height >= 400 },
  { id: 'h700', icon: '🌌', name: '星空の旅人', desc: '700mまで登る', check: (s) => s.height >= 700 },
  { id: 'c100', icon: '🍪', name: 'ビスケット名人', desc: '1回で100枚あつめる', check: (s) => s.cookies >= 100 },
  { id: 'combo50', icon: '🔥', name: 'つながる手', desc: '50コンボを達成', check: (s) => s.maxCombo >= 50 },
  { id: 'fever', icon: '✨', name: 'フィーバー!', desc: 'フィーバーを発動する', check: (s) => s.feverCount >= 1 },
  { id: 'clean', icon: '🛡️', name: 'ノーダメージ', desc: 'ノーミスで150m', check: (s) => s.cleanHeight >= 150 },
  { id: 'friends5', icon: '🐾', name: 'なかまづくり', desc: '固有種5種と出会う', check: (s, sv) => countCollected(sv) >= 5 },
  { id: 'friends12', icon: '🏆', name: '図鑑コンプリート', desc: '固有種12種すべてと出会う', check: (s, sv) => countCollected(sv) >= ANIMALS.length },
];
