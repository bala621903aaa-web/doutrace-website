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
    title: '聊天归档开发预览',
    desc: '独立窗口登录后，需先确认同步范围（最近 7 天、自定义联系人或全部可用对话）及是否保存媒体附件，方可后台增量同步；遇平台验证、限流或拒访会自动停止。本站仅提供虚构数据演示。',
    tag: '联网同步',
    tone: 'sky',
    icon: 'lock'
  },
  {
    title: '只读聊天档案与检索',
    desc: '按账号和会话整理档案。用关键词找回一句话，按日期翻到那一天，或从引用跳回上下文。',
    tag: '只读阅读',
    tone: 'mustard',
    icon: 'chat'
  },
  {
    title: '本地互动统计',
    desc: '从已保存的消息里，看看你们常在哪个时段聊天，哪几个月聊得最多，还有哪些词反复出现。',
    tag: '三标签手账',
    tone: 'mint',
    icon: 'analysis'
  },
  {
    title: '带原文引用的 AI 洞察',
    desc: '支持自配正规官方 API、自定义兼容接口（OpenAI 兼容 / Anthropic / Gemini 协议与自定义 Base URL）或本机模型，从回答跳回原文上下文。单次问答与按联系人开启的后台整理分别授权，远程向量化与后台整理默认关闭，详见下方隐私说明。',
    tag: '可能联网',
    tone: 'pink',
    icon: 'sparkle'
  },
  {
    title: '按月浏览媒体',
    desc: '按月份和类型翻看已保存的图片、视频和语音。桌面端不解密受保护或加密视频，也不拦截播放器流媒体；暂不可保存的附件会诚实显示离线占位提示。',
    tag: '媒体管理',
    tone: 'sky',
    icon: 'media'
  },
  {
    title: '导出个人档案',
    desc: '支持文件夹或 ZIP 输出完整归档、Markdown 或 Excel，并提供可选脱敏导出（实体媒体不会自动打码）。分享前请先检查内容并取得必要授权。',
    tag: '通用格式',
    tone: 'mustard',
    icon: 'export'
  }
];

const FAQS = [
  {
    q: '现在可以下载正式安装包吗？',
    a: 'DouTrace 仍在开发中，本站不提供安装包或内测申请。页面展示的是设计和功能预览，发布范围与时间尚未确定。'
  },
  {
    q: '网页演示会连接我的抖音账号吗？',
    a: '演示使用虚构的联系人和对话，无需登录。桌面开发版另有独立浏览器登录与同步能力，开启同步前须由用户显式确认范围（最近 7 天 / 自定义联系人 / 全部可用对话）及媒体附件选项；支持随时停止、为单个联系人排除或恢复后续自动同步，遇到平台验证、限流或权限不足时会自动硬停。'
  },
  {
    q: '退出账号后，本地记录还在吗？怎么删除本地数据？',
    a: '退出登录（设置 → 抖音账号）仅清理浏览器登录会话，不会自动清空已保存的本地档案。各项细粒度删除入口分别位于对应界面：聊天正文内可删除单条消息（记录防回流墓碑，并可单独勾选是否关联清理该联系人的 AI 衍生记忆或 AI 对话历史）；聊天书架联系人菜单可删除单个联系人本地档案（可选排除后续自动同步，并可在首页同步范围弹窗随时解除排除）；AI 洞察面板可按联系人清除 AI 对话与衍生记忆；设置 → 抖音账号可删除单个账号本地档案；设置 → 数据与存储可扫描清理无引用媒体缓存、清空全部应用数据（如有文件删除失败会如实提示残留数量与原因并支持重试），并在存储迁移后提示保留或安全清理旧目录；设置 → AI 洞察与隐私可全局撤销授权并清除全部 AI 衍生记忆与 AI 对话历史（不误删原始聊天档案）。'
  },
  {
    q: 'AI 会把哪些内容发给谁？',
    a: '桌面端不内置第三方订阅代理，也不自动探测本机代理网关，仅支持用户在「设置 → AI 模型与账号」自行配置的官方 API（BYOK）、自定义兼容接口（OpenAI 兼容 / Anthropic Messages / Google Gemini 协议及自定义 Base URL）或本机回环模型服务（如 Ollama、LM Studio，未确认纯本机推理前同样需经用户授权，修改本机地址后会自动重置确认）。单次主动问答与按联系人独立开启的后台记忆整理分别授权（即使已确认纯本机推理，后台整理仍须按联系人单独开启）；远程向量化与远程后台整理默认关闭，且禁止模型不可用时自动切换至未授权服务商或跨服务商、跨接口地址继承图片等敏感权限。'
  },
  {
    q: 'DouTrace 是抖音官方推出的工具吗？采用什么软件许可？',
    a: 'DouTrace 由个人独立开发，与抖音（字节跳动）及任何第三方 AI 模型服务商均无隶属或官方合作关系。DouTrace 本体采用专有软件许可（All Rights Reserved / EULA，现阶段不含激活码或收费验证），随应用分发的第三方开源组件与 SIL OFL 1.1 字体遵循其各自许可。请只处理有权使用的资料，尊重对话参与者的隐私和平台规则。'
  },
  {
    q: '本网站如何处理访问信息？',
    a: '网站服务器会记录 IP 地址、访问时间和请求路径等信息，用于运维和排查故障。音效偏好保存在浏览器本地。点击联系按钮可打开邮件应用，发信后作者会收到你的邮箱地址和邮件内容。隐私或权利问题可通过页脚联系作者，请勿附上真实私聊、密码或验证码。'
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
          <a href="#top" className="site-brand" aria-label="DouTrace 首页">
            <BurgerMark size={28} />
            <DouTraceWordmark height={22} />
          </a>

          <nav className="site-nav" aria-label="主导航">
            <a href="#preview">界面预览</a>
            <a href="#features">核心能力</a>
            <a href="#privacy">数据与隐私</a>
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
              label="联系作者"
              variant="secondary"
              size="sm"
              href={`mailto:${SITE_CONFIG.contactEmail}`}
              icon={<Icon name="mail" size={15} />}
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
                把重要的对话，
                <br />
                <span className="hero__title-accent">稳稳收进自己的硬盘。</span>
              </h1>
              <p className="hero__lead">
                DouTrace 是一款开发中的 Windows 聊天档案工具。翻到某一天，找回一句原话，看看你们一路聊过的故事。下面的演示使用虚构对话，无需登录。
              </p>

              <div className="hero__actions">
                <StickerButton
                  label="开发中 · 查看说明"
                  variant="primary"
                  size="lg"
                  shadow="solid"
                  buddy="hi"
                  buddyClickMood="celebrate"
                  burst="confetti"
                  onClick={() => setBetaOpen(true)}
                />
                <StickerButton
                  label="试玩界面预览"
                  variant="mustard"
                  size="lg"
                  href="#preview"
                  iconAfter={<Icon name="arrowDown" size={15} />}
                />
                <StickerButton
                  label="联系与反馈"
                  variant="secondary"
                  size="lg"
                  href={`mailto:${SITE_CONFIG.contactEmail}`}
                  icon={<Icon name="mail" size={15} />}
                />
              </div>

              <div className="hero__meta">
                <span>
                  <Icon name="database" size={14} />已保存档案离线可读
                </span>
                <span>
                  <Icon name="shield" size={14} />虚构对话演示
                </span>
                <span>
                  <Icon name="lock" size={14} />远程 AI 可能外发数据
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
                <StickyNote tone="mustard" tilt="left" value="离线" label="档案阅读" sub="查看已保存内容" />
                <StickyNote tone="pink" tilt="right" value="AI" label="回答有出处" sub="可跳回相关对话" />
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
                  从一句原话，翻回那段日子
                </h2>
                <p className="section-desc">
                  以下功能仍在开发中，实际发布范围尚未确定。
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
                <Tag tone="mint">数据与隐私</Tag>
                <h2 id="privacy-heading" className="section-title">
                  哪些内容留在电脑里，哪些会联网？
                </h2>
                <p className="section-desc">
                  这里说明桌面开发版的数据处理方式。网页演示只用虚构内容，不会读取你的聊天记录。
                </p>
              </div>
            </div>

            <div className="boundary-grid">
              <div className="boundary-card dt-hatch">
                <div className="boundary-card__head">
                  <h3>保存在电脑上的内容</h3>
                  <Tag tone="mint">本地档案</Tag>
                </div>
                <ul className="boundary-list">
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>聊天与附件</strong>　已保存的文字和合法取得的媒体可离线查看；桌面端不解密加密视频、不拦截播放器流媒体，暂不可保存的附件会显示占位提示。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>账号与备注</strong>　档案按账号和会话区分。分组、置顶和备注保存在本机。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>历史与删除</strong>　已移除实时防撤回监听与撤回原文恢复功能，仅展示正常撤回占位（不会擅自删改已有旧库数据）。退出登录不会清空本地档案；可在聊天正文删除单条消息、在聊天书架删除单个联系人档案、在 AI 洞察面板及「设置 → AI 洞察与隐私」管理或清除 AI 记忆与对话历史、在「设置 → 抖音账号」删除单个账号档案，并在「设置 → 数据与存储」清理无引用缓存或清空全部应用数据。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>备份与导出</strong>　支持完整归档、Markdown 与 Excel 导出，提供导出前隐私提醒与可选脱敏导出（实体图片、音视频文件不会自动打码）。请妥善保管副本，分享前取得必要授权。
                    </span>
                  </li>
                </ul>
              </div>

              <div className="boundary-card dt-hatch">
                <div className="boundary-card__head">
                  <h3>联网时的数据流向</h3>
                  <Tag tone="pink">开发版</Tag>
                </div>
                <ul className="boundary-list">
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="arrowRight" size={13} />
                    </span>
                    <span>
                      <strong>账号同步</strong>　未确认同步范围前禁止启动聊天记录同步（仅允许正常登录与读取联系人列表供选择）；确认范围后按所选对话与附件选项后台同步，遇平台验证、限流或权限不足会自动停止。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="arrowRight" size={13} />
                    </span>
                    <span>
                      <strong>远程问答</strong>　问题、聊天摘录和所附图片仅在用户明确授权后，发往自行配置的官方 API、自定义兼容接口或本机模型服务。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="arrowRight" size={13} />
                    </span>
                    <span>
                      <strong>后台整理</strong>　默认关闭；无论官方 API、自定义兼容接口或本机模型，均须先按联系人通过独立弹窗明确授权后才分批整理历史与增量消息，可随时暂停、撤销授权或删除衍生记忆（删除记忆时同步暂停自动整理）。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="arrowRight" size={13} />
                    </span>
                    <span>
                      <strong>接收方</strong>　对话与向量模型均由用户显式指定，不自动切换至未授权服务商，切换服务商或自定义接口地址后不继承原接收方的图片等敏感权限；云端官方接口、自定义第三方兼容接口或未确认纯本机的本地服务均可能涉及外部或境外处理。
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="workflow-strip" aria-label="三项隐私提醒">
              <div className="workflow-step">
                <span className="workflow-step__num">01</span>
                <strong>查看归档范围</strong>
                <p>留意涉及哪些联系人、群聊和时间段。</p>
              </div>
              <div className="workflow-step">
                <span className="workflow-step__num">02</span>
                <strong>检查本地副本</strong>
                <p>换电脑或迁移目录时，检查旧设备上是否仍有档案。</p>
              </div>
              <div className="workflow-step">
                <span className="workflow-step__num">03</span>
                <strong>留意第三方服务</strong>
                <p>使用远程 AI 前，确认发送范围、接收方及必要授权。</p>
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
                  关于开发进度、数据与使用方式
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
                  <h2>欢迎关注 DouTrace 的开发与发布动态</h2>
                  <p>
                    本站仅提供交互演示，暂未开放下载。欢迎反馈建议或提出隐私与权利问题。
                  </p>
                </div>
              </div>
              <div className="cta-card__actions">
                <StickerButton
                  label="查看开发说明"
                  variant="mustard"
                  size="lg"
                  burst="stars"
                  onClick={() => setBetaOpen(true)}
                  iconAfter={<Icon name="arrowRight" size={15} />}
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
                <Tag tone="paper">{SITE_CONFIG.version}</Tag>
              </div>
              <p className="footer-disclaimer">
                DouTrace 为独立开发者打造的个人桌面工具，与抖音（字节跳动）及任何第三方 AI 模型服务商均无任何官方关联，仅供个人合法归档与查阅自有聊天记录。
              </p>
            </div>

            <div className="footer-links">
              <a href="#preview">界面预览</a>
              <a href="#privacy">数据与隐私</a>
              <a href="#faq">常见问题</a>
              <a href={`mailto:${SITE_CONFIG.contactEmail}`}>
                <Icon name="mail" size={15} />
                <span>{SITE_CONFIG.contactEmail}</span>
              </a>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © 2026 DouTrace · 专有软件许可（All Rights Reserved），随应用分发的第三方开源组件与界面字体「DouTrace Round」（改自 Maple Mono CN）及 Sketchpop（SIL OFL 1.1）遵循各自许可。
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
