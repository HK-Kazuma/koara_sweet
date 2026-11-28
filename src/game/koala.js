// 主人公：灰色のコアラ「ユーカ」をプリミティブだけで組み立てる
import * as THREE from 'three';

export function buildKoala(gradientMap) {
  const M = (color) => new THREE.MeshToonMaterial({ color, gradientMap });
  const fur = M('#9aa4af');
  const furLight = M('#eef0f2');
  const earIn = M('#f6eef2');
  const noseMat = M('#3a3640');
  const dark = M('#26232b');
  const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const cheek = new THREE.MeshBasicMaterial({ color: '#ffaabb', transparent: true, opacity: 0.7 });
  const furMats = [fur, furLight, earIn];

  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1, parent = root, seg = 22) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  };

  // 胴体
  sph(0.3, fur, 0, 0, 0, 1, 1.12, 0.85);
  sph(0.21, furLight, 0, -0.05, 0.14, 1, 1.12, 0.6);

  // 頭
  const head = new THREE.Group();
  head.position.set(0, 0.47, 0.04);
  root.add(head);
  sph(0.34, fur, 0, 0, 0, 1.1, 0.95, 0.92, head, 28);
  sph(0.19, furLight, 0, -0.1, 0.19, 1.15, 0.75, 0.6, head);

  const makeEar = (side) => {
    const e = new THREE.Group();
    e.position.set(side * 0.33, 0.17, -0.03);
    head.add(e);
    sph(0.185, fur, 0, 0, 0, 1, 1, 0.5, e);
    sph(0.15, furLight, side * 0.01, 0, 0.04, 1, 1, 0.42, e);
    sph(0.09, earIn, side * 0.015, -0.01, 0.075, 1, 1, 0.35, e);
    return e;
  };
  const earL = makeEar(-1);
  const earR = makeEar(1);

  // 顔
  sph(0.085, noseMat, 0, -0.03, 0.31, 0.95, 1.35, 0.75, head);
  sph(0.018, white, 0.028, 0.035, 0.37, 1, 1, 1, head, 8);
  const eyes = [-1, 1].map((s) => {
    const eg = new THREE.Group();
    eg.position.set(s * 0.145, 0.05, 0.27);
    head.add(eg);
    sph(0.044, dark, 0, 0, 0, 1, 1.1, 0.8, eg, 12);
    sph(0.014, white, 0.013, 0.017, 0.035, 1, 1, 1, eg, 8);
    return eg;
  });
  sph(0.055, cheek, -0.22, -0.08, 0.24, 1, 0.6, 0.4, head, 10);
  sph(0.055, cheek, 0.22, -0.08, 0.24, 1, 0.6, 0.4, head, 10);

  // 手足（ピボットで回す）
  const limb = (side, isArm) => {
    const p = new THREE.Group();
    p.position.set(side * (isArm ? 0.24 : 0.17), isArm ? 0.14 : -0.24, 0.06);
    root.add(p);
    const len = isArm ? 0.26 : 0.17;
    const r = isArm ? 0.075 : 0.085;
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), fur);
    cap.position.y = (isArm ? 1 : -1) * (len / 2 + 0.03);
    p.add(cap);
    const tipY = (isArm ? 1 : -1) * (len + r + 0.02);
    sph(isArm ? 0.08 : 0.095, fur, 0, tipY, 0.01, 1, 0.9, 1, p, 14);
    for (let i = -1; i <= 1; i++) {
      sph(0.022, dark, i * 0.035, tipY + (isArm ? 0.06 : -0.07), 0.05, 1, 1.3, 1, p, 8);
    }
    return p;
  };
  const armL = limb(-1, true);
  const armR = limb(1, true);
  const legL = limb(-1, false);
  const legR = limb(1, false);

  return { group, root, head, earL, earR, armL, armR, legL, legR, eyes, furMats };
}
