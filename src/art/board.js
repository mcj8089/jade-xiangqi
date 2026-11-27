// =============================================================
// src/art/board.js  ·  棋盘美术（桃花心木包铜桌轨 + 翡翠台呢 + 金色嵌线）
// 全部为程序化原创绘制：木纹、皮革软包、黄铜铆钉、四角花章、
// 台呢编织与绒毛、金色嵌线网格、中央压纹带、九宫斜线、筹码星位。
// 静态层预渲染到离屏画布，按棋盘尺寸缓存，避免逐帧重算。
// =============================================================
import { BOARD, boardMetrics, THEME } from '../../config/game.config.js';
import { jxRng, jxCanvas, jxRoundRect, jxWoodGrain, jxFelt, jxInlay, jxRgba, jxMetalDisc, jxSuitPath } from './util.js';

export class BoardArt {
  // key: 'grand' | 'compact'；scale: 离屏超采样倍数
  constructor(key, scale) {
    this.scale = scale || 2;
    this.metrics = boardMetrics(key || BOARD.defaultPreset);
    this.canvas = null;
    // 中央压纹带题字随语言配置（默认中文；英文下使用拉丁转写，避免页面中英混排）
    this.riverL = '楚河';
    this.riverR = '漢界';
    // 桌轨下沿铜牌铭刻（随语言配置；默认中文竖排「玉弈」）
    this.sealText = '玉弈';
    this.build();
  }

  // 压纹带题字：由 main.js 依据 config/locales.js 的 board.riverL/riverR 注入
  setRiverText(left, right) {
    const l = left || '楚河';
    const r = right || '漢界';
    if (this.riverL === l && this.riverR === r) return false;
    this.riverL = l;
    this.riverR = r;
    this.build();
    return true;
  }

  // 铜牌铭文：由 main.js 依据 config/locales.js 的 sealText 注入
  setSealText(text) {
    const t = text || '玉弈';
    if (this.sealText === t) return false;
    this.sealText = t;
    this.build();
    return true;
  }

  setKey(key) {
    if (this.metrics.key === key) return false;
    this.metrics = boardMetrics(key);
    this.build();
    return true;
  }

  build() {
    const m = this.metrics;
    const s = this.scale;
    const o = m.outer;
    const cv = jxCanvas(Math.ceil(o.w * s) + 4, Math.ceil(o.h * s) + 4);
    const ctx = cv.getContext('2d');
    ctx.save();
    ctx.scale(s, s);
    ctx.translate(-o.x + 1 / s, -o.y + 1 / s);
    this._paintRail(ctx, m);
    this._paintFelt(ctx, m);
    this._paintGrid(ctx, m);
    this._paintRiver(ctx, m);
    this._paintStars(ctx, m);
    this._paintBorder(ctx, m);
    this._paintPlate(ctx, m);
    ctx.restore();
    this.canvas = cv;
  }

  // ---- 桌轨：桃花心木 + 皮革软包 + 黄铜双线 ----
  _paintRail(ctx, m) {
    const o = m.outer;
    const r = m.margin * 0.5;
    ctx.save();
    jxRoundRect(ctx, o.x, o.y, o.w, o.h, r);
    ctx.clip();

    // 木质底色（斜向渐变，深红褐）
    const g = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h);
    g.addColorStop(0, THEME.railLight);
    g.addColorStop(0.26, THEME.railMid);
    g.addColorStop(0.6, THEME.railDark);
    g.addColorStop(1, THEME.railMid);
    ctx.fillStyle = g;
    ctx.fillRect(o.x, o.y, o.w, o.h);

    // 木纹 + 结节
    jxWoodGrain(ctx, o.x, o.y, o.w, o.h, 0x5a17, {
      lines: 58, amp: 6, knots: 4,
      dark: THEME.grain, light: jxRgba(THEME.railHi, 0.14), knot: THEME.knot,
    });

    // 上缘受光、下缘压暗（倒角体积感）
    let eg = ctx.createLinearGradient(o.x, o.y, o.x, o.y + o.h * 0.2);
    eg.addColorStop(0, jxRgba(THEME.railHi, 0.4));
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eg;
    ctx.fillRect(o.x, o.y, o.w, o.h * 0.2);
    eg = ctx.createLinearGradient(o.x, o.y + o.h, o.x, o.y + o.h * 0.72);
    eg.addColorStop(0, 'rgba(0,0,0,0.58)');
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eg;
    ctx.fillRect(o.x, o.y + o.h * 0.72, o.w, o.h * 0.28);

    // 内圈皮革软包（贴近台呢的一圈暗色垫条 + 走线）
    const pad = m.margin * 0.30;
    ctx.strokeStyle = 'rgba(10,4,2,0.55)';
    ctx.lineWidth = pad;
    ctx.strokeRect(o.x + pad / 2, o.y + pad / 2, o.w - pad, o.h - pad);
    ctx.strokeStyle = jxRgba(THEME.railHi, 0.16);
    ctx.lineWidth = 0.9;
    ctx.setLineDash([3.4, 3.0]);
    ctx.strokeRect(o.x + pad * 0.24, o.y + pad * 0.24, o.w - pad * 0.48, o.h - pad * 0.48);
    ctx.setLineDash([]);

    // 黄铜双线圈边
    ctx.strokeStyle = jxRgba(THEME.goldDeep, 0.9);
    ctx.lineWidth = Math.max(1.1, m.cell * 0.022);
    ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
    const brass = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y + o.h);
    brass.addColorStop(0, THEME.goldHi);
    brass.addColorStop(0.45, THEME.gold);
    brass.addColorStop(1, THEME.goldDeep);
    ctx.strokeStyle = brass;
    ctx.lineWidth = Math.max(0.7, m.cell * 0.012);
    ctx.strokeRect(o.x + m.margin * 0.13, o.y + m.margin * 0.13, o.w - m.margin * 0.26, o.h - m.margin * 0.26);

    // 四角花章（金环 + 花色）
    const cs = m.margin * 0.42;
    const inset = m.margin * 0.5;
    this._corner(ctx, o.x + inset, o.y + inset, cs, 'spade', 0);
    this._corner(ctx, o.x + o.w - inset, o.y + inset, cs, 'heart', 1);
    this._corner(ctx, o.x + inset, o.y + o.h - inset, cs, 'club', 2);
    this._corner(ctx, o.x + o.w - inset, o.y + o.h - inset, cs, 'diamond', 3);

    // 轨面黄铜铆钉
    const rnd = jxRng(0x3351);
    const rivetR = Math.max(1.1, m.margin * 0.052);
    const n = Math.max(3, Math.round(o.w / (m.cell * 1.5)));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = o.x + o.w * t;
      const y0 = o.y + m.margin * 0.13;
      const y1 = o.y + o.h - m.margin * 0.13;
      this._rivet(ctx, x, y0 + (o.h * 0.008) * rnd(), rivetR);
      this._rivet(ctx, x, y1, rivetR);
    }
    const nv = Math.max(3, Math.round(o.h / (m.cell * 1.5)));
    for (let i = 1; i < nv; i++) {
      const t = i / nv;
      const y = o.y + o.h * t;
      this._rivet(ctx, o.x + m.margin * 0.13, y, rivetR);
      this._rivet(ctx, o.x + o.w - m.margin * 0.13, y, rivetR);
    }

    ctx.restore();
  }

  _rivet(ctx, x, y, r) {
    jxMetalDisc(ctx, x, y, r, THEME.goldHi, THEME.gold, THEME.goldDeep);
    ctx.strokeStyle = 'rgba(20,10,2,0.5)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 角章：金环内嵌深色珐琅 + 花色浮浮雕
  _corner(ctx, x, y, s, kind, idx) {
    ctx.save();
    // 底盘阴影
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.arc(x + s * 0.06, y + s * 0.1, s, 0, Math.PI * 2);
    ctx.fill();
    // 珐琅底
    const eg = ctx.createRadialGradient(x - s * 0.3, y - s * 0.34, s * 0.06, x, y, s);
    eg.addColorStop(0, '#20281f');
    eg.addColorStop(0.6, '#0c130f');
    eg.addColorStop(1, '#04070a');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.94, 0, Math.PI * 2);
    ctx.fill();
    // 金环
    const ring = ctx.createLinearGradient(x - s, y - s, x + s, y + s);
    ring.addColorStop(0, THEME.goldHi);
    ring.addColorStop(0.5, THEME.gold);
    ring.addColorStop(1, THEME.goldDeep);
    ctx.strokeStyle = ring;
    ctx.lineWidth = Math.max(1, s * 0.13);
    ctx.beginPath();
    ctx.arc(x, y, s * 0.94, 0, Math.PI * 2);
    ctx.stroke();
    // 花色（红心/方片走珐琅红，黑桃/梅花走暖金）
    const warm = kind === 'heart' || kind === 'diamond';
    const sg = ctx.createLinearGradient(x, y - s, x, y + s);
    sg.addColorStop(0, warm ? THEME.rougeHi : THEME.goldHi);
    sg.addColorStop(1, warm ? THEME.rouge : THEME.gold);
    jxSuitPath(ctx, kind, x, y - s * 0.06, s * 0.56);
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 0.6;
    ctx.stroke();
    // 高光
    ctx.fillStyle = jxRgba(THEME.goldHi, 0.16 + idx * 0.01);
    ctx.beginPath();
    ctx.arc(x - s * 0.34, y - s * 0.4, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 桌轨下沿铜牌：金胎 + 绛红珐琅 + 铭刻字（压在台轨上，替代原朱砂印）
  _paintPlate(ctx, m) {
    const o = m.outer;
    const pw = m.cell * 1.5;
    const ph = m.margin * 0.62;
    const x = o.x + o.w / 2 - pw / 2;
    const y = o.y + o.h - ph * 0.92;
    ctx.save();
    ctx.translate(x, y);
    // 投影
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    jxRoundRect(ctx, 1.4, 2.2, pw, ph, ph * 0.3);
    ctx.fill();
    // 金胎
    const bg = ctx.createLinearGradient(0, 0, 0, ph);
    bg.addColorStop(0, THEME.goldHi);
    bg.addColorStop(0.32, THEME.gold);
    bg.addColorStop(0.72, THEME.goldDeep);
    bg.addColorStop(1, THEME.gold);
    jxRoundRect(ctx, 0, 0, pw, ph, ph * 0.28);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(28,16,4,0.55)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    // 珐琅内膛
    const iw = pw * 0.86;
    const ih = ph * 0.68;
    const ix = (pw - iw) / 2;
    const iy = (ph - ih) / 2;
    jxRoundRect(ctx, ix, iy, iw, ih, ih * 0.24);
    const eg = ctx.createLinearGradient(ix, iy, ix, iy + ih);
    eg.addColorStop(0, THEME.rougeHi);
    eg.addColorStop(0.55, THEME.rouge);
    eg.addColorStop(1, THEME.rougeDeep);
    ctx.fillStyle = eg;
    ctx.fill();
    ctx.strokeStyle = jxRgba(THEME.goldDeep, 0.85);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    // 铭刻字
    const text = this.sealText || '玉弈';
    const cjk = /[一-鿿]/.test(text);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fs = ih * (text.length > 2 ? 0.62 : 0.74);
    ctx.font = '700 ' + fs.toFixed(1) + 'px ' + (cjk ? THEME.fontFace : THEME.fontDisplay);
    if (!cjk && 'letterSpacing' in ctx) ctx.letterSpacing = (iw * 0.06).toFixed(1) + 'px';
    ctx.fillStyle = 'rgba(48,10,16,0.6)';
    ctx.fillText(text, pw / 2, ph / 2 + fs * 0.06);
    ctx.fillStyle = THEME.goldHi;
    ctx.fillText(text, pw / 2, ph / 2);
    if (!cjk && 'letterSpacing' in ctx) ctx.letterSpacing = '0px';
    // 两侧小花色
    for (const [sx, kind] of [[ix - ph * 0.16, 'diamond'], [ix + iw + ph * 0.16, 'spade']]) {
      jxSuitPath(ctx, kind, sx, ph / 2, ph * 0.16);
      ctx.fillStyle = jxRgba(THEME.gold, 0.75);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- 翡翠台呢盘面 ----
  _paintFelt(ctx, m) {
    const pad = m.cell * 0.62;
    const x = m.x0 - pad;
    const y = m.y0 - pad;
    const w = m.gridW + pad * 2;
    const h = m.gridH + pad * 2;
    this._paper = { x, y, w, h, pad };
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.62)';
    ctx.shadowBlur = m.cell * 0.3;
    ctx.shadowOffsetY = m.cell * 0.07;
    ctx.fillStyle = THEME.feltBase;
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    jxFelt(ctx, x, y, w, h, 0x9e37, THEME);
    // 顶灯在呢面上的高光带
    const gl = ctx.createRadialGradient(x + w * 0.5, y + h * 0.4, 4, x + w * 0.5, y + h * 0.4, w * 0.85);
    gl.addColorStop(0, jxRgba(THEME.accent, 0.1));
    gl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    // 呢面外缘压边（金色细圈，模拟赌桌压印边线）
    ctx.strokeStyle = jxRgba(THEME.gold, 0.34);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2);
  }

  // ---- 金色嵌线网格 ----
  _paintGrid(ctx, m) {
    const lw = Math.max(1.1, m.cell * 0.028);
    const opt = { lw, deep: THEME.lineDeep, gold: THEME.lineGold, hi: THEME.lineHi };

    const line = (x1, y1, x2, y2) => jxInlay(ctx, x1, y1, x2, y2, opt);

    // 横线：10 条贯通
    for (let r = 0; r < m.rows; r++) {
      const y = m.gy(r);
      line(m.gx(0), y, m.gx(m.cols - 1), y);
    }
    // 纵线：边线贯通，中间 7 条在河界断开
    for (let c = 0; c < m.cols; c++) {
      const x = m.gx(c);
      if (c === 0 || c === m.cols - 1) {
        line(x, m.gy(0), x, m.gy(m.rows - 1));
      } else {
        line(x, m.gy(0), x, m.gy(4));
        line(x, m.gy(5), x, m.gy(m.rows - 1));
      }
    }
    // 九宫斜线
    for (const pal of [m.palace.black, m.palace.red]) {
      const top = pal[0];
      const bot = pal[1];
      const c0 = 3;
      const c1 = 5;
      line(m.gx(c0), m.gy(top), m.gx(c1), m.gy(bot));
      line(m.gx(c1), m.gy(top), m.gx(c0), m.gy(bot));
    }
  }

  // ---- 中央压纹带（原楚河汉界） ----
  _paintRiver(ctx, m) {
    const top = m.river.top;
    const bot = m.river.bottom;
    const x0 = m.gx(0);
    const x1 = m.gx(m.cols - 1);

    // 压纹底：比台呢更深的绒带
    const g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, 'rgba(2,22,15,0.18)');
    g.addColorStop(0.5, THEME.band);
    g.addColorStop(1, 'rgba(2,22,15,0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(x0, top, x1 - x0, bot - top);

    // 绒光带（顶灯扫过压纹带的高光）
    const hi = ctx.createLinearGradient(x0, top, x1, bot);
    hi.addColorStop(0, 'rgba(0,0,0,0)');
    hi.addColorStop(0.5, THEME.bandHi);
    hi.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hi;
    ctx.fillRect(x0, top, x1 - x0, bot - top);

    // 金链：带内一排水滴方片
    const n = 9;
    for (let i = 0; i < n; i++) {
      const px = x0 + ((x1 - x0) * (i + 0.5)) / n;
      jxSuitPath(ctx, 'diamond', px, m.river.mid, (bot - top) * 0.16);
      ctx.fillStyle = jxRgba(THEME.gold, 0.16);
      ctx.fill();
    }

    // 题字：河界名号（中文 楚河/漢界；英文 拉丁转写）压印金字
    const midY = m.river.mid + m.cell * 0.02;
    const size = Math.round(m.cell * (this.riverL.length > 2 ? 0.42 : 0.6));
    const cjk = /[一-鿿]/.test(this.riverL);
    ctx.font = '700 ' + size + 'px ' + (cjk ? THEME.fontFace : THEME.fontDisplay);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const drawText = (txt, cx) => {
      ctx.save();
      ctx.translate(cx, midY);
      ctx.letterSpacing = Math.round(m.cell * 0.14) + 'px';
      // 凹槽
      ctx.fillStyle = 'rgba(2,18,12,0.75)';
      ctx.fillText(txt, 1.4, 1.8);
      const tg = ctx.createLinearGradient(0, -size * 0.6, 0, size * 0.6);
      tg.addColorStop(0, THEME.goldHi);
      tg.addColorStop(0.55, THEME.bandText);
      tg.addColorStop(1, THEME.goldDeep);
      ctx.fillStyle = tg;
      ctx.fillText(txt, 0, 0);
      ctx.restore();
    };
    drawText(this.riverL, m.gx(1.55));
    drawText(this.riverR, m.gx(m.cols - 2.55));
    ctx.letterSpacing = '0px';

    // 上下边压线
    jxInlay(ctx, x0, top, x1, top, { lw: m.cell * 0.02, hi: jxRgba(THEME.goldHi, 0.35) });
    jxInlay(ctx, x0, bot, x1, bot, { lw: m.cell * 0.02, hi: jxRgba(THEME.goldHi, 0.35) });
  }

  // ---- 星位（炮位 / 兵位）：金角括 + 微型筹码花 ----
  _paintStars(ctx, m) {
    const pts = [
      [1, 2], [7, 2], [1, 7], [7, 7],
      [0, 3], [2, 3], [4, 3], [6, 3], [8, 3],
      [0, 6], [2, 6], [4, 6], [6, 6], [8, 6],
    ];
    const lw = Math.max(1, m.cell * 0.024);
    const gap = m.cell * 0.085;
    const arm = m.cell * 0.16;
    for (const [c, r] of pts) {
      const cx = m.gx(c);
      const cy = m.gy(r);
      const left = c > 0;
      const right = c < m.cols - 1;
      ctx.save();
      ctx.shadowColor = jxRgba(THEME.gold, 0.5);
      ctx.shadowBlur = m.cell * 0.06;
      ctx.strokeStyle = jxRgba(THEME.goldHi, 0.72);
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        if (sx < 0 && !left) continue;
        if (sx > 0 && !right) continue;
        ctx.beginPath();
        ctx.moveTo(cx + sx * gap, cy + sy * (gap + arm));
        ctx.lineTo(cx + sx * gap, cy + sy * gap);
        ctx.lineTo(cx + sx * (gap + arm), cy + sy * gap);
        ctx.stroke();
      }
      ctx.restore();
      // 中心花点
      ctx.fillStyle = jxRgba(THEME.gold, 0.34);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(0.8, m.cell * 0.026), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- 台面外框（金色双线压印边） ----
  _paintBorder(ctx, m) {
    const p = this._paper;
    const inset = p.pad * 0.30;
    jxInlay(ctx, p.x + inset, p.y + inset, p.x + p.w - inset, p.y + inset, {
      lw: Math.max(1.3, m.cell * 0.04), deep: 'rgba(3,20,14,0.8)',
    });
    jxInlay(ctx, p.x + inset, p.y + p.h - inset, p.x + p.w - inset, p.y + p.h - inset, {
      lw: Math.max(1.3, m.cell * 0.04), deep: 'rgba(3,20,14,0.8)',
    });
    jxInlay(ctx, p.x + inset, p.y + inset, p.x + inset, p.y + p.h - inset, {
      lw: Math.max(1.3, m.cell * 0.04), deep: 'rgba(3,20,14,0.8)',
    });
    jxInlay(ctx, p.x + p.w - inset, p.y + inset, p.x + p.w - inset, p.y + p.h - inset, {
      lw: Math.max(1.3, m.cell * 0.04), deep: 'rgba(3,20,14,0.8)',
    });
    const d = m.cell * 0.1;
    ctx.strokeStyle = jxRgba(THEME.gold, 0.4);
    ctx.lineWidth = Math.max(0.8, m.cell * 0.018);
    ctx.strokeRect(p.x + inset + d, p.y + inset + d, p.w - inset * 2 - d * 2, p.h - inset * 2 - d * 2);
  }

  // 世界坐标 → 绘制
  draw(ctx) {
    const o = this.metrics.outer;
    ctx.drawImage(this.canvas, o.x - 2, o.y - 2, o.w + 4, o.h + 4);
  }
}
