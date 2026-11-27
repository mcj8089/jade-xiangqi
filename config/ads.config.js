// =============================================================
// ads.config.js  ·  广告预设（预留 SDK 配置位）
// 支持后续快速接入广告账号：广告位 ID、渠道开关、展示频率控制。
// 当前为占位配置；接入真实广告网络时填写对应 adUnitId 即可。
// =============================================================
export const ADS = {
  // 总开关：false 时全局不展示任何广告
  enabled: true,
  // 默认渠道
  network: 'placeholder',
  // 各广告位配置
  placements: {
    // 激励视频（过关 / 复活）
    rewarded: {
      id: 'PASTE_REWARDED_AD_UNIT_ID',
      enabled: false,
      // 展示频率：每 N 次游戏结束最多 1 次
      maxPerSession: 1,
    },
    // 插屏（结算页）
    interstitial: {
      id: 'PASTE_INTERSTITIAL_AD_UNIT_ID',
      enabled: false,
      // 两次插屏之间最小间隔（毫秒）
      minInterval: 30000,
      // 第几关之后才开始展示
      startAfterLevel: 3,
    },
    // 横幅（常驻底部）
    banner: {
      id: 'PASTE_BANNER_AD_UNIT_ID',
      enabled: false,
    },
  },
  // 频率控制（全局）
  frequency: {
    // 单局内最多展示广告次数
    maxPerGame: 2,
    // 冷却时间（毫秒）
    cooldown: 15000,
  },
};

// 简易频次计数（运行时内存态，可结合 SDK 存档持久化）
export const adState = {
  shownThisGame: 0,
  lastShownAt: 0,
};
