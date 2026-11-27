// =============================================================
// levels.js  ·  难度档位（严格沿用原作三档按钮）
// 原作按钮：新手水平 / 中级水平 / 大师水平（disabled），
// 对应 AI 搜索深度 3 / 4 / —（disabled 保留占位，不可选）。
// 本文件只负责档位定义与查询，不改变任何玩法数值。
// =============================================================
import { RULES } from './game.config.js';

export const DIFFICULTIES = [
  { key: 'tyro',   depth: RULES.depthTyro,   labelKey: 'dif.tyro',   subKey: 'difSub.tyro',   enabled: true },
  { key: 'super',  depth: RULES.depthSuper,  labelKey: 'dif.super',  subKey: 'difSub.super',  enabled: true },
  { key: 'master', depth: RULES.depthMaster, labelKey: 'dif.master', subKey: 'difSub.master', enabled: false },
];

export const DEFAULT_DIFFICULTY = 'tyro';

export function difficultyByKey(key) {
  return DIFFICULTIES.find((d) => d.key === key) || DIFFICULTIES[0];
}

export function difficultyLabel(level, locale) {
  const item = difficultyByKey(level);
  return (locale && locale.dif && locale.dif[item.key]) || item.key;
}