// =============================================================
// src/game/ai.js  ·  AI 引擎
// 1:1 移植对标原作的「开局库 + alpha-beta 极大极小搜索」：
//  - 开局库：原作 com.gambit（本工程随附的标准象棋开局着法数据），
//    按「当前着法串前缀匹配 → 随机取一条的下一手」选择着法；
//    一旦无匹配即清空开局库，转入全量搜索（与原作一致）。
//  - 搜索：getAlphaBeta（负极大值 + alpha-beta 剪枝），
//    深度由难度档位决定（原作 新手 3 / 中级 4），根节点无最佳着法时
//    回退深度 2；长将着法由 arena.isFoul 排除。
//  - 评价：evaluate（棋子价值表 × 阵营），吃将 = 8888 分。
// =============================================================
import { RULES } from '../../config/game.config.js';
import { arr2Clone, getMoves, evaluate, createMove } from './rules.js';
import { OPENING_BOOK } from './opening-book.js';

// 开局库：与对标原版同样的数据结构（空格分隔的着法串数组）。
// 过滤规则等价于原作运行时的实际效果：仅保留纯数字、长度为 4 的倍数的着法串
// （原作数据中混入的非法串因前缀永不匹配而被忽略，这里提前剔除）。
export const BOOK = OPENING_BOOK.split(' ').filter(
  (s) => /^[0-9]+$/.test(s) && s.length % 4 === 0 && s.length > 0
);

// AI 内部状态（等价原作 AI.treeDepth / AI.number）
export const AI = { treeDepth: RULES.depthTyro, number: 0 };

// -------------------------------------------------------------
// alpha-beta 搜索（原作 AI.getAlphaBeta，逐行一致）
// A：当前下界 / B：当前上界 / depth：剩余层数 / map：局面 / my：行棋方
// -------------------------------------------------------------
export function getAlphaBeta(A, B, depth, map, my, arena) {
  if (depth === 0) {
    return { value: evaluate(map, my, arena.mans, arena) };
  }
  const moves = getMoves(map, my, arena);
  let key;
  let newX;
  let newY;
  let rootKey;
  for (let i = 0; i < moves.length; i++) {
    const move = moves[i];
    key = move[4];
    const oldX = move[0];
    const oldY = move[1];
    newX = move[2];
    newY = move[3];
    const clearKey = map[newY][newX] || '';

    map[newY][newX] = key;
    delete map[oldY][oldX];
    arena.mans[key].x = newX;
    arena.mans[key].y = newY;

    if (clearKey === 'j0' || clearKey === 'J0') {
      // 被吃老将：撤销该着法并直接返回胜利分
      arena.mans[key].x = oldX;
      arena.mans[key].y = oldY;
      map[oldY][oldX] = key;
      delete map[newY][newX];
      if (clearKey) map[newY][newX] = clearKey;
      return { key, x: newX, y: newY, value: RULES.winValue };
    } else {
      const val = -getAlphaBeta(-B, -A, depth - 1, map, -my, arena).value;
      // 撤销该着法
      arena.mans[key].x = oldX;
      arena.mans[key].y = oldY;
      map[oldY][oldX] = key;
      delete map[newY][newX];
      if (clearKey) map[newY][newX] = clearKey;

      if (val >= B) {
        return { key, x: newX, y: newY, value: B };
      }
      if (val > A) {
        A = val;
        if (AI.treeDepth === depth) rootKey = { key, x: newX, y: newY, value: A };
      }
    }
  }
  if (AI.treeDepth === depth) {
    // 已经递归回根：无最佳着法说明无子可动（原作返回 false）
    if (!rootKey) return false;
    return rootKey;
  }
  return { key, x: newX, y: newY, value: A };
}

// -------------------------------------------------------------
// AI 首手（原作 AI.init）
// 返回 { move:[x,y,newX,newY], fromBook, depth, nodes, score, ms, text }
// move = null 表示无着法可走（开局被将死，对应原作 showWin(1)）
// -------------------------------------------------------------
export function aiInit(arena) {
  const pace = arena.pace.join('');
  const bill = arena.historyBill || BOOK;

  // —— 先查开局库（原作逻辑）——
  if (bill.length) {
    const len = pace.length;
    const arr = [];
    for (let i = 0; i < bill.length; i++) {
      if (bill[i].slice(0, len) === pace) arr.push(bill[i]);
    }
    if (arr.length) {
      const inx = Math.floor(Math.random() * arr.length);
      arena.historyBill = arr;
      const str = arr[inx].slice(len, len + 4);
      return {
        move: str.split('').map((c) => parseInt(c, 10)),
        fromBook: true,
        depth: 0,
        nodes: 0,
        score: 0,
        ms: 0,
        text: '',
        bookSize: arr.length,
      };
    }
    arena.historyBill = [];
  }

  // —— 开局库无匹配：全量搜索 ——
  const initTime = Date.now();
  AI.treeDepth = arena.depth;
  AI.number = 0;
  arena.nodes = 0;
  // 还原原作「马腿/象眼读取根局面 play.map」的语义：
  // 搜索在 arena.map 的克隆上进行，因此 arena.map 始终是未改动的根局面。
  arena.legMap = arena.map;

  let val = getAlphaBeta(-RULES.alphaBound, RULES.alphaBound, AI.treeDepth, arr2Clone(arena.map), arena.my, arena);

  if (!val || val.value === -RULES.winValue) {
    // 原作兜底：根节点无着法/必败时回退深度 2
    AI.treeDepth = RULES.depthFallback;
    val = getAlphaBeta(-RULES.alphaBound, RULES.alphaBound, AI.treeDepth, arr2Clone(arena.map), arena.my, arena);
  }

  arena.legMap = null;

  if (val && val.value !== -RULES.winValue) {
    const man = arena.mans[val.key];
    const ms = Date.now() - initTime;
    const text = createMove(arr2Clone(arena.map), man.x, man.y, val.x, val.y, arena.mans);
    return {
      move: [man.x, man.y, val.x, val.y],
      fromBook: false,
      depth: AI.treeDepth,
      nodes: arena.nodes,
      score: val.value,
      ms,
      text,
    };
  }
  return { move: null, fromBook: false, depth: AI.treeDepth, nodes: arena.nodes, score: 0, ms: Date.now() - initTime, text: '' };
}