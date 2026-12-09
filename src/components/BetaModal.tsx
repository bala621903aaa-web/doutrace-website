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
              <h3 id="beta-modal-title">正式安装包正在打磨收尾中</h3>
            </div>
          </div>
          <button type="button" className="beta-close" onClick={onClose} aria-label="关闭弹窗">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="beta-panel__body">
          <p>
            为了保证离线归档、媒体完整性与安全边界全部通过真实环境验收，抖忆当前尚未挂出公开的一键安装包，也不会用未完成版本充当正式版。
          </p>
          <ul className="beta-list">
            <li>
              <strong>开源透明：</strong>全部桌面端代码已公开托管于 GitHub，欢迎 Star 关注或翻阅架构与测试文档。
            </li>
            <li>
              <strong>发布通知：</strong>首个通过完整发布门禁的 Windows（x64）正式版将在 <code>{SITE_CONFIG.domain}</code> 与 GitHub Releases 同步放出。
            </li>
            <li>
              <strong>联系交流：</strong>如果你有需求建议或内测反馈，可直接提 Issue 或发邮件联系作者。
            </li>
          </ul>
        </div>

        <div className="beta-panel__foot">
          <StickerButton
            label="前往 GitHub 关注"
            variant="mustard"
            href={SITE_CONFIG.githubUrl}
            external
            icon={<Icon name="github" size={16} />}
            iconAfter={<Icon name="arrowRight" size={15} />}
          />
          <StickerButton
            label="邮件联系作者"
            variant="sky"
            href={`mailto:${SITE_CONFIG.contactEmail}`}
            icon={<Icon name="mail" size={15} />}
          />
          <StickerButton label="知道了" variant="secondary" onClick={onClose} />
        </div>
      </div>
    </div>
  );
}
