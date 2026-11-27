// =============================================================
// src/game/game.js  ·  核心玩法与游戏循环（中国象棋 · 玉弈象棋）
//
// 玩法 / 操作 / 判定 / 节奏 严格 1:1 对标原作《一叶孤舟 · 中国象棋》：
//   · 点选己方（红方）棋子 → 显示可走点 → 点击可走点落子
//     （无拖拽、无二次确认；点击非法点取消选中）
//   · 玩家红方先行（my = 1），玩家落子后 500ms 触发 AI 应招（my = -1）
//   · 判定只由「吃掉老将」触发：吃到 J0 → 玩家胜；吃到 j0 → 玩家负
//   · 无将军规则、无自将过滤；长将着法按原作 checkFoul 排除（占位还原）
//   · 悔棋 = 从初始局面重放去掉最后 1/2 手的着法串（原作 play.regret）
//   · 放大棋局 = 切换棋盘尺寸预设
//     （修复原版「切换会重开对局并改搜索深度」的 bug，指令允许修明显 bug）
//
// 仅新增纯表现层：落子补间、选中高亮、上一步角标、吃子特效；
// 逻辑状态在这些表现开始前就已确定，不改变任何判定与时序。
// =============================================================
import { BOARD, boardMetrics, RULES, TIMING, THEME } from '../../config/game.config.js';
import { difficultyByKey, DEFAULT_DIFFICULTY } from '../../config/levels.js';
import { Arena, manBl, indexOfPs, checkFoul, createMove, createMans, initMap } from './rules.js';
import { SAMPLE_GAMES } from './records.js';
import { aiInit } from './ai.js';
import { BoardArt } from '../art/board.js';
import { PieceAtlas, drawMoveDot, drawSelect, drawLastMark } from '../art/pieces.js';
import { Effects } from '../art/effects.js';
import { jxRgba } from '../art/util.js';
import { clamp, Ease } from '../core/engine.js';

export class Game {
  constructor(opts) {
    this.audio = opts.audio;
    this.ui = opts.ui;
    this.sdk = opts.sdk;
    this.getLocale = opts.getLocale || (() => ({}));
    this.scale = opts.scale || 2;

    this.difficulty = opts.difficulty || DEFAULT_DIFFICULTY;
    this.presetKey = opts.presetKey || BOARD.defaultPreset;
    this.metrics = boardMetrics(this.presetKey);

    this.board = new BoardArt(this.presetKey, this.scale);
    this.atlas = new PieceAtlas(this.presetKey, this.scale);
    this.effects = new Effects();

    this.arena = new Arena(difficultyByKey(this.difficulty).depth);

    this.mode = 'menu';          // menu | play | over | browse
    this.selected = null;        // 当前选中的己方棋子
    this.aiThinking = false;
    this.aiTimer = 0;
    this.anim = null;            // 落子补间（纯表现）
    this.flash = null;           // 吃子闪光（纯表现）
    this.lastMove = null;        // { x, y, newX, newY }
    this.result = null;          // 1 = 玩家胜，-1 = 玩家负
    this.stats = { depth: 0, nodes: 0, score: 0, ms: 0, text: '', source: 'idle' };
    this.browse = null;          // 棋谱浏览：{ pace, idx }
    this.time = 0;
    this.elapsed = 0;            // 本局用时（秒）
    this.log = [];               // 本局着法文本
    this.best = this.sdk ? this.sdk.loadBest() : 0;
  }

  // ---------------- 生命周期 ----------------
  setDifficulty(key) {
    this.difficulty = key;
    this.arena.depth = difficultyByKey(key).depth;
    return this.difficulty;
  }

  start() {
    this.arena.depth = difficultyByKey(this.difficulty).depth;
    this.arena.resetMap(false);
    this.arena.historyBill = null;
    this.arena.my = 1;
    this.arena.isFoul = false;
    this.arena.legMap = null;
    this.selected = null;
    this.aiThinking = false;
    this.aiTimer = 0;
    this.anim = null;
    this.flash = null;
    this.lastMove = null;
    this.result = null;
    this.log = [];
    this.elapsed = 0;
    this.browse = null;
    this.effects.clear();
    this.stats = { depth: 0, nodes: 0, score: 0, ms: 0, text: '', source: 'idle' };
    this.mode = 'play';
    if (this.sdk) this.sdk.track('game_start', { difficulty: this.difficulty, board: this.presetKey });
    this._sync();
  }

  restart() {
    this.start();
  }

  // 悔棋（原作 play.regret：从初始局面重放去掉最后一手 / 两手）
  undo() {
    if (this.mode !== 'play') return false;
    const pace = this.arena.pace;
    if (this.aiThinking) {
      // 修复原版 bug：AI 尚未应招时，取消待执行的应招并只撤回玩家刚下的一手
      this.aiThinking = false;
      this.aiTimer = 0;
      if (!pace.length) return false;
      pace.pop();
    } else {
      if (!pace.length) return false;
      pace.pop();
      if (pace.length) pace.pop();
    }
    this.selected = null;
    this.anim = null;
    this.flash = null;
    this.result = null;
    this.mode = 'play';
    this.effects.clear();
    this.arena.replay(pace);
    this.arena.my = 1;
    this.arena.isFoul = false;
    this.arena.legMap = null;
    this.lastMove = pace.length
      ? (() => {
          const p = pace[pace.length - 1].split('');
          return { x: +p[0], y: +p[1], newX: +p[2], newY: +p[3] };
        })()
      : null;
    this.log = this.notationList(pace);
    this.stats = {
      depth: 0, nodes: 0, score: 0, ms: 0,
      text: this.log.length ? this.log[this.log.length - 1] : '',
      source: 'idle',
    };
    if (this.audio) this.audio.undo();
    if (this.sdk) this.sdk.track('undo', { plies: pace.length });
    this._sync();
    return true;
  }

  // 放大 / 缩小棋局：仅切换棋盘尺寸预设，不重开对局、不改搜索深度
  zoom() {
    return this.setPreset(this.presetKey === 'grand' ? 'compact' : 'grand');
  }

  setPreset(key) {
    if (!BOARD.presets[key] || key === this.presetKey) return this.presetKey;
    this.presetKey = key;
    this.metrics = boardMetrics(key);
    this.board.setKey(key);
    this.atlas.setKey(key);
    if (this.sdk) this.sdk.track('zoom', { preset: key });
    this._sync();
    return key;
  }

  // ---------------- 输入 ----------------
  // 世界坐标点击 → 最近交叉点 → 走子
  handleClick(wx, wy) {
    if (this.mode !== 'play') return;
    if (this.anim) return;                       // 落子补间期间忽略（表现层节流）
    const g = this.metrics.gridAt(wx, wy);
    const c = g.c;
    const r = g.r;
    const inBoard = c >= 0 && c < BOARD.COLS && r >= 0 && r < BOARD.ROWS;

    if (this.aiThinking) {
      if (this.ui) this.ui.toast('toast.wait');
      return;
    }
    const map = this.arena.map;
    const mans = this.arena.mans;

    if (!inBoard) {
      if (this.selected) this._deselect();
      return;
    }
    if (this.selected) {
      if (indexOfPs(this.selected.ps, [c, r])) {
        this.doPlayerMove(this.selected, c, r);
        return;
      }
      const key = map[r][c];
      if (key && mans[key].my === 1) {
        this.selectMan(mans[key]);
        return;
      }
      this._deselect();
      return;
    }
    const key = map[r][c];
    if (key && mans[key].my === 1) this.selectMan(mans[key]);
  }

  _deselect() {
    if (!this.selected) return;
    this.selected.alpha = 1;
    this.selected.ps = [];
    this.selected = null;
    this._sync();
  }

  selectMan(man) {
    if (this.selected && this.selected !== man) {
      this.selected.alpha = 1;
      this.selected.ps = [];
    }
    if (this.selected === man) return;
    this.selected = man;
    man.alpha = 0.82;   // 原作选中会变暗，保留该手感
    man.ps = manBl(man, this.arena.map, this.arena.mans, this.arena.map);
    if (this.audio) this.audio.pick();
    if (this.sdk) this.sdk.track('select', { key: man.key });
    this._sync();
  }

  doPlayerMove(man, newX, newY) {
    const arena = this.arena;
    const map = arena.map;
    const mans = arena.mans;
    const oldX = man.x;
    const oldY = man.y;
    const capKey = map[newY][newX] || null;

    this.anim = { key: man.key, ox: oldX, oy: oldY, nx: newX, ny: newY, t: 0, dur: TIMING.pieceMove };

    map[newY][newX] = man.key;
    delete map[oldY][oldX];
    man.x = newX;
    man.y = newY;
    man.alpha = 1;
    man.ps = [];
    this.selected = null;
    arena.pace.push('' + oldX + oldY + newX + newY);
    this.lastMove = { x: oldX, y: oldY, newX, newY };
    this.log.push(this._notationOf(oldX, oldY, newX, newY));

    const p = this.metrics.point(newX, newY);
    if (capKey) {
      mans[capKey].isShow = false;
      this.effects.burstCapture(p.x, p.y, this.metrics.r);
      this.flash = { x: p.x, y: p.y, t: 0, dur: TIMING.captureFlash };
      if (this.audio) this.audio.capture();
    } else {
      this.effects.burstMove(p.x, p.y, this.metrics.r);
      if (this.audio) this.audio.place();
    }
    if (this.sdk) this.sdk.track('move', { from: [oldX, oldY], to: [newX, newY], capture: capKey || '' });

    if (capKey === 'J0') { this._end(1); return; }

    // 交给 AI：500ms 后应招（与原作一致）
    this.aiThinking = true;
    this.aiTimer = RULES.aiDelayMs / 1000;
    this._sync();
  }

  aiPlay() {
    const arena = this.arena;
    arena.my = -1;
    arena.isFoul = checkFoul(arena.pace);
    const res = aiInit(arena);
    arena.isFoul = false;

    if (!res || !res.move) {
      // 原作：AI 无着法可走 / 必败 → 玩家胜
      this._end(1);
      return;
    }
    const x = res.move[0];
    const y = res.move[1];
    const newX = res.move[2];
    const newY = res.move[3];
    const map = arena.map;
    const mans = arena.mans;
    const key = map[y][x];
    const capKey = map[newY][newX] || null;

    if (!key) {           // 防御：AI 返回的起点为空（不应发生）
      arena.my = 1;
      this.aiThinking = false;
      this.aiTimer = 0;
      this._end(1);
      return;
    }

    this.anim = { key, ox: x, oy: y, nx: newX, ny: newY, t: 0, dur: TIMING.pieceMove };
    map[newY][newX] = key;
    delete map[y][x];
    mans[key].x = newX;
    mans[key].y = newY;
    arena.pace.push('' + x + y + newX + newY);
    this.lastMove = { x, y, newX, newY };

    const text = this._notationOf(x, y, newX, newY);
    this.log.push(text);
    this.stats = {
      depth: res.depth || 0,
      nodes: res.nodes || 0,
      score: res.score || 0,
      ms: res.ms || 0,
      text: res.text || text,
      source: res.fromBook ? 'book' : 'search',
    };

    const p = this.metrics.point(newX, newY);
    if (capKey) {
      mans[capKey].isShow = false;
      this.effects.burstCapture(p.x, p.y, this.metrics.r);
      this.flash = { x: p.x, y: p.y, t: 0, dur: TIMING.captureFlash };
      if (this.audio) this.audio.capture();
    } else {
      this.effects.burstMove(p.x, p.y, this.metrics.r);
      if (this.audio) this.audio.place();
    }
    if (this.sdk) {
      this.sdk.track('ai_move', {
        from: [x, y], to: [newX, newY], capture: capKey || '',
        depth: res.depth || 0, source: res.fromBook ? 'book' : 'search',
      });
    }

    arena.my = 1;
    this.aiThinking = false;
    this.aiTimer = 0;
    if (capKey === 'j0') { this._end(-1); return; }
    this._sync();
  }

  _end(result) {
    this.result = result;
    this.mode = 'over';
    this.aiThinking = false;
    this.aiTimer = 0;
    this.selected = null;
    const plies = this.arena.pace.length;
    // 最佳记录 = 取胜所用最少手数（更快取胜更优）
    if (result === 1 && (!this.best || plies < this.best)) {
      this.best = plies;
      if (this.sdk) this.sdk.saveBest(plies);
    }
    if (this.audio) this.audio[result === 1 ? 'win' : 'lose']();
    if (this.sdk) {
      this.sdk.track('game_over', { result: result === 1 ? 'win' : 'lose', plies });
      // 广告位预埋：结算页插屏（当前占位配置默认关闭，接入账号后即生效）
      if (this.sdk.canShow('interstitial')) this.sdk.showAd('interstitial');
    }
    if (this.ui) this.ui.showResult(result, plies, this.presetKey);
    this._sync();
  }

  // ---------------- 棋谱浏览（示例对局只读复盘）----------------
  enterBrowse() {
    this.browse = { pace: [], idx: -1 };
    this.mode = 'browse';
    if (this.ui) this.ui.toast('toast.browse');
    this._sync();
  }
  exitBrowse() {
    this.browse = null;
    this.mode = this.result ? 'over' : 'play';
    this._sync();
  }
  jumpTo(pace, idx) {
    this.browse = { pace: pace.slice(0, idx + 1), idx };
    this.mode = 'browse';
    this._sync();
  }

  // ---------------- 记谱工具 ----------------
  // 把着法串数组转成记谱文本数组（不改变对局局面）
  notationList(pace) {
    const map = initMap();
    const mans = createMans(map);
    const out = [];
    for (let i = 0; i < pace.length; i++) {
      const p = pace[i].split('');
      out.push(createMove(map, +p[0], +p[1], +p[2], +p[3], mans));
    }
    return out;
  }

  // 单手提记谱：重放 pace 的前 n-1 手后，对第 n 手取记谱文本
  _notationOf(x, y, newX, newY) {
    const map = initMap();
    const mans = createMans(map);
    const pace = this.arena.pace;
    for (let i = 0; i < pace.length - 1; i++) {
      const p = pace[i].split('');
      createMove(map, +p[0], +p[1], +p[2], +p[3], mans);
    }
    return createMove(map, x, y, newX, newY, mans);
  }

  sampleGames() {
    return SAMPLE_GAMES;
  }

  // ---------------- 更新 / 渲染 ----------------
  update(dt) {
    this.time += dt;
    this.effects.update(dt);
    if (this.anim) {
      this.anim.t += dt;
      if (this.anim.t >= this.anim.dur) this.anim = null;
    }
    if (this.flash) {
      this.flash.t += dt;
      if (this.flash.t >= this.flash.dur) this.flash = null;
    }
    if (this.mode === 'play') {
      this.elapsed += dt;
      if (this.aiThinking) {
        this.aiTimer -= dt;
        if (this.aiTimer <= 0) this.aiPlay();
      }
    }
  }

  // 当前渲染用的局面（对局用 arena；浏览用重放结果）
  _renderState() {
    if (this.mode === 'browse' && this.browse) {
      const arena = new Arena(this.arena.depth);
      arena.replay(this.browse.pace);
      return arena;
    }
    return this.arena;
  }

  render(ctx) {
    const m = this.metrics;
    this.board.draw(ctx);

    const st = this._renderState();
    const map = st.map;
    const mans = st.mans;

    // 标记层
    if (this.mode === 'play' && this.selected) {
      for (const ps of this.selected.ps) {
        const p = m.point(ps[0], ps[1]);
        drawMoveDot(ctx, p.x, p.y, m.r, !!map[ps[1]][ps[0]], this.time);
      }
    }
    const lm = (this.mode === 'browse' && this.browse && this.browse.pace.length)
      ? (() => {
          const last = this.browse.pace[this.browse.pace.length - 1].split('');
          return { x: +last[0], y: +last[1], newX: +last[2], newY: +last[3] };
        })()
      : this.lastMove;
    if (lm && this.mode !== 'menu') {
      const a = m.point(lm.x, lm.y);
      const b = m.point(lm.newX, lm.newY);
      drawLastMark(ctx, a.x, a.y, m.r);
      drawLastMark(ctx, b.x, b.y, m.r);
    }

    // 棋子
    for (let r = 0; r < map.length; r++) {
      for (let c = 0; c < map[r].length; c++) {
        const key = map[r][c];
        if (!key) continue;
        const man = mans[key];
        if (!man || !man.isShow) continue;
        if (this.anim && this.anim.key === key) continue;   // 正在补间的棋子稍后单独绘制
        const p = m.point(c, r);
        // 图集以「棋种字形首字符」索引（j0/c1… → j/c），与 mans/地图的完整 key 区分
        this.atlas.draw(ctx, man.pater || String(key).slice(0, 1), p.x, p.y, man.alpha, 1);
      }
    }

    // 吃子闪光（纯表现）
    if (this.flash) {
      const t = 1 - this.flash.t / this.flash.dur;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(this.flash.x, this.flash.y, 0, this.flash.x, this.flash.y, m.r * 2.6);
      g.addColorStop(0, jxRgba(THEME.coinHi, 0.62 * t));
      g.addColorStop(0.45, jxRgba(THEME.coin, 0.34 * t));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(this.flash.x, this.flash.y, m.r * 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 选中环（画在棋子之上）
    if (this.mode === 'play' && this.selected) {
      const p = m.point(this.selected.x, this.selected.y);
      drawSelect(ctx, p.x, p.y, m.r, this.time);
    }

    // 落子补间
    if (this.anim) {
      const a = m.point(this.anim.ox, this.anim.oy);
      const b = m.point(this.anim.nx, this.anim.ny);
      const t = clamp(this.anim.t / this.anim.dur, 0, 1);
      const e = Ease.backOut(t);
      const px = a.x + (b.x - a.x) * e;
      const py = a.y + (b.y - a.y) * e - Math.sin(Math.PI * t) * m.r * (TIMING.pieceArc * 3.2);
      const sc = 1 + Math.sin(Math.PI * t) * 0.1;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = m.r * 0.5;
      ctx.shadowOffsetY = m.r * 0.18;
      this.atlas.draw(ctx, String(this.anim.key).slice(0, 1), px, py, 1, sc);
      ctx.restore();
    }

    this.effects.draw(ctx);
  }

  // ---------------- 状态同步给 UI ----------------
  _sync() {
    if (!this.ui) return;
    const st = this._renderState();
    let plies = this.arena.pace.length;
    let log = this.log;
    if (this.mode === 'browse' && this.browse) {
      plies = this.browse.pace.length;
      log = this.notationList(this.browse.pace);
    }
    this.ui.onState({
      mode: this.mode,
      turn: this.result === 1 ? 'win' : this.result === -1 ? 'lose'
        : (this.aiThinking ? 'ai' : 'you'),
      difficulty: this.difficulty,
      presetKey: this.presetKey,
      presetLabel: this.presetKey,
      plies,
      lastText: log.length ? log[log.length - 1] : '',
      stats: this.stats,
      elapsed: this.elapsed,
      best: this.best,
      log,
      browseIdx: this.browse ? this.browse.idx : -1,
      selectedKey: this.selected ? this.selected.key : null,
      pieceCount: this._pieceCount(st),
      result: this.result,
    });
  }

  _pieceCount(st) {
    let n = 0;
    for (let r = 0; r < st.map.length; r++) {
      for (let c = 0; c < st.map[r].length; c++) if (st.map[r][c]) n++;
    }
    return n;
  }

  // 交叉点 → 世界坐标（供 UI 引导动画定位）
  pointOf(c, r) {
    return this.metrics.point(c, r);
  }

  // 引导动画所需的真实筹码位图（按棋种首字母索引，供 DOM 直接引用）
  guideArt() {
    const art = {};
    for (const k of Object.keys(this.atlas.map)) art[k] = this.atlas.dataUrl(k);
    return art;
  }

  // 供分享卡片使用：导出当前棋盘画面（不含 UI）
  snapshot(quality) {
    const q = quality || 2;
    const m = this.metrics;
    const cv = document.createElement('canvas');
    cv.width = Math.round(m.outer.w * q);
    cv.height = Math.round(m.outer.h * q);
    const ctx = cv.getContext('2d');
    ctx.scale(q, q);
    ctx.translate(-m.outer.x, -m.outer.y);
    this.render(ctx);
    return cv;
  }
}