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
              <h3 id="beta-modal-title">当前仅开放网页演示</h3>
            </div>
          </div>
          <button type="button" className="beta-close" onClick={onClose} aria-label="关闭弹窗">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="beta-panel__body">
          <p>
            这里可以体验 DouTrace 的界面和交互。演示使用虚构数据，不需要登录或提供聊天记录。
          </p>
          <ul className="beta-list">
            <li>
              <strong>开发进度</strong>　已完成内置订阅代理移除、双层 AI 隐私授权、同步范围确认与遇限硬停、媒体与撤回合规整改、细粒度本地删除及专有软件许可切换；整体仍处于开发预览阶段，发布前的合规复核尚未全部结束。
            </li>
            <li>
              <strong>发布安排</strong>　目前没有公开安装包，发布时间尚未确定。
            </li>
            <li>
              <strong>联系作者</strong>　欢迎反馈建议或隐私问题，请勿发送真实聊天记录、账号凭据或验证码。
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
