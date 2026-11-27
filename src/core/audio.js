// =============================================================
// src/core/audio.js  ·  音频层（原创音色 + WAV 资源回退）
//
// 音色设计全部为程序化原创：古琴拨弦、玉石叩击、木鱼、铜锣、埙，
// 不采样、不模仿任何原作音色与旋律。
// 资源优先：assets/audio/<name>.wav（由 tools/gen_audio.py 生成）；
// 加载失败（file:// 或无资源）时自动回退到等价的程序化合成，保证有声。
// 语义方法：pick / place / capture / undo / ui / win / lose / startBGM / setMuted
// =============================================================

const SAMPLE_MAP = {
  pick: 'pick.wav',
  place: 'place.wav',
  capture: 'capture.wav',
  undo: 'undo.wav',
  ui: 'ui.wav',
  win: 'win.wav',
  lose: 'lose.wav',
  bgm: 'bgm.wav',
};

export class AudioManager {
  constructor(opts) {
    this.base = (opts && opts.base) || 'assets/audio/';
    this.ctx = null;
    this.master = null;
    this.buffers = {};
    this.muted = false;
    this.ready = false;
    this._bgm = null;
    this._bgmGain = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.62;
    this.master.connect(this.ctx.destination);
  }

  // 预载 WAV 资源（失败静默，不影响运行）
  async preload() {
    if (this.ready) return this.ready;
    this.ready = true;
    try {
      const jobs = Object.entries(SAMPLE_MAP).map(async ([name, file]) => {
        const res = await fetch(this.base + file, { cache: 'force-cache' });
        if (!res.ok) return;
        const buf = await res.arrayBuffer();
        this.unlock();
        if (!this.ctx) return;
        const audio = await new Promise((ok) => {
          const p = this.ctx.decodeAudioData(buf.slice(0), ok, () => ok(null));
          if (p && p.then) p.then(ok).catch(() => ok(null));
        });
        if (audio) this.buffers[name] = audio;
      });
      await Promise.all(jobs);
    } catch (e) { /* 静默回退到合成 */ }
    return this.ready;
  }

  setMuted(v) {
    this.muted = !!v;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.62;
    if (this._bgmGain) this._bgmGain.gain.value = this.muted ? 0 : 0.05;
    return this.muted;
  }

  toggleMute() { return this.setMuted(!this.muted); }

  // ---------------- 合成原语 ----------------
  _now() { return this.ctx ? this.ctx.currentTime : 0; }

  _pluck(freq, t0, dur, vol, type) {
    if (!this.ctx) return;
    const c = this.ctx;
    const osc = c.createOscillator();
    const g = c.createGain();
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(Math.min(9000, freq * 6), t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.6), t0 + dur);
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.985), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(f); f.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  _wood(t0, dur, vol, freq) {
    if (!this.ctx) return;
    const c = this.ctx;
    const n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const t = i / c.sampleRate;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t / dur, 5.5);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq || 1400;
    bp.Q.value = 1.1;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(bp); bp.connect(g); g.connect(this.master);
    src.start(t0); src.stop(t0 + dur);
  }

  _bell(freq, t0, dur, vol) {
    this._pluck(freq, t0, dur, vol * 0.7, 'sine');
    this._pluck(freq * 2.01, t0, dur * 0.7, vol * 0.32, 'sine');
    this._pluck(freq * 3.02, t0, dur * 0.5, vol * 0.14, 'sine');
  }

  _seq(notes, step, dur, vol, type, glide) {
    this.unlock();
    if (!this.ctx) return;
    const t0 = this._now() + 0.01;
    notes.forEach((f, i) => {
      const t = t0 + i * step;
      if (this.buffers[type === 'bell' ? '__none' : '__none']) return;
      if (type === 'bell') this._bell(f, t, dur, vol);
      else this._pluck(f, t, dur, vol, type || 'triangle');
      if (glide) this._pluck(f * glide, t + 0.02, dur * 0.6, vol * 0.4, 'sine');
    });
  }

  // ---------------- 语义音效 ----------------
  _play(name) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const buf = this.buffers[name];
    if (buf) {
      const src = this.ctx.createBufferSource();
      const g = this.ctx.createGain();
      g.gain.value = 0.9;
      src.buffer = buf;
      src.connect(g); g.connect(this.master);
      src.start();
      return true;
    }
    return false;
  }

  // 拾子（选中己方棋子）：古琴轻拨
  pick() {
    if (this._play('pick')) return;
    this._seq([659.25], 0, 0.3, 0.2, 'triangle');
    this._wood(this._now() + 0.01, 0.05, 0.05, 2600);
  }

  // 落子：玉石叩击棋盘
  place() {
    if (this._play('place')) return;
    const t0 = this._now() + 0.01;
    this._pluck(233.08, t0, 0.16, 0.2, 'sine');
    this._wood(t0, 0.14, 0.14, 1500);
  }

  // 吃子：木鱼 + 铜锣余韵
  capture() {
    if (this._play('capture')) return;
    const t0 = this._now() + 0.01;
    this._pluck(146.83, t0, 0.34, 0.28, 'sine');
    this._wood(t0, 0.26, 0.2, 900);
    this._bell(392, t0 + 0.02, 0.5, 0.13);
  }

  // 悔棋：下沉双音（埙）
  undo() {
    if (this._play('undo')) return;
    this._seq([587.33, 440], 0.09, 0.26, 0.16, 'sine');
  }

  // UI 点击
  ui() {
    if (this._play('ui')) return;
    this._seq([987.77], 0, 0.08, 0.1, 'sine');
  }

  // 胜利：五声音阶上行（原创旋律）
  win() {
    if (this._play('win')) return;
    this._seq([587.33, 698.46, 880, 1174.66], 0.14, 0.5, 0.2, 'bell');
  }

  // 失败：低音缓慢下行
  lose() {
    if (this._play('lose')) return;
    this._seq([293.66, 246.94, 196], 0.2, 0.7, 0.18, 'sine');
  }

  // 开屏 / 菜单音效
  start() {
    this._seq([440, 554.37, 659.25], 0.1, 0.42, 0.16, 'triangle');
  }

  // ---------------- BGM（原创五声音阶循环） ----------------
  startBGM() {
    this.unlock();
    if (!this.ctx || this._bgm) return;
    const c = this.ctx;
    this._bgmGain = c.createGain();
    this._bgmGain.gain.value = this.muted ? 0 : 0.05;
    this._bgmGain.connect(this.master);

    const buf = this.buffers.bgm;
    if (buf) {
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(this._bgmGain);
      src.start();
      this._bgm = src;
      return;
    }
    // 合成回退：缓慢琶音（商-角-徵-羽循环），带轻延迟营造空谷感
    const notes = [293.66, 329.63, 392.0, 440.0, 392.0, 329.63];
    let i = 0;
    const tick = () => {
      if (!this.ctx || !this._bgmGain) return;
      const f = notes[i % notes.length];
      this._pluck(f, this._now() + 0.05, 2.4, 0.14, 'triangle');
      this._pluck(f * 2, this._now() + 0.08, 1.6, 0.035, 'sine');
      i++;
    };
    tick();
    this._bgm = setInterval(tick, 2600);
  }

  stopBGM() {
    if (!this._bgm) return;
    try {
      if (this._bgm.stop) this._bgm.stop();
      else clearInterval(this._bgm);
    } catch (e) { /* ignore */ }
    this._bgm = null;
  }
}