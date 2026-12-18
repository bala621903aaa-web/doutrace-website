import { useState } from 'react';
import { AppShowcase } from './components/AppShowcase';
import { BetaModal } from './components/BetaModal';
import { PolicyModal } from './components/PolicyModal';
import type { PolicyModalKind } from './components/PolicyModal';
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
    title: '安心保存聊天记录',
    desc: '在独立窗口登录抖音后，你可以自己决定保存最近 7 天、指定好友还是全部可用对话，并选择是否一并保存图片、语音和视频。遇到平台验证或访问限制时会自动停下。',
    tag: '按需同步',
    tone: 'sky',
    icon: 'lock'
  },
  {
    title: '找回那一天的一句话',
    desc: '所有记录都按账号和好友分开整理，不会弄混。输入关键词就能搜到原话，也可以选一个日期翻回那天，顺着引用重温前后聊了什么。',
    tag: '随时翻看',
    tone: 'mustard',
    icon: 'chat'
  },
  {
    title: '看见相处的节奏',
    desc: '全部在你的电脑上计算。看看你们最常在哪个时段聊天，哪几个月话最多，还有哪些反复出现的词语和共同记忆。',
    tag: '本机统计',
    tone: 'mint',
    icon: 'analysis'
  },
  {
    title: '有依据的 AI 回顾',
    desc: '完全可选。你可以连接自己的 AI 服务或本地模型，让它帮你梳理某段关系的变化和共同回忆；每条回答都会标出原话出处，点一下就能回到原文。使用云端 AI 需要你先同意。',
    tag: '可选功能',
    tone: 'pink',
    icon: 'sparkle'
  },
  {
    title: '按月翻看图片、语音和视频',
    desc: '把聊过的照片、语音和视频按月份收拢在一起，像翻相册一样重温。部分受保护的视频或暂不可获取的文件无法保存，会明确标注出来。',
    tag: '媒体相册',
    tone: 'sky',
    icon: 'media'
  },
  {
    title: '带得走的个人备份',
    desc: '可以导出为离线可打开的网页归档（文件夹或压缩包）、方便阅读的 Markdown 文档或 Excel 表格。导出时可隐藏文字里的姓名、手机号等敏感信息，图片和音视频需自行确认。',
    tag: '方便备份',
    tone: 'mustard',
    icon: 'export'
  }
];

const FAQS = [
  {
    q: 'DouTrace 是什么？能帮我做什么？',
    a: 'DouTrace 是一款面向 Windows 的个人工具，帮你把抖音里的聊天记录保存下来，方便以后搜索、按日期回顾、查看互动统计，也可以导出成离线文件留作备份。'
  },
  {
    q: '我的聊天记录保存在哪里？',
    a: '聊天记录、图片、语音和视频主要保存在你自己的电脑上。保存好之后，即使断网也能正常翻看、搜索、统计和导出。'
  },
  {
    q: '我的聊天记录会被上传吗？',
    a: '日常保存、阅读、搜索、统计和导出都在你电脑上完成，不会把记录上传给 DouTrace 作者。只有登录抖音、同步新消息和获取部分媒体时需要联网；如果你主动开启了云端 AI，经过你的确认后，相关问题、聊天片段或附带图片会发送给你选定的 AI 服务商（可能涉及境外处理）。你也可以使用本地模型，或完全不用 AI。'
  },
  {
    q: '需要把抖音账号密码交给 DouTrace 吗？',
    a: '不需要。登录时会打开一个独立的浏览器窗口，你直接在抖音页面里正常登录，DouTrace 不会要求你输入抖音密码。之后退出登录也只会清除登录状态，不会删掉已经保存的聊天记录。'
  },
  {
    q: '能保存所有历史聊天记录和媒体吗？',
    a: '这取决于抖音网页版实际提供的历史范围。部分较早的消息、已撤回的内容，以及受保护的视频或流媒体可能无法完整保存；暂无法获取的附件会在页面里标明。苹果手机拍摄的部分 HEIC 格式图片会保存到本地，但可能需要用系统看图应用打开。'
  },
  {
    q: '不使用 AI 可以正常使用吗？',
    a: '完全可以。AI 只是可选的辅助功能，用来帮你回顾某段聊天的脉络和回忆。聊天记录的保存、阅读、搜索、统计、浏览媒体和导出都可以独立使用，而且目前开发阶段不收费；如果接入外部 AI 服务，相关调用费用由你所选的服务商收取。'
  },
  {
    q: '可以导出聊天记录吗？导出时安全吗？',
    a: '可以。支持导出为可离线打开的网页归档（文件夹或 ZIP 压缩包）、Markdown 文档或 Excel 表格，其中只有网页归档可以附带图片、语音和视频。导出时可以选择隐藏文字里的姓名、手机号、证件号等敏感信息，但图片、语音和视频里的内容不会自动打码，分享前请自行检查并征得对方同意。'
  },
  {
    q: '删除本地记录会影响抖音里的聊天吗？',
    a: '不会。你在 DouTrace 里删除的是保存在自己电脑上的副本，抖音里的原始聊天记录不会因此被删除。你可以按需要删除单条消息、某个联系人的记录、某个账号的本地档案，或者清空全部数据；清理 AI 笔记和对话记录也不会误删原始聊天。'
  },
  {
    q: 'DouTrace 是抖音官方产品吗？',
    a: '不是。DouTrace 由个人独立开发，与抖音（字节跳动）及任何 AI 服务商都没有官方合作或隶属关系。请只整理你有权保存和查看的聊天记录，尊重对话另一方的隐私与平台规则。'
  },
  {
    q: '现在可以下载使用吗？支持手机或 Mac 吗？',
    a: '目前还处于开发预览阶段，暂未开放下载，发布时间也还没有确定。现阶段仅面向 Windows 10 / 11（64 位）电脑设计，暂不支持 macOS 或手机端。本网站目前只提供虚构对话的交互演示，欢迎通过邮件提出建议。'
  }
] as const;

export function App() {
  const pressSoundOn = usePressSound();
  const [betaOpen, setBetaOpen] = useState(false);
  const [policyModal, setPolicyModal] = useState<PolicyModalKind>(null);
  const [privacyDetailOpen, setPrivacyDetailOpen] = useState(false);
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
            <a href="#features">主要功能</a>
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
              title="开启或关闭按钮点击音效"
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
                <span className="hero__title-accent">安静留在自己电脑里。</span>
              </h1>
              <p className="hero__lead">
                DouTrace 是一款个人独立开发的 Windows 工具，用来保存、搜索和回顾你的抖音聊天记录。翻到某一天，找回曾经说过的一句话，重温彼此一路聊过的日常。下面的演示使用虚构对话，无需登录。
              </p>

              <div className="hero__actions">
                <StickerButton
                  label="查看开发进度"
                  variant="primary"
                  size="lg"
                  shadow="solid"
                  buddy="hi"
                  buddyClickMood="celebrate"
                  burst="confetti"
                  onClick={() => setBetaOpen(true)}
                />
                <StickerButton
                  label="体验界面演示"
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
                  <Icon name="database" size={14} />记录保存在电脑里
                </span>
                <span>
                  <Icon name="shield" size={14} />示例对话，无需登录
                </span>
                <span>
                  <Icon name="lock" size={14} />AI 可选，开启前需你确认
                </span>
              </div>
            </div>

            <div className="hero__visual">
              <div className="hero__duo-card dt-hatch">
                <Duo decorative wobble size={228} />
                <p className="hero__duo-caption">
                  汉堡和嘟嘟会在边角陪着你；
                  <br />
                  翻看聊天正文时，页面依然干净、不打扰阅读。
                </p>
              </div>

              <div className="hero__notes">
                <StickyNote tone="mustard" tilt="left" value="本机" label="随时翻看" sub="离线也能打开" />
                <StickyNote tone="pink" tilt="right" value="有出处" label="AI 可选" sub="回答附带原话" />
                <StickyNote tone="mint" tilt="slight" value="3 种" label="方便导出" sub="归档 / 文档 / 表格" />
              </div>
            </div>
          </div>
        </section>

        {/* 2. 交互式桌面端界面预览 */}
        <AppShowcase />

        {/* 3. 主要功能卡片 */}
        <section id="features" className="site-section site-section--band" aria-labelledby="features-heading">
          <div className="site-container">
            <div className="section-head">
              <div>
                <Tag tone="sky">主要功能</Tag>
                <h2 id="features-heading" className="section-title">
                  从一句原话，翻回那段日子
                </h2>
                <p className="section-desc">
                  以下展示了桌面端正在打磨的主要体验，实际发布内容以正式版本为准。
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

        {/* 4. 数据与隐私 */}
        <section id="privacy" className="site-section" aria-labelledby="privacy-heading">
          <div className="site-container">
            <div className="section-head">
              <div>
                <Tag tone="mint">数据与隐私</Tag>
                <h2 id="privacy-heading" className="section-title">
                  你的聊天记录，怎么存、何时联网？
                </h2>
                <p className="section-desc">
                  下面说明的是桌面版的工作方式。当前网页只用虚构对话做演示，不会读取你的任何信息。
                </p>
              </div>
            </div>

            <div className="boundary-grid">
              <div className="boundary-card dt-hatch">
                <div className="boundary-card__head">
                  <h3>存在你身边的记录</h3>
                  <Tag tone="mint">本机为主</Tag>
                </div>
                <ul className="boundary-list">
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>聊天记录保存在哪里？</strong>　保存在你自己的电脑里，按账号和好友分开整理；分组、置顶和备注也只留在本地。保存好之后，文字和已获取的图片、语音、视频断网也能看。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>可以自己决定同步哪些吗？</strong>　可以。登录后由你选择最近 7 天、指定好友还是全部可用对话，并决定是否保存媒体附件；部分同步可能在后台继续，你可以随时暂停、停止，或跳过某位好友。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--ok">
                      <Icon name="check" size={13} />
                    </span>
                    <span>
                      <strong>怎么管理和删除数据？</strong>　你可以删除单条消息、某位好友的记录、某个账号的本地档案，或者清理缓存与清空全部数据。删掉的只是电脑上的副本，不会影响抖音里的聊天。
                    </span>
                  </li>
                </ul>
              </div>

              <div className="boundary-card dt-hatch">
                <div className="boundary-card__head">
                  <h3>需要联网或开启 AI 时</h3>
                  <Tag tone="pink">由你决定</Tag>
                </div>
                <ul className="boundary-list">
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="arrowRight" size={13} />
                    </span>
                    <span>
                      <strong>哪些操作需要联网？</strong>　登录抖音、同步新消息和获取部分媒体需要联网。平时翻看、搜索、统计和导出已保存的记录都不需要联网，也不用开启 AI。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="arrowRight" size={13} />
                    </span>
                    <span>
                      <strong>使用 AI 时，内容会发给谁？</strong>　只有经你确认，相关问题、聊天片段和附带图片才会发送给你选定的 AI 服务商（云端或第三方转发服务可能涉及境外处理）。你也可以改用纯本地模型，或完全不用 AI。
                    </span>
                  </li>
                  <li>
                    <span className="boundary-dot boundary-dot--no">
                      <Icon name="arrowRight" size={13} />
                    </span>
                    <span>
                      <strong>主动问答与后台整理分开授权</strong>　主动问答只在你提问时读取相关片段；后台自动整理默认关闭，按好友单独开启后才会分批处理该好友的完整历史和后续新消息。两者都可以随时暂停、撤销或删除相关笔记。
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="workflow-strip" aria-label="三件平时留意的小事">
              <div className="workflow-step">
                <span className="workflow-step__num">01</span>
                <strong>同步前看一眼范围</strong>
                <p>按需要挑选好友或时间段，不想存的随时跳过。</p>
              </div>
              <div className="workflow-step">
                <span className="workflow-step__num">02</span>
                <strong>分享或外发多留心</strong>
                <p>导出文件或启用云端 AI 前，先检查是否包含他人隐私。</p>
              </div>
              <div className="workflow-step">
                <span className="workflow-step__num">03</span>
                <strong>换电脑留意旧副本</strong>
                <p>迁移资料或更换设备时，记得检查旧电脑上是否还有备份。</p>
              </div>
            </div>

            <div className={`privacy-detail ${privacyDetailOpen ? 'is-open' : ''}`}>
              <button
                type="button"
                className="privacy-detail__trigger"
                aria-expanded={privacyDetailOpen}
                onClick={() => {
                  playPress('down');
                  setPrivacyDetailOpen(prev => !prev);
                }}
              >
                <span>{privacyDetailOpen ? '收起详细数据处理与权限说明' : '展开详细说明：存储、AI 授权、导出与网站日志'}</span>
                <span className="faq-trigger__icon" aria-hidden="true">
                  <Icon name="chevronDown" size={16} />
                </span>
              </button>

              {privacyDetailOpen ? (
                <div className="privacy-detail__body">
                  <div className="privacy-detail__grid">
                    <div>
                      <h4>存储与账号安全</h4>
                      <p>
                        聊天记录、媒体和 AI 笔记目前以常规文件保存在你的电脑上，暂未单独设置应用密码加密，建议配合系统锁屏或磁盘加密保护；你填写的 AI 服务密钥会经系统安全机制加密保存。登录抖音通过独立浏览器窗口完成，不要求输入密码；退出登录也不会删除已保存的记录。
                      </p>
                    </div>
                    <div>
                      <h4>历史范围与撤回消息</h4>
                      <p>
                        能保存多久以前的记录取决于抖音网页版实际提供的内容。DouTrace 不会恢复已撤回消息的原文，遇到撤回会按正常占位显示；受保护的视频或在线流媒体可能无法保存，部分 HEIC 图片需用系统看图应用查看。
                      </p>
                    </div>
                    <div>
                      <h4>AI 与后台同步边界</h4>
                      <p>
                        即使使用本机运行的模型工具（如 Ollama、LM Studio），若未确认它仅在本机处理，发送前仍会提醒确认。系统不会擅自切换到你未授权的其他服务商，更换服务商或地址后也不会沿用之前的图片等敏感权限。同步遇到平台验证、频率限制或访问受限时会自动停止。
                      </p>
                    </div>
                    <div>
                      <h4>导出、删除与本网站隐私</h4>
                      <p>
                        只有网页归档导出可包含媒体文件，Markdown 与 Excel 仅含文字；开启脱敏只能替换文字中的敏感信息，不能自动遮挡图片、语音和视频。删除单条消息时会记下跳过标记，避免下次同步再拉回。本网站服务器会记录常规访问日志（IP、时间、路径）用于运维排查，音效偏好仅保存在浏览器本地；发邮件联系时作者会收到你的邮箱和邮件内容，请勿附上真实私聊、密码或验证码。
                      </p>
                    </div>
                  </div>
                  <div className="privacy-detail__foot">
                    <button
                      type="button"
                      className="text-link-btn"
                      onClick={() => setPolicyModal('privacy')}
                    >
                      阅读完整隐私说明
                      <Icon name="arrowRight" size={14} />
                    </button>
                  </div>
                </div>
              ) : null}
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
                  你可能想先了解的事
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
                  <h2>想第一时间了解进展，或者聊聊你的想法？</h2>
                  <p>
                    目前暂未开放下载，本页仅提供交互演示。欢迎写信提出建议，或联系处理隐私与权利相关问题。
                  </p>
                </div>
              </div>
              <div className="cta-card__actions">
                <StickerButton
                  label="查看开发进度"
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
                DouTrace 由个人独立开发，与抖音（字节跳动）及任何 AI 服务商均无官方关联，仅供个人整理和回顾自己的聊天记录。
              </p>
            </div>

            <div className="footer-links">
              <a href="#preview">界面预览</a>
              <a href="#privacy">数据与隐私</a>
              <a href="#faq">常见问题</a>
              <button
                type="button"
                className="footer-link-btn"
                onClick={() => setPolicyModal('privacy')}
              >
                隐私说明
              </button>
              <button
                type="button"
                className="footer-link-btn"
                onClick={() => setPolicyModal('license')}
              >
                软件许可
              </button>
              <a href={`mailto:${SITE_CONFIG.contactEmail}`}>
                <Icon name="mail" size={15} />
                <span>{SITE_CONFIG.contactEmail}</span>
              </a>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © 2026 DouTrace · 保留所有权利 · 第三方组件与字体许可详见「软件许可」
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
      <PolicyModal
        kind={policyModal}
        onClose={() => setPolicyModal(null)}
        onSwitch={next => setPolicyModal(next)}
      />
    </div>
  );
}
