// =============================================================
// src/game/rules.js  ·  中国象棋规则内核
// 1:1 移植对标原作的判定逻辑（除工程化封装外，算法、遍历顺序、
// 越界/阻挡判定、价值表、着法文本全部与原作逐行一致）。
//
// 移植说明（保证 AI 决策路径与原作完全相同）：
//  1. 原作中的全局对象 play.map / com.mans / AI.treeDepth 改为显式
//     传入的 arena，读写语义与调用次序保持不变。
//  2. 原作 bylaw.m（马腿）与 bylaw.x（象眼）读取的是「根局面」
//     play.map 而非传入 map；本移植以 legMap 形参还原该语义：
//     对局时 legMap === 当前局面，搜索时 === 根局面快照。
//  3. 原作 bylaw.j（将）的对脸判定读 com.mans 中记录的将/帅坐标，
//     这些坐标在搜索过程中由 getMapAllMan 同步（含滞后效应），
//     同样按原样保留。
//  4. 原作不存在「过滤自将着法」的逻辑：胜负只由「吃掉老将」判定
//     （无将军规则），价值表 8888 用于将所在的九宫内格。
// =============================================================
import { PIECE_GLYPHS, PIECE_GLYPHS_EN } from '../../config/game.config.js';

// -------------------------------------------------------------
// 棋子价值表（原作 com.value，逐值保持一致）
// 行序 = 棋盘从上到下；红方（1）用原表，黑方（-1）用倒置表。
// -------------------------------------------------------------
const VALUE_RAW = {
  c: [
    [206, 208, 207, 213, 214, 213, 207, 208, 206],
    [206, 212, 209, 216, 233, 216, 209, 212, 206],
    [206, 208, 207, 214, 216, 214, 207, 208, 206],
    [206, 213, 213, 216, 216, 216, 213, 213, 206],
    [208, 211, 211, 214, 215, 214, 211, 211, 208],
    [208, 212, 212, 214, 215, 214, 212, 212, 208],
    [204, 209, 204, 212, 214, 212, 204, 209, 204],
    [198, 208, 204, 212, 212, 212, 204, 208, 198],
    [200, 208, 206, 212, 200, 212, 206, 208, 200],
    [194, 206, 204, 212, 200, 212, 204, 206, 194],
  ],
  m: [
    [90, 90, 90, 96, 90, 96, 90, 90, 90],
    [90, 96, 103, 97, 94, 97, 103, 96, 90],
    [92, 98, 99, 103, 99, 103, 99, 98, 92],
    [93, 108, 100, 107, 100, 107, 100, 108, 93],
    [90, 100, 99, 103, 104, 103, 99, 100, 90],
    [90, 98, 101, 102, 103, 102, 101, 98, 90],
    [92, 94, 98, 95, 98, 95, 98, 94, 92],
    [93, 92, 94, 95, 92, 95, 94, 92, 93],
    [85, 90, 92, 93, 78, 93, 92, 90, 85],
    [88, 85, 90, 88, 90, 88, 90, 85, 88],
  ],
  x: [
    [0, 0, 20, 0, 0, 0, 20, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 23, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 20, 0, 0, 0, 20, 0, 0],
    [0, 0, 20, 0, 0, 0, 20, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [18, 0, 0, 0, 23, 0, 0, 0, 18],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 20, 0, 0, 0, 20, 0, 0],
  ],
  s: [
    [0, 0, 0, 20, 0, 20, 0, 0, 0],
    [0, 0, 0, 0, 23, 0, 0, 0, 0],
    [0, 0, 0, 20, 0, 20, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 20, 0, 20, 0, 0, 0],
    [0, 0, 0, 0, 23, 0, 0, 0, 0],
    [0, 0, 0, 20, 0, 20, 0, 0, 0],
  ],
  j: [
    [0, 0, 0, 8888, 8888, 8888, 0, 0, 0],
    [0, 0, 0, 8888, 8888, 8888, 0, 0, 0],
    [0, 0, 0, 8888, 8888, 8888, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 8888, 8888, 8888, 0, 0, 0],
    [0, 0, 0, 8888, 8888, 8888, 0, 0, 0],
    [0, 0, 0, 8888, 8888, 8888, 0, 0, 0],
  ],
  p: [
    [100, 100, 96, 91, 90, 91, 96, 100, 100],
    [98, 98, 96, 92, 89, 92, 96, 98, 98],
    [97, 97, 96, 91, 92, 91, 96, 97, 97],
    [96, 99, 99, 98, 100, 98, 99, 99, 96],
    [96, 96, 96, 96, 100, 96, 96, 96, 96],
    [95, 96, 99, 96, 100, 96, 99, 96, 95],
    [96, 96, 96, 96, 96, 96, 96, 96, 96],
    [97, 96, 100, 99, 101, 99, 100, 96, 97],
    [96, 97, 98, 98, 98, 98, 98, 97, 96],
    [96, 96, 97, 99, 99, 99, 97, 96, 96],
  ],
  z: [
    [9, 9, 9, 11, 13, 11, 9, 9, 9],
    [19, 24, 34, 42, 44, 42, 34, 24, 19],
    [19, 24, 32, 37, 37, 37, 32, 24, 19],
    [19, 23, 27, 29, 30, 29, 27, 23, 19],
    [14, 18, 20, 27, 29, 27, 20, 18, 14],
    [7, 0, 13, 0, 16, 0, 13, 0, 7],
    [7, 0, 7, 0, 15, 0, 7, 0, 7],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
  ],
};

// 黑方为红方价值表的倒置（原作 com.value.C/M/P/Z 为 reverse，X/S/J 同表）
const reverseTable = (t) => t.slice().reverse().map((row) => row.slice());

export const VALUE = {
  c: VALUE_RAW.c,
  m: VALUE_RAW.m,
  x: VALUE_RAW.x,
  s: VALUE_RAW.s,
  j: VALUE_RAW.j,
  p: VALUE_RAW.p,
  z: VALUE_RAW.z,
  C: reverseTable(VALUE_RAW.c),
  M: reverseTable(VALUE_RAW.m),
  X: VALUE_RAW.x,
  S: VALUE_RAW.s,
  J: VALUE_RAW.j,
  P: reverseTable(VALUE_RAW.p),
  Z: reverseTable(VALUE_RAW.z),
};

// -------------------------------------------------------------
// 棋子定义（原作 com.args）：bl = 走法函数键，my = 阵营，value = 价值表
// text 为显示字形（红方 俥傌相仕帥炮兵 / 黑方 車馬象士將砲卒），仅用于显示
// -------------------------------------------------------------
export const ARGS = {
  c: { bl: 'c', my: 1, value: VALUE.c, text: PIECE_GLYPHS.c },
  m: { bl: 'm', my: 1, value: VALUE.m, text: PIECE_GLYPHS.m },
  x: { bl: 'x', my: 1, value: VALUE.x, text: PIECE_GLYPHS.x },
  s: { bl: 's', my: 1, value: VALUE.s, text: PIECE_GLYPHS.s },
  j: { bl: 'j', my: 1, value: VALUE.j, text: PIECE_GLYPHS.j },
  p: { bl: 'p', my: 1, value: VALUE.p, text: PIECE_GLYPHS.p },
  z: { bl: 'z', my: 1, value: VALUE.z, text: PIECE_GLYPHS.z },

  C: { bl: 'c', my: -1, value: VALUE.C, text: PIECE_GLYPHS.C },
  M: { bl: 'm', my: -1, value: VALUE.M, text: PIECE_GLYPHS.M },
  X: { bl: 'x', my: -1, value: VALUE.X, text: PIECE_GLYPHS.X },
  S: { bl: 's', my: -1, value: VALUE.S, text: PIECE_GLYPHS.S },
  J: { bl: 'j', my: -1, value: VALUE.J, text: PIECE_GLYPHS.J },
  P: { bl: 'p', my: -1, value: VALUE.P, text: PIECE_GLYPHS.P },
  Z: { bl: 'z', my: -1, value: VALUE.Z, text: PIECE_GLYPHS.Z },
};

// -------------------------------------------------------------
// 初始局面（原作 com.initMap）
// -------------------------------------------------------------
export function initMap() {
  return [
    ['C0', 'M0', 'X0', 'S0', 'J0', 'S1', 'X1', 'M1', 'C1'],
    [undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined],
    [undefined, 'P0', undefined, undefined, undefined, undefined, undefined, 'P1', undefined],
    ['Z0', undefined, 'Z1', undefined, 'Z2', undefined, 'Z3', undefined, 'Z4'],
    [undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined],
    [undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined],
    ['z0', undefined, 'z1', undefined, 'z2', undefined, 'z3', undefined, 'z4'],
    [undefined, 'p0', undefined, undefined, undefined, undefined, undefined, 'p1', undefined],
    [undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined],
    ['c0', 'm0', 'x0', 's0', 'j0', 's1', 'x1', 'm1', 'c1'],
  ];
}

// 二维数组克隆（原作 com.arr2Clone）
export function arr2Clone(arr) {
  const out = [];
  for (let i = 0; i < arr.length; i++) out[i] = arr[i].slice();
  return out;
}

// 生成棋子实例（原作 com.class.Man）
export function createMan(key) {
  const pater = key.slice(0, 1);
  const o = ARGS[pater];
  return {
    key,
    pater,
    my: o.my,
    text: o.text,
    value: o.value,
    bl: o.bl,
    x: 0,
    y: 0,
    isShow: true,
    alpha: 1,
    ps: [],
  };
}

// 依据局面生成棋子集合（原作 com.createMans）
export function createMans(map) {
  const mans = {};
  for (let i = 0; i < map.length; i++) {
    for (let n = 0; n < map[i].length; n++) {
      const key = map[i][n];
      if (key) {
        const man = createMan(key);
        man.x = n;
        man.y = i;
        mans[key] = man;
      }
    }
  }
  return mans;
}

// 同步棋子坐标（原作 AI.getMapAllMan）
export function getMapAllMan(map, my, mans, out) {
  const list = out || [];
  list.length = 0;
  for (let i = 0; i < map.length; i++) {
    for (let n = 0; n < map[i].length; n++) {
      const key = map[i][n];
      if (key && mans[key].my === my) {
        mans[key].x = n;
        mans[key].y = i;
        list.push(mans[key]);
      }
    }
  }
  return list;
}

// 目标点是否在着法列表中（原作 play.indexOfPs）
export function indexOfPs(ps, xy) {
  for (let i = 0; i < ps.length; i++) {
    if (ps[i][0] === xy[0] && ps[i][1] === xy[1]) return true;
  }
  return false;
}

// -------------------------------------------------------------
// 走法生成：原作 com.bylaw.*（逐行一致）
// legMap = 阻挡判定所参照的局面（还原原作读取 play.map 的行为）
// -------------------------------------------------------------
function occupiedByOther(key, my, mans) {
  return !mans[key] || mans[key].my !== my;
}

// 车
export function bylawC(x, y, map, my, mans) {
  const d = [];
  for (let i = x - 1; i >= 0; i--) {
    if (map[y][i]) {
      if (mans[map[y][i]].my !== my) d.push([i, y]);
      break;
    } else d.push([i, y]);
  }
  for (let i = x + 1; i <= 8; i++) {
    if (map[y][i]) {
      if (mans[map[y][i]].my !== my) d.push([i, y]);
      break;
    } else d.push([i, y]);
  }
  for (let i = y - 1; i >= 0; i--) {
    if (map[i][x]) {
      if (mans[map[i][x]].my !== my) d.push([x, i]);
      break;
    } else d.push([x, i]);
  }
  for (let i = y + 1; i <= 9; i++) {
    if (map[i][x]) {
      if (mans[map[i][x]].my !== my) d.push([x, i]);
      break;
    } else d.push([x, i]);
  }
  return d;
}

// 马（马腿以 legMap 判定 —— 原作读取 play.map）
export function bylawM(x, y, map, my, mans, legMap) {
  const d = [];
  if (y - 2 >= 0 && x + 1 <= 8 && !legMap[y - 1][x] && occupiedByOther(map[y - 2][x + 1], my, mans)) d.push([x + 1, y - 2]);
  if (y - 1 >= 0 && x + 2 <= 8 && !legMap[y][x + 1] && occupiedByOther(map[y - 1][x + 2], my, mans)) d.push([x + 2, y - 1]);
  if (y + 1 <= 9 && x + 2 <= 8 && !legMap[y][x + 1] && occupiedByOther(map[y + 1][x + 2], my, mans)) d.push([x + 2, y + 1]);
  if (y + 2 <= 9 && x + 1 <= 8 && !legMap[y + 1][x] && occupiedByOther(map[y + 2][x + 1], my, mans)) d.push([x + 1, y + 2]);
  if (y + 2 <= 9 && x - 1 >= 0 && !legMap[y + 1][x] && occupiedByOther(map[y + 2][x - 1], my, mans)) d.push([x - 1, y + 2]);
  if (y + 1 <= 9 && x - 2 >= 0 && !legMap[y][x - 1] && occupiedByOther(map[y + 1][x - 2], my, mans)) d.push([x - 2, y + 1]);
  if (y - 1 >= 0 && x - 2 >= 0 && !legMap[y][x - 1] && occupiedByOther(map[y - 1][x - 2], my, mans)) d.push([x - 2, y - 1]);
  if (y - 2 >= 0 && x - 1 >= 0 && !legMap[y - 1][x] && occupiedByOther(map[y - 2][x - 1], my, mans)) d.push([x - 1, y - 2]);
  return d;
}

// 相 / 象（象眼以 legMap 判定 —— 原作读取 play.map）
export function bylawX(x, y, map, my, mans, legMap) {
  const d = [];
  if (my === 1) {
    if (y + 2 <= 9 && x + 2 <= 8 && !legMap[y + 1][x + 1] && occupiedByOther(map[y + 2][x + 2], my, mans)) d.push([x + 2, y + 2]);
    if (y + 2 <= 9 && x - 2 >= 0 && !legMap[y + 1][x - 1] && occupiedByOther(map[y + 2][x - 2], my, mans)) d.push([x - 2, y + 2]);
    if (y - 2 >= 5 && x + 2 <= 8 && !legMap[y - 1][x + 1] && occupiedByOther(map[y - 2][x + 2], my, mans)) d.push([x + 2, y - 2]);
    if (y - 2 >= 5 && x - 2 >= 0 && !legMap[y - 1][x - 1] && occupiedByOther(map[y - 2][x - 2], my, mans)) d.push([x - 2, y - 2]);
  } else {
    if (y + 2 <= 4 && x + 2 <= 8 && !legMap[y + 1][x + 1] && occupiedByOther(map[y + 2][x + 2], my, mans)) d.push([x + 2, y + 2]);
    if (y + 2 <= 4 && x - 2 >= 0 && !legMap[y + 1][x - 1] && occupiedByOther(map[y + 2][x - 2], my, mans)) d.push([x - 2, y + 2]);
    if (y - 2 >= 0 && x + 2 <= 8 && !legMap[y - 1][x + 1] && occupiedByOther(map[y - 2][x + 2], my, mans)) d.push([x + 2, y - 2]);
    if (y - 2 >= 0 && x - 2 >= 0 && !legMap[y - 1][x - 1] && occupiedByOther(map[y - 2][x - 2], my, mans)) d.push([x - 2, y - 2]);
  }
  return d;
}

// 士
export function bylawS(x, y, map, my, mans) {
  const d = [];
  if (my === 1) {
    if (y + 1 <= 9 && x + 1 <= 5 && occupiedByOther(map[y + 1][x + 1], my, mans)) d.push([x + 1, y + 1]);
    if (y + 1 <= 9 && x - 1 >= 3 && occupiedByOther(map[y + 1][x - 1], my, mans)) d.push([x - 1, y + 1]);
    if (y - 1 >= 7 && x + 1 <= 5 && occupiedByOther(map[y - 1][x + 1], my, mans)) d.push([x + 1, y - 1]);
    if (y - 1 >= 7 && x - 1 >= 3 && occupiedByOther(map[y - 1][x - 1], my, mans)) d.push([x - 1, y - 1]);
  } else {
    if (y + 1 <= 2 && x + 1 <= 5 && occupiedByOther(map[y + 1][x + 1], my, mans)) d.push([x + 1, y + 1]);
    if (y + 1 <= 2 && x - 1 >= 3 && occupiedByOther(map[y + 1][x - 1], my, mans)) d.push([x - 1, y + 1]);
    if (y - 1 >= 0 && x + 1 <= 5 && occupiedByOther(map[y - 1][x + 1], my, mans)) d.push([x + 1, y - 1]);
    if (y - 1 >= 0 && x - 1 >= 3 && occupiedByOther(map[y - 1][x - 1], my, mans)) d.push([x - 1, y - 1]);
  }
  return d;
}

// 将 / 帅（含对脸判定，读 mans 中记录的将帅坐标 —— 原作行为）
export function bylawJ(x, y, map, my, mans) {
  const d = [];
  const j0 = mans['j0'];
  const J0 = mans['J0'];
  // 原作 IIFE：以将/帅当前记录坐标判定中间是否无子
  const isNull = (() => {
    const y1 = j0.y;
    const x1 = J0.x;
    const y2 = J0.y;
    for (let i = y1 - 1; i > y2; i--) {
      if (map[i][x1]) return false;
    }
    return true;
  })();

  if (my === 1) {
    if (y + 1 <= 9 && occupiedByOther(map[y + 1][x], my, mans)) d.push([x, y + 1]);
    if (y - 1 >= 7 && occupiedByOther(map[y - 1][x], my, mans)) d.push([x, y - 1]);
    if (j0.x === J0.x && isNull) d.push([J0.x, J0.y]);
  } else {
    if (y + 1 <= 2 && occupiedByOther(map[y + 1][x], my, mans)) d.push([x, y + 1]);
    if (y - 1 >= 0 && occupiedByOther(map[y - 1][x], my, mans)) d.push([x, y - 1]);
    if (j0.x === J0.x && isNull) d.push([j0.x, j0.y]);
  }
  if (x + 1 <= 5 && occupiedByOther(map[y][x + 1], my, mans)) d.push([x + 1, y]);
  if (x - 1 >= 3 && occupiedByOther(map[y][x - 1], my, mans)) d.push([x - 1, y]);
  return d;
}

// 炮
export function bylawP(x, y, map, my, mans) {
  const d = [];
  let n = 0;
  for (let i = x - 1; i >= 0; i--) {
    if (map[y][i]) {
      if (n === 0) { n++; continue; }
      else { if (mans[map[y][i]].my !== my) d.push([i, y]); break; }
    } else { if (n === 0) d.push([i, y]); }
  }
  n = 0;
  for (let i = x + 1; i <= 8; i++) {
    if (map[y][i]) {
      if (n === 0) { n++; continue; }
      else { if (mans[map[y][i]].my !== my) d.push([i, y]); break; }
    } else { if (n === 0) d.push([i, y]); }
  }
  n = 0;
  for (let i = y - 1; i >= 0; i--) {
    if (map[i][x]) {
      if (n === 0) { n++; continue; }
      else { if (mans[map[i][x]].my !== my) d.push([x, i]); break; }
    } else { if (n === 0) d.push([x, i]); }
  }
  n = 0;
  for (let i = y + 1; i <= 9; i++) {
    if (map[i][x]) {
      if (n === 0) { n++; continue; }
      else { if (mans[map[i][x]].my !== my) d.push([x, i]); break; }
    } else { if (n === 0) d.push([x, i]); }
  }
  return d;
}

// 兵 / 卒
export function bylawZ(x, y, map, my, mans) {
  const d = [];
  if (my === 1) {
    if (y - 1 >= 0 && occupiedByOther(map[y - 1][x], my, mans)) d.push([x, y - 1]);
    if (x + 1 <= 8 && y <= 4 && occupiedByOther(map[y][x + 1], my, mans)) d.push([x + 1, y]);
    if (x - 1 >= 0 && y <= 4 && occupiedByOther(map[y][x - 1], my, mans)) d.push([x - 1, y]);
  } else {
    if (y + 1 <= 9 && occupiedByOther(map[y + 1][x], my, mans)) d.push([x, y + 1]);
    if (x + 1 <= 8 && y >= 6 && occupiedByOther(map[y][x + 1], my, mans)) d.push([x + 1, y]);
    if (x - 1 >= 0 && y >= 6 && occupiedByOther(map[y][x - 1], my, mans)) d.push([x - 1, y]);
  }
  return d;
}

// 走法分发（原作 com.bylaw[o.bl]）
export function bylaw(bl, x, y, map, my, mans, legMap) {
  switch (bl) {
    case 'c': return bylawC(x, y, map, my, mans);
    case 'm': return bylawM(x, y, map, my, mans, legMap);
    case 'x': return bylawX(x, y, map, my, mans, legMap);
    case 's': return bylawS(x, y, map, my, mans);
    case 'j': return bylawJ(x, y, map, my, mans);
    case 'p': return bylawP(x, y, map, my, mans);
    case 'z': return bylawZ(x, y, map, my, mans);
    default: return [];
  }
}

// 棋子着法（原作 com.class.Man.prototype.bl）
// legMap 缺省为当前局面（对局中二者一致）；AI 搜索时传入根局面快照
export function manBl(man, map, mans, legMap) {
  return bylaw(man.bl, man.x, man.y, map, man.my, mans, legMap || map);
}

// -------------------------------------------------------------
// 生成某方全部着法（原作 AI.getMoves，仅排除长将着法，不过滤自将）
// 返回 [x, y, newX, newY, key]
// -------------------------------------------------------------
export function getMoves(map, my, arena) {
  const manArr = getMapAllMan(map, my, arena.mans, arena._manBuf);
  const moves = [];
  const foul = arena.isFoul;
  for (let i = 0; i < manArr.length; i++) {
    const man = manArr[i];
    const val = bylaw(man.bl, man.x, man.y, map, man.my, arena.mans, arena.legMap || map);
    for (let n = 0; n < val.length; n++) {
      const x = man.x;
      const y = man.y;
      const newX = val[n][0];
      const newY = val[n][1];
      if (foul[0] != x || foul[1] != y || foul[2] != newX || foul[3] != newY) {
        moves.push([x, y, newX, newY, man.key]);
      }
    }
  }
  return moves;
}

// -------------------------------------------------------------
// 局面评价（原作 AI.evaluate）：双方棋子价值差 × 行棋方
// -------------------------------------------------------------
export function evaluate(map, my, mans, arena) {
  let val = 0;
  for (let i = 0; i < map.length; i++) {
    for (let n = 0; n < map[i].length; n++) {
      const key = map[i][n];
      if (key) val += mans[key].value[i][n] * mans[key].my;
    }
  }
  if (arena) arena.nodes++;
  return val * my;
}

// -------------------------------------------------------------
// 长将检测（原作 play.checkFoul）
// -------------------------------------------------------------
export function checkFoul(pace) {
  const p = pace;
  const len = p.length;
  if (len > 11 && p[len - 1] === p[len - 5] && p[len - 5] === p[len - 9]) {
    return p[len - 4].split('');
  }
  return false;
}

// -------------------------------------------------------------
// 着法文本（原作 com.createMove，用于棋谱与 AI 结果面板）
// -------------------------------------------------------------
// 记谱语言（只影响显示文本，不参与任何判定）：
//   'zh' 中文记谱（炮二平五）  'en' 英文记谱（C2=5，通用 WXF 记法的符号形式）
// 结构、档位编号与方向语义与中文记谱完全一一对应，仅替换文字与符号。
let NOTATION_LANG = 'zh';

export function setNotationLang(lang) {
  NOTATION_LANG = lang === 'en' ? 'en' : 'zh';
}

const NUM_ZH_RED = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const NUM_ZH_BLACK = ['１', '２', '３', '４', '５', '６', '７', '８', '９', '10'];
const NUM_EN = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

export function createMove(map, x, y, newX, newY, mans) {
  const en = NOTATION_LANG === 'en';
  let h = '';
  const man = mans[map[y][x]];
  h += en ? (PIECE_GLYPHS_EN[man.pater] || man.text) : man.text;
  map[newY][newX] = map[y][x];
  delete map[y][x];
  const flat = en ? '=' : '平';     // 横走
  const push = en ? '+' : '进';     // 前进
  const back = en ? '-' : '退';     // 后退
  if (man.my === 1) {
    const num = en ? NUM_EN : NUM_ZH_RED;
    newX = 8 - newX;
    h += num[8 - x];
    const slanted = man.pater === 'm' || man.pater === 's' || man.pater === 'x';
    if (newY > y) {
      h += back;
      if (slanted) h += num[newX];
      else h += num[newY - y - 1];
    } else if (newY < y) {
      h += push;
      if (slanted) h += num[newX];
      else h += num[y - newY - 1];
    } else {
      h += flat;
      h += num[newX];
    }
  } else {
    const num = en ? NUM_EN : NUM_ZH_BLACK;
    h += num[x];
    const slanted = man.pater === 'M' || man.pater === 'S' || man.pater === 'X';
    if (newY > y) {
      h += push;
      if (slanted) h += num[newX];
      else h += num[newY - y - 1];
    } else if (newY < y) {
      h += back;
      if (slanted) h += num[newX];
      else h += num[y - newY - 1];
    } else {
      h += flat;
      h += num[newX];
    }
  }
  return h;
}

// -------------------------------------------------------------
// Arena：对局 + 搜索共享的可变状态（原作 play / com / AI 全局量的等价物）
// -------------------------------------------------------------
export class Arena {
  constructor(depth) {
    this.map = initMap();
    this.mans = createMans(this.map);
    this.pace = [];
    this.isFoul = false;
    this.my = 1;
    this.depth = depth || 3;
    this.legMap = null;      // 搜索期间的「根局面」阻挡参照
    this.nodes = 0;          // 搜索分支计数（原作 AI.number）
    this.treeDepth = 3;      // 原作 AI.treeDepth
    this.historyBill = null; // 原作 AI.historyBill（开局库状态）
    this._manBuf = [];
  }

  // 重置为初始局面（原作 play.init 的局面部分，保留 depth）
  resetMap(keepPace) {
    this.map = initMap();
    this.pace = keepPace ? this.pace : [];
    this.isFoul = false;
    this.my = 1;
    this.legMap = null;
    this.nodes = 0;
    for (let i = 0; i < this.map.length; i++) {
      for (let n = 0; n < this.map[i].length; n++) {
        const key = this.map[i][n];
        if (key) {
          const man = this.mans[key];
          man.x = n;
          man.y = i;
          man.isShow = true;
          man.alpha = 1;
          man.ps = [];
        }
      }
    }
    return this;
  }

  // 悔棋重放（原作 play.regret）
  replay(pace) {
    this.resetMap(false);
    this.pace = pace.slice();
    const map = this.map;
    for (let i = 0; i < pace.length; i++) {
      const p = pace[i].split('');
      const x = parseInt(p[0], 10);
      const y = parseInt(p[1], 10);
      const newX = parseInt(p[2], 10);
      const newY = parseInt(p[3], 10);
      const key = map[y][x];
      if (!key) continue; // 守卫：着法串非法/越界时不崩溃（原作会抛错，此处容错）
      const cMan = map[newY][newX];
      if (cMan) this.mans[cMan].isShow = false;
      this.mans[key].x = newX;
      this.mans[key].y = newY;
      map[newY][newX] = key;
      delete map[y][x];
    }
    this.my = 1;
    return this;
  }

  // 依据局面把 registered man 的坐标同步一遍（对局初始化用）
  syncMans() {
    for (let i = 0; i < this.map.length; i++) {
      for (let n = 0; n < this.map[i].length; n++) {
        const key = this.map[i][n];
        if (key) {
          this.mans[key].x = n;
          this.mans[key].y = i;
        }
      }
    }
    return this;
  }
}