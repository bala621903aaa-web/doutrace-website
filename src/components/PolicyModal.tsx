import { useEffect } from 'react';
import { SITE_CONFIG } from '../site.config';
import { Icon, StickerButton, Tag } from '../ui/Primitives';

export type PolicyModalKind = 'privacy' | 'license' | null;

export function PolicyModal({
  kind,
  onClose,
  onSwitch
}: {
  kind: PolicyModalKind;
  onClose: () => void;
  onSwitch: (next: Exclude<PolicyModalKind, null>) => void;
}) {
  useEffect(() => {
    if (!kind) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [kind, onClose]);

  if (!kind) return null;

  const isPrivacy = kind === 'privacy';

  return (
    <div
      className="beta-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="beta-panel policy-panel dt-hatch">
        <div className="beta-panel__head">
          <div className="policy-head">
            <div className="policy-tabs" role="tablist" aria-label="声明与许可切换">
              <button
                type="button"
                role="tab"
                aria-selected={isPrivacy}
                className={`policy-tab ${isPrivacy ? 'is-active' : ''}`}
                onClick={() => onSwitch('privacy')}
              >
                隐私说明
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isPrivacy}
                className={`policy-tab ${!isPrivacy ? 'is-active' : ''}`}
                onClick={() => onSwitch('license')}
              >
                软件许可与声明
              </button>
            </div>
            <h3 id="policy-modal-title">
              {isPrivacy ? '数据与隐私说明' : '软件许可与第三方声明'}
            </h3>
          </div>
          <button type="button" className="beta-close" onClick={onClose} aria-label="关闭弹窗">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="beta-panel__body policy-body">
          {isPrivacy ? (
            <>
              <p className="policy-lead">
                这里汇总了 DouTrace 桌面开发版与本网站的完整数据处理说明，尽量用直白的方式把关键边界说清楚。
              </p>

              <section className="policy-block">
                <h4>一、本网站如何处理访问信息</h4>
                <ul>
                  <li>
                    <strong>访问日志</strong>　本网站为静态展示页面，服务器会记录常规访问日志（如 IP 地址、访问时间和请求路径），仅用于维持站点运行、防护异常流量与排查故障。
                  </li>
                  <li>
                    <strong>本地偏好</strong>　右上角的「按压音效」开关偏好仅保存在你的浏览器本地，不会上传。本页演示使用虚构对话，不需要登录，也不会读取你的聊天记录。
                  </li>
                  <li>
                    <strong>邮件联系</strong>　点击联系按钮会打开你的邮件软件，向 <code>{SITE_CONFIG.contactEmail}</code> 发送邮件；发信后作者会收到你的邮箱地址与邮件内容。请勿附带真实聊天记录、账号密码或验证码。
                  </li>
                </ul>
              </section>

              <section className="policy-block">
                <h4>二、桌面端的存储与联网</h4>
                <ul>
                  <li>
                    <strong>本机存储为主</strong>　聊天记录、图片、语音、视频以及分组备注等均保存在你自己的电脑上。目前聊天记录与媒体文件暂未单独设置应用密码加密，建议配合电脑系统锁屏或磁盘加密使用；AI 服务的访问密钥会通过系统安全机制加密保存。
                  </li>
                  <li>
                    <strong>何时需要联网</strong>　通过独立窗口登录抖音、同步新消息和获取部分媒体需要联网。不联网时，已保存的内容仍可正常阅读、搜索、统计和导出。
                  </li>
                  <li>
                    <strong>同步范围与后台任务</strong>　确认范围前不会开始拉取聊天历史；由你选择最近 7 天、指定好友或全部可用对话，并决定是否保存媒体附件。部分同步会在后台继续运行，可随时暂停、停止或排除指定好友；遇到平台验证、频率限制或访问受限时会自动停止。
                  </li>
                  <li>
                    <strong>历史与媒体限制</strong>　能保存的范围取决于抖音网页版实际提供的记录。DouTrace 不会恢复已撤回消息的原文，遇到撤回会按正常占位显示；受保护的视频或在线流媒体可能无法保存，部分 HEIC 图片需使用系统看图应用查看。
                  </li>
                </ul>
              </section>

              <section className="policy-block">
                <h4>三、可选 AI 功能与授权</h4>
                <ul>
                  <li>
                    <strong>非必需功能</strong>　保存、阅读、搜索、统计、浏览媒体与导出都不依赖 AI。
                  </li>
                  <li>
                    <strong>数据发送对象</strong>　只有经你明确授权后，问题、相关聊天片段及附带图片才会发往你自行配置的云端 AI 服务商或本地模型工具（如 Ollama、LM Studio）。使用云端接口、第三方转发服务，或未确认仅在本机运行的本地服务，都可能涉及数据外发及境外处理。系统不会擅自切换至未授权的其他服务商，更换服务商或地址后也不会沿用之前的图片等敏感权限。
                  </li>
                  <li>
                    <strong>两种独立授权</strong>　单次主动问答与按联系人开启的后台自动记忆整理分别授权。后台整理默认关闭，开启后可能分批处理该联系人的完整历史记录和后续新增消息；你可以随时暂停、撤销授权，或单独清理 AI 笔记与对话记录，这不会误删原始聊天。
                  </li>
                </ul>
              </section>

              <section className="policy-block">
                <h4>四、管理、删除与导出</h4>
                <ul>
                  <li>
                    <strong>退出与删除</strong>　退出登录仅清除浏览器登录状态，保留本地已保存的记录。你可以删除单条消息（并记录跳过标记以免下次同步再拉回）、删除单个联系人或单个账号的本地档案、清理无用缓存，或清空全部应用数据。删除操作仅作用于你电脑上的副本，不会删除抖音里的聊天。
                  </li>
                  <li>
                    <strong>导出提醒</strong>　支持完整归档（可含媒体）、Markdown 文档与 Excel 表格（后两者仅含文字）。导出文件可能包含个人及他人敏感信息，开启脱敏只能替换文字中的姓名、账号、手机号、证件号、邮箱、银行卡和常见密钥，不能自动遮挡图片、语音和视频中的内容。
                  </li>
                </ul>
              </section>
            </>
          ) : (
            <>
              <div className="policy-tags">
                <Tag tone="paper">个人独立开发</Tag>
                <Tag tone="sky">非官方工具</Tag>
                <Tag tone="mint">开发预览</Tag>
              </div>

              <section className="policy-block">
                <h4>一、独立开发与非官方声明</h4>
                <p>
                  DouTrace 由个人独立开发与维护，与抖音（字节跳动）及任何 AI 模型服务商均无隶属、合作或官方授权关系。请仅处理你有权访问和保存的聊天记录，尊重对话另一方的隐私与相关平台规则。
                </p>
              </section>

              <section className="policy-block">
                <h4>二、软件许可（EULA）</h4>
                <p>
                  版权所有 © 2026 DouTrace，保留所有权利（All Rights Reserved）。DouTrace 客户端原创代码、界面设计、品牌标识、吉祥物（「汉堡」「嘟嘟」）及相关文档适用专有软件许可（EULA）：在通过正式授权渠道合法取得后，仅限用于个人设备上的合法聊天归档与查阅，未经许可不得擅自再分发、转售或移除版权声明。
                </p>
                <p>
                  本软件按「现状」提供，目前尚处于开发预览阶段，暂未开放公开下载，发布范围与时间尚未确定。使用本工具时请注意备份重要文件，并独立评估第三方平台规则及 AI 服务条款。
                </p>
              </section>

              <section className="policy-block">
                <h4>三、第三方开源组件与字体许可</h4>
                <p>
                  随应用分发的第三方开源组件和字体继续遵循各自原始许可，不受 DouTrace 专有许可限制：
                </p>
                <ul>
                  <li>
                    <strong>界面字体</strong>　「DouTrace Round」（改自 Maple Mono CN v7.9，收窄中文字符格）与「Sketchpop」均采用 <strong>SIL Open Font License 1.1 (SIL OFL 1.1)</strong>，可查阅{' '}
                    <a className="policy-inline-link" href="/fonts/OFL-DouTraceRound.txt" target="_blank" rel="noopener noreferrer">
                      OFL-DouTraceRound.txt
                    </a>{' '}
                    与{' '}
                    <a className="policy-inline-link" href="/fonts/OFL-Sketchpop.txt" target="_blank" rel="noopener noreferrer">
                      OFL-Sketchpop.txt
                    </a>。
                  </li>
                  <li>
                    <strong>核心开源依赖</strong>　包括 Electron / Chromium（MIT 及随包声明）、React / React DOM（MIT）、PlopUI 与 Radix UI（MIT）、better-sqlite3 与 SQLite（MIT / Public Domain）、@node-rs/jieba（MIT）、fflate（MIT）、playwright-core 及其内联依赖（Apache-2.0 等宽松许可）。完整声明见客户端随附的第三方许可清单。
                  </li>
                </ul>
              </section>

              <section className="policy-block">
                <h4>四、权利通知与联系</h4>
                <p>
                  如对本网站内容、隐私处理或版权归属有任何疑问或异议，请发邮件至 <code>{SITE_CONFIG.contactEmail}</code>，我们会尽快核实处理。请勿在邮件中发送真实私聊内容、密码或验证码。
                </p>
              </section>
            </>
          )}
        </div>

        <div className="beta-panel__foot">
          <StickerButton
            label="邮件联系"
            variant="secondary"
            href={`mailto:${SITE_CONFIG.contactEmail}`}
            icon={<Icon name="mail" size={15} />}
          />
          <StickerButton label="知道了" variant="mustard" onClick={onClose} />
        </div>
      </div>
    </div>
  );
}
