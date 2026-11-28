// role: [工程师]+[AI]
// ════════════════════════════════════════════════════════════════
//  server/security-headers.js — 统一安全响应头（批次 650 · D-945）
//
//  为什么：此前无任何安全响应头（README-server 明载「无 CORS 配置」）。本中间件补三条**低风险**头：
//    · X-Content-Type-Options: nosniff —— 禁 MIME 嗅探（防把 JSON 当脚本执行）；
//    · X-Frame-Options: SAMEORIGIN —— 禁跨站 iframe 套壳（防点击劫持）；
//    · Referrer-Policy: strict-origin-when-cross-origin —— 跨源只带源、不带路径。
//  **不设 CSP**：页面有内联脚本与 CDN 字体，收窄 CSP 会打断既有加载链，风险大于收益（如需另批单独评估）。
//  挂载点：server/app.js 第 25 行（原空行就地替换，保 README-server 取证行号零位移）。
// ════════════════════════════════════════════════════════════════
export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
}
