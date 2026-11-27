// =============================================================
// src/art/background.js  ·  背景美术（贵宾厅：天鹅护墙 + 金格墙纸 + 吊灯散景 + 台面射灯）
// 全部为原创程序化绘制，禁止纯色/纯黑背景；静态层预渲染并缓存，
// 金色浮尘逐帧轻量更新。
// =============================================================
import { THEME } from '../../config/game.config.js';
import { jxCanvas, jxRng, jxRgba, jxMix, jxLattice, jxSuitPath } from './util.js';

export class Background {
  constructor(w, h, scale) {
    this.w = w;
    this.h = h;
    this.scale = scale || 2;
    this.static = null;
    this.motes = [];
    const rnd = jxRng(0x7a11c3);
    for (let i = 0; i < 52; i++) {
      this.motes.push({
        x: rnd() * w,
        y: rnd() * h,
        r: 0.5 + rnd() * 1.7,
        a: 0.2 + rnd() * 0.55,
        vx: (rnd() - 0.5) * 5,
        vy: -(3 + rnd() * 11),
        ph: rnd() * Math.PI * 2,
        sp: 0.5 + rnd() * 1.4,
      });
    }
    this.build();
  }

  build() {
    const s = this.scale;
    const cv = jxCanvas(this.w * s, this.h * s);
    const ctx = cv.getContext('2d');
    ctx.scale(s, s);
    const w = this.w;
    const h = this.h;
    const rnd = jxRng(0x2c91f5);

    // ---- 大厅底色：上部暖木、中部绛红天鹅、下部深绿地毯 ----
    const g = ctx.createLinearGradient(0, 0, w * 0.1, h);
    g.addColorStop(0, THEME.bgWarm);
    g.addColorStop(0.24, jxMix(THEME.bgWarm, THEME.bgMid, 0.62));
    g.addColorStop(0.52, THEME.bgMid);
    g.addColorStop(0.74, THEME.bgCool);
    g.addColorStop(1, THEME.bgDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 顶部吊灯暖光（大范围柔光）
    let rg = ctx.createRadialGradient(w * 0.5, -h * 0.12, 0, w * 0.5, -h * 0.12, h * 1.05);
    rg.addColorStop(0, jxRgba(THEME.neonHi, 0.20));
    rg.addColorStop(0.42, jxRgba(THEME.gold, 0.09));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);

    // 左侧霓虹溢出（红）与右侧琥珀灯（暖金）
    rg = ctx.createRadialGradient(w * 0.02, h * 0.3, 0, w * 0.02, h * 0.3, w * 0.42);
    rg.addColorStop(0, jxRgba(THEME.neon, 0.13));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    rg = ctx.createRadialGradient(w * 0.98, h * 0.18, 0, w * 0.98, h * 0.18, w * 0.44);
    rg.addColorStop(0, jxRgba(THEME.gold, 0.16));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);

    // ---- 护墙板：竖向凹槽软包 + 顶部金线 + 底部坐垫轨 ----
    const railY = h * 0.63;
    const panelW = 84;
    for (let i = -1; i * panelW < w + panelW; i++) {
      const px = i * panelW;
      const inset = panelW * 0.16;
      const pg = ctx.createLinearGradient(px + inset, 0, px + panelW - inset, 0);
      pg.addColorStop(0, 'rgba(0,0,0,0.30)');
      pg.addColorStop(0.28, THEME.wallHi);
      pg.addColorStop(0.62, THEME.wall);
      pg.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = pg;
      ctx.fillRect(px + inset, h * 0.06, panelW - inset * 2, railY - h * 0.06);
      // 软包顶底的收边高光
      ctx.strokeStyle = jxRgba(THEME.gold, 0.11);
      ctx.lineWidth = 1;
      ctx.strokeRect(px + inset + 0.5, h * 0.06 + 0.5, panelW - inset * 2 - 1, railY - h * 0.06 - 1);
    }

    // 金格墙纸（叠加在护墙区域）
    jxLattice(ctx, 0, h * 0.06, w, railY - h * 0.06, 46, THEME.lattice, {
      lw: 1,
      pip: jxRgba(THEME.gold, 0.16),
      pipR: 1.2,
    });

    // 花色暗纹（散落的大花色，作为墙面绣样）
    const suits = ['spade', 'heart', 'diamond', 'club'];
    for (let i = 0; i < 9; i++) {
      const sx = rnd() * w;
      const sy = h * (0.08 + rnd() * 0.5);
      const ss = 26 + rnd() * 40;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate((rnd() - 0.5) * 0.5);
      jxSuitPath(ctx, suits[i % 4], 0, 0, ss);
      ctx.fillStyle = THEME.suit;
      ctx.fill();
      ctx.restore();
    }

    // 坐垫轨（横向金线 + 下方阴影）
    const drap = ctx.createLinearGradient(0, railY - 8, 0, railY + 26);
    drap.addColorStop(0, 'rgba(0,0,0,0)');
    drap.addColorStop(0.34, jxRgba(THEME.goldDeep, 0.5));
    drap.addColorStop(0.52, jxRgba(THEME.gold, 0.42));
    drap.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = drap;
    ctx.fillRect(0, railY - 8, w, 34);
    ctx.strokeStyle = jxRgba(THEME.goldHi, 0.3);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, railY + 1);
    ctx.lineTo(w, railY + 1);
    ctx.stroke();

    // ---- 地面（深绿地毯 + 菱形花点） ----
    const floor = ctx.createLinearGradient(0, railY, 0, h);
    floor.addColorStop(0, jxMix(THEME.bgCool, THEME.bgDeep, 0.4));
    floor.addColorStop(1, THEME.bgDeep);
    ctx.fillStyle = floor;
    ctx.fillRect(0, railY, w, h - railY);
    jxLattice(ctx, 0, railY, w, h - railY, 58, jxRgba(THEME.gold, 0.05), { lw: 1 });

    // ---- 台面射灯（落在棋盘所在的左中区域） ----
    const lx = w * 0.34;
    const ly = h * 0.5;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.scale(1, 0.62);
    const pool = ctx.createRadialGradient(0, 0, 10, 0, 0, w * 0.44);
    pool.addColorStop(0, jxRgba(THEME.spot, 0.4));
    pool.addColorStop(0.45, jxRgba(THEME.accent, 0.07));
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 灯锥（自顶部垂下的光束）
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    beam.addColorStop(0, jxRgba(THEME.neonHi, 0.09));
    beam.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(w * 0.30, -12);
    ctx.lineTo(w * 0.44, -12);
    ctx.lineTo(w * 0.66, h * 0.62);
    ctx.lineTo(w * 0.02, h * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ---- 吊灯散景（上缘一串虚化灯泡） ----
    for (let i = 0; i < 26; i++) {
      const bx = rnd() * w;
      const by = h * (0.02 + rnd() * 0.2);
      const br = 5 + rnd() * 22;
      const warm = rnd() > 0.28;
      const bg2 = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      bg2.addColorStop(0, jxRgba(warm ? THEME.goldHi : THEME.neonHi, 0.3));
      bg2.addColorStop(0.45, jxRgba(warm ? THEME.gold : THEME.rougeHi, 0.1));
      bg2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg2;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- 暗角 ----
    const vg = ctx.createRadialGradient(w * 0.44, h * 0.48, Math.min(w, h) * 0.3, w * 0.44, h * 0.48, Math.max(w, h) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.62)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);

    this.static = cv;
  }

  update(dt) {
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.ph += m.sp * dt;
      if (m.y < -8) {
        m.y = this.h + 6;
        m.x = Math.random() * this.w;
      }
      if (m.x < -8) m.x = this.w + 6;
      if (m.x > this.w + 8) m.x = -6;
    }
  }

  draw(ctx, t) {
    ctx.drawImage(this.static, 0, 0, this.w, this.h);
    // 金色浮尘（香槟尘）
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      const a = m.a * (0.5 + 0.5 * Math.sin(m.ph));
      const tw = 0.55 + 0.45 * Math.cos(m.ph * 1.7);
      const rg = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 3.6);
      rg.addColorStop(0, jxRgba(THEME.mote, a));
      rg.addColorStop(0.4, jxRgba(THEME.gold, a * 0.4));
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 3.6, 0, Math.PI * 2);
      ctx.fill();
      // 星芒
      if (m.r > 1.5) {
        ctx.strokeStyle = jxRgba(THEME.goldHi, a * tw * 0.7);
        ctx.lineWidth = 0.7;
        const l = m.r * (2.4 + tw * 1.6);
        ctx.beginPath();
        ctx.moveTo(m.x - l, m.y);
        ctx.lineTo(m.x + l, m.y);
        ctx.moveTo(m.x, m.y - l);
        ctx.lineTo(m.x, m.y + l);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
