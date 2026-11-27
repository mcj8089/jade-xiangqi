// =============================================================
// src/ui/ui.js  ·  界面层（全 DOM，Canvas 只负责棋盘画面）
//
// 覆盖：开屏轮盘动画 / 主菜单 / 对局 HUD（AI 分析面板 + 对局面板 +
// 控制台）/ 引导 4 步（使用真实棋子位图）/ 结算 / 分享面板（9 平台 +
// 昵称 + Canvas 分享卡片）/ 棋谱浏览 / 提示条 / 海报模式。
// 所有文案来自 config/locales.js，同一页面只渲染单一语言。
// =============================================================
import { format, pick } from '../../config/locales.js';
import { BRAND, THEME } from '../../config/game.config.js';
import { DIFFICULTIES } from '../../config/levels.js';

const GUIDE_STEPS = 4;

// 目标分享平台（海外主流）
export const PLATFORMS = [
  { key: 'facebook', label: 'Facebook', kind: 'url' },
  { key: 'twitter', label: 'X', kind: 'url' },
  { key: 'reddit', label: 'Reddit', kind: 'url' },
  { key: 'whatsapp', label: 'WhatsApp', kind: 'url' },
  { key: 'telegram', label: 'Telegram', kind: 'url' },
  { key: 'linkedin', label: 'LinkedIn', kind: 'url' },
  { key: 'youtube', label: 'YouTube', kind: 'card' },
  { key: 'tiktok', label: 'TikTok', kind: 'card' },
  { key: 'instagram', label: 'Instagram', kind: 'card' },
];

export class UI {
  constructor(opts) {
    this.sdk = opts.sdk;
    this.getLocale = opts.getLocale || (() => ({}));
    this.getSnapshot = opts.getSnapshot || null;
    this.onClickSound = opts.onClickSound || null;

    this.state = {};
    this.guideArt = null;
    this.guideStep = 0;
    this.shareOpen = false;
    this.shareExpanded = false;
    this.nickname = '';
    this.visible = { splash: true, menu: false, hud: false, result: false, guide: false, share: false, records: false, confirm: false };

    this.root = this.el('div', { class: 'ui-root', 'data-mode': 'menu' }, []);
    document.body.appendChild(this.root);

    this._buildSplash();
    this._buildMenu();
    this._buildHUD();
    this._buildBrowseBar();
    this._buildToast();
    this._buildGuide();
    this._buildResult();
    this._buildShare();
    this._buildRecords();
    this._buildConfirm();

    this._show('splash');
  }

  // ---------------- 工具 ----------------
  el(tag, props, kids) {
    const n = document.createElement(tag);
    if (props) {
      for (const k of Object.keys(props)) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === 'class') n.className = v;
        else if (k === 'html') n.innerHTML = v;
        else if (k === 'text') n.textContent = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
        else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === 'disabled') n.disabled = !!v;
        else if (k === 'value') n.value = v;
        else n.setAttribute(k, v);
      }
    }
    (kids || []).forEach((c) => { if (c) n.appendChild(c); });
    return n;
  }

  t(path, params) {
    const v = pick(this.getLocale(), path);
    return typeof v === 'string' ? format(v, params) : v;
  }

  _show(name) {
    const map = { splash: 'splash', menu: 'menu', hud: 'hud', result: 'result', guide: 'guide', share: 'share', records: 'records' };
    for (const k of Object.keys(this.visible)) {
      const want = k === name || (name === 'hud' && (k === 'hud')) || (name === 'menu');
      this.visible[k] = k === name;
    }
    this.root.setAttribute('data-mode', name);
    for (const key of Object.keys(map)) {
      const node = this['$' + key];
      if (!node) continue;
      const on = !!this.visible[key];
      node.classList.toggle('is-on', on);
    }
  }

  _showAttached() {
    // 根据开关状态刷新所有区块（HUD 可与结算/分享叠加）
    for (const key of ['splash', 'menu', 'hud', 'result', 'guide', 'share', 'records', 'confirm']) {
      const node = this['$' + key];
      if (node) node.classList.toggle('is-on', !!this.visible[key]);
    }
  }

  // ---------------- 确认弹窗 ----------------
  _buildConfirm() {
    this.$cfmTitle = this.el('div', { class: 'cfm-title' });
    this.$cfmBody = this.el('div', { class: 'cfm-body' });
    this.$confirm = this.el('div', { class: 'confirm' }, [
      this.el('div', { class: 'confirm-card' }, [
        this.$cfmTitle,
        this.$cfmBody,
        this.el('div', { class: 'confirm-actions' }, [
          this.el('button', {
            class: 'btn ghost', type: 'button', text: this.t('modal.cancel'),
            onclick: () => this.closeConfirm(),
          }),
          this.el('button', {
            class: 'btn primary', type: 'button', text: this.t('modal.ok'),
            onclick: () => { const cb = this._cfmOk; this.closeConfirm(); if (cb) cb(); },
          }),
        ]),
      ]),
    ]);
    this.root.appendChild(this.$confirm);
  }

  confirm(titleKey, bodyKey, onOk, params) {
    this._cfmOk = onOk;
    this.visible.confirm = true;
    this.$cfmTitle.textContent = this.t(titleKey);
    this.$cfmBody.textContent = this.t(bodyKey, params);
    this._showAttached();
  }

  closeConfirm() {
    this.visible.confirm = false;
    this._cfmOk = null;
    this._showAttached();
  }

  // ---------------- 开屏（轮盘动画）----------------
  _buildSplash() {
    // 16 个号码格 → 每 22.5° 一根黄铜辐条
    const spokes = [];
    for (let i = 0; i < 16; i++) {
      spokes.push(this.el('i', { style: { transform: 'rotate(' + (i * 22.5) + 'deg)' } }));
    }
    const disc = this.el('div', { class: 'splash-disc' }, [
      this.el('div', { class: 'splash-halo' }),
      this.el('div', { class: 'splash-rim' }),
      this.el('div', { class: 'splash-wheel' }, spokes),
      this.el('div', { class: 'splash-ring r1' }),
      this.el('div', { class: 'splash-ring r2' }),
      this.el('div', { class: 'splash-hub' }, [
        // 毂心印文随语言配置（英文用拉丁字标，避免页面中英混排）
        this.el('div', { class: 'splash-glyph', text: this.t('load.seal') || '玉' }),
        this.el('div', { class: 'splash-glyph-sub', text: this.t('load.sealSub') || '弈' }),
      ]),
    ]);
    this.$splash = this.el('div', { class: 'splash' }, [
      this.el('div', { class: 'splash-inner' }, [
        disc,
        this.el('div', { class: 'splash-brand', text: this.t('load.brand') }),
        this.el('div', { class: 'splash-title', text: this.t('load.title') }),
        this.el('div', { class: 'splash-tip', text: this.t('load.tip') }),
        this.el('div', { class: 'splash-track' }, [this.$splashBar = this.el('i', {})]),
        this.el('div', { class: 'splash-site', text: BRAND.site }),
      ]),
    ]);
    this.root.appendChild(this.$splash);
  }

  setSplash(progress, phase) {
    if (this.$splashBar) this.$splashBar.style.width = Math.round(Math.max(0, Math.min(1, progress)) * 100) + '%';
    if (phase === 'ai') {
      const tip = this.$splash.querySelector('.splash-tip');
      if (tip) tip.textContent = this.t('load.ai');
    }
  }

  // ---------------- 主菜单 ----------------
  _buildMenu() {
    this.$difRow = this.el('div', { class: 'dif-row' });
    this.$menuBest = this.el('div', { class: 'menu-best' });
    this.$menuSound = this.el('button', { class: 'chip-btn', type: 'button' }, []);
    this.$menuSound.addEventListener('click', () => { if (this.onSound) this.onSound(); });

    this.$menu = this.el('div', { class: 'menu' }, [
      this.el('div', { class: 'menu-card' }, [
        this.el('div', { class: 'menu-orn o1' }),
        this.el('div', { class: 'menu-orn o2' }),
        this.el('div', { class: 'menu-brand', text: BRAND.site }),
        this.el('div', { class: 'menu-title', text: this.t('menu.title') }),
        this.el('div', { class: 'menu-sub', text: this.t('menu.sub') }),
        this.el('div', { class: 'menu-seal', text: this.t('menu.seal') || '弈' }),
        this.el('div', { class: 'menu-dif-label', text: this.t('menu.difficulty') }),
        this.$difRow,
        this.el('div', { class: 'menu-actions' }, [
          this.el('button', {
            class: 'btn primary', type: 'button', text: this.t('menu.play'),
            onclick: () => { if (this.onPlay) this.onPlay(); },
          }),
          this.el('button', {
            class: 'btn ghost', type: 'button', text: this.t('menu.guide'),
            onclick: () => { if (this.onGuide) this.onGuide(); },
          }),
          this.el('button', {
            class: 'btn ghost', type: 'button', text: this.t('hud.panelRecord'),
            onclick: () => { if (this.onRecords) this.onRecords(); },
          }),
        ]),
        this.el('div', { class: 'menu-foot' }, [
          this.$menuBest,
          this.$menuSound,
        ]),
        this.el('div', { class: 'menu-note', text: this.t('menu.sideNote') }),
      ]),
    ]);
    this.root.appendChild(this.$menu);
    this._refreshDifficulty();
  }

  _refreshDifficulty() {
    if (!this.$difRow) return;
    this.$difRow.innerHTML = '';
    DIFFICULTIES.forEach((d) => {
      const btn = this.el('button', {
        class: 'dif-btn' + (d.key === this.state.difficulty ? ' is-on' : '') + (d.enabled ? '' : ' is-locked'),
        type: 'button',
        disabled: !d.enabled,
      }, [
        this.el('span', { class: 'dif-name', text: this.t('dif.' + d.key) }),
        this.el('span', { class: 'dif-sub', text: this.t('difSub.' + d.key) }),
      ]);
      btn.addEventListener('click', () => {
        if (!d.enabled) return;
        if (this.onDifficulty) this.onDifficulty(d.key);
      });
      this.$difRow.appendChild(btn);
    });
  }

  showMenu() {
    this.visible.splash = false;
    this.visible.hud = false;
    this.visible.result = false;
    this.visible.menu = true;
    this._showAttached();
    this.refreshMenu();
  }

  refreshMenu() {
    if (this.$menuBest) {
      const n = this.state.best || 0;
      this.$menuBest.textContent = n ? this.t('menu.best', { n }) : this.t('hud.none');
      this.$menuBest.classList.toggle('is-empty', !n);
    }
    if (this.$menuSound) {
      this.$menuSound.textContent = this.t('menu.sound') + ' · ' + (this.state.muted ? 'OFF' : 'ON');
      this.$menuSound.classList.toggle('is-off', !!this.state.muted);
    }
    this._refreshDifficulty();
  }

  // ---------------- 对局 HUD ----------------
  _statRow(labelKey, valueNode) {
    return this.el('div', { class: 'stat' }, [
      this.el('span', { class: 'stat-k', text: this.t(labelKey) }),
      valueNode,
    ]);
  }

  _buildHUD() {
    const mkVal = (cls) => this.el('span', { class: 'stat-v ' + (cls || ''), text: this.t('hud.none') });

    this.$turn = this.el('div', { class: 'turn', text: this.t('hud.statusIdle') });
    this.$aiStatus = this.el('div', { class: 'ai-status', text: this.t('hud.idle') });
    this.$vDepth = mkVal();
    this.$vNodes = mkVal('mono');
    this.$vScore = mkVal('mono');
    this.$vBest = mkVal();
    this.$vTime = mkVal('mono');
    this.$vPlies = mkVal('mono');
    this.$vLast = mkVal('wide');

    const aiPanel = this.el('div', { class: 'panel ai-panel' }, [
      this.el('div', { class: 'panel-title', text: this.t('hud.panelAi') }),
      this._statRow('hud.depth', this.$vDepth),
      this._statRow('hud.nodes', this.$vNodes),
      this._statRow('hud.score', this.$vScore),
      this._statRow('hud.bestMove', this.$vBest),
      this.$aiStatus,
    ]);
    const matchPanel = this.el('div', { class: 'panel match-panel' }, [
      this.el('div', { class: 'panel-title', text: this.t('hud.panelMatch') }),
      this._statRow('hud.elapsed', this.$vTime),
      this._statRow('hud.plies', this.$vPlies),
      this._statRow('hud.lastMove', this.$vLast),
    ]);

    const mkBtn = (key, cb, cls) => this.el('button', {
      class: 'btn dock-btn ' + (cls || ''), type: 'button', text: this.t(key),
      onclick: () => { if (this.onClickSound) this.onClickSound(); if (cb) cb(); },
    });

    this.$dock = this.el('div', { class: 'dock' }, [
      mkBtn('hud.undo', () => this.onUndo && this.onUndo()),
      mkBtn('hud.restart', () => this.onRestart && this.onRestart()),
      mkBtn('hud.zoom', () => this.onZoom && this.onZoom()),
      mkBtn('hud.guide', () => this.onGuide && this.onGuide()),
      mkBtn('hud.share', () => this.openShare()),
      mkBtn('hud.sound', () => this.onSound && this.onSound()),
      this.el('button', {
        class: 'btn dock-btn', type: 'button', text: this.t('hud.panelRecord'),
        onclick: () => this.onRecords && this.onRecords(),
      }),
    ]);

    this.$hud = this.el('div', { class: 'hud' }, [
      this.el('div', { class: 'hud-top' }, [
        this.el('div', { class: 'hud-brand', text: BRAND.site }),
        this.$turn,
      ]),
      this.el('div', { class: 'hud-side left' }, [aiPanel]),
      this.el('div', { class: 'hud-side right' }, [matchPanel]),
      this.$dock,
    ]);
    this.root.appendChild(this.$hud);
  }

  // 浏览棋谱提示条
  _buildBrowseBar() {
    this.$browseBar = this.el('div', { class: 'browse-bar' }, [
      this.el('span', { class: 'browse-text', text: this.t('toast.browse') }),
      this.el('button', {
        class: 'btn tiny', type: 'button', text: this.t('hud.panelMatch'),
        onclick: () => this.onExitBrowse && this.onExitBrowse(),
      }),
    ]);
    this.root.appendChild(this.$browseBar);
  }

  _buildToast() {
    this.$toast = this.el('div', { class: 'toast' });
    this.root.appendChild(this.$toast);
  }

  toast(key, params) {
    const text = this.t(key, params);
    if (typeof text !== 'string') return;
    this.$toast.textContent = text;
    this.$toast.classList.add('is-on');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.$toast.classList.remove('is-on'), 2200);
  }

  showHUD() {
    this.visible.splash = false;
    this.visible.menu = false;
    this.visible.hud = true;
    this.$browseBar.classList.remove('is-on');
    this._showAttached();
  }

  setGuideArt(art) { this.guideArt = art; }

  // ---------------- 引导 ----------------
  _buildGuide() {
    this.$guideArt = this.el('div', { class: 'guide-art' });
    this.$guideTitle = this.el('div', { class: 'guide-step' });
    this.$guideHead = this.el('div', { class: 'guide-head', text: this.t('guide.title') });
    this.$guideBody = this.el('div', { class: 'guide-body' });
    this.$guideDots = this.el('div', { class: 'guide-dots' });
    this.$guideNext = this.el('button', {
      class: 'btn primary', type: 'button', text: this.t('guide.next'),
      onclick: () => this.guideStep < GUIDE_STEPS - 1 ? this.setGuideStep(this.guideStep + 1) : this.closeGuide(),
    });
    this.$guideSkip = this.el('button', {
      class: 'btn ghost', type: 'button', text: this.t('guide.skip'),
      onclick: () => this.closeGuide(),
    });
    this.$guide = this.el('div', { class: 'guide' }, [
      this.el('div', { class: 'guide-card' }, [
        this.$guideHead,
        this.$guideTitle,
        this.$guideArt,
        this.$guideBody,
        this.$guideDots,
        this.el('div', { class: 'guide-actions' }, [this.$guideSkip, this.$guideNext]),
      ]),
    ]);
    this.root.appendChild(this.$guide);
  }

  setGuideStep(i) {
    this.guideStep = i;
    this.visible.guide = true;
    this.$guideTitle.textContent = this.t('guide.step', { i: i + 1, n: GUIDE_STEPS });
    this.$guideBody.textContent = this.t('guide.s' + (i + 1) + 'b');
    this.$guideNext.textContent = i < GUIDE_STEPS - 1 ? this.t('guide.next') : this.t('guide.start');
    this.$guideDots.innerHTML = '';
    for (let k = 0; k < GUIDE_STEPS; k++) {
      this.$guideDots.appendChild(this.el('i', { class: k === i ? 'is-on' : '' }));
    }
    this._paintGuideArt(i);
    this._showAttached();
  }

  // 引导插图：全部使用真实棋子位图（无几何占位图形）
  _paintGuideArt(i) {
    const art = this.guideArt || {};
    const box = this.$guideArt;
    box.innerHTML = '';
    box.setAttribute('data-step', String(i + 1));
    const mkPiece = (key, cls) => {
      const src = art[key];
      if (!src) return this.el('span', { class: 'gp ' + (cls || '') });
      return this.el('img', { class: 'gp ' + (cls || ''), src, alt: '' });
    };
    if (i === 0) {
      box.appendChild(this.el('div', { class: 'ga-row' }, [
        mkPiece('C'), mkPiece('M'), mkPiece('P'), mkPiece('j'),
      ]));
      box.appendChild(this.el('div', { class: 'ga-cap', text: this.t('guide.s1t') }));
    } else if (i === 1) {
      box.appendChild(this.el('div', { class: 'ga-row' }, [
        mkPiece('z', 'at-from'),
        this.el('span', { class: 'ga-arrow' }),
        mkPiece('z', 'at-to'),
      ]));
      box.appendChild(this.el('div', { class: 'ga-cap', text: this.t('guide.s2t') }));
    } else if (i === 2) {
      box.appendChild(this.el('div', { class: 'ga-row' }, [
        mkPiece('c', 'at-from'),
        mkPiece('J', 'at-cap'),
      ]));
      box.appendChild(this.el('div', { class: 'ga-cap', text: this.t('guide.s3t') }));
    } else {
      box.appendChild(this.el('div', { class: 'ga-row' }, [
        mkPiece('j', 'at-from'),
        this.el('span', { class: 'ga-pulse' }),
        mkPiece('M', 'at-to'),
      ]));
      box.appendChild(this.el('div', { class: 'ga-cap', text: this.t('guide.s4t') }));
    }
  }

  openGuide() {
    this.setGuideStep(0);
  }

  closeGuide() {
    this.visible.guide = false;
    this._showAttached();
    if (this.onGuideDone) this.onGuideDone();
  }

  // ---------------- 结算 ----------------
  _buildResult() {
    this.$resTitle = this.el('div', { class: 'res-title' });
    this.$resBody = this.el('div', { class: 'res-body' });
    this.$resSeal = this.el('div', { class: 'res-seal' });
    this.$resStat = this.el('div', { class: 'res-stat' });
    this.$result = this.el('div', { class: 'result' }, [
      this.el('div', { class: 'result-card' }, [
        this.$resSeal,
        this.$resTitle,
        this.$resBody,
        this.$resStat,
        this.el('div', { class: 'result-actions' }, [
          this.el('button', {
            class: 'btn primary', type: 'button', text: this.t('result.again'),
            onclick: () => { this.visible.result = false; this._showAttached(); if (this.onRestart) this.onRestart(); },
          }),
          this.el('button', {
            class: 'btn ghost', type: 'button', text: this.t('result.share'),
            onclick: () => this.openShare(),
          }),
        ]),
      ]),
    ]);
    this.root.appendChild(this.$result);
  }

  showResult(result, plies, presetKey) {
    this.visible.result = true;
    this.visible.hud = true;
    this.visible.menu = false;
    this.visible.splash = false;
    this.$resSeal.textContent = result === 1 ? this.t('result.sealWin') : this.t('result.sealLose');
    this.$resSeal.classList.toggle('is-lose', result !== 1);
    this.$resTitle.textContent = result === 1 ? this.t('result.win') : this.t('result.lose');
    this.$resBody.textContent = result === 1 ? this.t('result.winBody') : this.t('result.loseBody');
    const zh = this.getLocale().lang === 'zh';
    this.$resStat.textContent = (zh ? '共 ' + plies + ' 手' : plies + ' plies')
      + ' · ' + this.t('zoomPreset.' + presetKey);
    this._showAttached();
  }

  // ---------------- 分享 ----------------
  _buildShare() {
    this.$nickInput = this.el('input', {
      class: 'nick-input', type: 'text', maxlength: '20',
      placeholder: this.t('share.nickPh'),
    });
    this.$nickInput.addEventListener('input', () => { this.nickname = this.$nickInput.value.trim(); });
    this.$shareText = this.el('div', { class: 'share-text' });
    this.$platGrid = this.el('div', { class: 'plat-grid' });
    this.$shareMsg = this.el('div', { class: 'share-msg' });

    this.$platGrid.appendChild(this.el('div', { class: 'plat-inner' }, PLATFORMS.map((p) => {
      const btn = this.el('button', { class: 'plat', type: 'button', 'data-key': p.key }, [
        this.el('span', { class: 'plat-icon k-' + p.key, text: p.label.slice(0, 1) }),
        this.el('span', { class: 'plat-name', text: p.label }),
      ]);
      btn.addEventListener('click', () => this._shareTo(p));
      return btn;
    })));

    this.$share = this.el('div', { class: 'share' }, [
      this.el('div', { class: 'share-card' }, [
        this.el('div', { class: 'share-head' }, [
          this.el('span', { class: 'share-title', text: this.t('share.title') }),
          this.el('button', {
            class: 'btn tiny', type: 'button', text: this.t('share.close'),
            onclick: () => this.closeShare(),
          }),
        ]),
        this.el('div', { class: 'share-sub', text: this.t('share.sub') }),
        this.el('div', { class: 'nick-row' }, [
          this.el('span', { class: 'nick-label', text: this.t('share.nickname') }),
          this.$nickInput,
        ]),
        this.$shareText,
        this.el('button', {
          class: 'btn ghost expander', type: 'button', text: this.t('share.title'),
          onclick: () => this._togglePlat(),
        }),
        this.el('div', { class: 'plat-wrap' }, [this.$platGrid]),
        this.el('div', { class: 'share-actions' }, [
          this.el('button', {
            class: 'btn primary', type: 'button', text: this.t('share.native'),
            onclick: () => this._nativeShare(),
          }),
          this.el('button', {
            class: 'btn ghost', type: 'button', text: this.t('share.card'),
            onclick: () => this._saveCard(),
          }),
          this.el('button', {
            class: 'btn ghost', type: 'button', text: this.t('share.copy'),
            onclick: () => this._copyLink(),
          }),
        ]),
        this.$shareMsg,
        this.el('div', { class: 'share-tip', text: this.t('share.tip') }),
      ]),
    ]);
    this.root.appendChild(this.$share);
  }

  _togglePlat() {
    this.shareExpanded = !this.shareExpanded;
    this.$platGrid.parentElement.classList.toggle('is-open', this.shareExpanded);
    this.root.querySelector('.expander').classList.toggle('is-open', this.shareExpanded);
  }

  openShare() {
    this.visible.share = true;
    this.shareExpanded = false;
    this.$platGrid.parentElement.classList.remove('is-open');
    this._refreshShareText();
    this._showAttached();
    if (this.sdk) this.sdk.track('share_open', { mode: this.state.mode || '' });
  }

  closeShare() {
    this.visible.share = false;
    this._showAttached();
  }

  _shareMessage() {
    const g = this.t('menu.title');
    const n = this.nickname;
    return n ? this.t('share.text', { n, g }) : this.t('share.textNoNick', { g });
  }

  _refreshShareText() {
    this.$shareText.textContent = this._shareMessage();
  }

  get shareUrl() {
    const loc = window.location;
    const base = (loc && loc.protocol && loc.protocol.indexOf('http') === 0)
      ? loc.origin + loc.pathname
      : 'https://' + BRAND.site + '/';
    return base.split('#')[0].split('?')[0];
  }

  _open(url) {
    const w = window.open(url, '_blank', 'noopener,noreferrer,width=720,height=640');
    if (!w) this.toast('share.cardFailed');
    return w;
  }

  _shareTo(p) {
    const url = this.shareUrl;
    const text = this._shareMessage();
    const u = encodeURIComponent(url);
    const s = encodeURIComponent(text);
    if (this.sdk) this.sdk.track('share_click', { platform: p.key });
    if (p.kind === 'card') {
      this._saveCard(p.key);
      return;
    }
    const map = {
      facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + u + '&quote=' + s,
      twitter: 'https://twitter.com/intent/tweet?text=' + s + '&url=' + u,
      reddit: 'https://www.reddit.com/submit?url=' + u + '&title=' + s,
      whatsapp: 'https://api.whatsapp.com/send?text=' + s + '%20' + u,
      telegram: 'https://t.me/share/url?url=' + u + '&text=' + s,
      linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + u,
    };
    if (map[p.key]) this._open(map[p.key]);
  }

  async _nativeShare() {
    if (this.sdk) this.sdk.track('share_click', { platform: 'native' });
    const payload = { title: this.t('menu.title'), text: this._shareMessage(), url: this.shareUrl };
    try {
      if (navigator.share) {
        const blob = await this._cardBlob().catch(() => null);
        if (blob && navigator.canShare && navigator.canShare({ files: [new File([blob], 'jade-xiangqi.png', { type: 'image/png' })] })) {
          payload.files = [new File([blob], 'jade-xiangqi.png', { type: 'image/png' })];
        }
        await navigator.share(payload);
        return;
      }
    } catch (e) { /* 用户取消或不被支持 → 回退 */ }
    this._copyLink();
  }

  _copyLink() {
    const link = this.shareUrl + '\n' + this._shareMessage();
    const done = () => { this.$shareMsg.textContent = this.t('share.copied'); this.toast('toast.copied'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(done, () => this._legacyCopy(link, done));
    } else {
      this._legacyCopy(link, done);
    }
  }

  _legacyCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { this.$shareMsg.textContent = this.t('share.cardFailed'); }
    document.body.removeChild(ta);
  }

  // 分享卡片：真实棋盘截图 + 昵称 + logo + 官网
  async _cardBlob(platform) {
    const W = 1080;
    const H = 1080;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    // 台呢底：中央吊灯打亮、四角压深
    const g = ctx.createRadialGradient(W * 0.5, H * 0.32, W * 0.04, W * 0.5, H * 0.5, W * 0.8);
    g.addColorStop(0, THEME.feltHi);
    g.addColorStop(0.45, THEME.feltBase);
    g.addColorStop(1, THEME.feltEdge);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 金色菱形格（贵宾厅墙纸语汇）
    ctx.save();
    ctx.strokeStyle = THEME.lattice;
    ctx.lineWidth = 2;
    const step = 76;
    for (let d = -H; d < W + H; d += step) {
      ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + H, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d - H, H); ctx.stroke();
    }
    // 格心金点
    ctx.fillStyle = 'rgba(220,179,95,0.14)';
    for (let y = 0; y <= H; y += step) {
      for (let x = ((y / step) % 2) * step; x <= W; x += step * 2) {
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();

    // 吊灯光斑（散景）
    for (let i = 0; i < 22; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H * 0.6;
      const r = 40 + Math.random() * 150;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(255,226,150,' + (0.02 + Math.random() * 0.035).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // 四周压暗，让视线落回桌面
    const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // 黄铜双线外框 + 四角方块饰
    const brass = ctx.createLinearGradient(40, 40, W - 40, H - 40);
    brass.addColorStop(0, THEME.goldHi);
    brass.addColorStop(0.5, THEME.gold);
    brass.addColorStop(1, THEME.goldDeep);
    ctx.strokeStyle = brass;
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.strokeStyle = 'rgba(220,179,95,0.32)';
    ctx.lineWidth = 1;
    ctx.strokeRect(54, 54, W - 108, H - 108);
    ctx.fillStyle = THEME.rouge;
    for (const [cx, cy] of [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-11, -11, 22, 22);
      ctx.strokeStyle = THEME.goldHi;
      ctx.lineWidth = 2;
      ctx.strokeRect(-11, -11, 22, 22);
      ctx.restore();
    }

    // 棋盘画面
    const snap = this.getSnapshot ? this.getSnapshot() : null;
    if (snap && snap.width) {
      const bw = 640;
      const bh = bw * (snap.height / snap.width);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.62)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 16;
      ctx.drawImage(snap, (W - bw) / 2, 300, bw, bh);
      ctx.restore();
      ctx.strokeStyle = 'rgba(220,179,95,0.7)';
      ctx.lineWidth = 3;
      ctx.strokeRect((W - bw) / 2, 300, bw, bh);
      // 桌沿霓虹光晕
      ctx.strokeStyle = 'rgba(255,47,77,0.2)';
      ctx.lineWidth = 10;
      ctx.strokeRect((W - bw) / 2 - 6, 294, bw + 12, bh + 12);
    }

    ctx.textAlign = 'center';
    const tg = ctx.createLinearGradient(0, 120, 0, 200);
    tg.addColorStop(0, THEME.goldHi);
    tg.addColorStop(0.55, THEME.gold);
    tg.addColorStop(1, THEME.goldDeep);
    ctx.fillStyle = tg;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 14;
    ctx.font = '600 74px ' + THEME.fontFace;
    ctx.fillText(this.t('share.cardHead'), W / 2, 178);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(243,230,196,0.78)';
    ctx.font = '400 34px "DengXian","Microsoft YaHei",sans-serif';
    ctx.fillText(this.t('share.cardTag'), W / 2, 232);

    // 昵称 + 邀请文案
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '400 34px "DengXian","Microsoft YaHei",sans-serif';
    const msg = this._shareMessage();
    const line = msg.length > 30 ? msg.slice(0, 30) + '…' : msg;
    ctx.fillText(line, W / 2, H - 176);

    // logo
    try {
      const logo = await this._loadLogo();
      if (logo) {
        const lw = 128;
        ctx.drawImage(logo, (W - lw) / 2 - 156, H - 250, lw, lw);
      }
    } catch (e) { /* logo 缺失不阻塞卡片 */ }

    ctx.fillStyle = THEME.gold;
    ctx.font = '600 46px "DengXian","Microsoft YaHei",sans-serif';
    ctx.fillText(this.t('share.cardFoot'), W / 2, H - 96);
    ctx.fillStyle = 'rgba(243,230,196,0.7)';
    ctx.font = '400 26px "DengXian","Microsoft YaHei",sans-serif';
    ctx.fillText(this.t('share.scanHint'), W / 2, H - 56);

    return await new Promise((ok) => cv.toBlob((b) => ok(b), 'image/png'));
  }

  _loadLogo() {
    if (this._logo) return Promise.resolve(this._logo);
    return new Promise((ok) => {
      const img = new Image();
      img.onload = () => { this._logo = img; ok(img); };
      img.onerror = () => ok(null);
      img.src = 'assets/images/logo.png';
    });
  }

  async _saveCard(platform) {
    if (this.sdk) this.sdk.track('share_card', { platform: platform || 'direct' });
    const blob = await this._cardBlob(platform).catch(() => null);
    if (!blob) { this.$shareMsg.textContent = this.t('share.cardFailed'); this.toast('share.cardFailed'); return; }
    const fname = 'jade-xiangqi-' + Date.now() + '.png';
    if (platform && navigator.canShare) {
      try {
        const file = new File([blob], fname, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text: this._shareMessage(), url: this.shareUrl });
          this.$shareMsg.textContent = this.t('share.cardSaved');
          return;
        }
      } catch (e) { /* 回退下载 */ }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    this.$shareMsg.textContent = this.t('share.cardSaved');
    this.toast('share.cardSaved');
  }

  // ---------------- 棋谱面板 ----------------
  _buildRecords() {
    this.$recList = this.el('div', { class: 'rec-list' });
    this.$recMoves = this.el('div', { class: 'rec-moves' });
    this.$recTitle = this.el('div', { class: 'rec-hint' });
    this.$records = this.el('div', { class: 'records' }, [
      this.el('div', { class: 'records-card' }, [
        this.el('div', { class: 'rec-head' }, [
          this.el('span', { class: 'rec-head-title', text: this.t('hud.panelRecord') }),
          this.el('button', {
            class: 'btn tiny', type: 'button', text: this.t('modal.close'),
            onclick: () => this.closeRecords(),
          }),
        ]),
        this.el('div', { class: 'rec-body' }, [
          this.el('div', { class: 'rec-col' }, [
            this.el('div', { class: 'rec-col-title', text: this.t('record.select') }),
            this.$recList,
          ]),
          this.el('div', { class: 'rec-col wide' }, [
            this.el('div', { class: 'rec-col-title', text: this.t('record.list') }),
            this.$recTitle,
            this.$recMoves,
          ]),
        ]),
      ]),
    ]);
    this.root.appendChild(this.$records);
  }

  showRecords(games) {
    this.visible.records = true;
    this.$recList.innerHTML = '';
    this.$recMoves.innerHTML = '';
    this.$recTitle.textContent = this.t('record.empty');
    (games || []).forEach((gme) => {
      const btn = this.el('button', { class: 'rec-item', type: 'button' }, [
        this.el('span', { class: 'rec-item-name', text: gme.label }),
        this.el('span', { class: 'rec-item-sub', text: gme.plies + (this.getLocale().lang === 'zh' ? ' 手' : ' plies') }),
      ]);
      btn.addEventListener('click', () => {
        Array.prototype.forEach.call(this.$recList.children, (c) => c.classList.remove('is-on'));
        btn.classList.add('is-on');
        this._paintMoves(gme);
      });
      this.$recList.appendChild(btn);
    });
    if ((games || []).length) {
      this.$recList.children[0].classList.add('is-on');
      this._paintMoves(games[0]);
    }
    this._showAttached();
  }

  _paintMoves(gme) {
    this.$recMoves.innerHTML = '';
    this.$recTitle.textContent = this.t('record.hint');
    gme.moves.forEach((txt, i) => {
      const b = this.el('button', { class: 'rec-move', type: 'button', text: (i + 1) + '. ' + txt });
      b.addEventListener('click', () => { if (this.onJumpTo) this.onJumpTo(gme.pace, i); });
      this.$recMoves.appendChild(b);
    });
  }

  closeRecords() {
    this.visible.records = false;
    this._showAttached();
  }

  setBrowse(on) {
    this.$browseBar.classList.toggle('is-on', !!on);
    this.$dock.classList.toggle('is-browse', !!on);
  }

  // ---------------- 状态刷新 ----------------
  onState(snap) {
    this.state = Object.assign({}, this.state, snap);
    if (this.visible.menu) this.refreshMenu();
    if (!this.visible.hud) return;
    const t = this.t;
    const hud = this.getLocale().hud || {};
    this.$turn.textContent = snap.mode === 'browse'
      ? (hud.panelRecord || 'RECORDS')
      : snap.turn === 'ai' ? this.t('hud.turnAI')
        : snap.turn === 'you' ? this.t('hud.turnYou')
          : this.t('hud.turnOver');
    this.$turn.classList.toggle('is-ai', snap.turn === 'ai');
    this.$turn.classList.toggle('is-over', snap.turn === 'win' || snap.turn === 'lose');

    const s = snap.stats || {};
    const none = this.t('hud.none');
    this.$vDepth.textContent = s.depth ? String(s.depth) : none;
    this.$vNodes.textContent = s.nodes ? String(s.nodes) : none;
    this.$vScore.textContent = (s.score === 0 ? none : String(s.score));
    this.$vBest.textContent = s.text ? s.text : none;
    const secs = Math.floor(snap.elapsed || 0);
    this.$vTime.textContent = String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0');
    this.$vPlies.textContent = String(snap.plies || 0);
    this.$vLast.textContent = snap.lastText || none;
    this.$aiStatus.textContent = snap.turn === 'ai' ? this.t('hud.searching')
      : (s.source === 'book' ? (this.t('share.cardHead') ? this.t('hud.idle') : this.t('hud.idle')) : this.t('hud.idle'));
    this.setBrowse(snap.mode === 'browse');

    const soundBtn = this.$dock.querySelectorAll('.dock-btn');
    if (soundBtn.length) {
      const last = soundBtn[soundBtn.length - 2];
      if (last) last.classList.toggle('is-off', !!snap.muted);
    }
  }

  setMuted(muted) {
    this.state.muted = !!muted;
    this.refreshMenu();
    const all = this.$dock.querySelectorAll('.dock-btn');
    Array.prototype.forEach.call(all, (b) => { if (b.textContent === this.t('hud.sound')) b.classList.toggle('is-off', !!muted); });
  }

  setDifficulty(key) {
    this.state.difficulty = key;
    this._refreshDifficulty();
  }

  // ---------------- 海报模式（tools/prep_images.py 截图用） ----------------
  posterMode(kind) {
    this.visible = { splash: false, menu: true, hud: false, result: false, guide: false, share: false, records: false };
    this.root.setAttribute('data-poster', kind || 'poster');
    this._showAttached();
    const card = this.$menu.querySelector('.menu-card');
    if (card) card.classList.add('is-poster');
    const tag = this.el('div', { class: 'poster-tag' }, [
      this.el('div', { class: 'poster-kicker', text: BRAND.site }),
      this.el('div', { class: 'poster-line', text: this.t('share.cardTag') }),
    ]);
    card.appendChild(tag);
    document.body.classList.add('is-poster');
  }
}