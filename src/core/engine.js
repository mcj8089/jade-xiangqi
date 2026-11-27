// =============================================================
// src/core/engine.js  ·  核心引擎：游戏循环 / 固定步长 / 缓动 / 输入
// 设计目标：稳定、可移植、与原作节奏一致（30fps 固定步长）。
// =============================================================

// ---------- 数学工具 ----------
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const deg2rad = (d) => (d * Math.PI) / 180;

// ---------- 缓动函数 ----------
export const Ease = {
  linear: (t) => t,
  strongInOut: (t) => t * t * t * t * t,
  strongOut: (t) => {
    t -= 1;
    return t * t * t * t * t + 1;
  },
  // 强进出（原作 strongEaseInOut 的 5 次方近似，视觉一致）
  strongInOut5: (t) => {
    if ((t /= 0.5) < 1) return 0.5 * t * t * t * t * t;
    return 0.5 * ((t -= 2) * t * t * t * t + 2);
  },
  backOut: (t) => {
    const s = 1.70158;
    return (t = t / 1 - 1) * t * ((s + 1) * t + s) + 1;
  },
  bounceOut: (t) => {
    if ((t /= 1) < 1 / 2.75) return 7.5625 * t * t;
    if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
  },
};

// ---------- Tween：数值缓动器 ----------
// 以秒为单位，duration<=0 视为极长（保持）。与原作 Tween 行为对齐。
export class Tween {
  constructor(opts = {}) {
    this.duration = opts.duration != null && opts.duration > 0 ? opts.duration : 100000;
    this.ease = opts.ease || Ease.linear;
    this.onUpdate = opts.onUpdate || null;
    this.onComplete = opts.onComplete || null;
    this.begin = opts.begin != null ? opts.begin : 0;
    this.finish = opts.finish != null ? opts.finish : 1;
    this.time = 0;
    this.done = false;
    this.playing = false;
  }
  start() {
    this.time = 0;
    this.done = false;
    this.playing = true;
    return this;
  }
  stop() {
    this.playing = false;
    return this;
  }
  // 外部按 dt(秒) 推进
  step(dt) {
    if (!this.playing || this.done) return;
    this.time += dt;
    let t = this.time / this.duration;
    if (t >= 1) {
      t = 1;
      this.done = true;
    }
    const v = this.begin + (this.finish - this.begin) * this.ease(t);
    if (this.onUpdate) this.onUpdate(v, t);
    if (this.done) {
      this.playing = false;
      if (this.onComplete) this.onComplete();
    }
  }
}

// 便捷：创建一个立即启动的 tween
export function tween(opts) {
  return new Tween(opts).start();
}

// ---------- 简易延时回调（受引擎暂停影响） ----------
export class Scheduler {
  constructor() {
    this.tasks = [];
  }
  after(seconds, fn) {
    this.tasks.push({ t: seconds, fn, done: false });
    return this;
  }
  update(dt) {
    for (const task of this.tasks) {
      if (task.done) continue;
      task.t -= dt;
      if (task.t <= 0) {
        task.done = true;
        task.fn();
      }
    }
    if (this.tasks.length > 64) this.tasks = this.tasks.filter((x) => !x.done);
  }
  clear() {
    this.tasks.length = 0;
  }
}

// ---------- 引擎：固定步长循环 ----------
export class Engine {
  constructor({ update, render, fps = 30 } = {}) {
    this.update = update || (() => {});
    this.render = render || (() => {});
    this.step = 1 / fps;
    this.acc = 0;
    this.last = 0;
    this.raf = 0;
    this.running = false;
    this._tick = this._tick.bind(this);
    this.tweens = [];
    this.scheduler = new Scheduler();
  }
  // 注册一个常驻 tween（每帧 step）
  addTween(tw) {
    this.tweens.push(tw);
    return tw;
  }
  after(sec, fn) {
    this.scheduler.after(sec, fn);
  }
  clearTimers() {
    this.scheduler.clear();
    this.tweens.length = 0;
  }
  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this._tick);
  }
  stop() {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  _tick(now) {
    if (!this.running) return;
    let frame = (now - this.last) / 1000;
    this.last = now;
    if (frame > 0.25) frame = 0.25; // 防止卡顿后大跳
    this.acc += frame;
    while (this.acc >= this.step) {
      // 固定步长更新
      this.update(this.step);
      for (const tw of this.tweens) tw.step(this.step);
      if (this.tweens.length > 32) this.tweens = this.tweens.filter((t) => !t.done);
      this.scheduler.update(this.step);
      this.acc -= this.step;
    }
    const alpha = this.acc / this.step;
    this.render(alpha, now / 1000);
    this.raf = requestAnimationFrame(this._tick);
  }
}
