import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { triggerInkBurst } from '../ui/ink-burst';
import { BurgerHead, Dudu } from '../ui/Mascot';
import type { BurgerMood } from '../ui/Mascot';
import { playPress } from '../ui/press-sound';
import { Avatar, BurgerMark, DouTraceWordmark, Icon, Kbd, StickerButton, Tag } from '../ui/Primitives';
import type { IconName } from '../ui/Primitives';

type ShowcaseTab = 'chat' | 'analysis' | 'ai' | 'export';
type AnalysisSubTab = 'overview' | 'interaction' | 'journey';

interface DemoMessage {
  id: string;
  sender: 'me' | 'peer';
  time: string;
  text: string;
  quote?: { author: string; text: string };
  voice?: { seconds: number };
  dateDivider?: string;
}

interface DemoContact {
  id: string;
  name: string;
  letter: string;
  tone: 'pink' | 'mint' | 'mustard' | 'sky';
  pinned?: boolean;
  sparkDays: number;
  totalCount: number;
  activeDays: number;
  lastDate: string;
  preview: string;
  messages: DemoMessage[];
}

const CONTACTS: readonly DemoContact[] = [
  {
    id: 'xiaoman',
    name: '小满',
    letter: '满',
    tone: 'pink',
    pinned: true,
    sparkDays: 286,
    totalCount: 12480,
    activeDays: 286,
    lastDate: '11月18日',
    preview: '江边那张落日照我存进相册啦',
    messages: [
      {
        id: 'm1',
        sender: 'peer',
        time: '18:14',
        dateDivider: '11月18日 周三',
        text: '刚才在江边等晚霞，云的颜色跟去年秋天在青岛看的一模一样。'
      },
      {
        id: 'm2',
        sender: 'me',
        time: '18:16',
        text: '快拍一张发我！我顺便把去年那几段聊天和照片也都整理进抖忆档案了。'
      },
      {
        id: 'm3',
        sender: 'peer',
        time: '18:17',
        quote: { author: '我', text: '快拍一张发我！我顺便把去年那几段聊天和照片也都整理进抖忆档案了。' },
        text: '江边那张落日照我存进相册啦，等下把原图也传给你，记得收好～'
      },
      {
        id: 'm4',
        sender: 'peer',
        time: '18:18',
        text: '',
        voice: { seconds: 12 }
      },
      {
        id: 'm5',
        sender: 'me',
        time: '18:20',
        text: '哈哈收到了，这周五晚上下班还是去老地方吃番茄锅？'
      }
    ]
  },
  {
    id: 'ache',
    name: '阿澈',
    letter: '澈',
    tone: 'sky',
    sparkDays: 142,
    totalCount: 4312,
    activeDays: 164,
    lastDate: '11月16日',
    preview: '那卷富士胶片洗出来了，色彩超暖',
    messages: [
      {
        id: 'a1',
        sender: 'peer',
        time: '21:05',
        dateDivider: '11月16日 周一',
        text: '那卷富士胶片洗出来了，色彩超暖，周末喝咖啡的时候带给你看底片。'
      },
      {
        id: 'a2',
        sender: 'me',
        time: '21:08',
        text: '太棒了！我把上次你推荐的那份歌单也记在本地备忘里了，回头直接翻就能找到。'
      },
      {
        id: 'a3',
        sender: 'peer',
        time: '21:11',
        text: '好嘞，周六下午两点老街拐角那家手冲馆见。'
      }
    ]
  },
  {
    id: 'laozhou',
    name: '老周',
    letter: '周',
    tone: 'mint',
    sparkDays: 68,
    totalCount: 1926,
    activeDays: 94,
    lastDate: '11月12日',
    preview: '新固态装好了，读写稳得很',
    messages: [
      {
        id: 'z1',
        sender: 'peer',
        time: '14:22',
        dateDivider: '11月12日 周四',
        text: '新固态装好了，读写稳得很，顺手把两年攒下来的聊天备份目录也迁过去了。'
      },
      {
        id: 'z2',
        sender: 'me',
        time: '14:25',
        text: '本地 SQLite 目录直接迁移确实省心，换电脑也不怕丢记录。'
      }
    ]
  }
];

const VOICE_BARS = [4, 7, 12, 9, 15, 11, 6, 13, 16, 10, 8, 14, 9, 5] as const;

const HEATMAP_ROWS = ['一', '二', '三', '四', '五', '六', '日'] as const;
const HEATMAP_GRID: readonly (readonly number[])[] = [
  [0, 0, 0, 1, 1, 2, 1, 2, 3, 4, 3, 2],
  [0, 0, 1, 1, 2, 2, 2, 3, 3, 4, 2, 1],
  [0, 0, 0, 1, 1, 2, 2, 2, 3, 4, 3, 2],
  [0, 0, 0, 1, 2, 1, 2, 3, 4, 3, 3, 1],
  [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 3],
  [1, 0, 0, 2, 3, 3, 3, 4, 4, 4, 3, 2],
  [1, 0, 0, 1, 2, 3, 3, 3, 4, 3, 2, 1]
];

const MONTHLY_BARS = [
  { month: '10月', self: 34, peer: 38 },
  { month: '11月', self: 42, peer: 46 },
  { month: '12月', self: 58, peer: 52 },
  { month: '1月', self: 64, peer: 68 },
  { month: '2月', self: 48, peer: 44 },
  { month: '3月', self: 52, peer: 56 },
  { month: '4月', self: 60, peer: 54 },
  { month: '5月', self: 72, peer: 66 },
  { month: '6月', self: 68, peer: 74 },
  { month: '7月', self: 54, peer: 58 },
  { month: '8月', self: 78, peer: 72 },
  { month: '9月', self: 66, peer: 62 },
  { month: '10月', self: 74, peer: 70 },
  { month: '11月', self: 82, peer: 86 }
] as const;

const WORD_STICKERS = [
  { word: '落日', count: 146, tone: 'mustard', quote: '2026-11-18 · 小满：「刚才在江边等晚霞，云的颜色跟去年秋天一模一样。」' },
  { word: '番茄锅', count: 112, tone: 'pink', quote: '2026-10-25 · 我：「天一凉就想吃番茄锅，周五下班直接去老地方！」' },
  { word: '手冲', count: 94, tone: 'sky', quote: '2026-09-14 · 阿澈：「拐角那家新烘的耶加雪菲花香很明显，周末一起喝。」' },
  { word: '晚安', count: 418, tone: 'mint', quote: '2026-11-17 · 小满：「明天早班别再熬夜看球啦，晚安。」' },
  { word: '胶片', count: 78, tone: 'paper', quote: '2026-08-03 · 阿澈：「拍完这卷一起去洗，挑几张印成明信片。」' },
  { word: '走起', count: 185, tone: 'mustard', quote: '2026-07-19 · 老周：「今晚球场凉快，八点半走起！」' }
] as const;

const JOURNEY_NODES = [
  { date: '2025-11', title: '第一次在江边拍晚霞', count: '642 条', quote: '「原来秋天的江风这么舒服，下次带保温杯来。」' },
  { date: '2026-02', title: '春节互发拜年语音', count: '1,120 条', quote: '「新年快乐！今年也要顺顺利利、多出门玩。」' },
  { date: '2026-06', title: '梅雨季的周末咖啡馆', count: '1,480 条', quote: '「外面下大雨，店里放着爵士乐，一坐就是一下午。」' },
  { date: '2026-11', title: '连续 286 天火花纪念', count: '1,690 条', quote: '「把聊天记录收进本机档案，翻起来像一本手账。」' }
] as const;

const AI_CITATIONS = [
  {
    id: 'c1',
    badge: '引用 #1',
    date: '2026-05-12 20:14',
    speaker: '小满',
    text: '这家番茄锅底一定要加响铃卷和虾滑，上次我们点完一份又追加了一盘。'
  },
  {
    id: 'c2',
    badge: '引用 #2',
    date: '2026-11-18 18:17',
    speaker: '小满',
    text: '江边那张落日照我存进相册啦，等下把原图也传给你，记得收好～'
  }
] as const;

const RAIL_ITEMS: ReadonlyArray<{ id: ShowcaseTab; label: string; icon: IconName }> = [
  { id: 'chat', label: '聊天', icon: 'chat' },
  { id: 'analysis', label: '分析', icon: 'analysis' },
  { id: 'ai', label: '洞察', icon: 'sparkle' },
  { id: 'export', label: '导出', icon: 'export' }
];

function highlightText(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark key={idx} className="sc-mark">
        {part}
      </mark>
    ) : (
      <Fragment key={idx}>{part}</Fragment>
    )
  );
}

export function AppShowcase() {
  const [tab, setTab] = useState<ShowcaseTab>('chat');
  const [contactId, setContactId] = useState<string>('xiaoman');
  const [searchQuery, setSearchQuery] = useState<string>('落日');
  const [playingVoice, setPlayingVoice] = useState<boolean>(false);

  // 分析页状态
  const [analysisTab, setAnalysisTab] = useState<AnalysisSubTab>('overview');
  const [selectedWord, setSelectedWord] = useState<string>(WORD_STICKERS[0].word);
  const [selectedJourneyIdx, setSelectedJourneyIdx] = useState<number>(3);

  // AI 洞察引用高亮
  const [activeCitation, setActiveCitation] = useState<string>('c2');

  // 导出工作台状态
  const [selectedExportIds, setSelectedExportIds] = useState<string[]>(['xiaoman', 'ache']);
  const [exportFormat, setExportFormat] = useState<'archive-zip' | 'markdown' | 'excel'>('archive-zip');
  const [exportDelivery, setExportDelivery] = useState<'folder' | 'zip'>('zip');
  const [exportProgress, setExportProgress] = useState<number>(72);
  const [exporting, setExporting] = useState<boolean>(false);
  const exportTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (exportTimer.current) window.clearInterval(exportTimer.current);
    },
    []
  );

  const activeContact = useMemo(
    () => CONTACTS.find(c => c.id === contactId) ?? CONTACTS[0],
    [contactId]
  );

  const matchCount = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return 0;
    return activeContact.messages.reduce((sum, msg) => {
      const hay = `${msg.text} ${msg.quote?.text ?? ''}`.toLowerCase();
      return sum + (hay.split(q).length - 1);
    }, 0);
  }, [activeContact, searchQuery]);

  const activeWordObj = WORD_STICKERS.find(w => w.word === selectedWord) ?? WORD_STICKERS[0];

  const switchTab = (next: ShowcaseTab) => {
    playPress('down');
    setTab(next);
  };

  const toggleExportContact = (id: string) => {
    playPress('down');
    setSelectedExportIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const runExportDemo = (el: HTMLElement) => {
    if (exporting || selectedExportIds.length === 0) return;
    if (exportTimer.current) window.clearInterval(exportTimer.current);
    setExporting(true);
    setExportProgress(8);
    let current = 8;
    exportTimer.current = window.setInterval(() => {
      current = Math.min(100, current + 16);
      setExportProgress(current);
      if (current >= 100) {
        if (exportTimer.current) window.clearInterval(exportTimer.current);
        exportTimer.current = null;
        setExporting(false);
        triggerInkBurst(el, 'sparkle');
      }
    }, 220);
  };

  const exportTotalMessages = CONTACTS.filter(c => selectedExportIds.includes(c.id)).reduce(
    (sum, c) => sum + c.totalCount,
    0
  );
  const riderMood: BurgerMood = exporting ? 'think' : exportProgress === 100 ? 'ok' : 'hi';

  return (
    <section id="preview" className="site-section" aria-labelledby="preview-heading">
      <div className="site-container">
        <div className="section-head">
          <div>
            <Tag tone="mustard">交互界面预览</Tag>
            <h2 id="preview-heading" className="section-title">
              像翻一本本机手账，安静地重读每一段对话
            </h2>
            <p className="section-desc">
              直接复用抖忆桌面端「暖纸 · Plop 手绘」界面语言。点击下方左侧导航或标签，体验聊天搜索、薄荷热力图、AI 原文引用与批量导出工作台。
            </p>
          </div>
          <div className="showcase-quick-tabs" role="tablist" aria-label="界面模块切换">
            {RAIL_ITEMS.map(item => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`sc-pill-tab ${tab === item.id ? 'is-active' : ''}`}
                onClick={() => switchTab(item.id)}
              >
                <Icon name={item.icon} size={14} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 桌面端模拟窗口 */}
        <div className="sc-window dt-hatch" aria-label="抖忆桌面端界面仿真窗口">
          <div className="sc-window__chrome">
          {/* 单一全宽 Windows TitleBar */}
          <div className="sc-titlebar">
            <div className="sc-titlebar__brand">
              <BurgerMark size={20} />
              <DouTraceWordmark height={18} />
              <span className="sc-titlebar__sep" aria-hidden="true">·</span>
              <span className="sc-titlebar__en">DouTrace</span>
              <Tag tone="mint">本机只读</Tag>
            </div>
            <div className="sc-titlebar__controls" aria-hidden="true">
              <span className="sc-win-btn">—</span>
              <span className="sc-win-btn">▢</span>
              <span className="sc-win-btn">×</span>
            </div>
          </div>

          <div className="sc-body">
            {/* 64px 手绘导航 Rail */}
            <nav className="sc-rail" aria-label="仿真应用导航">
              {RAIL_ITEMS.map(item => (
                <button
                  key={item.id}
                  type="button"
                  className="sc-rail__item"
                  aria-current={tab === item.id ? 'page' : undefined}
                  onClick={() => switchTab(item.id)}
                >
                  <Icon name={item.icon} size={18} />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            {/* 内容区 */}
            <div className="sc-stage">
              {tab === 'chat' && (
                <div className="sc-chat">
                  <aside className="sc-clist">
                    <div className="sc-clist__search">
                      <Icon name="search" size={14} />
                      <span>找联系人</span>
                      <Kbd>Ctrl K</Kbd>
                    </div>
                    <div className="sc-clist__group">置顶 · 全部</div>
                    <div className="sc-clist__rows">
                      {CONTACTS.map(contact => (
                        <button
                          key={contact.id}
                          type="button"
                          className={`sc-contact ${contact.id === activeContact.id ? 'is-selected' : ''}`}
                          onClick={() => {
                            playPress('down');
                            setContactId(contact.id);
                          }}
                        >
                          <Avatar letter={contact.letter} tone={contact.tone} />
                          <span className="sc-contact__meta">
                            <span className="sc-contact__top">
                              <strong>{contact.name}</strong>
                              <small>{contact.lastDate}</small>
                            </span>
                            <span className="sc-contact__preview">{contact.preview}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </aside>

                  <div className="sc-reader">
                    <div className="sc-reader__head">
                      <div className="sc-reader__who">
                        <Avatar letter={activeContact.letter} tone={activeContact.tone} size="sm" />
                        <strong>{activeContact.name}</strong>
                        <Tag tone="sky">只读</Tag>
                        <span className="sc-reader__stat">
                          {activeContact.activeDays} 天 · {activeContact.totalCount.toLocaleString()} 条
                        </span>
                      </div>
                      <label className="sc-inline-search">
                        <Icon name="search" size={14} />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                          placeholder="搜聊天内容（试试输入“落日”或“胶片”）"
                          aria-label="在示例聊天中搜索关键词"
                        />
                        {searchQuery.trim() ? (
                          <span className="sc-inline-search__count">共 {matchCount} 处</span>
                        ) : null}
                      </label>
                    </div>

                    <div className="sc-messages">
                      {activeContact.messages.map(msg => (
                        <Fragment key={msg.id}>
                          {msg.dateDivider ? (
                            <div className="sc-day-divider">
                              <span className="sc-day-divider__line" />
                              <span>{msg.dateDivider}</span>
                              <span className="sc-day-divider__line" />
                            </div>
                          ) : null}
                          <div className={`sc-msg sc-msg--${msg.sender}`}>
                            <div className="sc-bubble">
                              {msg.quote ? (
                                <div className="sc-quote">
                                  <strong>{msg.quote.author}</strong>
                                  <span>{highlightText(msg.quote.text, searchQuery)}</span>
                                </div>
                              ) : null}
                              {msg.text ? <p>{highlightText(msg.text, searchQuery)}</p> : null}
                              {msg.voice ? (
                                <button
                                  type="button"
                                  className={`sc-voice ${playingVoice ? 'is-playing' : ''}`}
                                  onClick={() => {
                                    playPress('down');
                                    setPlayingVoice(v => !v);
                                  }}
                                  aria-label={playingVoice ? '暂停语音演示' : '播放语音演示'}
                                >
                                  <span className="sc-voice__btn">
                                    <Icon name={playingVoice ? 'pause' : 'play'} size={11} />
                                  </span>
                                  <span className="sc-voice__bars" aria-hidden="true">
                                    {VOICE_BARS.map((h, i) => (
                                      <i key={i} style={{ height: `${h}px` }} />
                                    ))}
                                  </span>
                                  <span className="sc-voice__sec">{msg.voice.seconds}″</span>
                                </button>
                              ) : null}
                            </div>
                            <span className="sc-msg__time">{msg.time}</span>
                          </div>
                        </Fragment>
                      ))}
                    </div>

                    <div className="sc-reader__foot">
                      <span>聊天档案严格只读，无发送输入栏 · 不会向抖音发送任何消息</span>
                      <Tag tone="mustard">220ms 荧光笔检索</Tag>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'analysis' && (
                <div className="sc-analysis">
                  <div className="sc-analysis__head">
                    <div className="sc-subtabs" role="tablist" aria-label="聊天分析标签">
                      {[
                        { id: 'overview', label: '总览' },
                        { id: 'interaction', label: '互动分析' },
                        { id: 'journey', label: '聊天旅程' }
                      ].map(sub => (
                        <button
                          key={sub.id}
                          type="button"
                          role="tab"
                          aria-selected={analysisTab === sub.id}
                          className={`sc-subtab ${analysisTab === sub.id ? 'is-active' : ''}`}
                          onClick={() => {
                            playPress('down');
                            setAnalysisTab(sub.id as AnalysisSubTab);
                          }}
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>
                    <span className="sc-analysis__meta">纯本地 SQLite 实数计算 · 零虚线手账布局</span>
                  </div>

                  {analysisTab === 'overview' && (
                    <div className="sc-analysis__grid">
                      <div className="sc-card">
                        <div className="sc-card__title">
                          <strong>一周里的聊天时间</strong>
                          <span>7×24 薄荷绿 5 阶热力图</span>
                        </div>
                        <div className="sc-heatmap">
                          {HEATMAP_GRID.map((row, rIdx) => (
                            <div key={HEATMAP_ROWS[rIdx]} className="sc-heatmap__row">
                              <span className="sc-heatmap__day">周{HEATMAP_ROWS[rIdx]}</span>
                              <div className="sc-heatmap__cells">
                                {row.map((level, cIdx) => (
                                  <span
                                    key={cIdx}
                                    className="sc-heatmap__cell"
                                    data-level={level}
                                    title={`周${HEATMAP_ROWS[rIdx]} ${cIdx * 2}:00 活跃等级 ${level}`}
                                  />
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="sc-heatmap__legend">
                          <span>低</span>
                          {[0, 1, 2, 3, 4].map(lv => (
                            <span key={lv} className="sc-heatmap__cell" data-level={lv} />
                          ))}
                          <span>高（晚 20:00–23:00 最活跃）</span>
                        </div>
                      </div>

                      <div className="sc-overview-side">
                        <div className="sc-card">
                          <div className="sc-card__title">
                            <strong>谁和你聊得最多</strong>
                          </div>
                          <div className="sc-rank-list">
                            {CONTACTS.map(c => (
                              <div key={c.id} className="sc-rank-row">
                                <Avatar letter={c.letter} tone={c.tone} size="sm" />
                                <div className="sc-rank-row__bar-wrap">
                                  <div className="sc-rank-row__top">
                                    <strong>{c.name}</strong>
                                    <span>{c.totalCount.toLocaleString()} 条</span>
                                  </div>
                                  <div className="sc-rank-row__track">
                                    <div
                                      className="sc-rank-row__fill"
                                      data-tone={c.tone}
                                      style={{ width: `${Math.round((c.totalCount / 12480) * 100)}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="sc-card sc-card--warm">
                          <div className="sc-card__title">
                            <strong>一年前的今天</strong>
                            <Tag tone="mustard">2025-11-18</Tag>
                          </div>
                          <p className="sc-today-quote">
                            小满：「江边风好大，但晚霞是真的好看，以后每年秋天都来拍一张吧。」
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {analysisTab === 'interaction' && (
                    <div className="sc-interaction">
                      <div className="sc-kpi-row">
                        <div className="sc-kpi">
                          <small>已归档消息</small>
                          <strong>12,480</strong>
                        </div>
                        <div className="sc-kpi">
                          <small>活跃聊天天数</small>
                          <strong>286 天</strong>
                        </div>
                        <div className="sc-kpi">
                          <small>6 小时窗口回复中位数</small>
                          <strong>3 分钟</strong>
                        </div>
                      </div>

                      <div className="sc-interaction__split">
                        <div className="sc-card">
                          <div className="sc-card__title">
                            <strong>近 14 个月互动节奏</strong>
                            <span className="sc-bar-legend">
                              <i className="dot-self" />我 <i className="dot-peer" />对方
                            </span>
                          </div>
                          <div className="sc-bars">
                            {MONTHLY_BARS.map((m, i) => (
                              <div key={i} className="sc-bar-col" title={`${m.month}：共 ${(m.self + m.peer) * 8} 条`}>
                                <div className="sc-bar-stack">
                                  <span className="sc-bar-peer" style={{ height: `${m.peer * 0.85}px` }} />
                                  <span className="sc-bar-self" style={{ height: `${m.self * 0.85}px` }} />
                                </div>
                                <small>{m.month}</small>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="sc-card">
                          <div className="sc-card__title">
                            <strong>高频词贴纸（点选看原话）</strong>
                            <span>Jieba 本地分词</span>
                          </div>
                          <div className="sc-words">
                            {WORD_STICKERS.map(item => (
                              <button
                                key={item.word}
                                type="button"
                                className={`sc-word-chip ${selectedWord === item.word ? 'is-active' : ''}`}
                                data-tone={item.tone}
                                onClick={() => {
                                  playPress('down');
                                  setSelectedWord(item.word);
                                }}
                              >
                                <strong>{item.word}</strong>
                                <small>{item.count}</small>
                              </button>
                            ))}
                          </div>
                          <div className="sc-quote-pop">
                            <Tag tone="mustard">原文溯源</Tag>
                            <p>{activeWordObj.quote}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {analysisTab === 'journey' && (
                    <div className="sc-journey">
                      <div className="sc-journey__aside">
                        <Dudu decorative wobble size={86} />
                        <strong>小满 · 286 天火花长卷</strong>
                        <p>每一处回忆节点都关联归档日期与真实原话，点击右侧节点查看当时的对话。</p>
                        <div className="sc-quote-pop">
                          <Tag tone="mint">{JOURNEY_NODES[selectedJourneyIdx].date}</Tag>
                          <p>{JOURNEY_NODES[selectedJourneyIdx].quote}</p>
                        </div>
                      </div>
                      <div className="sc-journey__road">
                        {JOURNEY_NODES.map((node, idx) => (
                          <button
                            key={node.date}
                            type="button"
                            className={`sc-road-node ${selectedJourneyIdx === idx ? 'is-active' : ''}`}
                            onClick={() => {
                              playPress('down');
                              setSelectedJourneyIdx(idx);
                            }}
                          >
                            <span className="sc-road-node__dot" />
                            <span className="sc-road-node__content">
                              <span className="sc-road-node__top">
                                <strong>{node.title}</strong>
                                <small>{node.date}</small>
                              </span>
                              <span className="sc-road-node__count">当月归档 {node.count}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'ai' && (
                <div className="sc-ai">
                  <div className="sc-ai__evidence">
                    <div className="sc-ai__pane-head">
                      <strong>聊天档案原文（小满）</strong>
                      <Tag tone="sky">按联系人隔离</Tag>
                    </div>
                    <div className="sc-ai__quotes">
                      {AI_CITATIONS.map(cit => (
                        <div
                          key={cit.id}
                          className={`sc-evidence-card ${activeCitation === cit.id ? 'is-highlighted' : ''}`}
                        >
                          <div className="sc-evidence-card__top">
                            <Tag tone={activeCitation === cit.id ? 'mustard' : 'paper'}>{cit.badge}</Tag>
                            <span>{cit.date}</span>
                          </div>
                          <p>
                            <strong>{cit.speaker}：</strong>
                            {cit.text}
                          </p>
                        </div>
                      ))}
                    </div>
                    <p className="sc-ai__boundary">
                      默认不上传任何数据；仅在你自行配置模型并显式确认该联系人授权后，才发起受限范围检索。
                    </p>
                  </div>

                  <div className="sc-ai__assistant">
                    <div className="sc-ai__pane-head">
                      <strong>AI 洞察 · 本地记忆检索</strong>
                      <Tag tone="mint">可溯源引用</Tag>
                    </div>
                    <div className="sc-timeline">
                      <div className="sc-tl-step is-done">
                        <span className="sc-tl-dot" />
                        <span>混合检索本地 SQLite 向量索引（覆盖全年 12 个月份）</span>
                      </div>
                      <div className="sc-tl-step is-done">
                        <span className="sc-tl-dot" />
                        <span>召回 18 条跨季对话片段并核对持久 messagePk</span>
                      </div>
                      <div className="sc-tl-step is-current">
                        <span className="sc-tl-dot" />
                        <span>已生成带原文引用的回答（点击编号定位左侧原文）</span>
                      </div>
                    </div>

                    <div className="sc-ai__answer">
                      <p>
                        你们今年最常围绕「吃顿热乎的」和「出门看晚霞」展开约定：五月份聊番茄锅时特别提到了响铃卷与虾滑
                        <button
                          type="button"
                          className={`sc-cite-btn ${activeCitation === 'c1' ? 'is-active' : ''}`}
                          onClick={() => {
                            playPress('down');
                            setActiveCitation('c1');
                          }}
                        >
                          [引用 #1]
                        </button>
                        ；最近一次在十一月中旬，对方拍下了江边落日并准备发原图给你留档
                        <button
                          type="button"
                          className={`sc-cite-btn ${activeCitation === 'c2' ? 'is-active' : ''}`}
                          onClick={() => {
                            playPress('down');
                            setActiveCitation('c2');
                          }}
                        >
                          [引用 #2]
                        </button>
                        。
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'export' && (
                <div className="sc-export">
                  <div className="sc-export__main">
                    <div className="sc-export__bar">
                      <div className="sc-seg-group">
                        <span className="sc-seg-label">格式</span>
                        <div className="sc-seg">
                          {[
                            { id: 'archive-zip', label: '完整归档' },
                            { id: 'markdown', label: 'Markdown' },
                            { id: 'excel', label: 'Excel' }
                          ].map(opt => (
                            <button
                              key={opt.id}
                              type="button"
                              className={exportFormat === opt.id ? 'is-active' : ''}
                              onClick={() => {
                                playPress('down');
                                setExportFormat(opt.id as typeof exportFormat);
                              }}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="sc-seg-group">
                        <span className="sc-seg-label">交付</span>
                        <div className="sc-seg">
                          {[
                            { id: 'folder', label: '文件夹' },
                            { id: 'zip', label: 'ZIP' }
                          ].map(opt => (
                            <button
                              key={opt.id}
                              type="button"
                              className={exportDelivery === opt.id ? 'is-active' : ''}
                              onClick={() => {
                                playPress('down');
                                setExportDelivery(opt.id as typeof exportDelivery);
                              }}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="sc-export__table">
                      {CONTACTS.map(c => {
                        const checked = selectedExportIds.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            className={`sc-export-row ${checked ? 'is-checked' : ''}`}
                            onClick={() => toggleExportContact(c.id)}
                          >
                            <span className="sc-checkbox" aria-hidden="true">
                              {checked ? <Icon name="check" size={13} /> : null}
                            </span>
                            <Avatar letter={c.letter} tone={c.tone} size="sm" />
                            <span className="sc-export-row__name">
                              <strong>{c.name}</strong>
                              <small className="sc-export-row__sub">
                                <span>最近消息 {c.lastDate}</span>
                                <span>支持附带媒体附件</span>
                              </small>
                            </span>
                            <span className="sc-export-row__count">{c.totalCount.toLocaleString()} 条</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sc-export__task dt-hatch">
                    <div className="sc-export__task-head">
                      <strong>
                        已勾选 {selectedExportIds.length} 位联系人 · {exportTotalMessages.toLocaleString()} 条
                      </strong>
                      <Tag tone={exportProgress === 100 && !exporting ? 'mint' : 'sky'}>
                        {exporting ? '打包写入中' : exportProgress === 100 ? '导出完成' : '等待开始'}
                      </Tag>
                    </div>
                    <div className="dt-progress__rail">
                      <div
                        className="dt-progress__rider"
                        style={{ left: `${Math.max(8, Math.min(92, exportProgress))}%` }}
                      >
                        <BurgerHead mood={riderMood} size={44} />
                      </div>
                      <div className="dt-progress__track">
                        <div className="dt-progress__fill" style={{ width: `${exportProgress}%` }} />
                      </div>
                    </div>
                    <div className="sc-export__task-foot">
                      <span>
                        输出：{exportFormat === 'archive-zip' ? '完整归档' : exportFormat === 'markdown' ? 'Markdown' : 'Excel'}（
                        {exportDelivery === 'zip' ? 'ZIP 压缩包' : '本地文件夹'}），如实附带历史范围与附件完整度清单。
                      </span>
                      <StickerButton
                        label={exporting ? '正在打包…' : '试跑导出进度'}
                        variant="sky"
                        size="sm"
                        onClick={e => runExportDemo(e.currentTarget)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          </div>
        </div>

        <p className="sc-footnote">
          注：以上为无隐私合成数据的交互演示，还原抖忆 {`v0.3.0`} 桌面端的暖纸手绘结构与功能范围；实际使用中所有数据均只存于你的本机硬盘。
        </p>
      </div>
    </section>
  );
}
