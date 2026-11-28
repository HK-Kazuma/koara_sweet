// すべての絵はCanvasでその場で描く（画像ファイル不要）
import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function rng(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function blob(g, x, y, w, h, r) {
  g.beginPath();
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.75 + r() * 0.35;
    const px = x + Math.cos(a) * w * 0.5 * k;
    const py = y + Math.sin(a) * h * 0.5 * k;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
}

// ユーカリの白い幹（タイル可能）
export function makeBarkTexture() {
  const S = 512;
  const [c, g] = makeCanvas(S, S);
  const r = rng(11);
  g.fillStyle = '#f5f3ea';
  g.fillRect(0, 0, S, S);
  const cols = ['#e3e8d4', '#d8dfc6', '#ece3cd', '#d0dac3', '#e2ead9', '#ccd2c2', '#faf8f0', '#dfe9c9'];
  for (let i = 0; i < 160; i++) {
    const x = r() * S, y = r() * S, w = 24 + r() * 100, h = 40 + r() * 160;
    g.fillStyle = cols[i % cols.length];
    g.globalAlpha = 0.3 + r() * 0.45;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) blob(g, x + dx, y + dy, w, h, rng(i + 3));
  }
  g.globalAlpha = 0.16;
  g.strokeStyle = '#8f9a86';
  for (let i = 0; i < 60; i++) {
    const x = r() * S, y = r() * S, l = 30 + r() * 120;
    g.lineWidth = 1 + r() * 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + (r() - 0.5) * 8, y + l * 0.3, x + (r() - 0.5) * 8, y + l * 0.6, x + (r() - 0.5) * 6, y + l);
    g.stroke();
  }
  g.globalAlpha = 0.35;
  g.fillStyle = '#9aa58f';
  for (let i = 0; i < 70; i++) {
    const x = r() * S, y = r() * S;
    g.fillRect(x, y, 6 + r() * 10, 1.5);
  }
  g.globalAlpha = 1;
  return toTexture(c, true);
}

function leafPath(g, x, y, ang, len, wid) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(wid, -len * 0.45, 0, -len);
  g.quadraticCurveTo(-wid, -len * 0.45, 0, 0);
  g.closePath();
  g.restore();
}

function drawLeaf(g, x, y, ang, len, wid, fill, vein) {
  leafPath(g, x, y, ang, len, wid);
  g.fillStyle = fill;
  g.fill();
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.strokeStyle = vein;
  g.lineWidth = Math.max(1, wid * 0.12);
  g.beginPath();
  g.moveTo(0, -2);
  g.quadraticCurveTo(wid * 0.15, -len * 0.5, 0, -len * 0.92);
  g.stroke();
  g.restore();
}

// ユーカリの小枝（葉っぱの房）
export function makeSprigTexture(seed = 1) {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  const r = rng(seed * 97 + 5);
  const greens = ['#3f9e3a', '#5cb43f', '#7cc142', '#2e8a3a', '#8fd14f'];
  g.strokeStyle = '#7b5a3a';
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(128, 250);
  g.quadraticCurveTo(118, 150, 132, 40);
  g.stroke();
  for (let i = 0; i < 9; i++) {
    const t = 0.15 + (i / 9) * 0.8;
    const y = 250 - t * 210;
    const x = 128 + Math.sin(t * 3) * 6;
    const side = i % 2 ? 1 : -1;
    const ang = side * (0.7 + r() * 0.5) - 0.1;
    drawLeaf(g, x, y, ang, 70 + r() * 40, 16 + r() * 6, greens[Math.floor(r() * greens.length)], 'rgba(255,255,230,0.55)');
  }
  drawLeaf(g, 132, 46, 0.05, 60, 15, '#5cb43f', 'rgba(255,255,230,0.55)');
  return toTexture(c);
}

export function makeLeafTexture(fill = '#5cb43f', vein = 'rgba(255,255,230,0.6)', outline) {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  if (outline) {
    leafPath(g, 64, 120, 0, 112, 34);
    g.fillStyle = outline;
    g.fill();
  }
  drawLeaf(g, 64, 116, 0, 104, 30, fill, vein);
  return toTexture(c);
}

export function makeGoldLeafTexture() {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  leafPath(g, 64, 122, 0, 116, 36);
  g.fillStyle = '#b8860b';
  g.fill();
  const grd = g.createLinearGradient(30, 10, 100, 120);
  grd.addColorStop(0, '#fff6b0');
  grd.addColorStop(0.5, '#ffd23f');
  grd.addColorStop(1, '#f0a020');
  drawLeaf(g, 64, 116, 0, 104, 30, grd, 'rgba(255,255,255,0.85)');
  return toTexture(c);
}

export function makeGlowTexture() {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.75)');
  grd.addColorStop(0.6, 'rgba(255,255,255,0.18)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);
  return toTexture(c);
}

export function makeRingTexture() {
  const S = 128;
  const [c, g] = makeCanvas(S, S);
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 6;
  g.setLineDash([14, 10]);
  g.beginPath();
  g.arc(64, 64, 54, 0, Math.PI * 2);
  g.stroke();
  return toTexture(c);
}

export function makeCloudTexture() {
  const [c, g] = makeCanvas(256, 128);
  const r = rng(3);
  for (let i = 0; i < 9; i++) {
    const x = 40 + r() * 176, y = 60 + (r() - 0.5) * 30, rad = 26 + r() * 26;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)');
    grd.addColorStop(0.7, 'rgba(255,255,255,0.85)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  return toTexture(c);
}

export function makeWebTexture() {
  const S = 256;
  const [c, g] = makeCanvas(S, S);
  g.translate(128, 128);
  g.strokeStyle = 'rgba(70,80,100,0.85)';
  g.lineWidth = 2.2;
  const spokes = 10;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * 120, Math.sin(a) * 120);
    g.stroke();
  }
  g.lineWidth = 1.8;
  for (let ring = 1; ring <= 6; ring++) {
    const rad = ring * 19;
    g.beginPath();
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const rr = rad * (i % 2 ? 0.94 : 1);
      if (i === 0) g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.stroke();
  }
  return toTexture(c);
}

// ---------- 固有種のポートレート ----------
function portrait(g, id, sil) {
  const C = (col) => (sil ? '#2f4a33' : col);
  const OUT = sil ? '#2f4a33' : '#4a3424';
  const el = (x, y, rx, ry, col, rot = 0, stroke = true) => {
    g.beginPath();
    g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    g.fillStyle = C(col);
    g.fill();
    if (stroke) {
      g.lineWidth = 3;
      g.strokeStyle = OUT;
      g.stroke();
    }
  };
  const fill = (x, y, rx, ry, col, rot = 0) => el(x, y, rx, ry, col, rot, false);
  const eyes = (x1, x2, y, r = 4.2) => {
    if (sil) return;
    for (const x of [x1, x2]) {
      fill(x, y, r, r * 1.1, '#231c1a');
      fill(x + r * 0.35, y - r * 0.4, r * 0.38, r * 0.38, '#ffffff');
    }
  };
  const blush = (x1, x2, y) => {
    if (sil) return;
    g.globalAlpha = 0.55;
    fill(x1, y, 5, 3, '#ff9fb0');
    fill(x2, y, 5, 3, '#ff9fb0');
    g.globalAlpha = 1;
  };
  const smile = (x, y, w = 6) => {
    if (sil) return;
    g.strokeStyle = '#3a2a22';
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(x - w / 2, y, w / 2, 0.1 * Math.PI, 0.9 * Math.PI);
    g.arc(x + w / 2, y, w / 2, 0.1 * Math.PI, 0.9 * Math.PI);
    g.stroke();
  };
  const body = (col) => el(50, 96, 30, 20, col);

  switch (id) {
    case 'kangaroo':
      body('#c98450');
      el(34, 24, 7, 19, '#c98450', -0.3);
      el(66, 24, 7, 19, '#c98450', 0.3);
      fill(34, 26, 3.5, 13, '#f2c6a0', -0.3);
      fill(66, 26, 3.5, 13, '#f2c6a0', 0.3);
      el(50, 56, 28, 25, '#c98450');
      fill(50, 68, 15, 11, '#f3d8b8');
      fill(50, 62, 6, 4, '#3a2a22');
      eyes(39, 61, 50);
      blush(31, 69, 62);
      smile(50, 68, 5);
      break;
    case 'wombat':
      body('#94735a');
      el(27, 34, 8, 9, '#8a6a52');
      el(73, 34, 8, 9, '#8a6a52');
      el(50, 58, 34, 30, '#9b7a5e');
      fill(50, 69, 19, 14, '#b9997c');
      fill(50, 64, 12, 8, '#3b2e28');
      eyes(35, 65, 50, 3.6);
      blush(29, 71, 64);
      break;
    case 'quokka':
      body('#b48d68');
      el(30, 30, 10, 10, '#a8825f');
      el(70, 30, 10, 10, '#a8825f');
      fill(30, 31, 5.5, 5.5, '#ead0b8');
      fill(70, 31, 5.5, 5.5, '#ead0b8');
      el(50, 57, 29, 26, '#b48d68');
      fill(50, 68, 15, 11, '#ecd6be');
      fill(50, 63, 5, 3.6, '#3a2a22');
      eyes(39, 61, 51);
      blush(30, 70, 63);
      if (!sil) {
        g.strokeStyle = '#3a2a22';
        g.lineWidth = 2.4;
        g.beginPath();
        g.arc(50, 66, 8, 0.15 * Math.PI, 0.85 * Math.PI);
        g.stroke();
      }
      break;
    case 'emu':
      el(50, 92, 28, 22, '#5d4c42');
      el(50, 72, 12, 16, '#7fa3c8');
      el(50, 44, 22, 24, '#6b5a4e');
      if (!sil) {
        g.strokeStyle = '#4a3c34';
        g.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          g.beginPath();
          g.moveTo(40 + i * 4, 24);
          g.quadraticCurveTo(38 + i * 4, 16, 44 + i * 3, 12);
          g.stroke();
        }
      }
      fill(50, 58, 10, 5, '#3f3a36');
      if (!sil) {
        for (const x of [41, 59]) {
          fill(x, 44, 5, 5.5, '#c8742a');
          fill(x, 44, 2.6, 3, '#231c1a');
          fill(x + 1.4, 42.5, 1.2, 1.2, '#fff');
        }
      }
      break;
    case 'platypus':
      body('#7a5a42');
      el(50, 50, 28, 25, '#7a5a42');
      el(50, 72, 25, 12, '#3d3d46');
      if (!sil) {
        fill(44, 69, 1.6, 1.2, '#1f1f24');
        fill(56, 69, 1.6, 1.2, '#1f1f24');
      }
      eyes(38, 62, 44, 3.6);
      blush(30, 70, 55);
      break;
    case 'echidna':
      if (!sil) {
        for (let i = 0; i < 18; i++) {
          const a = Math.PI * (0.95 + (i / 17) * 1.1);
          const x0 = 50 + Math.cos(a) * 28, y0 = 62 + Math.sin(a) * 26;
          const x1 = 50 + Math.cos(a) * 44, y1 = 62 + Math.sin(a) * 42;
          g.beginPath();
          g.moveTo(x0 - Math.sin(a) * 4, y0 + Math.cos(a) * 4);
          g.lineTo(x1, y1);
          g.lineTo(x0 + Math.sin(a) * 4, y0 - Math.cos(a) * 4);
          g.closePath();
          g.fillStyle = '#efe2c4';
          g.fill();
          g.strokeStyle = '#4a3424';
          g.lineWidth = 2;
          g.stroke();
        }
      } else {
        el(50, 52, 42, 38, '#000');
      }
      body('#5e4a3c');
      el(50, 60, 24, 22, '#6e5646');
      el(50, 80, 6, 13, '#4a3a30');
      eyes(41, 59, 56, 3.4);
      blush(34, 66, 66);
      break;
    case 'glider':
      body('#b9bec8');
      el(25, 30, 13, 13, '#b7bcc6');
      el(75, 30, 13, 13, '#b7bcc6');
      fill(25, 31, 7.5, 7.5, '#f3d1d8');
      fill(75, 31, 7.5, 7.5, '#f3d1d8');
      el(50, 56, 28, 25, '#b9bec8');
      fill(50, 42, 3.4, 14, '#3b3b45');
      fill(36, 66, 9, 7, '#f4f4f6');
      fill(64, 66, 9, 7, '#f4f4f6');
      if (!sil) {
        fill(38, 53, 8.5, 8.5, '#4a4a55');
        fill(62, 53, 8.5, 8.5, '#4a4a55');
      }
      eyes(38, 62, 53, 6);
      fill(50, 63, 3.4, 2.4, '#e2879a');
      break;
    case 'kookaburra':
      el(50, 94, 30, 20, '#efe8da');
      el(26, 92, 9, 16, '#6fa0d0', 0.3);
      el(74, 92, 9, 16, '#6fa0d0', -0.3);
      el(50, 50, 28, 27, '#f3eee4');
      fill(50, 31, 22, 12, '#8a6a4a');
      if (!sil) {
        g.strokeStyle = '#6b4d36';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(24, 48);
        g.lineTo(76, 48);
        g.stroke();
      }
      eyes(39, 61, 48, 4);
      el(50, 64, 8, 14, '#d9cba8');
      fill(50, 58, 8, 7, '#3a3a3a');
      break;
    case 'devil':
      el(50, 96, 30, 20, '#2c2c32');
      if (!sil) fill(50, 84, 22, 5, '#ffffff');
      el(28, 28, 12, 12, '#2a2a2e');
      el(72, 28, 12, 12, '#2a2a2e');
      fill(28, 29, 7, 7, '#f0a0a8');
      fill(72, 29, 7, 7, '#f0a0a8');
      el(50, 56, 31, 26, '#2c2c32');
      fill(50, 68, 15, 10, '#3d3d46');
      fill(50, 63, 6, 4, '#e08890');
      if (!sil) {
        fill(39, 50, 5, 5.5, '#ffffff');
        fill(61, 50, 5, 5.5, '#ffffff');
      }
      eyes(39, 61, 50, 3.6);
      if (!sil) {
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.moveTo(46, 70);
        g.lineTo(48, 74);
        g.lineTo(50, 70);
        g.fill();
      }
      break;
    case 'cassowary':
      el(50, 94, 32, 20, '#1b1b1b');
      el(50, 24, 9, 15, '#b08a5a');
      el(50, 70, 11, 12, '#3a8ee0');
      el(44, 82, 4.5, 9, '#e53935');
      el(56, 82, 4.5, 9, '#e53935');
      el(50, 47, 20, 22, '#3a8ee0');
      fill(50, 60, 5, 10, '#333333');
      if (!sil) {
        for (const x of [42, 58]) {
          fill(x, 45, 4.4, 4.8, '#e86a2a');
          fill(x, 45, 2.2, 2.6, '#231c1a');
          fill(x + 1, 43.5, 1, 1, '#fff');
        }
      }
      break;
    case 'numbat':
      el(50, 96, 30, 20, '#c4703e');
      if (!sil) for (let i = 0; i < 4; i++) fill(34 + i * 11, 96, 2.5, 12, '#fff4e6');
      el(32, 32, 7, 11, '#b5653a', -0.25);
      el(68, 32, 7, 11, '#b5653a', 0.25);
      el(50, 56, 27, 24, '#c4703e');
      el(50, 72, 9, 12, '#c4703e');
      fill(50, 80, 4, 3, '#2b2b2b');
      if (!sil) {
        g.strokeStyle = '#fff4e6';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(26, 44); g.lineTo(46, 47);
        g.moveTo(74, 44); g.lineTo(54, 47);
        g.moveTo(28, 57); g.lineTo(46, 55);
        g.moveTo(72, 57); g.lineTo(54, 55);
        g.stroke();
        g.strokeStyle = '#2b2b2b';
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(26, 51); g.lineTo(46, 51);
        g.moveTo(74, 51); g.lineTo(54, 51);
        g.stroke();
      }
      eyes(39, 61, 51, 3.4);
      break;
    case 'bilby':
      body('#b4b8c6');
      el(37, 22, 8, 22, '#c7cbd6', -0.15);
      el(63, 22, 8, 22, '#c7cbd6', 0.15);
      fill(37, 24, 4, 16, '#f2c9d2', -0.15);
      fill(63, 24, 4, 16, '#f2c9d2', 0.15);
      el(50, 58, 24, 22, '#b4b8c6');
      el(50, 76, 7, 12, '#c9cdd8');
      fill(50, 86, 3.4, 2.6, '#e08890');
      eyes(41, 59, 54, 4.6);
      blush(33, 67, 64);
      break;
    default:
      break;
  }
}

const portraitCache = new Map();

export function portraitCanvas(id, sil = false, size = 256) {
  const key = `${id}:${sil}:${size}`;
  if (portraitCache.has(key)) return portraitCache.get(key);
  const [c, g] = makeCanvas(size, size);
  g.scale(size / 116, size / 116);
  g.translate(8, 2);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  portrait(g, id, sil);
  portraitCache.set(key, c);
  return c;
}

const urlCache = new Map();
export function portraitURL(id, sil = false) {
  const key = `${id}:${sil}`;
  if (!urlCache.has(key)) urlCache.set(key, portraitCanvas(id, sil, 256).toDataURL());
  return urlCache.get(key);
}

export function portraitTexture(id) {
  return toTexture(portraitCanvas(id, false, 256));
}
