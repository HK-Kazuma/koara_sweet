const KEY = 'eucalyptus-hexa-climb:v1';

export const defaultSave = () => ({
  best: 0,
  bestHeight: 0,
  plays: 0,
  totalCookies: 0,
  collected: {}, // { [animalId]: 出会った回数 }
  achievements: {}, // { [achId]: true }
  muted: false,
});

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    return { ...defaultSave(), ...JSON.parse(raw) };
  } catch (e) {
    return defaultSave();
  }
}

export function writeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch (e) {
    /* プライベートモード等で保存できない場合は無視 */
  }
}
