// =============================================================
// src/art/util.js  ·  美术基础工具（确定性噪声 / 离屏画布 / 颜色 / 路径）
// 全部为原创实现，仅服务于本工程的美术绘制，不参与任何玩法判定。
// 命名统一加 jx 前缀，保证单文件打包后顶层作用域无冲突。
// =============================================================

// -------------------------------------------------------------
// 确定性伪随机（同一 seed 每次得到相同纹理，保证画面稳定可复现）
// -------------------------------------------------------------
export function jxRng(seed) {
  let a = (seed | 0) || 1;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// -------------------------------------------------------------
// 离屏画布
// -------------------------------------------------------------
export function jxCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// -------------------------------------------------------------
// 颜色工具：支持 #rgb / #rrggbb / rgba(...) 输入
// -------------------------------------------------------------
export function jxRgb(c) {
  if (typeof c !== 'string') return { r: 0, g: 0, b: 0, a: 1 };
  const s = c.trim();
  if (s[0] === '#') {
    let h = s.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  const m = s.match(/rgba?\(([^)]+)\)/i);
  if (m) {
    const p = m[1].split(',').map((v) => parseFloat(v));
    return { r: p[0] | 0, g: p[1] | 0, b: p[2] | 0, a: p[3] == null ? 1 : p[3] };
  }
  return { r: 0, g: 0, b: 0, a: 1 };
}

export function jxRgba(c, a) {
  const { r, g, b } = jxRgb(c);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
}

// 线性混合两个颜色（t=0 → a，t=1 → b）
export function jxMix(a, b, t) {
  const A = jxRgb(a);
  const B = jxRgb(b);
  const r = Math.round(A.r + (B.r - A.r) * t);
  const g = Math.round(A.g + (B.g - A.g) * t);
  const bl = Math.round(A.b + (B.b - A.b) * t);
  const al = (A.a == null ? 1 : A.a) + ((B.a == null ? 1 : B.a) - (A.a == null ? 1 : A.a)) * t;
  return 'rgba(' + r + ',' + g + ',' + bl + ',' + al + ')';
}

// 明度偏移（正数变亮，负数变暗）
export function jxShade(c, amt) {
  const { r, g, b, a } = jxRgb(c);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v + 255 * amt)));
  return 'rgba(' + f(r) + ',' + f(g) + ',' + f(b) + ',' + a + ')';
}

// -------------------------------------------------------------
// 路径
// -------------------------------------------------------------
export function jxRoundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

// 由若干控制点生成平滑闭合曲线（Catmull-Rom → 贝塞尔）
export function jxSmoothPath(ctx, pts, close) {
  const n = pts.length;
  if (n < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  const last = close ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
  if (close) ctx.closePath();
}

// -------------------------------------------------------------
// 纹理：木纹（长纤维 + 结节），在给定矩形内绘制
// -------------------------------------------------------------
export function jxWoodGrain(ctx, x, y, w, h, seed, opt) {
  const o = opt || {};
  const rnd = jxRng(seed);
  const lines = o.lines || 46;
  const dark = o.dark || 'rgba(40,22,14,0.30)';
  const light = o.light || 'rgba(203,149,96,0.16)';
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? dark : light;
    for (let i = 0; i < lines; i++) {
      const ly = y + rnd() * h;
      const amp = (o.amp || 5) * (0.35 + rnd());
      const freq = 0.6 + rnd() * 1.6;
      const ph = rnd() * Math.PI * 2;
      ctx.lineWidth = pass === 0 ? 0.7 + rnd() * 1.6 : 0.5 + rnd() * 0.9;
      ctx.beginPath();
      for (let s = 0; s <= 24; s++) {
        const px = x + (w * s) / 24;
        const py = ly + Math.sin((s / 24) * Math.PI * 2 * freq + ph) * amp;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
  // 木结节：同心椭圆
  const knots = o.knots || 4;
  for (let k = 0; k < knots; k++) {
    const kx = x + w * (0.1 + rnd() * 0.8);
    const ky = y + h * (0.1 + rnd() * 0.8);
    const kr = 5 + rnd() * 13;
    const tilt = rnd() * 0.6 - 0.3;
    for (let ring = 6; ring >= 1; ring--) {
      const t = ring / 6;
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(tilt);
      ctx.strokeStyle = o.knot || 'rgba(28,15,9,0.26)';
      ctx.lineWidth = 0.8 + (1 - t) * 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, kr * t, kr * t * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const g = ctx.createRadialGradient(kx, ky, 0, kx, ky, kr * 0.5 + 2);
    g.addColorStop(0, 'rgba(28,15,9,0.42)');
    g.addColorStop(1, 'rgba(28,15,9,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(kx, ky, kr * 0.5 + 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// -------------------------------------------------------------
// 纹理：赌桌羊毛台呢（顶灯渐变底 + 编织经纬 + 绒毛走向 + 井口压暗）
// 在给定矩形内绘制；替代原「宣纸」层。
// -------------------------------------------------------------
export function jxFelt(ctx, x, y, w, h, seed, theme) {
  const rnd = jxRng(seed);

  // 底：顶灯在台面中央形成的椭圆亮区，四周压深
  const cx = x + w * 0.5;
  const cy = y + h * 0.42;
  const g = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.05, cx, cy, Math.max(w, h) * 0.86);
  g.addColorStop(0, theme.feltHi);
  g.addColorStop(0.34, theme.feltBase);
  g.addColorStop(0.72, theme.feltMid);
  g.addColorStop(1, theme.feltDeep);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  // 编织：每 3px 一组经纬短点，随机深浅，模拟羊毛呢的织纹
  const step = 3;
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? theme.weave : theme.weaveDark;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let iy = y + (pass ? 1.5 : 0); iy < y + h; iy += step) {
      ctx.moveTo(x, iy + (rnd() - 0.5) * 0.7);
      ctx.lineTo(x + w, iy + (rnd() - 0.5) * 0.7);
    }
    ctx.stroke();
    ctx.beginPath();
    for (let ix = x + (pass ? 1.5 : 0); ix < x + w; ix += step) {
      ctx.moveTo(ix + (rnd() - 0.5) * 0.7, y);
      ctx.lineTo(ix + (rnd() - 0.5) * 0.7, y + h);
    }
    ctx.stroke();
  }

  // 绒毛走向（大手拂过的斜向亮暗带）
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 42; i++) {
    const ny = y + rnd() * h;
    const nx = x + rnd() * w;
    const len = w * (0.08 + rnd() * 0.3);
    const ang = (rnd() - 0.5) * 0.5;
    const lg = ctx.createLinearGradient(nx, ny, nx + Math.cos(ang) * len, ny + Math.sin(ang) * len);
    lg.addColorStop(0, 'rgba(0,0,0,0)');
    lg.addColorStop(0.5, theme.nap);
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(nx, ny - len * 0.12, len, len * 0.24);
  }
  ctx.restore();

  // 细尘与纤维末梢
  for (let i = 0; i < 260; i++) {
    const px = x + rnd() * w;
    const py = y + rnd() * h;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(px, py, 1, 1);
  }

  // 井口压暗（台呢被桌轨压住的四边）
  const edge = Math.min(w, h) * 0.09;
  const shading = (x0, y0, x1, y1, rect, str) => {
    const eg = ctx.createLinearGradient(x0, y0, x1, y1);
    eg.addColorStop(0, jxRgba(theme.feltEdge, str));
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eg;
    ctx.fillRect.apply(ctx, rect);
  };
  shading(x, y, x, y + edge, [x, y, w, edge], 0.5);
  shading(x, y + h, x, y + h - edge, [x, y + h - edge, w, edge], 0.55);
  shading(x, y, x + edge, y, [x, y, edge, h], 0.4);
  shading(x + w, y, x + w - edge, y, [x + w - edge, y, edge, h], 0.4);
}

// -------------------------------------------------------------
// 纹理：菱形格（赌场墙纸 / 台呢压印常用），在给定矩形内绘制
// -------------------------------------------------------------
export function jxLattice(ctx, x, y, w, h, step, color, opt) {
  const o = opt || {};
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = o.lw || 1;
  const d = step;
  for (let i = -Math.ceil(h / d); i <= Math.ceil((w + h) / d); i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * d, y);
    ctx.lineTo(x + i * d + h, y + h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + i * d, y + h);
    ctx.lineTo(x + i * d + h, y);
    ctx.stroke();
  }
  if (o.pip) {
    ctx.fillStyle = o.pip;
    for (let iy = y + d / 2; iy < y + h; iy += d) {
      for (let ix = x + d / 2; ix < x + w; ix += d) {
        ctx.beginPath();
        ctx.arc(ix, iy, o.pipR || 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

// -------------------------------------------------------------
// 金色压印线：先压一条深色凹槽，再叠金线，最后打一条受光亮边
// （刻进台呢的金属嵌条，不是画上去的墨线）
// -------------------------------------------------------------
export function jxInlay(ctx, x1, y1, x2, y2, o) {
  const opt = o || {};
  const lw = opt.lw || 2;
  const deep = opt.deep || 'rgba(3,26,18,0.75)';
  const gold = opt.gold || 'rgba(233,201,131,0.9)';
  const hi = opt.hi || 'rgba(255,246,214,0.5)';
  const off = Math.max(0.7, lw * 0.34);

  ctx.save();
  ctx.lineCap = opt.cap || 'round';
  ctx.strokeStyle = deep;
  ctx.lineWidth = lw * 1.9;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = gold;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x1 - off * 0.4, y1 - off);
  ctx.lineTo(x2 - off * 0.4, y2 - off);
  ctx.stroke();

  if (opt.hi !== false) {
    ctx.strokeStyle = hi;
    ctx.lineWidth = Math.max(0.5, lw * 0.32);
    ctx.beginPath();
    ctx.moveTo(x1 + off * 0.5, y1 + off * 0.6);
    ctx.lineTo(x2 + off * 0.5, y2 + off * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

// -------------------------------------------------------------
// 扑克花色（黑桃 / 红心 / 方片 / 梅花）闭合路径
// kind: 'spade' | 'heart' | 'diamond' | 'club'，s 为整体半径
// -------------------------------------------------------------
export function jxSuitPath(ctx, kind, cx, cy, s) {
  ctx.beginPath();
  if (kind === 'diamond') {
    ctx.moveTo(cx, cy - s);
    ctx.quadraticCurveTo(cx + s * 0.16, cy - s * 0.1, cx + s * 0.72, cy);
    ctx.quadraticCurveTo(cx + s * 0.16, cy + s * 0.1, cx, cy + s);
    ctx.quadraticCurveTo(cx - s * 0.16, cy + s * 0.1, cx - s * 0.72, cy);
    ctx.quadraticCurveTo(cx - s * 0.16, cy - s * 0.1, cx, cy - s);
    ctx.closePath();
    return;
  }
  if (kind === 'heart') {
    ctx.moveTo(cx, cy + s * 0.86);
    ctx.bezierCurveTo(cx - s * 1.18, cy - s * 0.1, cx - s * 0.62, cy - s * 1.06, cx, cy - s * 0.34);
    ctx.bezierCurveTo(cx + s * 0.62, cy - s * 1.06, cx + s * 1.18, cy - s * 0.1, cx, cy + s * 0.86);
    ctx.closePath();
    return;
  }
  if (kind === 'spade') {
    ctx.moveTo(cx, cy - s * 0.92);
    ctx.bezierCurveTo(cx + s * 1.12, cy + s * 0.06, cx + s * 0.56, cy + s * 0.62, cx + s * 0.14, cy + s * 0.3);
    ctx.lineTo(cx + s * 0.3, cy + s * 0.92);
    ctx.lineTo(cx - s * 0.3, cy + s * 0.92);
    ctx.lineTo(cx - s * 0.14, cy + s * 0.3);
    ctx.bezierCurveTo(cx - s * 0.56, cy + s * 0.62, cx - s * 1.12, cy + s * 0.06, cx, cy - s * 0.92);
    ctx.closePath();
    return;
  }
  // club：三叶 + 柄
  const r = s * 0.42;
  const leaf = (lx, ly) => {
    ctx.moveTo(lx + r, ly);
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
  };
  leaf(cx, cy - s * 0.42);
  leaf(cx - s * 0.44, cy + s * 0.22);
  leaf(cx + s * 0.44, cy + s * 0.22);
  ctx.moveTo(cx + s * 0.22, cy + s * 0.92);
  ctx.quadraticCurveTo(cx + s * 0.06, cy + s * 0.5, cx + s * 0.02, cy + s * 0.24);
  ctx.lineTo(cx - s * 0.14, cy + s * 0.24);
  ctx.quadraticCurveTo(cx - s * 0.04, cy + s * 0.6, cx - s * 0.24, cy + s * 0.92);
  ctx.closePath();
}

// -------------------------------------------------------------
// 通用：金属（金 / 铜）圆盘，用于徽章、边点与装饰铆钉
// -------------------------------------------------------------
export function jxMetalDisc(ctx, cx, cy, r, hi, mid, deep) {
  const g = ctx.createRadialGradient(cx - r * 0.36, cy - r * 0.42, r * 0.05, cx, cy, r * 1.08);
  g.addColorStop(0, hi);
  g.addColorStop(0.46, mid);
  g.addColorStop(0.86, mid);
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}