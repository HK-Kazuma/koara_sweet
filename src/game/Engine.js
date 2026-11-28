// ユーカリ ヘキサクライム — ゲームエンジン（Three.js）
// 六角柱のユーカリの木をコアラが自動で登る。左右操作で木を60°ずつ回して障害物を避ける。
import * as THREE from 'three';
import * as ART from './art.js';
import { buildKoala } from './koala.js';
import { pickAnimal, ANIMAL_MAP } from './animals.js';
import { sound } from './audio.js';

const SIDES = 6;
const STEP = Math.PI / 3;
const APO = 1.6; // 六角柱の中心から面までの距離
const RAD = APO / Math.cos(Math.PI / 6); // 中心から角まで
const ITEM_OFF = 0.42;
const TEX_ROWS = 4;
const TOWER_H = 72;
const FEVER_TIME = 6.5;
const MAGNET_TIME = 6;

const SKY = [
  [0, '#cdeeff', '#f4fbe6'],
  [150, '#5eb6ff', '#d2f0ff'],
  [330, '#ff9f7c', '#ffe4a8'],
  [480, '#3e3f8e', '#f2946e'],
  [640, '#0c1442', '#26407e'],
  [1000, '#020208', '#0a0e2c'],
];
export const ZONES = [
  [150, '青空ゾーン'],
  [330, '夕焼けゾーン'],
  [640, '星空ゾーン'],
  [1000, '宇宙ゾーン'],
];

const mod = (n, m) => ((n % m) + m) % m;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
export const speedAt = (y) => Math.min(9.2, 3.3 + y * 0.0125);

export class GameEngine {
  constructor(container, { onHud, onEvent } = {}) {
    this.container = container;
    this.onHud = onHud || (() => {});
    this.onEvent = onEvent || (() => {});
    this.collected = new Set();
    this.time = 0;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.domElement.className = 'game-canvas';
    container.appendChild(this.renderer.domElement);

    this.popLayer = document.createElement('div');
    this.popLayer.className = 'pop-layer';
    container.appendChild(this.popLayer);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 420);
    this.camDist = 10;

    this._buildWorld();
    this.mode = 'attract';
    this.rows = new Map();
    this._resetState();
    this._ensureRows();

    this._bindInput();
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.resize();

    this.clock = new THREE.Clock();
    this._loop = this._loop.bind(this);
    this._raf = requestAnimationFrame(this._loop);
  }

  // ------------------------------------------------------------------ world
  _buildWorld() {
    const grad = new THREE.DataTexture(new Uint8Array([110, 190, 255]), 3, 1, THREE.RedFormat);
    grad.minFilter = grad.magFilter = THREE.NearestFilter;
    grad.needsUpdate = true;
    this.gradientMap = grad;
    const matCache = new Map();
    this.toon = (color) => {
      if (!matCache.has(color)) matCache.set(color, new THREE.MeshToonMaterial({ color, gradientMap: grad }));
      return matCache.get(color);
    };

    this.tex = {
      bark: ART.makeBarkTexture(),
      sprigs: [1, 2, 3].map((s) => ART.makeSprigTexture(s)),
      leaf: ART.makeLeafTexture('#5cb43f'),
      leaf2: ART.makeLeafTexture('#8fd14f'),
      gold: ART.makeGoldLeafTexture(),
      glow: ART.makeGlowTexture(),
      ring: ART.makeRingTexture(),
      cloud: ART.makeCloudTexture(),
      web: ART.makeWebTexture(),
    };

    // 光
    this.hemi = new THREE.HemisphereLight('#ffffff', '#a6c98c', 1.9);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fffaf0', 1.9);
    this.sun.position.set(4, 7, 10);
    this.scene.add(this.sun);

    // 空（グラデーション球）
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
        void main(){ float h = smoothstep(-0.25, 0.75, vP.y); gl_FragColor = vec4(mix(bottom, top, h), 1.0);
        #include <colorspace_fragment>
        }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), this.skyMat);
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);
    this.scene.fog = new THREE.Fog('#f4fbe6', 30, 140);

    // 星
    const starPos = [];
    for (let i = 0; i < 600; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(rand(-0.3, 1));
      const r = 220;
      starPos.push(Math.sin(ph) * Math.cos(th) * r, Math.cos(ph) * r, Math.sin(ph) * Math.sin(th) * r);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      size: 2.6, map: this.tex.glow, transparent: true, depthWrite: false, opacity: 0, fog: false, color: '#fffbe8',
    });
    this.stars = new THREE.Points(sg, this.starMat);
    this.scene.add(this.stars);

    this.moonMat = new THREE.SpriteMaterial({ map: this.tex.glow, color: '#fff3c4', transparent: true, opacity: 0, fog: false, depthWrite: false });
    this.moon = new THREE.Sprite(this.moonMat);
    this.moon.scale.set(30, 30, 1);
    this.scene.add(this.moon);

    // 地面と森
    const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 48), this.toon('#8cc152'));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    this.scene.add(ground);
    const greens = ['#4caf50', '#66bb46', '#7cc142', '#3e9c3e', '#9ad15a'];
    const bushGeo = new THREE.SphereGeometry(1, 14, 10);
    for (let i = 0; i < 46; i++) {
      let a = Math.random() * Math.PI * 2;
      const r = rand(3, 26);
      if (Math.sin(a) > -0.2 && r < 14) a = -Math.abs(a) - 0.3; // カメラの手前には置かない
      const s = rand(0.6, 1.8) * (r > 12 ? 1.6 : 1);
      const b = new THREE.Mesh(bushGeo, this.toon(greens[i % greens.length]));
      b.position.set(Math.cos(a) * r, -0.4 + s * 0.3, Math.sin(a) * r - (r > 10 ? 6 : 0));
      b.scale.set(s, s * 0.75, s);
      this.scene.add(b);
    }
    // 遠くのユーカリの木
    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 1, 6);
    for (let i = 0; i < 16; i++) {
      const x = rand(-28, 28);
      const z = rand(-45, -12);
      const h = rand(8, 20);
      const tr = new THREE.Mesh(trunkGeo, this.toon('#efeee4'));
      tr.scale.set(1, h, 1);
      tr.position.set(x, h / 2 - 0.5, z);
      this.scene.add(tr);
      for (let k = 0; k < 3; k++) {
        const c = new THREE.Mesh(bushGeo, this.toon(greens[(i + k) % greens.length]));
        const s = rand(2, 3.6);
        c.position.set(x + rand(-1.5, 1.5), h - 0.5 + rand(-1, 1.5), z + rand(-1, 1));
        c.scale.set(s, s * 0.7, s);
        this.scene.add(c);
      }
    }

    // 回転する六角柱タワー
    this.towerGroup = new THREE.Group();
    this.scene.add(this.towerGroup);
    this.tex.bark.repeat.set(3, TOWER_H / TEX_ROWS);
    const towerGeo = new THREE.CylinderGeometry(RAD, RAD, TOWER_H, SIDES, 1, true, Math.PI / 6);
    this.towerMesh = new THREE.Mesh(towerGeo, new THREE.MeshToonMaterial({ map: this.tex.bark, gradientMap: grad, color: '#f6f5ee' }));
    this.towerGroup.add(this.towerMesh);
    const edgeGeo = new THREE.BoxGeometry(0.12, TOWER_H, 0.12);
    for (let k = 0; k < SIDES; k++) {
      const a = Math.PI / 6 + k * STEP;
      const e = new THREE.Mesh(edgeGeo, this.toon('#9fb08c'));
      e.position.set(Math.sin(a) * RAD, 0, Math.cos(a) * RAD);
      e.rotation.y = a;
      this.towerMesh.add(e);
    }
    // 根元
    for (let k = 0; k < SIDES; k++) {
      const a = Math.PI / 6 + k * STEP;
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 6), this.toon('#e8e6da'));
      root.position.set(Math.sin(a) * (RAD + 0.15), 0.1, Math.cos(a) * (RAD + 0.15));
      root.rotation.set(Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5);
      this.towerGroup.add(root);
    }

    // アイテム用の共有ジオメトリ・マテリアル
    const plate = new THREE.CylinderGeometry(0.25, 0.25, 0.075, 6);
    plate.rotateX(Math.PI / 2);
    const choco = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 6);
    choco.rotateX(Math.PI / 2);
    const ring = new THREE.RingGeometry(0.13, 0.17, 6);
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, -0.18);
    heartShape.bezierCurveTo(-0.05, -0.12, -0.24, -0.02, -0.24, 0.1);
    heartShape.bezierCurveTo(-0.24, 0.22, -0.08, 0.26, 0, 0.14);
    heartShape.bezierCurveTo(0.08, 0.26, 0.24, 0.22, 0.24, 0.1);
    heartShape.bezierCurveTo(0.24, -0.02, 0.05, -0.12, 0, -0.18);
    const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
    heartGeo.center();
    const branchGeo = new THREE.CylinderGeometry(0.1, 0.17, 1.2, 8);
    branchGeo.rotateX(Math.PI / 2);
    const twigGeo = new THREE.CylinderGeometry(0.035, 0.05, 0.42, 6);
    this.geo = {
      plate, choco, ring, heartGeo, branchGeo, twigGeo,
      plane: new THREE.PlaneGeometry(1, 1),
      knot: new THREE.SphereGeometry(0.16, 10, 8),
      spider: new THREE.SphereGeometry(0.09, 10, 8),
      dot: new THREE.SphereGeometry(0.022, 6, 5),
    };
    const leafMat = (map) => new THREE.MeshToonMaterial({ map, gradientMap: grad, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
    this.mat = {
      biscuit: this.toon('#e7b46a'),
      biscuitDark: new THREE.MeshBasicMaterial({ color: '#c98a40', side: THREE.DoubleSide }),
      choco: this.toon('#5a3422'),
      wood: this.toon('#8d6748'),
      woodDark: this.toon('#6d4c35'),
      heart: this.toon('#ff5c7a'),
      spider: this.toon('#2b2730'),
      white: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      web: new THREE.MeshBasicMaterial({ map: this.tex.web, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
      gold: new THREE.MeshBasicMaterial({ map: this.tex.gold, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }),
      sprigs: this.tex.sprigs.map(leafMat),
      leaf: leafMat(this.tex.leaf),
      leaf2: leafMat(this.tex.leaf2),
    };
    this.portraitMats = new Map();

    // コアラ
    this.koala = buildKoala(grad);
    this.koala.group.position.z = APO + 0.3;
    this.scene.add(this.koala.group);
    this.aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glow, color: '#ffd23f', transparent: true, opacity: 0, depthWrite: false }));
    this.aura.scale.set(2.2, 2.2, 1);
    this.aura.position.set(0, 0.15, -0.25);
    this.koala.group.add(this.aura);
    this.magnetRing = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.ring, color: '#9be15d', transparent: true, opacity: 0, depthWrite: false }));
    this.magnetRing.scale.set(1.9, 1.9, 1);
    this.magnetRing.position.set(0, 0.2, 0.3);
    this.koala.group.add(this.magnetRing);

    // 雲
    this.clouds = [];
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.cloud, transparent: true, depthWrite: false, opacity: 0.9 }));
      this._placeCloud(m, rand(4, 90));
      this.scene.add(m);
      this.clouds.push(m);
    }

    // 舞い散る葉
    this.fallers = [];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(this.geo.plane, i % 2 ? this.mat.leaf : this.mat.leaf2);
      m.scale.setScalar(rand(0.22, 0.34));
      m.userData = { vx: rand(-0.3, 0.3), vy: rand(0.5, 1.1), spin: rand(1, 3), phase: Math.random() * 6 };
      m.position.set(rand(-3.5, 3.5), rand(0, 14), APO + rand(0.8, 4));
      this.scene.add(m);
      this.fallers.push(m);
    }

    // パーティクル
    this.particles = [];
    for (let i = 0; i < 110; i++) {
      const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      p.visible = false;
      p.userData = { life: 0, max: 1, v: new THREE.Vector3() };
      this.scene.add(p);
      this.particles.push(p);
    }
    this.fx = [];
  }

  _placeCloud(m, yAbove) {
    const camY = this.camera.position.y || 0;
    const side = Math.random() < 0.5 ? -1 : 1;
    m.position.set(side * rand(3, 16), camY + yAbove, rand(-34, -4));
    const s = rand(5, 10);
    m.scale.set(s, s * 0.5, 1);
  }

  // ------------------------------------------------------------------ state
  _resetState() {
    // 現在の角度に一番近い面から開始（タイトル中の回転からスムーズにつなぐ）
    const curAngle = this.angle || 0;
    this.face = Math.round(-curAngle / STEP);
    this.targetAngle = -this.face * STEP;
    this.angle = curAngle;
    this.y = 1.2;
    this.checked = Math.floor(this.y - 0.1);
    this.speed = speedAt(this.y);
    this.hearts = 3;
    this.score = 0;
    this.cookies = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.feverGauge = 0;
    this.fever = 0;
    this.feverCount = 0;
    this.magnet = 0;
    this.invuln = 0;
    this.slow = 0;
    this.shake = 0;
    this.hurt = 0;
    this.lean = 0;
    this.hits = 0;
    this.cleanHeight = null;
    this.rescued = [];
    this.lastRow = this.checked;
    this.nextMilestone = 100;
    this.zoneIdx = 0;
    this.elapsed = 0;
    this.climbPhase = 0;
    this.blinkT = 2;
    this.deathT = 0;
    this.koalaFall = null;
    this.safeFace = mod(this.face, SIDES);
    this.nextObs = 9;
    this.nextAnimal = 22;
    this.genUpTo = -1;
    this.hudT = 0;
    this.koala.group.visible = true;
    this.koala.group.rotation.set(0, 0, 0);
  }

  _clearRows() {
    for (const row of this.rows.values()) this.towerGroup.remove(row.group);
    this.rows.clear();
    for (const f of this.fx) this.scene.remove(f.obj);
    this.fx = [];
  }

  setCollected(set) {
    this.collected = new Set(set);
  }

  start() {
    this._clearRows();
    this._resetState();
    this._ensureRows();
    this.mode = 'play';
    this.clock.getDelta();
    sound.setFever(false);
    sound.startBgm();
    this._emitHud(true);
  }

  toAttract() {
    this.mode = 'attract';
    sound.stopBgm();
    this._clearRows();
    this._resetState();
    this._ensureRows();
  }

  pause() {
    if (this.mode !== 'play') return;
    this.mode = 'paused';
    sound.suspend();
  }

  resume() {
    if (this.mode !== 'paused') return;
    this.mode = 'play';
    this.clock.getDelta();
    sound.resume();
  }

  get logicFace() {
    return mod(Math.round(-this.angle / STEP), SIDES);
  }

  move(dir) {
    if (this.mode !== 'play') return;
    this.face += dir;
    this.targetAngle = -this.face * STEP;
    this.lean = dir;
    sound.sfx('move');
  }

  // ------------------------------------------------------------------ input
  _bindInput() {
    const el = this.container;
    let start = null;
    let swiped = false;
    this._pd = (e) => {
      if (this.mode !== 'play') return;
      start = { x: e.clientX, y: e.clientY, t: performance.now() };
      swiped = false;
    };
    this._pm = (e) => {
      if (!start || this.mode !== 'play') return;
      const dx = e.clientX - start.x;
      if (Math.abs(dx) > (swiped ? 110 : 30)) {
        this.move(dx > 0 ? 1 : -1);
        start.x = e.clientX;
        swiped = true;
      }
    };
    this._pu = (e) => {
      if (!start) return;
      if (!swiped && this.mode === 'play') {
        const rect = el.getBoundingClientRect();
        this.move(e.clientX - rect.left < rect.width / 2 ? -1 : 1);
      }
      start = null;
    };
    this._pc = () => { start = null; };
    el.addEventListener('pointerdown', this._pd);
    el.addEventListener('pointermove', this._pm);
    el.addEventListener('pointerup', this._pu);
    el.addEventListener('pointercancel', this._pc);
    this._kd = (e) => {
      if (e.repeat) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.move(-1);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.move(1);
    };
    window.addEventListener('keydown', this._kd);
    this._vis = () => {
      if (document.hidden && this.mode === 'play') {
        this.pause();
        this.onEvent({ type: 'autopause' });
      }
    };
    document.addEventListener('visibilitychange', this._vis);
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const halfTan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect;
    this.camDist = clamp(2.85 / halfTan, 8.5, 15);
    this.camera.updateProjectionMatrix();
  }

  destroy() {
    cancelAnimationFrame(this._raf);
    sound.stopBgm();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._kd);
    document.removeEventListener('visibilitychange', this._vis);
    const el = this.container;
    el.removeEventListener('pointerdown', this._pd);
    el.removeEventListener('pointermove', this._pm);
    el.removeEventListener('pointerup', this._pu);
    el.removeEventListener('pointercancel', this._pc);
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.popLayer.remove();
  }

  // ------------------------------------------------------------------ rows
  _ensureRows() {
    const top = Math.floor(this.y) + 36;
    while (this.genUpTo < top) {
      this.genUpTo++;
      this._genRow(this.genUpTo);
    }
    const bottom = Math.floor(this.y) - 5;
    for (const [r, row] of this.rows) {
      if (r < bottom) {
        this.towerGroup.remove(row.group);
        this.rows.delete(r);
      }
    }
  }

  _genRow(r) {
    const spec = new Array(SIDES).fill(null);
    const d = clamp((r - 8) / 480, 0, 1);
    if (r < 0) return;
    if (r < 8) {
      if (r >= 3) spec[this.safeFace] = 'cookie';
    } else if (r === this.nextObs) {
      const maxBlock = r < 40 ? 2 : r < 160 ? 3 : 4;
      const n = 1 + Math.floor(Math.random() * maxBlock);
      const cand = [0, 1, 2, 3, 4, 5].filter((f) => f !== this.safeFace).sort(() => Math.random() - 0.5);
      for (let i = 0; i < n; i++) spec[cand[i]] = r > 28 && Math.random() < 0.22 ? 'web' : 'branch';
      if (Math.random() < 0.6) spec[this.safeFace] = 'cookie';
      // 次の障害物で安全な面（隣の面へ移動していく）
      const mv = Math.random();
      this.safeFace = mod(this.safeFace + (mv < 0.38 ? -1 : mv < 0.76 ? 1 : 0), SIDES);
      const sp = speedAt(r);
      const gapTime = lerp(1.25, 0.62, d);
      this.nextObs = r + Math.max(3, Math.ceil(sp * gapTime)) + Math.floor(Math.random() * 3);
    } else {
      if (Math.random() < 0.8) spec[this.safeFace] = 'cookie';
      for (let f = 0; f < SIDES; f++) if (!spec[f] && Math.random() < 0.05) spec[f] = 'cookie';
      if (Math.random() < 0.025) for (let f = 0; f < SIDES; f++) spec[f] = 'cookie';
      const free = () => {
        const opts = [0, 1, 2, 3, 4, 5].filter((f) => f !== this.safeFace);
        return opts[Math.floor(Math.random() * opts.length)];
      };
      if (r >= this.nextAnimal && r < this.nextObs - 1) {
        spec[free()] = 'animal';
        this.nextAnimal = r + 38 + Math.floor(Math.random() * 30);
      } else if (r > 30 && Math.random() < 0.013) {
        spec[free()] = 'leaf';
      } else if (r > 60 && Math.random() < 0.006) {
        spec[free()] = 'heart';
      }
    }

    const group = new THREE.Group();
    group.position.y = r + 0.5;
    const items = new Array(SIDES).fill(null);
    for (let f = 0; f < SIDES; f++) {
      if (!spec[f]) continue;
      const obj = this._makeItem(spec[f], r);
      const a = f * STEP;
      obj.position.x = Math.sin(a) * APO;
      obj.position.z = Math.cos(a) * APO;
      obj.rotation.y = a;
      group.add(obj);
      items[f] = { type: spec[f], obj, alive: true, animal: obj.userData.animal };
    }
    // 角に葉っぱの飾り
    const deco = [];
    if (Math.random() < 0.32) {
      const k = Math.floor(Math.random() * SIDES);
      const a = Math.PI / 6 + k * STEP;
      const m = new THREE.Mesh(this.geo.plane, this.mat.sprigs[k % 3]);
      const s = rand(1.0, 1.5);
      m.scale.set(s, s, s);
      const holder = new THREE.Group();
      holder.position.set(Math.sin(a) * (RAD + 0.05), 0, Math.cos(a) * (RAD + 0.05));
      holder.rotation.y = a;
      m.position.set(0, s * 0.35, s * 0.25);
      m.rotation.x = -0.6;
      const base = rand(-0.5, 0.5);
      m.rotation.z = base;
      m.userData = { base, phase: Math.random() * 6 };
      holder.add(m);
      group.add(holder);
      deco.push(m);
    }
    this.towerGroup.add(group);
    this.rows.set(r, { group, items, deco });
  }

  _makeItem(type, r) {
    const g = new THREE.Group();
    const inner = new THREE.Group();
    g.add(inner);
    g.userData.inner = inner;
    switch (type) {
      case 'cookie': {
        inner.position.z = ITEM_OFF;
        const a = new THREE.Mesh(this.geo.plate, this.mat.biscuit);
        a.position.z = 0.055;
        const b = new THREE.Mesh(this.geo.plate, this.mat.biscuit);
        b.position.z = -0.055;
        const c = new THREE.Mesh(this.geo.choco, this.mat.choco);
        const ring = new THREE.Mesh(this.geo.ring, this.mat.biscuitDark);
        ring.position.z = 0.096;
        const ring2 = ring.clone();
        ring2.position.z = -0.096;
        inner.add(a, b, c, ring, ring2);
        inner.rotation.z = Math.PI / 6;
        inner.userData.spin = true;
        break;
      }
      case 'branch': {
        // 面から斜め上・左右どちらかへ突き出す枝（正面からでも形が分かる）
        const side = Math.random() < 0.5 ? -1 : 1;
        const arm = new THREE.Group();
        arm.rotation.set(-0.35, side * 0.75, 0);
        const br = new THREE.Mesh(this.geo.branchGeo, this.mat.wood);
        br.position.set(0, 0, 0.58);
        const twig = new THREE.Mesh(this.geo.twigGeo, this.mat.wood);
        twig.position.set(0, 0.17, 0.72);
        twig.rotation.x = 0.5;
        const l1 = new THREE.Mesh(this.geo.plane, this.mat.sprigs[0]);
        l1.scale.setScalar(0.9);
        l1.position.set(0, 0.2, 1.2);
        l1.rotation.set(-0.5, 0, side * 0.4);
        const l2 = new THREE.Mesh(this.geo.plane, this.mat.sprigs[1]);
        l2.scale.setScalar(0.7);
        l2.position.set(0, 0.45, 0.8);
        l2.rotation.set(-0.2, 0, -side * 0.5);
        arm.add(br, twig, l1, l2);
        const knot = new THREE.Mesh(this.geo.knot, this.mat.woodDark);
        knot.scale.set(1.2, 1.2, 0.5);
        knot.position.z = 0.04;
        inner.add(arm, knot);
        break;
      }
      case 'web': {
        const w = new THREE.Mesh(this.geo.plane, this.mat.web);
        w.scale.setScalar(1.3);
        w.position.z = 0.06;
        const sp = new THREE.Mesh(this.geo.spider, this.mat.spider);
        sp.position.set(0, 0.05, 0.14);
        const e1 = new THREE.Mesh(this.geo.dot, this.mat.white);
        e1.position.set(-0.035, 0.08, 0.22);
        const e2 = e1.clone();
        e2.position.x = 0.035;
        const spider = new THREE.Group();
        spider.add(sp, e1, e2);
        inner.add(w, spider);
        inner.userData.spider = spider;
        break;
      }
      case 'leaf': {
        inner.position.z = ITEM_OFF + 0.05;
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glow, color: '#ffe066', transparent: true, depthWrite: false, opacity: 0.85 }));
        glow.scale.set(1.2, 1.2, 1);
        const l = new THREE.Mesh(this.geo.plane, this.mat.gold);
        l.scale.setScalar(0.62);
        inner.add(glow, l);
        inner.userData.spinLeaf = l;
        break;
      }
      case 'heart': {
        inner.position.z = ITEM_OFF + 0.05;
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glow, color: '#ff9fb0', transparent: true, depthWrite: false, opacity: 0.7 }));
        glow.scale.set(1.1, 1.1, 1);
        const h = new THREE.Mesh(this.geo.heartGeo, this.mat.heart);
        h.scale.setScalar(1.1);
        inner.add(glow, h);
        inner.userData.spinLeaf = h;
        break;
      }
      case 'animal': {
        const a = pickAnimal(r, this.collected);
        g.userData.animal = a.id;
        inner.position.z = ITEM_OFF + 0.15;
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glow, color: '#fff3a0', transparent: true, depthWrite: false, opacity: 0.9 }));
        glow.scale.set(1.7, 1.7, 1);
        if (!this.portraitMats.has(a.id)) {
          this.portraitMats.set(a.id, new THREE.SpriteMaterial({ map: ART.portraitTexture(a.id), transparent: true, alphaTest: 0.05 }));
        }
        const s = new THREE.Sprite(this.portraitMats.get(a.id));
        s.scale.set(1.05, 1.05, 1);
        inner.add(glow, s);
        inner.userData.bob = true;
        break;
      }
      default:
        break;
    }
    return g;
  }

  // ------------------------------------------------------------------ gameplay
  _checkRow(r) {
    const row = this.rows.get(r);
    if (!row) return;
    const f = this.logicFace;
    const it = row.items[f];
    if (it && it.alive) this._touch(it, r);
    if (this.magnet > 0) {
      for (const df of [-2, -1, 1, 2, 3]) {
        const o = row.items[mod(f + df, SIDES)];
        if (o && o.alive && o.type === 'cookie') this._collectCookie(o, true);
      }
    }
  }

  _worldPos(obj) {
    const v = new THREE.Vector3();
    (obj.userData.inner || obj).getWorldPosition(v);
    return v;
  }

  _detachToFx(it, kind = 'fly') {
    it.alive = false;
    const pos = this._worldPos(it.obj);
    const q = new THREE.Quaternion();
    it.obj.getWorldQuaternion(q);
    it.obj.parent.remove(it.obj);
    it.obj.position.copy(pos);
    it.obj.quaternion.copy(q);
    const inner = it.obj.userData.inner;
    if (inner) inner.position.set(0, 0, 0);
    this.scene.add(it.obj);
    this.fx.push({ obj: it.obj, t: 0, kind, from: pos.clone(), vel: new THREE.Vector3(rand(-2, 2), rand(3, 5), rand(1, 3)) });
  }

  _collectCookie(it, magnet = false) {
    const pos = this._worldPos(it.obj);
    this._detachToFx(it, 'fly');
    this.cookies++;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboTimer = 1.3;
    const mult = this.comboMult * (this.fever > 0 ? 2 : 1);
    const pts = Math.round(10 * mult);
    this.score += pts;
    if (this.fever <= 0) {
      this.feverGauge = Math.min(1, this.feverGauge + 1 / 26);
      if (this.feverGauge >= 1) this._startFever();
    }
    this._burst(pos, this.fever > 0 ? '#ffd23f' : '#ffe2a8', magnet ? 3 : 5, 1.8);
    if (!magnet || this.combo % 3 === 0) this._popup(`+${pts}`, pos, this.fever > 0 ? 'pop-gold' : 'pop-cookie');
    sound.sfx('cookie', this.combo);
  }

  get comboMult() {
    return Math.min(3, 1 + Math.floor(this.combo / 10) * 0.5);
  }

  _startFever() {
    this.fever = FEVER_TIME;
    this.feverCount++;
    sound.sfx('fever');
    sound.setFever(true);
    this.onEvent({ type: 'fever' });
  }

  _touch(it, r) {
    const pos = this._worldPos(it.obj);
    switch (it.type) {
      case 'cookie':
        this._collectCookie(it);
        break;
      case 'branch':
        if (this.fever > 0) {
          this._detachToFx(it, 'smash');
          this.score += 50;
          this._popup('バキッ! +50', pos, 'pop-gold');
          this._burst(pos, '#c8a27a', 10, 3);
          this.shake = 0.15;
          sound.sfx('smash');
        } else if (this.invuln <= 0) {
          this._hit(pos);
        }
        break;
      case 'web':
        if (this.fever > 0) {
          this._detachToFx(it, 'smash');
          this._popup('ビリッ!', pos, 'pop-gold');
          sound.sfx('smash');
        } else if (this.invuln <= 0) {
          it.alive = false;
          it.obj.visible = false;
          this.slow = 0.9;
          this.combo = 0;
          this.hurt = 0.35;
          this._burst(pos, '#c9d3e6', 8, 2);
          this._popup('ネバネバ…', pos, 'pop-bad');
          sound.sfx('web');
        }
        break;
      case 'leaf':
        this._detachToFx(it, 'fly');
        this.magnet = MAGNET_TIME;
        this._popup('ユーカリパワー!', pos, 'pop-green');
        this._burst(pos, '#ffe066', 14, 3);
        sound.sfx('power');
        break;
      case 'heart':
        this._detachToFx(it, 'fly');
        if (this.hearts < 3) {
          this.hearts++;
          this._popup('♥ +1', pos, 'pop-heart');
        } else {
          this.score += 100;
          this._popup('+100', pos, 'pop-heart');
        }
        this._burst(pos, '#ff8fa6', 10, 2.5);
        sound.sfx('heart');
        break;
      case 'animal': {
        this._detachToFx(it, 'rescue');
        this.score += 300;
        this.rescued.push(it.animal);
        this._burst(pos, '#fff3a0', 22, 3.5);
        this._popup('+300', pos, 'pop-gold');
        sound.sfx('rescue');
        this.onEvent({ type: 'rescue', id: it.animal });
        this.collected.add(it.animal);
        break;
      }
      default:
        break;
    }
    this._emitHud(true);
  }

  _hit(pos) {
    this.hearts--;
    this.hits++;
    if (this.cleanHeight === null) this.cleanHeight = Math.floor(this.y);
    this.invuln = 1.6;
    this.shake = 0.45;
    this.slow = 0.55;
    this.hurt = 0.7;
    this.combo = 0;
    this._burst(pos, '#ffffff', 10, 3);
    this._popup('いたっ!', pos, 'pop-bad');
    sound.sfx('hit');
    try { navigator.vibrate && navigator.vibrate(80); } catch (e) { /* noop */ }
    this.onEvent({ type: 'hit' });
    if (this.hearts <= 0) this._die();
  }

  _die() {
    this.mode = 'dying';
    this.deathT = 0;
    this.koalaFall = { vy: 4.5, y: this.y };
    sound.stopBgm();
    sound.setFever(false);
    sound.sfx('over');
    this._emitHud(true);
  }

  stats() {
    const height = Math.floor(this.y);
    return {
      score: this.score,
      height,
      cookies: this.cookies,
      maxCombo: this.maxCombo,
      rescued: this.rescued.slice(),
      hits: this.hits,
      feverCount: this.feverCount,
      cleanHeight: this.cleanHeight === null ? height : this.cleanHeight,
      time: this.elapsed,
    };
  }

  // ------------------------------------------------------------------ effects
  _burst(pos, color, n, spd) {
    let made = 0;
    for (const p of this.particles) {
      if (made >= n) break;
      if (p.visible) continue;
      p.visible = true;
      p.position.copy(pos);
      p.material.color.set(color);
      p.material.opacity = 1;
      const u = p.userData;
      u.life = 0;
      u.max = rand(0.35, 0.7);
      u.v.set(rand(-1, 1), rand(-0.4, 1.2), rand(-0.2, 1)).normalize().multiplyScalar(spd * rand(0.6, 1.2));
      const s = rand(0.18, 0.36);
      p.scale.set(s, s, 1);
      made++;
    }
  }

  _popup(text, worldPos, cls) {
    if (this.popLayer.childElementCount > 14) return;
    const v = worldPos.clone().project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const d = document.createElement('div');
    d.className = `pop ${cls}`;
    d.textContent = text;
    d.style.left = `${((v.x + 1) / 2) * w}px`;
    d.style.top = `${((1 - v.y) / 2) * h}px`;
    d.addEventListener('animationend', () => d.remove());
    this.popLayer.appendChild(d);
  }

  _emitHud(force = false) {
    if (!force && this.hudT > 0) return;
    this.hudT = 0.08;
    this.onHud({
      hearts: this.hearts,
      height: Math.floor(this.y),
      score: this.score,
      combo: this.combo,
      mult: this.comboMult,
      fever: this.fever > 0 ? this.fever / FEVER_TIME : this.feverGauge,
      feverOn: this.fever > 0,
      magnet: this.magnet / MAGNET_TIME,
      invuln: this.invuln > 0,
    });
  }

  // ------------------------------------------------------------------ loop
  _loop() {
    this._raf = requestAnimationFrame(this._loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.mode === 'paused') {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    this.time += dt;
    if (this.mode === 'play') this._updatePlay(dt);
    else if (this.mode === 'dying' || this.mode === 'over') this._updateDying(dt);
    else this._updateAttract(dt);
    this._updateVisuals(dt);
    this.renderer.render(this.scene, this.camera);
  }

  _updatePlay(dt) {
    this.elapsed += dt;
    this.hudT -= dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.slow = Math.max(0, this.slow - dt);
    this.hurt = Math.max(0, this.hurt - dt);
    this.magnet = Math.max(0, this.magnet - dt);
    if (this.fever > 0) {
      this.fever -= dt;
      if (this.fever <= 0) {
        this.fever = 0;
        this.feverGauge = 0;
        sound.setFever(false);
        this.invuln = Math.max(this.invuln, 0.8);
      }
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    let sp = speedAt(this.y);
    if (this.fever > 0) sp *= 1.45;
    if (this.slow > 0) sp *= 0.38;
    this.speed = lerp(this.speed, sp, 1 - Math.exp(-dt * 6));
    this.y += this.speed * dt;
    this.climbPhase += this.speed * dt * 4.2;

    this.angle += (this.targetAngle - this.angle) * (1 - Math.exp(-dt * 22));
    this._ensureRows();

    while (this.checked + 1 <= this.y - 0.1) {
      this.checked++;
      this._checkRow(this.checked);
      if (this.mode !== 'play') return;
    }

    // 高さボーナス
    const fr = Math.floor(this.y);
    if (fr > this.lastRow) {
      this.score += (fr - this.lastRow) * (this.fever > 0 ? 2 : 1);
      this.lastRow = fr;
    }
    if (fr >= this.nextMilestone) {
      this.onEvent({ type: 'milestone', m: this.nextMilestone });
      sound.sfx('milestone');
      this.nextMilestone += 100;
    }
    if (this.zoneIdx < ZONES.length && fr >= ZONES[this.zoneIdx][0]) {
      this.onEvent({ type: 'zone', name: ZONES[this.zoneIdx][1] });
      this.zoneIdx++;
    }
    if (this.fever > 0 && Math.random() < 0.5) {
      const p = this.koala.group.position.clone().add(new THREE.Vector3(rand(-0.4, 0.4), rand(-0.5, 0.2), 0.2));
      this._burst(p, '#ffd23f', 1, 1);
    }
    this._emitHud();
  }

  _updateDying(dt) {
    this.deathT += dt;
    const f = this.koalaFall;
    if (f) {
      f.vy -= 16 * dt;
      f.y += f.vy * dt;
    }
    if (this.mode === 'dying' && this.deathT > 1.5) {
      this.mode = 'over';
      this.onEvent({ type: 'gameover', stats: this.stats() });
    }
  }

  _updateAttract(dt) {
    this.targetAngle -= dt * 0.35;
    this.angle = this.targetAngle;
    this.climbPhase += dt * 3;
    this.y = 2.6;
    this.koala.group.position.y = this.y;
  }

  _updateVisuals(dt) {
    const t = this.time;
    this.towerGroup.rotation.y = this.angle;

    // タワーのテクスチャ位置合わせ（無限に続く幹）
    const base = Math.max(-4, Math.floor((this.y - 18) / TEX_ROWS) * TEX_ROWS);
    this.towerMesh.position.y = base + TOWER_H / 2;

    // コアラ
    const k = this.koala;
    let ky = this.y - 0.05;
    if (this.koalaFall) ky = this.koalaFall.y;
    k.group.position.y = ky;
    const ph = this.climbPhase;
    const dying = !!this.koalaFall;
    k.armL.rotation.set(-0.3, 0, 0.95 + Math.sin(ph) * 0.35);
    k.armR.rotation.set(-0.3, 0, -(0.95 + Math.sin(ph + Math.PI) * 0.35));
    k.legL.rotation.set(-0.2, 0, -0.38 + Math.sin(ph + Math.PI) * 0.28);
    k.legR.rotation.set(-0.2, 0, 0.38 + Math.sin(ph) * 0.28);
    k.root.position.y = Math.abs(Math.sin(ph)) * 0.05;
    k.earL.rotation.z = Math.sin(ph * 2) * 0.08;
    k.earR.rotation.z = -Math.sin(ph * 2) * 0.08;
    this.lean *= Math.exp(-dt * 8);
    const hurtWiggle = this.hurt > 0 ? Math.sin(t * 45) * 0.25 * this.hurt : 0;
    k.root.rotation.z = -this.lean * 0.18 + hurtWiggle;
    k.head.rotation.z = this.lean * 0.25 + Math.sin(t * 1.3) * 0.05;
    k.head.rotation.x = this.mode === 'attract' ? Math.sin(t * 0.8) * 0.08 : -0.08;
    if (dying) {
      k.group.rotation.z += dt * 8;
      k.group.rotation.x = Math.min(1.2, k.group.rotation.x + dt * 2);
      k.armL.rotation.z = 2.4 + Math.sin(t * 20) * 0.3;
      k.armR.rotation.z = -2.4 - Math.sin(t * 20) * 0.3;
    }
    this.blinkT -= dt;
    const blink = this.blinkT < 0.12 || dying;
    if (this.blinkT < 0) this.blinkT = rand(2, 4.5);
    for (const e of k.eyes) e.scale.y = blink ? 0.15 : 1;
    k.group.visible = !(this.invuln > 0 && this.fever <= 0 && this.mode === 'play' && Math.floor(t * 12) % 2 === 0);
    const feverOn = this.fever > 0;
    for (const m of k.furMats) {
      m.emissive.set(feverOn ? '#ffb000' : '#000000');
      m.emissiveIntensity = feverOn ? 0.35 + Math.sin(t * 12) * 0.15 : 0;
    }
    this.aura.material.opacity = lerp(this.aura.material.opacity, feverOn ? 0.75 + Math.sin(t * 10) * 0.15 : 0, 1 - Math.exp(-dt * 8));
    this.aura.scale.setScalar(2.2 + Math.sin(t * 6) * 0.15);
    this.magnetRing.material.opacity = lerp(this.magnetRing.material.opacity, this.magnet > 0 ? (this.magnet < 1.5 ? 0.5 + Math.sin(t * 20) * 0.4 : 0.85) : 0, 1 - Math.exp(-dt * 10));
    this.magnetRing.material.rotation += dt * 2;

    // カメラ
    const camY = dying ? this.y - 0.4 : this.y;
    this.shake = Math.max(0, this.shake - dt);
    const sx = this.shake > 0 ? rand(-1, 1) * this.shake * 0.5 : 0;
    const sy = this.shake > 0 ? rand(-1, 1) * this.shake * 0.5 : 0;
    const dist = this.mode === 'attract' ? this.camDist + 1.2 : this.camDist;
    this.camera.position.set(sx, camY - 0.9 + sy, APO + dist);
    this.camera.lookAt(0, camY + (this.mode === 'attract' ? 2.2 : 3.0), 0);
    this.camera.fov = lerp(this.camera.fov, feverOn ? 56 : 50, 1 - Math.exp(-dt * 4));
    this.camera.updateProjectionMatrix();

    // 空
    const h = this.camera.position.y;
    let i = 0;
    while (i < SKY.length - 2 && h > SKY[i + 1][0]) i++;
    const [h0, t0, b0] = SKY[i];
    const [h1, t1, b1] = SKY[i + 1];
    const s = clamp((h - h0) / (h1 - h0), 0, 1);
    this._c1 = this._c1 || new THREE.Color();
    this._c2 = this._c2 || new THREE.Color();
    this.skyMat.uniforms.top.value.copy(this._c1.set(t0)).lerp(this._c2.set(t1), s);
    this.skyMat.uniforms.bottom.value.copy(this._c1.set(b0)).lerp(this._c2.set(b1), s);
    this.scene.fog.color.copy(this.skyMat.uniforms.bottom.value);
    this.sky.position.copy(this.camera.position);
    this.stars.position.copy(this.camera.position);
    this.stars.rotation.y = t * 0.01;
    const night = clamp((h - 470) / 180, 0, 1);
    this.starMat.opacity = night;
    this.moonMat.opacity = night * 0.95;
    this.moon.position.set(this.camera.position.x - 40, this.camera.position.y + 55, -150);
    this.hemi.intensity = lerp(1.9, 1.25, night);
    this.hemi.color.set(night > 0.5 ? '#c9d4ff' : '#ffffff');
    this.sun.intensity = lerp(1.9, 1.1, night);
    this.sun.color.set(h > 300 && h < 560 ? '#ffd6b0' : '#fffaf0');

    // 雲
    for (const c of this.clouds) {
      c.position.x += dt * 0.25 * (c.position.x > 0 ? 1 : -1);
      if (c.position.y < this.camera.position.y - 22 || Math.abs(c.position.x) > 26) this._placeCloud(c, rand(18, 40));
      c.material.opacity = lerp(0.9, 0.22, night);
    }
    // 舞い散る葉
    for (const m of this.fallers) {
      const u = m.userData;
      m.position.y -= u.vy * dt;
      m.position.x += Math.sin(t * 1.5 + u.phase) * dt * 0.6 + u.vx * dt;
      m.rotation.z += u.spin * dt;
      m.rotation.x = Math.sin(t * 2 + u.phase) * 0.8;
      if (m.position.y < this.camera.position.y - 5 || m.position.y > this.camera.position.y + 22) {
        m.position.set(rand(-3.5, 3.5), this.camera.position.y + rand(10, 16), APO + rand(0.8, 4));
      }
    }

    // アイテムアニメ
    for (const [r, row] of this.rows) {
      for (const it of row.items) {
        if (!it || !it.alive) continue;
        const inner = it.obj.userData.inner;
        if (inner.userData.spin) inner.rotation.y = t * 2.6 + r;
        if (inner.userData.spinLeaf) {
          inner.userData.spinLeaf.rotation.y = t * 3 + r;
          inner.position.y = Math.sin(t * 3 + r) * 0.06;
        }
        if (inner.userData.bob) inner.position.y = Math.sin(t * 3.5 + r) * 0.09;
        if (inner.userData.spider) inner.userData.spider.position.y = Math.sin(t * 2 + r) * 0.12;
      }
      for (const d of row.deco) d.rotation.z = d.userData.base + Math.sin(t * 1.6 + d.userData.phase) * 0.09;
    }

    // 回収エフェクト
    const kp = this.koala.group.position;
    for (let n = this.fx.length - 1; n >= 0; n--) {
      const f = this.fx[n];
      f.t += dt;
      if (f.kind === 'fly') {
        const p = Math.min(1, f.t / 0.22);
        f.obj.position.lerpVectors(f.from, new THREE.Vector3(kp.x, kp.y + 0.35, kp.z + 0.2), p * p);
        f.obj.scale.setScalar(1 + Math.sin(p * Math.PI) * 0.5 - p * 0.9);
        if (p >= 1) { this.scene.remove(f.obj); this.fx.splice(n, 1); }
      } else if (f.kind === 'smash') {
        f.vel.y -= 14 * dt;
        f.obj.position.addScaledVector(f.vel, dt);
        f.obj.rotation.x += dt * 8;
        f.obj.rotation.z += dt * 5;
        if (f.t > 1.2) { this.scene.remove(f.obj); this.fx.splice(n, 1); }
      } else if (f.kind === 'rescue') {
        // ぴょんと跳ねて、くるっと回りながら小さくなって消える
        const p = Math.min(1, f.t / 0.8);
        f.obj.position.set(f.from.x, f.from.y + Math.sin(p * Math.PI) * 1.2 + p * 0.6, f.from.z + 0.2);
        f.obj.scale.setScalar(p < 0.3 ? 1 + p * 1.2 : 1.36 * (1 - (p - 0.3) / 0.7));
        if (p >= 1) { this.scene.remove(f.obj); this.fx.splice(n, 1); }
      }
    }
    // パーティクル
    for (const p of this.particles) {
      if (!p.visible) continue;
      const u = p.userData;
      u.life += dt;
      u.v.y -= 3 * dt;
      p.position.addScaledVector(u.v, dt);
      const q = u.life / u.max;
      p.material.opacity = 1 - q;
      if (q >= 1) p.visible = false;
    }
  }
}

export { ANIMAL_MAP };
