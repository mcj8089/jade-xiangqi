// =============================================================
// game.config.js  ·  游戏核心配置（可调参数集中区）
// 说明：棋盘几何、着点换算、AI 深度、应招时序严格对标原作
//       《一叶孤舟 · 中国象棋》，以保证「操作手感 / 判定逻辑 /
//       游戏循环」与原作 1:1；美术（棋盘 / 棋子 / 背景 / UI /
//       特效）全部为全新原创造型，不继承原作图像。
// =============================================================

// —— 逻辑世界尺寸（固定横屏，禁止 9:16 竖屏）——
export const WORLD = {
  W: 900,
  H: 680,
  FPS: 30,          // 固定步长帧率（与原作事件驱动节奏一致，手感不变的稳定化实现）
};

// —— 棋盘几何（九纵十横）——
// presets 对应原作「放大棋局」开关的两套画布尺寸（stype1 / stype2）：
//   grand   = 放大棋局（大格）
//   compact = 紧凑棋局（小格）
// 棋盘始终锚定左侧，右侧留给控制台面板。
export const BOARD = {
  COLS: 9,
  ROWS: 10,
  presets: {
    grand:   { cell: 58, x0: 96, y0: 79 },
    compact: { cell: 46, x0: 96, y0: 133 },
  },
  defaultPreset: 'grand',
  frameRatio: 0.79,   // 木质外框厚度 / 格宽
  pieceRatio: 0.435,  // 棋子半径 / 格宽
};

// —— 规则常量（原作白名单：禁止改动）——
export const RULES = {
  aiDelayMs: 500,       // 原作：玩家落子后 500ms 触发 AI 应招
  depthTyro: 3,         // 原作「新手水平」= 搜索深度 3
  depthSuper: 4,        // 原作「中级水平」= 搜索深度 4
  depthFallback: 2,     // 原作：根节点无最佳着法时回退深度 2
  depthMaster: 5,       // 原作「大师水平」按钮为 disabled（保留占位，不可选）
  alphaBound: 99999,    // 原作 alpha-beta 边界 -99999 / 99999
  winValue: 8888,       // 原作吃将分值
  fontStack: '"KaiTi","STKaiti","DengXian","Microsoft YaHei","Noto Serif CJK SC",serif',
};

// —— 表现层时序（仅动画/演出，不参与判定）——
export const TIMING = {
  splashMin: 1500,      // 开屏最短展示
  menuFade: 420,
  pieceMove: 0.22,      // 落子动画时长（秒）
  pieceArc: 0.16,       // 落子抬升比例
  captureFlash: 0.5,
  guideStep: 5200,      // 引导自动推进间隔
};

// —— 全新原创美术主题：VIP 贵宾厅（翡翠台呢 + 黄铜桃花心木轨道 + 筹码棋子）——
// 仅决定渲染配色与质感，不参与任何玩法数值。
export const THEME = {
  name: 'casino-royale',

  // 字体（纯表现层）：拉丁走 elegant serif 招牌，中文回落到楷体保证棋子可读
  fontDisplay: '"Copperplate Gothic Light","Copperplate","Palatino Linotype","Book Antiqua",Georgia,serif',
  fontFace: '"KaiTi","STKaiti","Palatino Linotype","SimSun",Georgia,serif',

  // 大厅（桃花心木护墙 + 金色菱形格墙纸 + 吊灯散景）
  bgDeep: '#08090b',
  bgMid: '#10201a',
  bgWarm: '#3d1d12',
  bgCool: '#0a2620',
  haze: 'rgba(240,205,120,0.055)',
  mote: 'rgba(255,226,150,0.95)',
  wall: 'rgba(72,28,18,0.55)',
  wallHi: 'rgba(150,72,40,0.22)',
  lattice: 'rgba(214,170,86,0.16)',
  suit: 'rgba(226,192,110,0.075)',
  neon: '#ff2f4d',
  neonHi: '#ffd75e',
  spot: 'rgba(255,236,196,0.34)',

  // 金属 / 珐琅
  gold: '#dcb35f',
  goldHi: '#fbeec2',
  goldDeep: '#7c5a1e',
  goldSoft: 'rgba(220,179,95,0.55)',
  rouge: '#a8132a',
  rougeHi: '#e34a5f',
  rougeDeep: '#54091a',

  // 桌轨（桃花心木 + 黄铜）
  railDark: '#2a140d',
  railMid: '#5b3118',
  railLight: '#a06a38',
  railHi: '#dca35e',
  grain: 'rgba(24,10,6,0.34)',
  knot: 'rgba(16,7,4,0.30)',

  // 台呢（赌桌羊毛呢）
  feltHi: '#1f7b52',
  feltBase: '#0f5138',
  feltMid: '#0a3f2b',
  feltDeep: '#052a1c',
  feltEdge: '#031b12',
  weave: 'rgba(255,255,255,0.035)',
  weaveDark: 'rgba(0,0,0,0.10)',
  nap: 'rgba(120,200,160,0.06)',

  // 台面压印线（金色蚀刻 + 凹槽）
  lineGold: 'rgba(233,201,131,0.88)',
  lineDeep: 'rgba(4,26,18,0.72)',
  lineHi: 'rgba(255,244,206,0.55)',
  lineSoft: 'rgba(233,201,131,0.52)',
  band: 'rgba(3,32,22,0.55)',
  bandHi: 'rgba(255,240,200,0.10)',
  bandText: '#f0d69a',

  // 筹码棋子：红方 = 红筹码象牙边点 + 米白芯朱字；黑方 = 墨黑筹码金边点 + 金字
  chipRedHi: '#e5405c',
  chipRed: '#c8102e',
  chipRedDeep: '#6d0518',
  chipRedSpot: '#f7efdd',
  faceRedHi: '#fdf6e8',
  faceRed: '#f0e2c4',
  faceRedDeep: '#bfa273',
  glyphRed: '#a8132a',
  chipBlackHi: '#4b525c',
  chipBlack: '#1b1e23',
  chipBlackDeep: '#05070a',
  chipBlackSpot: '#e6c86e',
  faceBlackHi: '#2c323a',
  faceBlack: '#141820',
  faceBlackDeep: '#04060a',
  glyphBlack: '#eac974',
  coinHi: '#fff3cf',
  coin: '#e6c162',
  coinDeep: '#8a6520',

  // 面板 / 文本
  panel: 'rgba(8,26,19,0.88)',
  panelHi: 'rgba(22,52,40,0.72)',
  panelBorder: 'rgba(220,179,95,0.55)',
  text: '#f3e6c4',
  textDim: 'rgba(243,230,196,0.62)',
  accent: '#4cc98f',
};

// —— 棋子字形（显示用，全部使用传统棋子字；与判定无关）——
export const PIECE_GLYPHS = {
  c: '俥', m: '傌', x: '相', s: '仕', j: '帥', p: '炮', z: '兵', // 红方（玩家，下方）
  C: '車', M: '馬', X: '象', S: '士', J: '將', P: '砲', Z: '卒', // 黑方（AI，上方）
};

// —— 棋子字形（英文版显示）——
// 采用通行的中式象棋英文记谱法字母，与中文版一一对应，仅影响显示：
//   K General / A Advisor / B Elephant / N Horse / R Chariot / C Cannon / P Soldier
// 双方使用同一套字母，靠筹码材质（红筹码朱字 / 黑筹码金字）区分阵营。
export const PIECE_GLYPHS_EN = {
  c: 'R', m: 'N', x: 'B', s: 'A', j: 'K', p: 'C', z: 'P', // 红方（玩家，下方）
  C: 'R', M: 'N', X: 'B', S: 'A', J: 'K', P: 'C', Z: 'P', // 黑方（AI，上方）
};

// —— 双语（默认英文；同一页面只渲染单一语言）——
export const DEFAULT_LANG = 'en';

// —— 品牌 / 分享 ——
export const BRAND = {
  domain: 'pipygames.com',
  site: 'https://pipygames.com',
  gameKey: 'jade-xiangqi',
  gameName: { en: 'Jade Xiangqi', zh: '玉弈象棋' },
  tagline: { en: 'Traditional Chinese Chess', zh: '经典中国象棋' },
  logo: './assets/images/logo.png',
  cover: './assets/images/og-cover.png',
  poster: './assets/images/poster.png',
};

// =============================================================
// 由棋盘几何推导的像素换算（纯函数，所有模块共用同一套换算）
// 原作的着点换算为 Math.round((pageX - startX - 20) / spaceX)，
// 此处等价为「四舍五入到最近交叉点」，手感完全一致。
// =============================================================
export function boardMetrics(key) {
  const preset = BOARD.presets[key] || BOARD.presets[BOARD.defaultPreset];
  const cell = preset.cell;
  const x0 = preset.x0;
  const y0 = preset.y0;
  const cols = BOARD.COLS;
  const rows = BOARD.ROWS;
  const gridW = (cols - 1) * cell;
  const gridH = (rows - 1) * cell;
  const margin = cell * BOARD.frameRatio;
  const r = cell * BOARD.pieceRatio;
  return {
    key: key in BOARD.presets ? key : BOARD.defaultPreset,
    cell,
    x0,
    y0,
    cols,
    rows,
    gridW,
    gridH,
    margin,
    r,
    outer: { x: x0 - margin, y: y0 - margin, w: gridW + margin * 2, h: gridH + margin * 2 },
    gx: (c) => x0 + c * cell,
    gy: (rr) => y0 + rr * cell,
    point: (c, rr) => ({ x: x0 + c * cell, y: y0 + rr * cell }),
    // 全屏坐标 → 最近交叉点（越界交由调用方判断，与原作一致）
    gridAt: (px, py) => ({ c: Math.round((px - x0) / cell), r: Math.round((py - y0) / cell) }),
    river: { top: y0 + 4 * cell, bottom: y0 + 5 * cell, mid: y0 + 4.5 * cell },
    palace: { cols: [3, 5], red: [7, 9], black: [0, 2] },
  };
}