// =============================================================
// src/art/effects.js  ·  特效层（金币迸溅 + 筹码碎屑 + 霓虹冲击环 + 拾子微光）
// 全部为原创程序化绘制，仅在吃子/落子/拾子时短暂出现，不参与判定。
// =============================================================
import { THEME } from '../../config/game.config.js';
import { jxRgba } from './util.js';

export class Effects {
  constructor() {
    this.coins = [];
    this.slivers = [];
    this.rings = [];
    this.sparks = [];
  }

  // 吃子：金币迸溅 + 筹码碎屑 + 霓虹冲击环
  burstCapture(x, y, r) {
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = r * (1.0 + Math.random() * 2.8);
      this.coins.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - r * 1.4,
        r: r * (0.08 + Math.random() * 0.14),
        life: 0.55 + Math.random() * 0.5,
        max: 0.55 + Math.random() * 0.5,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 14,
      });
    }
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = r * (0.8 + Math.random() * 2.4);
      this.slivers.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - r * 0.6,
        len: r * (0.22 + Math.random() * 0.4),
        w: r * (0.05 + Math.random() * 0.09),
        life: 0.45 + Math.random() * 0.45,
        max: 0.45 + Math.random() * 0.45,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 10,
        col: Math.random() > 0.5 ? THEME.chipRed : THEME.chipBlackSpot,
      });
    }
    this.rings.push({ x, y, r0: r * 0.7, r1: r * 3.2, life: 0.5, max: 0.5, kind: 'neon' });
    this.rings.push({ x, y, r0: r * 0.4, r1: r * 2.1, life: 0.38, max: 0.38, kind: 'gold' });
  }

  // 落子：轻微金屑 + 扩散环
  burstMove(x, y, r) {
    this.rings.push({ x, y, r0: r * 0.6, r1: r * 2.0, life: 0.34, max: 0.34, kind: 'gold' });
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.6;
      const sp = r * (0.6 + Math.random() * 1.4);
      this.coins.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: r * (0.04 + Math.random() * 0.07),
        life: 0.4 + Math.random() * 0.3,
        max: 0.4 + Math.random() * 0.3,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 12,
      });
    }
  }

  // 拾子：一圈霓虹微光
  lift(x, y, r) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.sparks.push({ x, y, a, r0: r * 0.95, r1: r * 0.35, life: 0.3, max: 0.3 });
    }
  }

  clear() {
    this.coins.length = 0;
    this.slivers.length = 0;
    this.rings.length = 0;
    this.sparks.length = 0;
  }

  update(dt) {
    const step = (arr, dragY) => {
      for (let i = arr.length - 1; i >= 0; i--) {
        const p = arr[i];
        p.life -= dt;
        if (p.life <= 0) { arr.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += dragY * dt;
        p.vx *= 1 - 1.6 * dt;
        if (p.rot != null) p.rot += (p.spin || 0) * dt;
      }
    };
    step(this.coins, 260);
    step(this.slivers, 200);
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const q = this.rings[i];
      q.life -= dt;
      if (q.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const q = this.sparks[i];
      q.life -= dt;
      if (q.life <= 0) this.sparks.splice(i, 1);
    }
  }

  draw(ctx) {
    // 冲击环
    for (const q of this.rings) {
      const t = 1 - q.life / q.max;
      const r = q.r0 + (q.r1 - q.r0) * t;
      const a = (1 - t) * 0.8;
      ctx.save();
      const neon = q.kind === 'neon';
      ctx.shadowColor = jxRgba(neon ? THEME.neon : THEME.goldHi, a);
      ctx.shadowBlur = r * 0.3;
      ctx.strokeStyle = jxRgba(neon ? THEME.rougeHi : THEME.goldHi, a);
      ctx.lineWidth = Math.max(1, r * 0.08 * (1 - t) + 0.6);
      ctx.beginPath();
      ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // 金币（旋切的椭圆，模拟翻面）
    for (const p of this.coins) {
      const a = Math.max(0, p.life / p.max);
      const flat = Math.abs(Math.cos(p.rot));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * 0.3);
      const g = ctx.createLinearGradient(-p.r, -p.r, p.r, p.r);
      g.addColorStop(0, jxRgba(THEME.coinHi, a));
      g.addColorStop(0.55, jxRgba(THEME.coin, a));
      g.addColorStop(1, jxRgba(THEME.coinDeep, a));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r, Math.max(p.r * 0.16, p.r * flat), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = jxRgba(THEME.goldDeep, a * 0.8);
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.restore();
    }
    // 筹码碎屑
    for (const p of this.slivers) {
      const a = Math.max(0, p.life / p.max);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = jxRgba(p.col, a);
      ctx.fillRect(-p.len / 2, -p.w / 2, p.len, p.w);
      ctx.restore();
    }
    // 拾子微光
    for (const q of this.sparks) {
      const t = 1 - q.life / q.max;
      const r = q.r0 + (q.r1 - q.r0) * t;
      const a = (1 - t) * 0.85;
      ctx.save();
      ctx.shadowColor = jxRgba(THEME.goldHi, a);
      ctx.shadowBlur = 6;
      ctx.strokeStyle = jxRgba(THEME.neonHi, a);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(q.x, q.y, r, q.a - 0.5, q.a + 0.5);
      ctx.stroke();
      ctx.restore();
    }
  }
}
