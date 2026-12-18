import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { triggerInkBurst } from './ink-burst';
import type { BurstPreset } from './ink-burst';
import { BuddyHands, BurgerHead } from './Mascot';
import type { BurgerMood } from './Mascot';
import { playPress } from './press-sound';

export type ButtonVariant = 'primary' | 'secondary' | 'mustard' | 'mint' | 'sky' | 'pink' | 'ghost';

export interface StickerButtonProps {
  label: string;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  shadow?: 'soft' | 'solid';
  href?: string;
  external?: boolean;
  icon?: ReactNode;
  iconAfter?: ReactNode;
  buddy?: BurgerMood;
  buddyClickMood?: BurgerMood;
  burst?: boolean | BurstPreset;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  className?: string;
  ariaLabel?: string;
}

export function StickerButton({
  label,
  variant = 'secondary',
  size = 'md',
  shadow = 'soft',
  href,
  external,
  icon,
  iconAfter,
  buddy,
  buddyClickMood,
  burst,
  onClick,
  className,
  ariaLabel
}: StickerButtonProps) {
  const [released, setReleased] = useState(false);
  const [cheering, setCheering] = useState(false);
  const releaseTimer = useRef<number | null>(null);
  const cheerTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (releaseTimer.current) window.clearTimeout(releaseTimer.current);
      if (cheerTimer.current) window.clearTimeout(cheerTimer.current);
    },
    []
  );

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (burst) {
      triggerInkBurst(event.currentTarget, burst === true ? 'confetti' : burst);
    }
    setReleased(true);
    if (releaseTimer.current) window.clearTimeout(releaseTimer.current);
    releaseTimer.current = window.setTimeout(() => setReleased(false), 380);

    if (buddy && buddyClickMood) {
      setCheering(true);
      if (cheerTimer.current) window.clearTimeout(cheerTimer.current);
      cheerTimer.current = window.setTimeout(() => setCheering(false), 1200);
    }
    onClick?.(event);
  };

  const classes = ['dt-button', `dt-button--${variant}`, className].filter(Boolean).join(' ');
  const activeMood = cheering && buddyClickMood ? buddyClickMood : buddy;

  const content = (
    <>
      {activeMood ? (
        <>
          <BurgerHead mood={activeMood} size={82} className="dt-button__buddy dt-wobble" />
          <BuddyHands />
        </>
      ) : null}
      {icon ? <span className="dt-button__icon">{icon}</span> : null}
      <span className="dt-button__label">{label}</span>
      {iconAfter ? <span className="dt-button__icon">{iconAfter}</span> : null}
    </>
  );

  const shared = {
    className: classes,
    'data-size': size,
    'data-shadow': shadow,
    'data-released': released ? '' : undefined,
    'aria-label': ariaLabel,
    onPointerDown: () => playPress('down'),
    onPointerUp: () => playPress('up'),
    onClick: handleClick
  };

  if (href) {
    return (
      <a
        {...shared}
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
      >
        {content}
      </a>
    );
  }

  return (
    <button type="button" {...shared}>
      {content}
    </button>
  );
}

export function Tag({
  tone = 'paper',
  children
}: {
  tone?: 'paper' | 'mint' | 'mustard' | 'pink' | 'sky';
  children: ReactNode;
}) {
  return (
    <span className="dt-tag" data-tone={tone}>
      {children}
    </span>
  );
}

export function StickyNote({
  tone,
  tilt,
  value,
  label,
  sub
}: {
  tone: 'mustard' | 'pink' | 'mint';
  tilt: 'left' | 'right' | 'slight';
  value: string;
  label: string;
  sub: string;
}) {
  return (
    <div className="dt-note" data-tone={tone} data-tilt={tilt}>
      <strong className="dt-note__value">{value}</strong>
      <span className="dt-note__label">{label}</span>
      <span className="dt-note__sub">{sub}</span>
    </div>
  );
}

export function Avatar({
  letter,
  tone = 'sky',
  size = 'md'
}: {
  letter: string;
  tone?: 'sky' | 'pink' | 'mint' | 'mustard';
  size?: 'sm' | 'md';
}) {
  return (
    <span className="dt-avatar" data-tone={tone} data-size={size} aria-hidden="true">
      {letter}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="dt-kbd">{children}</kbd>;
}

/** 手绘 DouTrace 字标 SVG（与桌面端标题栏完全一致） */
export function DouTraceWordmark({ height = 24 }: { height?: number }) {
  return (
    <span className="dt-wordmark">
      <svg
        height={height}
        viewBox="0 0 108 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4.2 4.6C4.0 9.6 4.1 14.8 4.4 19.6" />
        <path d="M3.8 4.8C10.5 4.2 15.6 6.8 15.4 12.1C15.2 17.3 10.6 19.9 4.2 19.5" />
        <path d="M24.2 10.2C20.6 10.1 18.8 12.6 19.0 15.5C19.2 18.4 21.4 19.8 24.4 19.6C27.5 19.4 29.3 17.2 29.1 14.3C28.9 11.5 27.0 10.2 24.2 10.2" />
        <path d="M33.6 10.4C33.4 14.4 33.7 19.4 37.3 19.6C40.1 19.7 41.7 17.6 42.6 15.1" />
        <path d="M42.7 10.3C42.6 13.6 42.7 16.9 43.1 19.6" />
        <path d="M46.8 5.2C51.2 4.7 55.9 4.5 60.4 4.9" />
        <path d="M53.6 5.0C53.3 9.8 53.3 14.7 53.6 19.6" />
        <path d="M63.4 10.4C63.3 13.5 63.3 16.6 63.5 19.6" />
        <path d="M63.6 13.4C64.8 11.1 67.2 9.9 70.2 10.5" />
        <path d="M81.5 11.4C79.4 9.9 75.0 10.3 73.7 13.5C72.6 16.5 74.2 19.6 77.6 19.6C79.8 19.6 81.2 18.2 81.8 16.2" />
        <path d="M81.9 10.4C81.8 13.6 81.9 16.8 82.4 19.5" />
        <path d="M93.8 11.6C91.9 9.9 88.2 10.2 86.7 12.8C85.4 15.4 86.5 19.2 89.8 19.6C91.8 19.8 93.3 19.0 94.3 17.8" />
        <path d="M97.5 14.8C100.3 14.7 103.3 14.4 105.7 13.9C105.8 11.2 103.7 9.9 101.2 10.2C98.3 10.5 96.8 13.1 97.3 16.1C97.8 18.8 100.2 19.9 103.1 19.5C104.3 19.3 105.2 18.8 105.9 18.1" />
      </svg>
      <span className="dt-sr-only">DouTrace</span>
    </span>
  );
}

/** 汉堡标题栏图标 */
export function BurgerMark({ size = 26 }: { size?: number }) {
  return (
    <img
      src="/icons/burger-mark.svg"
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      className="dt-brand-mark"
    />
  );
}

export type IconName =
  | 'chat'
  | 'analysis'
  | 'sparkle'
  | 'export'
  | 'media'
  | 'shield'
  | 'search'
  | 'calendar'
  | 'github'
  | 'volume'
  | 'volumeOff'
  | 'arrowRight'
  | 'arrowDown'
  | 'check'
  | 'x'
  | 'chevronDown'
  | 'mail'
  | 'play'
  | 'pause'
  | 'database'
  | 'lock';

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const
  };

  switch (name) {
    case 'chat':
      return (
        <svg {...common}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case 'analysis':
      return (
        <svg {...common}>
          <path d="M12 20V10" />
          <path d="M18 20V4" />
          <path d="M6 20v-4" />
        </svg>
      );
    case 'sparkle':
      return (
        <svg {...common}>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />
          <path d="M19 3v4M17 5h4" />
        </svg>
      );
    case 'export':
      return (
        <svg {...common}>
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M5 20h14" />
        </svg>
      );
    case 'media':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="9" cy="10" r="1.5" />
          <path d="m21 15-5-5-7 7" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3 5 6v6c0 5 3.5 8 7 9 3.5-1 7-4 7-9V6Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M8 3v4M16 3v4M3 10h18" />
        </svg>
      );
    case 'github':
      return (
        <svg {...common} strokeWidth={1.9}>
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
          <path d="M9 18c-4.51 2-5-2-7-2" />
        </svg>
      );
    case 'volume':
      return (
        <svg {...common}>
          <path d="M11 5 6 9H3v6h3l5 4Z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.8 5.8a9 9 0 0 1 0 12.4" />
        </svg>
      );
    case 'volumeOff':
      return (
        <svg {...common}>
          <path d="M11 5 6 9H3v6h3l5 4Z" />
          <path d="m22 9-6 6M16 9l6 6" />
        </svg>
      );
    case 'arrowRight':
      return (
        <svg {...common}>
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case 'arrowDown':
      return (
        <svg {...common}>
          <path d="M12 5v14M6 13l6 6 6-6" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common} strokeWidth={2.4}>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      );
    case 'x':
      return (
        <svg {...common} strokeWidth={2.2}>
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      );
    case 'chevronDown':
      return (
        <svg {...common}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    case 'mail':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <path d="M7 5.5v13l11-6.5Z" />
        </svg>
      );
    case 'pause':
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <rect x="6" y="5" width="4" height="14" rx="1" />
          <rect x="14" y="5" width="4" height="14" rx="1" />
        </svg>
      );
    case 'database':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="5" rx="8" ry="3" />
          <path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5" />
          <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
  }
}
