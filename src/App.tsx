import { useState } from 'react';
import { AppShowcase } from './components/AppShowcase';
import { BetaModal } from './components/BetaModal';
import { SITE_CONFIG } from './site.config';
import { Burger, Duo } from './ui/Mascot';
import { playPress, setPressSound, usePressSound } from './ui/press-sound';
import {
  BurgerMark,
  DouTraceWordmark,
  Icon,
  StickerButton,
  StickyNote,
  Tag
} from './ui/Primitives';
import type { IconName } from './ui/Primitives';
import { SketchFilters } from './ui/SketchFilters';

interface FeatureItem {
  title: string;
  desc: string;
  tag: string;
  tone: 'mustard' | 'mint' | 'pink' | 'sky';
  icon: IconName;
}

const FEATURES: readonly FeatureItem[] = [
  {
    title: '独立浏览器隔离采集',
    desc: '由桌面应用启动独立的 Chrome 或 Edge 环境正常登录并选择私聊，不读取你日常浏览器的配置与 Cookie，支持分批落盘、随时暂停与断点续采。',
    tag: '可恢复游标',
    tone: 'sky',
    icon: 'lock'
  },
  {
    title: '只读聊天档案与检索',
    desc: '按账号与会话严格隔离，内置 220ms 荧光笔即时搜索、月历跳日顺延加载、引用原话定位、极简语音条与独立图片查看器，按 Ctrl K 随时找人。',
    tag: '只读阅读',
    tone: 'mustard',
    icon: 'chat'
  },
  {
    title: '纯本地实数聊天分析',
    desc: '直接基于本机 SQLite 统计：7×24 薄荷绿活跃热力图、近 14 个月互动柱状图、6 小时回复中位数、Jieba 高频词贴纸与可追溯的 S 形聊天旅程。',
    tag: '三标签手账',
    tone: 'mint',
    icon: 'analysis'
  },
  {
    title: '带原文引用的 AI 洞察',
    desc: '按联系人隔离的混合向量检索与背景记忆整理，展示清晰思考轨迹；每条回答均附持久消息 ID 引用，一键跳回原话。默认关闭，需自主配置模型后启用。',
    tag: '按需开启',
    tone: 'pink',
    icon: 'sparkle'
  },
  {
    title: '独立媒体库与附件续补',
    desc: '将归档中的图片、视频与语音按月份和类型集中呈现，如实标出已保存与未保存状态，支持按需批量补全未下载附件，不阻塞文字档案查阅。',
    tag: '媒体管理',
    tone: 'sky',
    icon: 'media'
  },
  {
    title: '多联系人多格式导出',
    desc: '一次勾选同账号下多位联系人批量导出，自由组合「完整归档 / Markdown / Excel」与「文件夹 / ZIP」，并附带历史范围与附件完整度清单。',
    tag: '通用格式',
    tone: 'mustard',
    icon: 'export'
  }
];

const FAQS = [
  {
    q: '现在可以下载正式安装包吗？',
    a: '目前抖忆处于 v0.3.0 内测打磨与真实环境验收阶段，尚未发布公开的一键安装包。全部代码已在 GitHub 公开（bala621903aaa-web/Doutrace），欢迎先关注仓库或按开发文档在本地离线体验；通过正式发布门禁后，会第一时间在 doutrace.top 与 GitHub Releases 放出 Windows 安装包。'
  },
  {
    q: '为什么需要通过独立 Chrome / Edge 登录，而不是直接输入账号密码？',
    a: '抖忆不会向你索要抖音密码，也不会去读取你日常浏览器的配置和 Cookie。应用只启动一个独立的浏览器窗口，由你本人在官方页面正常扫码或登录，并手动选定需要归档的私聊，登录态不会进入导出档案。'
  },
  {
    q: '聊天记录、图片和备注都保存在哪里？换电脑方便迁移吗？',
    a: '全部消息与附件默认保存在你的本机自定义存储目录（SQLite 数据库 + 媒体文件夹），分组、置顶、备注等整理信息独立存于本机 shelf.json，互不污染。换电脑或备份时只需拷贝存储目录或直接导出完整归档 ZIP 即可。'
  },
  {
    q: '使用 AI 洞察功能会把我的聊天记录上传到抖忆服务器吗？',
    a: '抖忆本身没有任何收集聊天记录的云端服务器。AI 洞察默认关闭且绝不自动外传数据；只有当你自己填写模型 API 配置、并在具体联系人页面显式确认授权后，才会按你的提问向你指定的模型服务发送受限范围的检索片段。'
  },
  {
    q: '抖忆是抖音官方推出的工具吗？',
    a: '不是。抖忆（DouTrace）是由独立开发者打造的开源个人桌面工具，与抖音及字节跳动无任何隶属或官方合作关系。工具严格保持只读设计，绝不会代你发送消息，仅供个人合法备份和查阅自有聊天记录。'
  },
  {
    q: '是否支持 macOS 或手机端？',
    a: '当前版本专注 Windows 10 / 11（x64）桌面端体验，暂无手机端或 macOS 正式包计划。后续若有跨平台进展，会在 GitHub 仓库与本页同步说明。'
  }
] as const;

export function App() {
  const pressSoundOn = usePressSound();
  const [betaOpen, setBetaOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const toggleSound = () => {
    const next = !pressSoundOn;
    setPressSound(next);
    if (next) {
      playPress('up', true);
    }
  };

  return (
    <div className="site-shell">
      <SketchFilters />

      {/* 顶部导航栏 */}
      <header className="site-header">
        <div className="site-container site-header__inner">
          <a href="#top" className="site-brand" aria-label="抖忆 DouTrace 首页">
            <BurgerMark size={28} />
            <DouTraceWordmark height={22} />
            <span className="site-brand__en">{SITE_CONFIG.brandEn}</span>
          </a>

          <nav className="site-nav" aria-label="主导航">
            <a href="#preview">界面预览</a>
            <a href="#features">核心能力</a>
            <a href="#privacy">本机隐私</a>
            <a href="#faq">常见问题</a>
          </nav>

          <div className="site-header__actions">
            <button
              type="button"
              className="sound-toggle"
              aria-pressed={pressSoundOn}
              aria-label="按压音效"
              onClick={toggleSound}
              title="开启或关闭 Plop 按钮按压音效（WebAudio 本地合成）"
            >
              <Icon name={pressSoundOn ? 'volume' : 'volumeOff'} size={15} />
              <span>按压音效</span>
            </button>
            <StickerButton
              label="GitHub"
              variant="secondary"
              size="sm"
              href={SITE_CONFIG.githubUrl}
              external
              icon={<Icon name="github" size={15} />}
            />
          </div>
        </div>
      </header>

      <main id="top">
        {/* 1. Hero 首屏 */}
        <section className="hero">
          <div className="site-container hero__grid">
            <div>
              <div className="hero__tags">
                <Tag tone="mint">{SITE_CONFIG.platform}</Tag>
                <Tag tone="mustard">{SITE_CONFIG.version} · {SITE_CONFIG.releaseStatus}</Tag>
              </div>
              <h1 className="hero__title">
                把重要的抖音对话，
                <br />
                <span className="hero__title-accent">稳稳收进自己的硬盘。</span>
              </h1>
              <p className="hero__lead">
                抖忆（DouTrace）是一款本机优先的抖音私聊桌面归档工具。通过独立浏览器正常登录并采集聊天与媒体至本机 SQLite，支持离线检索、实数分析、带原文引用的 AI 洞察与多格式导出——只读，不上传，也不会发出任何消息。
              </p>

              <div className="hero__actions">
                <StickerButton
                  label="内测中 · 即将发布"
                  variant="primary"
                  size="lg"
                  shadow="solid"
                  buddy="hi"
                  buddyClickMood="celebrate"
                  burst="confetti"
                  onClick={() => setBetaOpen(true)}
                />
                <StickerButton
                  label="查看 GitHub 源码"
                  variant="mustard"
                  size="lg"
                  href={SITE_CONFIG.githubUrl}
                  external
                  icon={<Icon name="github" size={16} />}
                  iconAfter={<Icon name="arrowRight" size={15} />}
                />
                <StickerButton
                  label="试玩界面预览"
                  variant="secondary"
                  size="lg"
                  href="#preview"
                  iconAfter={<Icon name="arrowDown" size={15} />}
                />
              </div>

              <div className="hero__meta">
                <span>
                  <Icon name="database" size={14} /> 本机 SQLite 离线可读
                </span>
                <span>
                  <Icon name="shield" size={14} /> 严格只读 · 零自动发送
                </span>
                <span>
                  <Icon name="github" size={14} /> 开源代码可审查
                </span>
              </div>
            </div>

            <div className="hero__visual">
              <div className="hero__duo-card dt-hatch">
                <Duo decorative wobble size={228} />
                <p className="hero__duo-caption">
                  汉堡与嘟嘟陪你守着本机档案——聊天正文区则始终保持平实安静、不打扰阅读。
                </p>
              </div>

              <div className="hero__notes">
                <StickyNote tone="mustard" tilt="left" value="100%" label="本机存储" sub="SQLite + 自定义目录" />
                <StickyNote tone="pink" tilt="right" value="0 次" label="外发或上传" sub="只读归档，不发消息" />
                <StickyNote tone="mint" tilt="slight" value="3 种" label="通用导出" sub="完整归档 / MD / Excel" />
              </div>
            </div>
          </div>
        </section>

        {/* 2. 交互式桌面端界面预览 */}
        <AppShowcase />

        {/* 3. 核心能力卡片 */}
        <section id="features" className="site-section site-section--band" aria-labelledby="features-heading">
          <div className="site-container">
            <div className="section-head">
              <div>
                <Tag tone="sky">核心能力</Tag>
                <h2 id="features-heading" className="section-title">
                  从隔离采集到离线导出，每一步都透明可控
                </h2>
                <p className="section-desc">
                  不把“已保存”包装成“完整无缺”，而是清晰记录历史范围、解析状态与附件完整度，让数据真正回到你手里。
                </p>
              </div>
            </div>

            <div className="feature-grid">
              {FEATURES.map(item => (
                <article key={item.title} className="feature-card dt-hatch">
                  <div className="feature-card__top">
                    <span className="feature-card__icon" data-tone={item.tone}>
                      <Icon name={item.icon} size={20} />
                    </span>
                    <Tag tone={item.tone}>{item.tag}</Tag>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 4. 本机优先与隐私边界 */}
        <section id="privacy" className="site-section" aria-labelledby="privacy-heading">
          <div className="site-container">
            <div className="section-head">
              <div>
                <Tag tone="mint">本机优先 · 诚实边界</Tag>
                <h2 id="privacy-heading" className="section-title">
                  聊天记录属于你自己，抖忆不做云端中转
                </h2>
                <p className="section-desc">
                  我们把“会做什么”和“绝不做什么”写进代码边界与验收测试，而不是只写在口号里。
                </p>
              </div>
            </div>

            <div className="boundary-grid">
              <div className="boundary-card dt-hatch">
                <div className="boundary-card__head">
                  <h3>抖忆坚持做到的</h3>
                  <Tag tone="mint">本地可控</Tag>
                </div>
                <ul className="boundary-list">
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>全量本机落盘：</strong>消息正文与媒体文件存在你选定的本地硬盘目录，断网也能完整浏览、搜索和导出。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>账号与会话隔离：</strong>以稳定的账号 ID + 会话 ID 作为归档键，同名联系人绝不混淆；整理分组单独存于本机 <code>shelf.json</code>。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>完整度如实标注：</strong>历史范围、内容解析与图片/音视频状态分开展示，附件失败不会阻塞文字档案导出。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>Electron 安全隔离：</strong>主进程与渲染层保持沙箱隔离与受限窄 IPC，并公开源码供随时核对。
                    </span>
                  </li>
                </ul>
              </div>

              <div className="boundary-card dt-hatch">
                <div className="boundary-card__head">
                  <h3>抖忆绝不会做的</h3>
                  <Tag tone="pink">硬性红线</Tag>
                </div>
                <ul className="boundary-list">
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="x" size={13} />
                    </span>
                    <span>
                      <strong>绝不自动发消息：</strong>聊天页没有发送输入栏，应用绝不代你回复、点赞、转发或触碰社交操作。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="x" size={13} />
                    </span>
                    <span>
                      <strong>绝不窃取日常浏览器：</strong>不读取、不复制你日常使用的 Chrome / Edge 配置文件、密码或 Cookie。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="x" size={13} />
                    </span>
                    <span>
                      <strong>绝不静默上传数据：</strong>没有后台数据上报服务器；AI 洞察默认关闭，需你自带模型配置并明确确认才运行。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="x" size={13} />
                    </span>
                    <span>
                      <strong>绝不把登录态打进导出包：</strong>导出的 ZIP、Markdown 或 Excel 只包含聊天内容与清单，绝不夹带凭据。
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="workflow-strip" aria-label="工作原理三步骤">
              <div className="workflow-step">
                <span className="workflow-step__num">01</span>
                <strong>启动独立浏览器正常登录</strong>
                <p>在独立窗口完成登录并打开既有私聊，全程无需向应用交出密码。</p>
              </div>
              <div className="workflow-step">
                <span className="workflow-step__num">02</span>
                <strong>分页归档至本机 SQLite</strong>
                <p>边采集边落盘，支持随时暂停与断点续接，附件单独排队补全。</p>
              </div>
              <div className="workflow-step">
                <span className="workflow-step__num">03</span>
                <strong>离线阅读、分析与导出</strong>
                <p>随时翻阅、统计互动轨迹或批量导出为 ZIP、Markdown 与 Excel。</p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. 常见问题 */}
        <section id="faq" className="site-section site-section--band" aria-labelledby="faq-heading">
          <div className="site-container">
            <div className="section-head">
              <div>
                <Tag tone="mustard">常见问题</Tag>
                <h2 id="faq-heading" className="section-title">
                  关于内测进度、安全边界与使用方式
                </h2>
              </div>
            </div>

            <div className="faq-list">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className={`faq-item ${isOpen ? 'is-open' : ''}`}>
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => {
                        playPress('down');
                        setOpenFaq(isOpen ? -1 : idx);
                      }}
                    >
                      <span>{item.q}</span>
                      <span className="faq-trigger__icon" aria-hidden="true">
                        <Icon name="chevronDown" size={16} />
                      </span>
                    </button>
                    {isOpen ? (
                      <div className="faq-answer">
                        <p>{item.a}</p>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. 底部收束 CTA */}
        <section className="site-section">
          <div className="site-container">
            <div className="cta-card dt-hatch">
              <div className="cta-card__left">
                <Burger mood="celebrate" decorative wobble size={84} />
                <div>
                  <h2>欢迎关注抖忆的开发与发布动态</h2>
                  <p>
                    首个通过完整验收的 Windows 正式版将在 {SITE_CONFIG.domain} 与 GitHub Releases 同步发布。
                  </p>
                </div>
              </div>
              <div className="cta-card__actions">
                <StickerButton
                  label="查看 GitHub 仓库"
                  variant="mustard"
                  size="lg"
                  href={SITE_CONFIG.githubUrl}
                  external
                  burst="stars"
                  icon={<Icon name="github" size={16} />}
                />
                <StickerButton
                  label="联系与反馈"
                  variant="sky"
                  size="lg"
                  href={`mailto:${SITE_CONFIG.contactEmail}`}
                  icon={<Icon name="mail" size={16} />}
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 页脚 */}
      <footer className="site-footer">
        <div className="site-container">
          <div className="footer-top">
            <div className="footer-brand">
              <div className="footer-brand__row">
                <BurgerMark size={24} />
                <DouTraceWordmark height={20} />
                <strong>{SITE_CONFIG.brandEn}</strong>
                <Tag tone="paper">{SITE_CONFIG.version}</Tag>
              </div>
              <p className="footer-disclaimer">
                抖忆（DouTrace）为独立开源个人桌面工具，与抖音及字节跳动无任何官方关联，仅供个人合法归档与查阅自有聊天记录。
              </p>
            </div>

            <div className="footer-links">
              <a href={SITE_CONFIG.githubUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="github" size={15} />
                <span>GitHub 源码</span>
              </a>
              <a href={SITE_CONFIG.issuesUrl} target="_blank" rel="noopener noreferrer">
                <span>问题反馈</span>
              </a>
              <a href={`mailto:${SITE_CONFIG.contactEmail}`}>
                <Icon name="mail" size={15} />
                <span>{SITE_CONFIG.contactEmail}</span>
              </a>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © 2026 抖忆 DouTrace · 界面字体「抖忆圆体」（改自 Maple Mono CN）与 Sketchpop 均遵循 SIL OFL 1.1 许可。
            </span>

            <div className="footer-filing">
              {SITE_CONFIG.icpNumber ? (
                <a href={SITE_CONFIG.icpUrl} target="_blank" rel="noopener noreferrer">
                  {SITE_CONFIG.icpNumber}
                </a>
              ) : (
                <span>{SITE_CONFIG.domain} · 开发预览版</span>
              )}
              {SITE_CONFIG.mpsNumber && SITE_CONFIG.mpsCode ? (
                <a
                  href={`https://beian.mps.gov.cn/#/query/webSearch?code=${encodeURIComponent(SITE_CONFIG.mpsCode)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {SITE_CONFIG.mpsNumber}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </footer>

      <BetaModal open={betaOpen} onClose={() => setBetaOpen(false)} />
    </div>
  );
}
