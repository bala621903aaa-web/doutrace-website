import type { ReactNode } from 'react';

export type BurgerMood = 'hi' | 'ok' | 'err' | 'think' | 'sleepy' | 'celebrate' | 'glasses';

export type MascotText = { label: string; decorative?: never } | { decorative: true; label?: never };

interface MascotBase {
  size?: number;
  wobble?: boolean;
  className?: string;
}

export type BurgerProps = MascotText & MascotBase & { mood?: BurgerMood };
export type DuduProps = MascotText & MascotBase;
export type DuoProps = MascotText & MascotBase;

const FACE = 'M21 57C19 40 31 30 50 30 69 30 81 40 79 57 77 71 66 79 50 79 34 79 23 71 21 57Z';
const HAIR =
  'M19 61C10 36 26 11 50 11 74 11 90 36 81 61 80 55 79 50 77 45Q75 51 71 54 68 46 65 41 63 47 60 51 58 44 55 38 53 48 50 56 48 46 45 38 43 46 40 51 37 46 35 41 32 49 29 54 26 50 23 45C21 50 20 55 19 61Z';

const LINE = 'dt-mascot__line';
const HAIR_FILL = 'dt-mascot__hair';
const PAPER = 'dt-mascot__paper';
const INK = 'dt-mascot__ink';
const PINK = 'dt-mascot__pink';
const TOMATO = 'dt-mascot__tomato';
const MUSTARD = 'dt-mascot__mustard';
const SKY = 'dt-mascot__sky';
const MINT = 'dt-mascot__mint';
const TOMATO_LINE = 'dt-mascot__tomato-line';

function eyes(r = 5.2, dx = 0, dy = 0): ReactNode {
  return (
    <>
      <circle className={INK} cx={37 + dx} cy={60.5 + dy} r={r} />
      <circle className={INK} cx={63 + dx} cy={60.5 + dy} r={r} />
      <circle className={PAPER} cx={35.3 + dx} cy={58.8 + dy} r={1.5} />
      <circle className={PAPER} cx={61.3 + dx} cy={58.8 + dy} r={1.5} />
    </>
  );
}

const lids = <path className={LINE} strokeWidth={3.2} d="M30.5 55.2 43.6 54.8M56.4 54.8 69.5 55.2" />;
const happyEyes = <path className={LINE} strokeWidth={3.2} d="M31.5 62q5.5-7.5 11 0M57.5 62q5.5-7.5 11 0" />;
const openMouth = <path className={`${LINE} ${TOMATO}`} strokeWidth={2.4} d="M44.6 68.4q5.4 9.8 10.8 0Z" />;

function burgerParts(mood: BurgerMood): { face: ReactNode; extra?: ReactNode; top?: ReactNode; under?: ReactNode } {
  switch (mood) {
    case 'ok':
      return {
        face: (
          <>
            {happyEyes}
            {openMouth}
          </>
        ),
        extra: (
          <path
            className={`${LINE} ${MUSTARD}`}
            strokeWidth={2}
            d="M96 20l2.2 5.4 5.4 2.2-5.4 2.2-2.2 5.4-2.2-5.4-5.4-2.2 5.4-2.2Z"
          />
        )
      };
    case 'err':
      return {
        face: (
          <>
            {eyes(3.7, 0, 0.6)}
            <path className={LINE} strokeWidth={3} d="M30.5 56.4 43 52.8M57 52.8 69.5 56.4" />
            <path className={LINE} strokeWidth={2.2} d="M43.6 71.6q2.1-2.6 4.2 0t4.2 0 4.2 0" />
          </>
        ),
        extra: (
          <path
            className={`${LINE} ${SKY}`}
            strokeWidth={2}
            d="M87 38c-2.4 4.4-3.6 7-1.2 9 2.4 1.6 5-.6 3.8-3.8-.6-1.8-1.4-3.4-2.6-5.2Z"
          />
        )
      };
    case 'think':
      return {
        face: (
          <>
            {eyes(4.3, 1.6, -1.4)}
            {lids}
            <path className={LINE} strokeWidth={2.3} d="M45.6 71.4q4.4-1.6 8.8.6" />
          </>
        ),
        extra: (
          <g className={`${LINE} ${PAPER}`} strokeWidth={2}>
            <circle cx={88} cy={34} r={2.2} />
            <circle cx={94} cy={24} r={3.2} />
            <circle cx={99} cy={11} r={4.4} />
          </g>
        )
      };
    case 'sleepy':
      return {
        face: (
          <>
            <path className={LINE} strokeWidth={3.2} d="M31.5 59.5q5.5 5.2 11 0M57.5 59.5q5.5 5.2 11 0" />
            <ellipse className={INK} cx={50} cy={71.6} rx={2.4} ry={2.9} />
          </>
        ),
        extra: (
          <g className={LINE} strokeWidth={2.2}>
            <path d="M88 34h6l-6 6h6" />
            <path d="M96 17h7l-7 7h7" />
          </g>
        )
      };
    case 'celebrate':
      return {
        face: (
          <>
            {happyEyes}
            {openMouth}
          </>
        ),
        top: (
          <g className={LINE} strokeWidth={3}>
            <path className={MUSTARD} d="M38.5 16C43 8 47-2 50-9.5 53-2 57 8 61.5 16 54 19 46 19 38.5 16Z" />
            <path className={TOMATO_LINE} strokeWidth={2.4} d="M42 9.4c5 1.6 11 1.6 16 0M45.6 1.8c2.8.8 6 .8 8.8 0" />
            <circle className={TOMATO} cx={50} cy={-8.6} r={3.4} />
          </g>
        ),
        extra: (
          <g className={LINE} strokeWidth={1.8}>
            <path className={MINT} d="M-3 26l5-2 1.4 3.6-5 2Z" />
            <path className={TOMATO} d="M96 22l5 1.6-1 3.8-5-1.6Z" />
            <path className={SKY} d="M99 42l4-2.6 2 3.2-4 2.6Z" />
            <circle className={MUSTARD} cx={0} cy={46} r={2.6} />
            <circle className={PINK} cx={90} cy={6} r={2.4} />
          </g>
        )
      };
    case 'glasses':
      return {
        under: (
          <g className={LINE} strokeWidth={2.5}>
            <circle className={PAPER} cx={37} cy={60.5} r={8.8} />
            <circle className={PAPER} cx={63} cy={60.5} r={8.8} />
            <path d="M45.8 59.6q4.2-2.4 8.4 0M28.2 59.4l-7-1.6M71.8 59.4l7-1.6" />
          </g>
        ),
        face: (
          <>
            {eyes()}
            {lids}
            <ellipse className={INK} cx={50} cy={73.2} rx={2} ry={2.3} />
          </>
        )
      };
    case 'hi':
    default:
      return {
        face: (
          <>
            {eyes()}
            {lids}
            <path className={LINE} strokeWidth={2.2} d="M46.4 70.4q1.8 2.4 3.6 0 1.8 2.4 3.6 0" />
          </>
        )
      };
  }
}

function Frame({
  text,
  className,
  kind,
  children
}: {
  text: MascotText;
  className?: string;
  kind: string;
  children: ReactNode;
}) {
  const classes = ['dt-mascot', className].filter(Boolean).join(' ');
  return (
    <span className={classes} data-kind={kind}>
      {children}
      {text.label ? <span className="dt-mascot__label">{text.label}</span> : null}
    </span>
  );
}

export function BurgerHead({ mood, size, className }: { mood: BurgerMood; size?: number; className?: string }) {
  const { face, extra, top, under } = burgerParts(mood);
  const body = (
    <>
      <g className={LINE} strokeWidth={3}>
        <circle className={HAIR_FILL} cx={26} cy={15} r={9.5} />
        <circle className={HAIR_FILL} cx={74} cy={15} r={9.5} />
        <circle className={PAPER} strokeWidth={1.8} cx={25.2} cy={13.8} r={3.3} />
        <circle className={PAPER} strokeWidth={1.8} cx={74.8} cy={13.8} r={3.3} />
        <path className={HAIR_FILL} d="M22 57C10 60 3 72 6 86 14 84 22 76 25 66Z" />
        <path className={HAIR_FILL} d="M78 57c12 3 19 15 16 29-8-2-16-10-19-20Z" />
        <path className={PAPER} d={FACE} />
      </g>
      <ellipse className={PINK} cx={28.5} cy={68.6} rx={5.6} ry={3.3} />
      <ellipse className={PINK} cx={71.5} cy={68.6} rx={5.6} ry={3.3} />
      <path className={`${LINE} ${HAIR_FILL}`} strokeWidth={3} d={HAIR} />
      {top}
      {under}
      {face}
      {extra}
    </>
  );

  if (size !== undefined) {
    return (
      <svg
        className={['dt-mascot__art', className].filter(Boolean).join(' ')}
        width={size}
        viewBox="-6 -12 112 96"
        aria-hidden="true"
        focusable="false"
      >
        {body}
      </svg>
    );
  }
  return body;
}

export function BuddyHands() {
  return (
    <svg className="dt-button__buddy-hands" viewBox="0 0 84 22" aria-hidden="true" focusable="false">
      <g className="dt-mascot__line dt-mascot__paper" strokeWidth={2.6}>
        <path d="M14 14C13 5 27 4 28 13 28 18 15 19 14 14Z" />
        <path d="M56 13C56 4 70 5 70 14 69 19 56 18 56 13Z" />
      </g>
      <path className="dt-mascot__line" strokeWidth={1.8} d="M19 12v4M23 12v4M61 12v4M65 12v4" />
    </svg>
  );
}

export function Burger(props: BurgerProps) {
  const { mood = 'hi', size = 84, wobble = false, className } = props;
  return (
    <Frame text={props} className={className} kind="burger">
      <svg
        className={wobble ? 'dt-mascot__art dt-wobble' : 'dt-mascot__art'}
        width={size}
        viewBox="-6 -12 112 96"
        aria-hidden="true"
        focusable="false"
      >
        <BurgerHead mood={mood} />
      </svg>
    </Frame>
  );
}

function fluff(cx: number, cy: number, rx: number, ry: number, n: number, k: number): string {
  const point = (i: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  };
  const fmt = (p: number[]) => p.map(v => v.toFixed(1)).join(' ');
  let d = 'M' + fmt(point(0));
  for (let i = 0; i < n; i += 1) {
    const a = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / n;
    d += 'Q' + fmt([cx + (rx + k) * Math.cos(a), cy + (ry + k) * Math.sin(a)]) + ' ' + fmt(point(i + 1));
  }
  return d + 'Z';
}

const DUDU_BODY = fluff(42, 50, 30, 27, 13, 5.5);

export function DuduBody() {
  return (
    <>
      <g className={LINE} strokeWidth={3}>
        <path className={PAPER} d="M21 30 24 7 39 20Z" />
        <path className={PAPER} d="M63 30 60 7 45 20Z" />
        <path className={PAPER} d={DUDU_BODY} />
      </g>
      <ellipse className={PINK} cx={23} cy={53} rx={5} ry={3} />
      <ellipse className={PINK} cx={61} cy={53} rx={5} ry={3} />
      <path className={LINE} strokeWidth={2.6} d="M26.5 44.5q4.5-5 9 0M48.5 44.5q4.5-5 9 0" />
      <ellipse className={INK} cx={42} cy={48.6} rx={2.5} ry={1.8} />
      <path className={`${LINE} ${PINK}`} strokeWidth={2.2} d="M39 54.4q3 8.6 6 0Z" />
      <path className={LINE} strokeWidth={2.4} d="M35.5 51.6q3.25 3.8 6.5 0 3.25 3.8 6.5 0" />
    </>
  );
}

export function Dudu(props: DuduProps) {
  const { size = 84, wobble = false, className } = props;
  return (
    <Frame text={props} className={className} kind="dudu">
      <svg
        className={wobble ? 'dt-mascot__art dt-wobble' : 'dt-mascot__art'}
        width={size}
        viewBox="0 0 84 84"
        aria-hidden="true"
        focusable="false"
      >
        <DuduBody />
      </svg>
    </Frame>
  );
}

export function Duo(props: DuoProps) {
  const { size = 224, wobble = false, className } = props;
  return (
    <Frame text={props} className={className} kind="duo">
      <svg
        className={wobble ? 'dt-mascot__art dt-wobble' : 'dt-mascot__art'}
        width={size}
        viewBox="0 0 196 166"
        aria-hidden="true"
        focusable="false"
      >
        <ellipse className="dt-mascot__shadow" cx={98} cy={160} rx={86} ry={4.6} />
        <path className={`${LINE} dt-mascot__grass`} strokeWidth={2.4} d="M6 160l3-9 2.4 9M182 160l3-8 3 8M150 162l2-5 2 5" />
        <g className={LINE} strokeWidth={3}>
          <path className="dt-mascot__jacket" d="M42 97C30 103 27 126 30 142h68c3-16 0-39-12-45Z" />
          <path strokeWidth={2.2} d="M31 119q33 5 66 0M30 131q34 5 68 0M64 100v42" />
          <path className={INK} d="M38 142h52l2.5 9h-57Z" />
          <path strokeWidth={2.6} d="M53 151v5M75 151v5" />
          <path className={PINK} d="M46 155h13v7H46ZM69 155h13v7H69Z" />
        </g>
        <g transform="translate(14 22)">
          <BurgerHead mood="hi" />
        </g>
        <g transform="translate(104 80)">
          <DuduBody />
        </g>
      </svg>
    </Frame>
  );
}
