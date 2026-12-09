import { createPortal } from 'react-dom';

const WOBBLE_SCALE = 1.9;
const SEEDS = [3, 11, 23] as const;

export function SketchFilters() {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <svg className="dt-sketch-filters" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {SEEDS.map((seed, index) => (
          <filter key={seed} id={`dt-wob${index + 1}`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.032" numOctaves={2} seed={seed} />
            <feDisplacementMap in="SourceGraphic" scale={WOBBLE_SCALE} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        ))}
      </defs>
    </svg>,
    document.body
  );
}
