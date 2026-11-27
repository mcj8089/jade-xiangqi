// =============================================================
// src/core/input.js  ·  输入采集层
//
// 统一把「鼠标 / 触控 / 键盘」转换成世界坐标与语义化按键事件，
// 游戏逻辑只消费语义事件，保持操作手感与原作一致：
//   · 鼠标 / 触控：pointerdown → 世界坐标点击（原作点选+点落子）
//   · 键盘快捷键：U 悔棋 / R 重开 / Z 放大 / G 引导 / S 分享 / M 静音 / Esc 返回
// 注：本层不做任何判定，不改变玩法。
// =============================================================

const KEYMAP = {
  KeyU: 'undo',
  KeyR: 'restart',
  KeyZ: 'zoom',
  KeyG: 'guide',
  KeyS: 'share',
  KeyM: 'mute',
  Escape: 'escape',
  Enter: 'confirm',
  Space: 'confirm',
};

export class Input {
  constructor(canvas, toWorld) {
    this.canvas = canvas;
    this.toWorld = toWorld || ((x, y) => ({ x, y }));
    this.handlers = { down: [], move: [], key: [] };
    this._down = this._down.bind(this);
    this._move = this._move.bind(this);
    this._up = this._up.bind(this);
    this._keydown = this._keydown.bind(this);

    canvas.addEventListener('pointerdown', this._down);
    canvas.addEventListener('pointermove', this._move);
    window.addEventListener('pointerup', this._up);

    // 触控：阻止默认手势（滚动 / 双指缩放），保证移动端点选手感
    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) e.preventDefault();
    }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', this._keydown);
  }

  on(type, fn) {
    if (!this.handlers[type]) this.handlers[type] = [];
    this.handlers[type].push(fn);
    return this;
  }

  _emit(type, payload) {
    const list = this.handlers[type] || [];
    for (const fn of list) fn(payload);
  }

  _local(e) {
    const rect = this.canvas.getBoundingClientRect();
    return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
  }

  _down(e) {
    const p = this._local(e);
    const w = this.toWorld(p.sx, p.sy, e);
    this._emit('down', { x: w.x, y: w.y, raw: p, id: e.pointerId });
  }

  _move(e) {
    const p = this._local(e);
    const w = this.toWorld(p.sx, p.sy, e);
    this._emit('move', { x: w.x, y: w.y, raw: p, id: e.pointerId });
  }

  _up(e) {
    const p = this._local(e);
    const w = this.toWorld(p.sx, p.sy, e);
    this._emit('up', { x: w.x, y: w.y, raw: p, id: e.pointerId });
  }

  _keydown(e) {
    const key = KEYMAP[e.code];
    if (!key) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    // 昵称输入框聚焦时不拦截可打印键（避免影响文本输入）
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (key === 'escape' || key === 'confirm') this._emit('key', { key });
      return;
    }
    this._emit('key', { key });
  }

  destroy() {
    window.removeEventListener('keydown', this._keydown);
    window.removeEventListener('pointerup', this._up);
  }
}