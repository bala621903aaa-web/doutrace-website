/**
 * 抖忆（DouTrace）官网全局配置。
 * 腾讯云 ICP 备案通过后，只需在此填入真实备案号并重新部署，页脚将自动展示合规备案链接。
 */
export const SITE_CONFIG = {
  brandZh: '抖忆',
  brandEn: 'DouTrace',
  domain: 'doutrace.top',
  siteUrl: 'https://doutrace.top',
  version: 'v0.3.0',
  releaseStatus: '内测开发中 · 即将发布',
  platform: 'Windows 10 / 11 (x64)',
  githubUrl: 'https://github.com/bala621903aaa-web/Doutrace',
  issuesUrl: 'https://github.com/bala621903aaa-web/Doutrace/issues',
  contactEmail: 'bala621903aaa@gmail.com',

  /**
   * 备案信息（过审后填写，留空时不渲染虚假备案号）：
   * - icpNumber 示例：'粤ICP备2026XXXXXX号-1'
   * - mpsNumber 示例：'粤公网安备 44010002XXXXXX号'
   * - mpsCode 示例：'44010002XXXXXX'（公安联网备案详情页 URL 参数）
   */
  icpNumber: '',
  icpUrl: 'https://beian.miit.gov.cn/',
  mpsNumber: '',
  mpsCode: ''
} as const;
