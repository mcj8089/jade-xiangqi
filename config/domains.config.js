// =============================================================
// domains.config.js  ·  域名锁配置
// 游戏仅允许在 localhost 与 pipygames.com 域名下正常运行。
// 其他域名加载完成后等待 3 秒自动跳转至指定域名。
// =============================================================
export const DOMAINS = {
  // 允许运行的域名（host 白名单，含端口无关匹配）
  allowed: ['localhost', '127.0.0.1', 'pipygames.com', 'www.pipygames.com'],
  // 跳转目标
  redirectTo: 'https://pipygames.com',
  // 非法域名下的等待时间（毫秒）
  redirectDelay: 3000,
  // 调试开关：true 时即使域名不匹配也不跳转（仅本地调试用）
  debugBypass: false,
};

// 判断当前 host 是否允许
export function isAllowedHost(host) {
  if (!host) return false;
  const h = host.replace(/:\d+$/, '').toLowerCase();
  return DOMAINS.allowed.some((d) => h === d || h.endsWith('.' + d));
}
