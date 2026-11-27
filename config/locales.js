// =============================================================
// locales.js  ·  多语言文案（英文 / 中文）
// 默认语言为英文；语言由配置控制，游戏内不提供语言切换按钮；
// 同一页面只渲染单一语言，禁止中英文混排（两份文案键集合完全一致）。
// =============================================================
import { DEFAULT_LANG, BRAND, PIECE_GLYPHS, PIECE_GLYPHS_EN } from './game.config.js';

const en = {
  lang: 'en',
  brand: BRAND.gameName.en,
  tagline: BRAND.tagline.en,
  pieceGlyphs: PIECE_GLYPHS_EN,   // 棋子显示字形（英文版）

  load: {
    brand: 'PIPYGAMES',
    title: 'JADE XIANGQI',
    tip: 'Stacking the chips…',
    ai: 'Calibrating the engine',
    ready: 'TAP TO ENTER',
    seal: 'JX',
    sealSub: 'PIPY',
  },

  // 棋盘美术文字（河界题字 + 右下角朱砂印文）——随语言切换，避免页面中英混排
  board: {
    riverL: 'CHU HE',
    riverR: 'HAN JIE',
  },
  sealText: 'JX',            // 棋盘右下角印章印文（拉丁字母组合）

  menu: {
    title: 'JADE XIANGQI',
    sub: 'Traditional Chinese Chess',
    seal: 'JX',              // 菜单徽标印文
    play: 'PLAY',
    guide: 'HOW TO PLAY',
    difficulty: 'DIFFICULTY',
    sideNote: 'You play Red · you move first',
    best: 'Best game: {n} plies',
    sound: 'SOUND',
  },

  dif: { tyro: 'Novice', super: 'Intermediate', master: 'Master' },
  difSub: { tyro: 'Depth 3 · relaxed', super: 'Depth 4 · sharp', master: 'Locked' },

  hud: {
    turnYou: 'Your turn — Red',
    turnAI: 'Engine is thinking…',
    turnOver: 'Game over',
    statusIdle: 'Choose a difficulty to begin',
    panelAi: 'AI ENGINE',
    panelMatch: 'MATCH',
    panelRecord: 'RECORDS',
    depth: 'Depth',
    nodes: 'Nodes',
    score: 'Score',
    bestMove: 'Best move',
    elapsed: 'Time',
    plies: 'Plies',
    lastMove: 'Last move',
    undo: 'UNDO',
    restart: 'RESTART',
    zoom: 'ZOOM',
    guide: 'GUIDE',
    share: 'SHARE',
    sound: 'SOUND',
    searching: 'searching…',
    idle: 'idle',
    none: '—',
  },

  result: {
    win: 'VICTORY',
    lose: 'DEFEAT',
    sealWin: 'WIN',
    sealLose: 'LOSE',
    winBody: 'You captured the black king.',
    loseBody: 'Your king was captured by the engine.',
    again: 'PLAY AGAIN',
    share: 'SHARE',
  },

  modal: {
    ok: 'Confirm',
    cancel: 'Cancel',
    close: 'Close',
    restartTitle: 'Restart the match?',
    restartBody: 'The current position and the move list will be cleared.',
    difTitle: 'Start a new match?',
    difBody: 'Difficulty: {d}',
    zoomTitle: 'Board size',
    zoomBody: 'Switch between the wide and the compact board.',
  },

  guide: {
    title: 'HOW TO PLAY',
    step: 'Step {i} / {n}',
    s1t: 'Pick up a piece',
    s1b: 'Click any red chip. Every legal point lights up with a gold chip marker.',
    s2t: 'Place it down',
    s2b: 'Click a lit point to move. A gold ring marks a point where you can capture.',
    s3t: 'Take the king',
    s3b: 'Capture the black king 將 to win. There is no check rule, so keep your own king safe.',
    s4t: 'The engine answers',
    s4b: 'After your move the engine searches for about half a second and replies. Its analysis appears in the panel.',
    skip: 'SKIP',
    next: 'NEXT',
    start: 'START PLAYING',
  },

  share: {
    title: 'SHARE',
    sub: 'Invite a friend to the board',
    nickname: 'Your nickname (optional)',
    nickPh: 'e.g. HighRoller',
    text: '@{n} invites you to play {g}',
    textNoNick: 'Come and play {g} with me!',
    copy: 'COPY LINK',
    copied: 'COPIED',
    open: 'OPEN',
    native: 'SHARE VIA SYSTEM',
    card: 'SAVE SHARE CARD',
    cardSaved: 'Share card saved',
    cardFailed: 'Share card could not be saved',
    needNick: 'Enter a nickname first',
    tip: 'Mobile opens the system share sheet. Desktop opens the official share page. TikTok / Instagram / YouTube use the share card.',
    cardHead: 'JADE XIANGQI',
    cardTag: 'Traditional Chinese Chess',
    cardFoot: 'pipygames.com',
    scanHint: 'Scan or tap to play',
    close: 'Close',
  },

  toast: {
    wait: 'Wait for the engine…',
    illegal: 'That move is not allowed',
    won: 'You win!',
    lost: 'Defeat',
    zoom: 'Board size: {s}',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    copied: 'Link copied',
    browse: 'Browsing a record — tap MATCH to go back',
    guideDone: 'Enjoy the game',
  },

  zoomPreset: { grand: 'Wide', compact: 'Compact' },

  record: {
    select: 'SELECT A GAME',
    list: 'MOVE LIST',
    sample: 'Sample game {n}',
    empty: 'No record selected',
    hint: 'Click a move to view that position',
    blackFirst: '',
  },

  misc: { offline: 'Local engine', online: 'Pipygames engine' },
};

const zh = {
  lang: 'zh',
  brand: BRAND.gameName.zh,
  tagline: BRAND.tagline.zh,
  pieceGlyphs: PIECE_GLYPHS,      // 棋子显示字形（中文版）

  load: {
    brand: 'PIPYGAMES',
    title: '玉弈象棋',
    tip: '正在码放筹码…',
    ai: '正在校准引擎',
    ready: '点击进入',
    seal: '玉',
    sealSub: '弈',
  },

  // 棋盘美术文字（河界题字 + 右下角朱砂印文）——随语言切换，避免页面中英混排
  board: {
    riverL: '楚河',
    riverR: '漢界',
  },
  sealText: '玉弈',          // 棋盘右下角印章印文（竖排篆意）

  menu: {
    title: '玉弈象棋',
    sub: '经典中国象棋',
    seal: '弈',              // 菜单徽标印文
    play: '开始对弈',
    guide: '玩法引导',
    difficulty: '难度',
    sideNote: '你执红先行',
    best: '最佳对局：{n} 手',
    sound: '音效',
  },

  dif: { tyro: '新手水平', super: '中级水平', master: '大师水平' },
  difSub: { tyro: '深度 3 · 轻松', super: '深度 4 · 凌厉', master: '未开放' },

  hud: {
    turnYou: '轮到你 · 红方',
    turnAI: '引擎思考中…',
    turnOver: '对局结束',
    statusIdle: '请选择难度开始对弈',
    panelAi: 'AI 引擎',
    panelMatch: '对局',
    panelRecord: '棋谱',
    depth: '搜索深度',
    nodes: '搜索分支',
    score: '局面评分',
    bestMove: '最佳着法',
    elapsed: '用时',
    plies: '手数',
    lastMove: '上一步',
    undo: '悔棋',
    restart: '重新开始',
    zoom: '放大棋局',
    guide: '引导',
    share: '分享',
    sound: '音效',
    searching: '搜索中…',
    idle: '待机',
    none: '—',
  },

  result: {
    win: '胜',
    lose: '负',
    sealWin: '胜',
    sealLose: '负',
    winBody: '你吃掉了黑方的将。',
    loseBody: '你的帅被引擎吃掉了。',
    again: '再来一局',
    share: '分享',
  },

  modal: {
    ok: '确定',
    cancel: '取消',
    close: '关闭',
    restartTitle: '是否重新开始？',
    restartBody: '当前局面与棋谱记录将被清空。',
    difTitle: '开始新的对局？',
    difBody: '难度：{d}',
    zoomTitle: '棋盘尺寸',
    zoomBody: '在宽幅与紧凑棋盘之间切换。',
  },

  guide: {
    title: '玩法引导',
    step: '第 {i} / {n} 步',
    s1t: '点选棋子',
    s1b: '点击任意红方筹码，可走的位置会亮起金色筹码标记。',
    s2t: '落子',
    s2b: '点击亮起的着点即可走子；金色圆环表示该点可以吃子。',
    s3t: '吃掉老将',
    s3b: '吃掉黑方的将即可获胜。本作没有将军规则，请务必守住自己的帅。',
    s4t: '引擎应招',
    s4b: '你落子后，引擎约半秒内应招，右侧面板会展示它的搜索深度、分支与评分。',
    skip: '跳过',
    next: '下一步',
    start: '开始对弈',
  },

  share: {
    title: '分享',
    sub: '邀请好友来对弈',
    nickname: '你的昵称（可留空）',
    nickPh: '例如：豪客',
    text: '@{n} 邀请你来玩 {g}',
    textNoNick: '来和我下一局 {g} 吧！',
    copy: '复制链接',
    copied: '已复制',
    open: '打开',
    native: '调用系统分享',
    card: '保存分享卡片',
    cardSaved: '分享卡片已保存',
    cardFailed: '分享卡片保存失败',
    needNick: '请先填写昵称',
    tip: '移动端调用系统分享面板；桌面端打开官方分享页；TikTok / Instagram / YouTube 使用分享卡片。',
    cardHead: '玉弈象棋',
    cardTag: '经典中国象棋',
    cardFoot: 'pipygames.com',
    scanHint: '扫码或点击即可游玩',
    close: '关闭',
  },

  toast: {
    wait: '请等待引擎应招…',
    illegal: '不能这么走哦',
    won: '你赢了！',
    lost: '很遗憾，你输了',
    zoom: '棋盘尺寸：{s}',
    soundOn: '音效已开启',
    soundOff: '音效已关闭',
    copied: '链接已复制',
    browse: '正在浏览棋谱 — 点击「对局」返回',
    guideDone: '开始享受对局吧',
  },

  zoomPreset: { grand: '宽幅', compact: '紧凑' },

  record: {
    select: '选择棋谱',
    list: '着法列表',
    sample: '示例棋谱 {n}',
    empty: '未选择棋谱',
    hint: '点击任意着法可跳到该局面',
    blackFirst: '',
  },

  misc: { offline: '本地引擎', online: 'Pipygames 引擎' },
};

export const LOCALES = { en, zh };

// 取指定语言的文案对象；缺失时回退默认语言（不会发生混排：
// 两份文案键集合一致，且回退按整份对象回退）。
export function getLocale(lang) {
  return LOCALES[lang] || LOCALES[DEFAULT_LANG];
}

// 极简模板：仅替换 {key} 占位符
export function format(str, params) {
  if (!params) return str;
  return String(str).replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? String(params[k]) : m));
}

// 点号取值：t('hud.undo') / t('dif.tyro')
export function pick(locale, path) {
  const parts = String(path).split('.');
  let node = locale;
  for (const p of parts) {
    if (node == null) return path;
    node = node[p];
  }
  return node == null ? path : node;
}