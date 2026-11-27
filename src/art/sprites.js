// =============================================================
// src/art/sprites.js  ·  原创美术绘制（程序化 Canvas）
// 风格：梦幻星空魔法派对。全部以贝塞尔曲线 + 多段渐变 + 高光 + 投影绘制，
// 不使用任何几何拼凑的极简画风；每个元素均为有质感、有光影的完整造型。
// =============================================================
import { THEME } from '../../config/game.config.js';

// ---------- 背景：星空 + 光斑 + 聚光 + 魔法圆台 ----------
export class Background {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.78,
        r: Math.random() * 1.6 + 0.4,
        a: Math.random() * 0.6 + 0.2,
        tw: Math.random() * Math.PI * 2,
        sp: Math.random() * 1.5 + 0.4,
      });
    }
    this.bokeh = [];
    for (let i = 0; i < 7; i++) {
      this.bokeh.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.7,
        r: Math.random() * 40 + 30,
        c: [THEME.gemA, THEME.accent, THEME.trim, '#b98cff'][i % 4],
        a: Math.random() * 0.06 + 0.03,
        dx: (Math.random() - 0.5) * 6,
        dy: (Math.random() - 0.5) * 4,
      });
    }
  }
  draw(ctx, time) {
    const { w, h } = this;
    // 夜空渐变
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, THEME.bgTop);
    g.addColorStop(0.55, THEME.bgMid);
    g.addColorStop(1, THEME.bgBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 光斑（柔光圆，缓慢漂移）
    for (const b of this.bokeh) {
      const x = (b.x + Math.sin(time * 0.2 + b.x) * 12 + b.dx * time) % (w + 120) - 60;
      const y = b.y + Math.cos(time * 0.15 + b.y) * 10;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, b.r);
      rg.addColorStop(0, this._rgba(b.c, b.a));
      rg.addColorStop(1, this._rgba(b.c, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 星点（闪烁）
    for (const s of this.stars) {
      const a = s.a * (0.6 + 0.4 * Math.sin(time * s.sp + s.tw));
      ctx.fillStyle = this._rgba('#ffffff', a);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 顶部柔光晕（月亮感）
    const moon = ctx.createRadialGradient(w * 0.78, h * 0.18, 0, w * 0.78, h * 0.18, 70);
    moon.addColorStop(0, this._rgba('#fff7e6', 0.5));
    moon.addColorStop(1, this._rgba('#fff7e6', 0));
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, w, h);

    // 桌面聚光
    const spx = w / 2, spy = h * 0.72;
    const spot = ctx.createRadialGradient(spx, spy, 10, spx, spy, w * 0.62);
    spot.addColorStop(0, this._rgba('#ffe9c2', 0.22));
    spot.addColorStop(1, this._rgba('#ffe9c2', 0));
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);

    // 魔法圆台（杯子站立的台面）
    this._drawTable(ctx);
  }
  _drawTable(ctx) {
    const { w, h } = this;
    const cx = w / 2, cy = h * 0.83, rx = w * 0.46, ry = h * 0.1;
    // 台座阴影
    const sg = ctx.createRadialGradient(cx, cy + 6, 4, cx, cy + 6, rx);
    sg.addColorStop(0, 'rgba(0,0,0,0.45)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, rx, ry * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
    // 台面渐变
    const tg = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    tg.addColorStop(0, '#5b3fa0');
    tg.addColorStop(0.5, '#3c2870');
    tg.addColorStop(1, '#241646');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // 台面金边高光
    ctx.strokeStyle = this._rgba(THEME.trim, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    // 台面符文光圈
    ctx.strokeStyle = this._rgba(THEME.accent, 0.25);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 0.7, ry * 0.7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  _rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
}

// ---------- 魔法杯（罩杯造型，局部坐标：宽 82，顶 y=0，底 y=86） ----------
// 在所有位置使用同一造型，保证「只考位置、不考颜色」的公平玩法（与原作一致）。
export function drawCup(ctx, cx, topY, opts = {}) {
  const alpha = opts.alpha != null ? opts.alpha : 1;
  const scale = opts.scale != null ? opts.scale : 1;
  const lift = opts.lift || 0; // 抬起量（0..50），用于高光位移
  ctx.save();
  ctx.translate(cx, topY);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // 杯身路径（钟罩造型）
  const path = new Path2D();
  path.moveTo(-16, 84);
  path.bezierCurveTo(-30, 80, -41, 64, -41, 46);
  path.bezierCurveTo(-41, 20, -22, 2, 0, 0);
  path.bezierCurveTo(22, 2, 41, 20, 41, 46);
  path.bezierCurveTo(41, 64, 30, 80, 16, 84);
  path.closePath();

  // 主体渐变（顶亮 → 中暖 → 底暗）
  const bg = ctx.createLinearGradient(0, 0, 0, 86);
  bg.addColorStop(0, THEME.cupHi);
  bg.addColorStop(0.4, THEME.cupBase);
  bg.addColorStop(1, THEME.cupShade);
  ctx.fillStyle = bg;
  ctx.fill(path);

  // 内侧柔阴影（左/右暗边，营造体积）
  const sg = ctx.createLinearGradient(-41, 0, 41, 0);
  sg.addColorStop(0, 'rgba(70,30,10,0.35)');
  sg.addColorStop(0.35, 'rgba(70,30,10,0)');
  sg.addColorStop(0.65, 'rgba(70,30,10,0)');
  sg.addColorStop(1, 'rgba(70,30,10,0.35)');
  ctx.fillStyle = sg;
  ctx.fill(path);

  // 金边（顶部环带）
  ctx.strokeStyle = THEME.cupRim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.bezierCurveTo(-41, 20, -22, 2, 0, 0);
  ctx.bezierCurveTo(22, 2, 41, 20, 41, 46);
  ctx.stroke();

  // 装饰金带（中部椭圆环）
  ctx.strokeStyle = THEME.trim;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 30, 30, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, 28, 30, 8, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // 正面宝石徽记
  drawGem(ctx, 0, 52, 0, 14, 0.95);

  // 高光（左侧柔光带，随抬起微移）
  const hl = ctx.createLinearGradient(-38, 0, -10, 0);
  hl.addColorStop(0, 'rgba(255,255,255,0.55)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.save();
  ctx.translate(-lift * 0.2, 0);
  ctx.fill(path);
  ctx.restore();

  // 杯底基座
  const fg = ctx.createLinearGradient(0, 78, 0, 92);
  fg.addColorStop(0, THEME.cupShade);
  fg.addColorStop(1, '#5a2f12');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.ellipse(0, 86, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = THEME.cupRim;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

// ---------- 落地柔影 ----------
export function drawShadow(ctx, cx, groundY, alpha = 1, scale = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(cx, groundY, 2, cx, groundY, 42 * scale);
  g.addColorStop(0, 'rgba(0,0,0,0.5)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, groundY, 42 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------- 宝石（钻石/星芒造型） ----------
export function drawGem(ctx, cx, cy, time = 0, size = 18, alpha = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;

  // 外层光晕
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 2.4);
  glow.addColorStop(0, 'rgba(255,242,176,0.9)');
  glow.addColorStop(0.4, 'rgba(255,211,110,0.4)');
  glow.addColorStop(1, 'rgba(255,211,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 2.4, 0, Math.PI * 2);
  ctx.fill();

  const s = size;
  // 钻石主体（多面）
  const top = -s, bottom = s * 0.9, wl = -s * 0.8, wr = s * 0.8, midy = -s * 0.1;
  const body = new Path2D();
  body.moveTo(0, top);
  body.lineTo(wr, midy);
  body.lineTo(wr * 0.5, bottom);
  body.lineTo(-wr * 0.5, bottom);
  body.lineTo(wl, midy);
  body.closePath();

  const gg = ctx.createLinearGradient(0, top, 0, bottom);
  gg.addColorStop(0, THEME.gemB);
  gg.addColorStop(0.5, THEME.gemA);
  gg.addColorStop(1, '#b23a66');
  ctx.fillStyle = gg;
  ctx.fill(body);

  // 刻面（以渐变色块表现，非硬线条）
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, top); ctx.lineTo(wr, midy); ctx.lineTo(0, midy); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.moveTo(wl, midy); ctx.lineTo(0, midy); ctx.lineTo(-wr * 0.5, bottom); ctx.closePath();
  ctx.fill();

  // 顶部高光（裁剪在宝石轮廓内，避免溢出）
  ctx.save();
  ctx.clip(body);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.18, top + s * 0.28, s * 0.22, s * 0.34, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 闪烁星芒
  const tw = 0.6 + 0.4 * Math.sin(time * 4 + cx);
  ctx.strokeStyle = `rgba(255,255,255,${tw})`;
  ctx.lineWidth = 1.5;
  const sl = s * 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -sl); ctx.lineTo(0, sl);
  ctx.moveTo(-sl, 0); ctx.lineTo(sl, 0);
  ctx.stroke();
  ctx.restore();
}

// ---------- 粒子系统（星屑 / 礼花 / 揭杯烟雾） ----------
export class Particles {
  constructor() {
    this.list = [];
  }
  sparkle(x, y, n = 12, color = THEME.glow) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * 40 + 10;
      this.list.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
        life: Math.random() * 0.6 + 0.4, age: 0, kind: 'spark', color,
        r: Math.random() * 2 + 1,
      });
    }
  }
  confetti(x, y, n = 40) {
    const cols = [THEME.gemA, THEME.trim, THEME.accent, '#b98cff', '#7bffb0'];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const sp = Math.random() * 120 + 60;
      this.list.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: Math.random() * 1.2 + 0.8, age: 0, kind: 'confetti',
        color: cols[i % cols.length], r: Math.random() * 3 + 2, rot: Math.random() * 6,
      });
    }
  }
  poof(x, y) {
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * 30 + 10;
      this.list.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 10,
        life: Math.random() * 0.5 + 0.3, age: 0, kind: 'poof',
        color: 'rgba(255,240,210,', r: Math.random() * 6 + 4,
      });
    }
  }
  update(dt) {
    for (const p of this.list) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind !== 'poof') p.vy += 80 * dt;
      if (p.kind === 'confetti') p.rot += dt * 6;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }
  draw(ctx) {
    for (const p of this.list) {
      const k = 1 - p.age / p.life;
      ctx.save();
      ctx.globalAlpha = k;
      if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
      } else {
        ctx.fillStyle = p.color + k + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * k, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  clear() {
    this.list.length = 0;
  }
}
