// =============================================================
// src/art/pieces.js  ·  棋子美术（赌场筹码）与标记层
// 全部为原创程序化绘制：边缘色块、滚花齿边、内嵌面值圈、筹码厚度月牙、
// 珐琅反光与压印字形；红方 = 红筹码象牙边点 + 米白芯朱字，
// 黑方 = 墨黑筹码金边点 + 金芯金字。
// 棋子预渲染为独立位图（按尺寸缓存）后整块贴图，保证 30fps 稳定。
// =============================================================
import { BOARD, boardMetrics, THEME, PIECE_GLYPHS } from '../../config/game.config.js';
import { jxCanvas, jxRng, jxRgba, jxSuitPath } from './util.js';

// 当前语言下的显示字形表（由 main.js 在创建棋局前注入，保证单页单一语言）
let GLYPHS = PIECE_GLYPHS;
let ALL = Object.keys(PIECE_GLYPHS);

export function setPieceGlyphs(map) {
  if (map && typeof map === 'object') {
    GLYPHS = map;
    ALL = Object.keys(map);
  }
}

export function pieceGlyphOf(key) {
  return GLYPHS[key] || key;
}

function isRed(pater) {
  return pater === pater.toLowerCase();
}

function chipColors(pater) {
  const red = isRed(pater);
  return red
    ? {
      base: THEME.chipRed, hi: THEME.chipRedHi, deep: THEME.chipRedDeep,
      spot: THEME.chipRedSpot, spotDeep: 'rgba(120,92,54,0.5)',
      face: THEME.faceRedHi, faceMid: THEME.faceRed, faceDeep: THEME.faceRedDeep,
      glyph: THEME.glyphRed, glyphDeep: 'rgba(96,10,24,0.55)', glyphHi: 'rgba(255,255,255,0.72)',
      ring: THEME.gold, ringDeep: THEME.goldDeep,
      sheen: 'rgba(255,236,224,0.5)',
    }
    : {
      base: THEME.chipBlack, hi: THEME.chipBlackHi, deep: THEME.chipBlackDeep,
      spot: THEME.chipBlackSpot, spotDeep: 'rgba(74,52,12,0.55)',
      face: THEME.faceBlackHi, faceMid: THEME.faceBlack, faceDeep: THEME.faceBlackDeep,
      glyph: THEME.glyphBlack, glyphDeep: 'rgba(8,10,14,0.8)', glyphHi: 'rgba(255,244,210,0.5)',
      ring: THEME.gold, ringDeep: THEME.goldDeep,
      sheen: 'rgba(226,240,255,0.42)',
    };
}

// -------------------------------------------------------------
// 单枚筹码位图
// -------------------------------------------------------------
function paintChip(cv, key, r) {
  const ctx = cv.getContext('2d');
  const pad = r * 0.46;
  const cx = pad + r;
  const cy = pad + r;
  const cols = chipColors(key[0]);
  ctx.clearRect(0, 0, cv.width, cv.height);

  // 接触阴影（筹码压在呢面上）
  const sh = ctx.createRadialGradient(cx + r * 0.05, cy + r * 0.3, r * 0.1, cx + r * 0.05, cy + r * 0.3, r * 1.3);
  sh.addColorStop(0, 'rgba(0,0,0,0.5)');
  sh.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.05, cy + r * 0.3, r * 1.22, r * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // 筹码厚度：底部一圈侧壁（下缘露出深色调）
  const wall = ctx.createLinearGradient(0, cy, 0, cy + r * 1.1);
  wall.addColorStop(0, cols.deep);
  wall.addColorStop(0.55, cols.base);
  wall.addColorStop(1, '#000000');
  ctx.fillStyle = wall;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.1, r, r, 0, 0, Math.PI * 2);
  ctx.fill();

  // 主面：斜向受光的主体
  const body = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.42, r * 0.05, cx, cy, r * 1.06);
  body.addColorStop(0, cols.hi);
  body.addColorStop(0.42, cols.base);
  body.addColorStop(0.9, cols.base);
  body.addColorStop(1, cols.deep);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.985, 0, Math.PI * 2);
  ctx.fill();

  // 边缘色块（经典赌筹码的 10 段镶嵌）+ 滚花齿边
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.985, 0, Math.PI * 2);
  ctx.clip();
  const spots = 10;
  const rnd = jxRng(key.charCodeAt(0) * 131 + key.charCodeAt(1) * 17 + 5);
  for (let i = 0; i < spots; i++) {
    const a = (i / spots) * Math.PI * 2 - Math.PI / 2;
    const span = (Math.PI * 2 / spots) * 0.42;
    const g2 = ctx.createLinearGradient(
      cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7,
      cx + Math.cos(a) * r, cy + Math.sin(a) * r
    );
    g2.addColorStop(0, cols.spot);
    g2.addColorStop(0.72, cols.spot);
    g2.addColorStop(1, cols.spotDeep);
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r * 0.995, a - span, a + span);
    ctx.closePath();
    ctx.fill();
  }
  // 滚花：色块之间的细齿
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = Math.max(0.5, r * 0.02);
  for (let i = 0; i < spots * 4; i++) {
    const a = (i / (spots * 4)) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86);
    ctx.lineTo(cx + Math.cos(a) * r * 0.99, cy + Math.sin(a) * r * 0.99);
    ctx.stroke();
  }
  // 呢面磨损细点
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    const rr = r * (0.3 + rnd() * 0.68);
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.5 + rnd() * 1.0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 外缘压边：暗线 + 上缘受光
  ctx.strokeStyle = cols.deep;
  ctx.lineWidth = Math.max(0.9, r * 0.05);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = jxRgba(cols.hi, 0.75);
  ctx.lineWidth = Math.max(0.6, r * 0.03);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.925, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  // 内圈金环（面值圈的凸起）
  const ringG = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  ringG.addColorStop(0, THEME.goldHi);
  ringG.addColorStop(0.5, cols.ring);
  ringG.addColorStop(1, cols.ringDeep);
  ctx.strokeStyle = ringG;
  ctx.lineWidth = Math.max(1, r * 0.07);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = Math.max(0.6, r * 0.03);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.665, 0, Math.PI * 2);
  ctx.stroke();

  // 芯面（印字的面值区）
  const face = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.26, r * 0.04, cx, cy, r * 0.68);
  face.addColorStop(0, cols.face);
  face.addColorStop(0.62, cols.faceMid);
  face.addColorStop(1, cols.faceDeep);
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.63, 0, Math.PI * 2);
  ctx.fill();

  // 芯面四角小花色（贴边刻度）
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i / 4) * Math.PI * 2;
    jxSuitPath(ctx, ['spade', 'heart', 'club', 'diamond'][i], cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5, r * 0.07);
    ctx.fillStyle = jxRgba(cols.ring, 0.5);
    ctx.fill();
  }

  // 压印字形（真实字库，带凹刻暗影与受光边）
  const glyph = pieceGlyphOf(key[0]);
  const latin = !/[一-鿿]/.test(glyph);
  const fs = r * (latin ? 1.22 : 1.1);
  ctx.font = '700 ' + fs.toFixed(1) + 'px ' + (latin ? THEME.fontDisplay : THEME.fontFace);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const gy = cy + r * 0.02;
  ctx.fillStyle = cols.glyphHi;
  ctx.fillText(glyph, cx - r * 0.03, gy - r * 0.04);
  ctx.fillStyle = cols.glyphDeep;
  ctx.fillText(glyph, cx + r * 0.035, gy + r * 0.05);
  const gg = ctx.createLinearGradient(cx, cy - r * 0.5, cx, cy + r * 0.5);
  gg.addColorStop(0, cols.glyph);
  gg.addColorStop(0.6, cols.glyph);
  gg.addColorStop(1, jxRgba(cols.glyph, 0.8));
  ctx.fillStyle = gg;
  ctx.fillText(glyph, cx, gy);

  // 珐琅反光：左上方弧形高光 + 柔光斑
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.95, 0, Math.PI * 2);
  ctx.clip();
  const arc = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.2, cy + r * 0.4);
  arc.addColorStop(0, jxRgba(cols.sheen, 0.5));
  arc.addColorStop(0.34, 'rgba(255,255,255,0.02)');
  arc.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = arc;
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.3, cy - r * 0.34, r * 0.86, r * 0.62, -0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const sp = ctx.createRadialGradient(cx - r * 0.44, cy - r * 0.5, 0, cx - r * 0.44, cy - r * 0.5, r * 0.3);
  sp.addColorStop(0, 'rgba(255,255,255,0.72)');
  sp.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sp;
  ctx.beginPath();
  ctx.arc(cx - r * 0.44, cy - r * 0.5, r * 0.3, 0, Math.PI * 2);
  ctx.fill();

  // 顶部细亮弧（塑料釉面）
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = Math.max(0.8, r * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.88, Math.PI * 1.12, Math.PI * 1.42);
  ctx.stroke();

  return { ox: cx, oy: cy };
}

// -------------------------------------------------------------
// 筹码位图图集（按尺寸缓存）
// -------------------------------------------------------------
export class PieceAtlas {
  constructor(key, scale) {
    this.scale = scale || 2;
    this.metrics = boardMetrics(key || BOARD.defaultPreset);
    this.map = {};
    this.build();
  }
  setKey(key) {
    if (this.metrics.key === key) return false;
    this.metrics = boardMetrics(key);
    this.build();
    return true;
  }
  build() {
    const r = this.metrics.r;
    const s = this.scale;
    const map = {};
    const pad = r * 0.46;
    const size = Math.ceil((r + pad) * 2 * s);
    const keys = ALL.length ? ALL : Object.keys(GLYPHS);
    for (const key of keys) {
      const cv = jxCanvas(size, size);
      const ctx = cv.getContext('2d');
      ctx.scale(s, s);
      const meta = paintChip(cv, key, r);
      map[key] = { canvas: cv, ox: meta.ox, oy: meta.oy, size: size / s };
    }
    this.map = map;
  }
  draw(ctx, key, x, y, alpha, scale) {
    const e = this.map[key];
    if (!e) return;
    const s = scale == null ? 1 : scale;
    ctx.save();
    if (alpha != null && alpha < 1) ctx.globalAlpha = alpha;
    if (s === 1) {
      ctx.drawImage(e.canvas, x - e.ox, y - e.oy, e.size, e.size);
    } else {
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.drawImage(e.canvas, -e.ox, -e.oy, e.size, e.size);
    }
    ctx.restore();
  }
  // 导出 dataURL（供 DOM 引导动画使用真实筹码图）
  dataUrl(key) {
    const e = this.map[key];
    return e ? e.canvas.toDataURL('image/png') : '';
  }
}

// -------------------------------------------------------------
// 标记层：可走点 / 选中 / 上一步
// -------------------------------------------------------------
export function drawMoveDot(ctx, x, y, r, capture, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
  if (capture) {
    // 可吃子：霓虹红双环 + 内圈呼吸
    ctx.save();
    ctx.shadowColor = jxRgba(THEME.rougeHi, 0.9);
    ctx.shadowBlur = r * 0.6;
    const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, THEME.rougeHi);
    g.addColorStop(0.55, THEME.rouge);
    g.addColorStop(1, THEME.gold);
    ctx.strokeStyle = g;
    ctx.lineWidth = r * 0.1;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = r * 0.045;
    ctx.strokeStyle = jxRgba(THEME.rougeHi, 0.55);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = jxRgba(THEME.rougeHi, 0.14 + 0.14 * pulse);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 可走点：迷你金边筹码光点
    const rr = r * 0.3;
    ctx.save();
    ctx.shadowColor = jxRgba(THEME.goldHi, 0.8);
    ctx.shadowBlur = r * 0.5;
    const g = ctx.createRadialGradient(x - rr * 0.35, y - rr * 0.4, 0, x, y, rr);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, THEME.goldHi);
    g.addColorStop(0.82, THEME.gold);
    g.addColorStop(1, THEME.goldDeep);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = jxRgba(THEME.accent, 0.5 + 0.3 * pulse);
    ctx.lineWidth = Math.max(0.8, r * 0.05);
    ctx.beginPath();
    ctx.arc(x, y, rr * 1.45, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawSelect(ctx, x, y, r, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
  ctx.save();
  ctx.shadowColor = jxRgba(THEME.goldHi, 0.75);
  ctx.shadowBlur = r * (0.4 + 0.22 * pulse);
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, THEME.goldHi);
  g.addColorStop(0.5, THEME.gold);
  g.addColorStop(1, THEME.goldDeep);
  ctx.strokeStyle = g;
  ctx.lineWidth = r * 0.11;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.04, 0, Math.PI * 2);
  ctx.stroke();
  // 霓虹内圈
  ctx.strokeStyle = jxRgba(THEME.neon, 0.35 + 0.3 * pulse);
  ctx.lineWidth = r * 0.05;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.93, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 四角牌张角框（像扑克牌角标）
  const d = r * 1.26;
  const arm = r * 0.4;
  ctx.strokeStyle = jxRgba(THEME.goldHi, 0.9);
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = 'round';
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(x + sx * d, y + sy * (d - arm));
    ctx.lineTo(x + sx * d, y + sy * d);
    ctx.lineTo(x + sx * (d - arm), y + sy * d);
    ctx.stroke();
  }
}

export function drawLastMark(ctx, x, y, r) {
  const d = r * 0.82;
  const arm = r * 0.42;
  ctx.save();
  ctx.strokeStyle = jxRgba(THEME.gold, 0.62);
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = 'round';
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(x + sx * (d + arm), y + sy * d);
    ctx.lineTo(x + sx * d, y + sy * d);
    ctx.lineTo(x + sx * d, y + sy * (d + arm));
    ctx.stroke();
  }
  ctx.restore();
}

// 着点提示环（引导动画用）
export function drawHintRing(ctx, x, y, r, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
  ctx.save();
  ctx.shadowColor = jxRgba(THEME.goldHi, 0.6);
  ctx.shadowBlur = r * 0.4;
  ctx.strokeStyle = jxRgba(THEME.goldHi, 0.35 + 0.45 * pulse);
  ctx.lineWidth = r * 0.09;
  ctx.beginPath();
  ctx.arc(x, y, r * (1.1 + 0.16 * pulse), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
