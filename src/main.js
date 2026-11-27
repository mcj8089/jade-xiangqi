// =============================================================
// src/main.js  ·  装配入口
//
// 装配顺序：SDK(域名锁/存档/埋点/广告) → 音频 → 美术背景 → 界面 → 游戏 → 输入 → 引擎
// 语言由 config/game.config.js 的 DEFAULT_LANG 控制（游戏内无切换按钮）。
// 调试/工具入口：?demo=<帧> 逐帧确定性推进（供 GIF 录制）；
//               ?shot=poster|og|logo 海报模式（供 tools/prep_images.py 截图）。
// =============================================================
import { WORLD, BOARD, TIMING, DEFAULT_LANG, BRAND, THEME } from '../config/game.config.js';
import { getLocale } from '../config/locales.js';
import { difficultyByKey, DEFAULT_DIFFICULTY } from '../config/levels.js';
import { Engine } from './core/engine.js';
import { Input } from './core/input.js';
import { AudioManager } from './core/audio.js';
import { PipySDK } from './sdk/sdk.js';
import { Game } from './game/game.js';
import { Background } from './art/background.js';
import { setPieceGlyphs } from './art/pieces.js';
import { UI } from './ui/ui.js';
import { indexOfPs, setNotationLang } from './game/rules.js';
import { SAMPLE_GAMES } from './game/records.js';

// ---------------- 基础环境 ----------------
const canvas = document.getElementById('game');
const Q = 2;                                  // 超采样倍率（画布 2x 世界分辨率）
canvas.width = Math.round(WORLD.W * Q);
canvas.height = Math.round(WORLD.H * Q);
const ctx = canvas.getContext('2d', { alpha: false });

const params = new URLSearchParams(window.location.search || '');
const shot = params.get('shot');         // 海报模式：poster | og
const demoFrame = params.get('demo');    // GIF 逐帧：帧序号
const locale = getLocale(DEFAULT_LANG);
const sdk = new PipySDK();
sdk.checkDomain();

// 显示层语言：棋子字形与记谱文本先于棋局构建注入，避免页面中英混排
setPieceGlyphs(locale.pieceGlyphs);
setNotationLang(locale.lang);

const audio = new AudioManager({ base: 'assets/audio/' });
const bg = new Background(WORLD.W, WORLD.H, 1.6);
const ui = new UI({ sdk, getLocale: () => locale });
const game = new Game({
  audio, ui, sdk,
  getLocale: () => locale,
  scale: Q,
  difficulty: DEFAULT_DIFFICULTY,
  presetKey: BOARD.defaultPreset,
});
// 棋盘河界题字随语言配置（config/locales.js → board.riverL/riverR）
game.board.setRiverText(locale.board && locale.board.riverL, locale.board && locale.board.riverR);
// 棋盘右下角朱砂印文随语言配置切换（config/locales.js → sealText）
game.board.setSealText(locale.sealText);
ui.setGuideArt(game.guideArt());
ui.setDifficulty(game.difficulty);
ui.setMuted(false);

// ---------------- 自适应（固定横屏，等比缩放，禁止竖屏拉抻） ----------------
// 普通模式：画布等比铺满窗口（横屏优先）；海报模式：画布让出文案区。
function resize() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let s;
  let cx = 0.5;
  let cy = 0.5;
  if (shot === 'og') {
    s = Math.min((vw * 0.52) / WORLD.W, (vh * 0.92) / WORLD.H);
    cx = 0.735;
  } else if (shot === 'poster') {
    // 竖版海报：让画布铺满页宽，消除大厅矩形的左右接缝
    s = Math.min(vw / WORLD.W, (vh * 0.62) / WORLD.H);
    cy = 0.42;
  } else {
    s = Math.min(vw / WORLD.W, vh / WORLD.H);
  }
  const w = WORLD.W * s;
  const h = WORLD.H * s;
  document.documentElement.style.setProperty('--k', s.toFixed(5) + 'px');
  document.documentElement.style.setProperty('--ku', Math.max(s, 0.62).toFixed(5) + 'px');
  canvas.style.width = Math.round(w) + 'px';
  canvas.style.height = Math.round(h) + 'px';
  canvas.style.left = Math.round(vw * cx) + 'px';
  canvas.style.top = Math.round(vh * cy) + 'px';
}
window.addEventListener('resize', resize);
resize();

// 竖屏提示（本作固定横屏，不做 9:16 竖向布局）
const rotateHint = document.createElement('div');
rotateHint.className = 'rotate-hint';
rotateHint.textContent = locale.hud && locale.hud.rotate ? locale.hud.rotate : '↻ Please rotate your device to landscape';
document.body.appendChild(rotateHint);

function toWorld(sx, sy) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (sx / (rect.width || 1)) * WORLD.W,
    y: (sy / (rect.height || 1)) * WORLD.H,
  };
}

// ---------------- 界面接线 ----------------
function recordsData() {
  // records.js 里每局是一整串 4 字符一手的着法串，按手切成数组后才能记谱/复盘
  return SAMPLE_GAMES.map((raw, i) => {
    const pace = typeof raw === 'string' ? raw.match(/.{4}/g) : raw;
    return {
      label: locale.record ? locale.record.sample.replace('{n}', String(i + 1)) : 'Game ' + (i + 1),
      pace,
      plies: pace.length,
      moves: game.notationList(pace),
    };
  });
}

function startMatch() {
  audio.unlock();
  game.start();
  ui.showHUD();
  audio.startBGM();
  // 广告位预埋：若已配置开屏广告则可展示（当前占位配置默认关闭）
  if (sdk.canShow('banner')) sdk.showAd('banner');
}

function doRestart() {
  // 高影响操作先确认（对局进行中 / 已结束才提示，菜单态直接开新局）
  if (game.mode === 'play' || game.mode === 'over') {
    ui.confirm('modal.restartTitle', 'modal.restartBody', () => {
      game.restart();
      ui.showHUD();
    });
    return;
  }
  game.restart();
  ui.showHUD();
}

function doZoom() {
  const key = game.zoom();
  ui.toast('toast.zoom', { s: ui.t('zoomPreset.' + key) });
}

function doSound() {
  const muted = audio.toggleMute();
  ui.setMuted(muted);
  ui.toast(muted ? 'toast.soundOff' : 'toast.soundOn');
  if (!muted) audio.ui();
}

ui.onPlay = startMatch;
ui.onRestart = doRestart;
ui.onUndo = () => { if (!game.undo()) ui.toast('toast.wait'); };
ui.onZoom = doZoom;
ui.onGuide = () => ui.openGuide();
ui.onSound = doSound;
ui.onClickSound = () => audio.ui();
ui.onDifficulty = (key) => {
  game.setDifficulty(key);
  ui.setDifficulty(key);
  ui.refreshMenu();
};
ui.onRecords = () => ui.showRecords(recordsData());
ui.onJumpTo = (pace, idx) => game.jumpTo(pace, idx);
ui.onExitBrowse = () => game.exitBrowse();
ui.onGuideDone = () => { if (game.mode === 'play') ui.toast('toast.guideDone'); };
ui.getSnapshot = () => game.snapshot(2);

// ---------------- 输入 ----------------
const input = new Input(canvas, toWorld);
input.on('down', (p) => {
  audio.unlock();
  if (ui.visible.splash) {
    if (splashDone) ui.showMenu();
    return;
  }
  if (ui.visible.share || ui.visible.records || ui.visible.guide) return;
  if (ui.visible.menu) return;
  game.handleClick(p.x, p.y);
});
input.on('key', ({ key }) => {
  audio.unlock();
  switch (key) {
    case 'undo': ui.onUndo(); break;
    case 'restart': doRestart(); break;
    case 'zoom': doZoom(); break;
    case 'guide': ui.openGuide(); break;
    case 'share': ui.openShare(); break;
    case 'mute': doSound(); break;
    case 'escape': {
      if (ui.visible.share) ui.closeShare();
      else if (ui.visible.records) ui.closeRecords();
      else if (ui.visible.guide) ui.closeGuide();
      break;
    }
    default: break;
  }
});

// ---------------- 开屏 → 菜单 ----------------
let splashDone = false;
const splashStart = performance.now();

function splashTick() {
  const el = performance.now() - splashStart;
  const progress = Math.min(1, el / TIMING.splashMin);
  ui.setSplash(progress, progress > 0.62 ? 'ai' : 'boot');
  if (progress < 1) {
    requestAnimationFrame(splashTick);
  } else {
    splashDone = true;
    ui.showMenu();
    audio.preload();
  }
}
ui.setSplash(0, 'boot');
// 海报 / 逐帧录制模式下不启动开屏（避免 1.5s 后 showMenu 覆盖对局画面）
if (!shot && demoFrame == null) requestAnimationFrame(splashTick);

// ---------------- 渲染 / 主循环 ----------------
let time = 0;

function renderWorld() {
  ctx.setTransform(Q, 0, 0, Q, 0, 0);
  ctx.fillStyle = THEME.bgDeep;
  ctx.fillRect(0, 0, WORLD.W, WORLD.H);
  bg.draw(ctx, time);
  game.render(ctx);
}

const engine = new Engine({
  fps: WORLD.FPS,
  update: (dt) => {
    time += dt;
    bg.update(dt);
    game.update(dt);
  },
  render: renderWorld,
});

// ---------------- 海报模式（工具截图用） ----------------
if (shot) {
  ui.posterMode(shot);
  if (game.mode === 'menu') game._sync();
  renderWorld();
  engine.stop();
  window.__POSTER_READY__ = true;
}

// ---------------- 演示帧模式（GIF 逐帧确定性推进） ----------------
// git/GIF 录制：?demo=<i> 会确定性地推进到第 i 帧后停住，保证逐帧连贯。
if (demoFrame != null && !shot) {
  const DEMO_SCRIPT = [
    { f: 8, from: [1, 7], to: [4, 7] },    // 炮二平五
    { f: 30, from: [1, 9], to: [2, 7] },   // 马二进三
    { f: 52, from: [7, 9], to: [6, 7] },   // 马八进七
    { f: 74, from: [4, 7], to: [4, 3] },   // 炮五进四（吃卒）
    { f: 96, from: [0, 9], to: [0, 8] },   // 车一进一
    { f: 118, from: [2, 7], to: [3, 5] },  // 马三进四
    { f: 140, from: [6, 7], to: [5, 5] },  // 马七进六
  ];
  const playMove = (from, to) => {
    game.handleClick(game.pointOf(from[0], from[1]).x, game.pointOf(from[0], from[1]).y);
    if (!game.selected) return;
    const ps = game.selected.ps;
    let tgt = ps.find((p) => p[0] === to[0] && p[1] === to[1]);
    if (!tgt) tgt = ps[Math.floor(ps.length / 2)] || ps[0];
    if (!tgt) return;
    game.handleClick(game.pointOf(tgt[0], tgt[1]).x, game.pointOf(tgt[0], tgt[1]).y);
  };
  game.start();
  ui.visible.splash = false;
  ui.showHUD();
  const target = Math.max(0, parseInt(demoFrame, 10) || 0);
  for (let f = 0; f <= target; f++) {
    for (const step of DEMO_SCRIPT) {
      if (step.f === f) playMove(step.from, step.to);
    }
    time += 1 / WORLD.FPS;
    bg.update(1 / WORLD.FPS);
    game.update(1 / WORLD.FPS);
  }
  renderWorld();
  engine.stop();
  window.__DEMO_READY__ = true;
}

// ---------------- 启动 ----------------
if (!shot && demoFrame == null) engine.start();

// 字体就绪后重建美术图集（保证棋子汉字/印章用楷体正确渲染）与引导位图
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    game.atlas.build();
    game.board.build();
    ui.setGuideArt(game.guideArt());
    renderWorld();
  }).catch(() => {});
}

// 调试 / 工具挂钩
window.__GAME__ = game;
window.__UI__ = ui;
window.__SDK__ = sdk;
window.__AUDIO__ = audio;
window.__BRAND__ = BRAND;
window.__DIFF__ = difficultyByKey;
window.__GAME_CANVAS__ = canvas;