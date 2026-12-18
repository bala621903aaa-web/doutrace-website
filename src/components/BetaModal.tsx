import { useEffect } from 'react';
import { SITE_CONFIG } from '../site.config';
import { Burger } from '../ui/Mascot';
import { Icon, StickerButton, Tag } from '../ui/Primitives';

export function BetaModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="beta-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="beta-modal-title"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="beta-panel dt-hatch">
        <div className="beta-panel__head">
          <div className="beta-panel__brand">
            <Burger mood="glasses" decorative wobble size={68} />
            <div>
              <Tag tone="mustard">{SITE_CONFIG.version} · {SITE_CONFIG.releaseStatus}</Tag>
              <h3 id="beta-modal-title">目前仅开放网页演示</h3>
            </div>
          </div>
          <button type="button" className="beta-close" onClick={onClose} aria-label="关闭弹窗">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="beta-panel__body">
          <p>
            你可以先在这里体验 DouTrace 的界面和交互。页面里展示的都是虚构对话，不需要登录，也不会读取你的聊天记录。
          </p>
          <ul className="beta-list">
            <li>
              <strong>现在做到哪一步</strong>　桌面端正在打磨聊天保存、关键词搜索、互动回顾、可选 AI 问答与本地数据管理体验。发布前的细节完善和检查还在进行中，暂时没有开放下载。
            </li>
            <li>
              <strong>什么时候能用上</strong>　目前还没有公开安装包，具体发布时间暂未确定。如果你对功能有建议，欢迎写信告诉我们。
            </li>
            <li>
              <strong>联系与反馈</strong>　欢迎反馈想法或询问隐私相关问题，请勿在邮件中附带真实聊天记录、账号密码或验证码。
            </li>
          </ul>
        </div>

        <div className="beta-panel__foot">
          <StickerButton
            label="邮件联系作者"
            variant="mustard"
            href={`mailto:${SITE_CONFIG.contactEmail}`}
            icon={<Icon name="mail" size={15} />}
            iconAfter={<Icon name="arrowRight" size={15} />}
          />
          <StickerButton label="知道了" variant="secondary" onClick={onClose} />
        </div>
      </div>
    </div>
  );
}
