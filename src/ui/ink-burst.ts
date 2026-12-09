const SVG_NS = 'http://www.w3.org/2000/svg';
const BURST_EASING = 'cubic-bezier(.2,.8,.3,1)';

export type BurstPreset = 'confetti' | 'stars' | 'sparkle';
type BurstTone = 'ink' | 'mustard' | 'pink' | 'sky' | 'mint';
type ShapeBuilder = (doc: Document, tone: BurstTone) => SVGElement;

const TONES: readonly BurstTone[] = ['mustard', 'mint', 'pink', 'sky', 'ink'];

function svgEl(doc: Document, tag: 'path' | 'circle' | 'g', attrs: Record<string, string>): SVGElement {
  const el = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  return el;
}

const STAR: ShapeBuilder = (doc, tone) =>
  svgEl(doc, 'path', {
    d: 'M0 -10 L3 -3.2 L10 -3 L4.5 1.8 L6.4 9 L0 5 L-6.4 9 L-4.5 1.8 L-10 -3 L-3 -3.2 Z',
    class: `dt-burst-fill--${tone} dt-burst-ink-stroke`,
    'stroke-width': '1.6',
    'stroke-linejoin': 'round'
  });

const TWINKLE: ShapeBuilder = (doc, tone) =>
  svgEl(doc, 'path', {
    d: 'M0 -10 Q1.3 -1.3 10 0 Q1.3 1.3 0 10 Q-1.3 1.3 -10 0 Q-1.3 -1.3 0 -10Z',
    class: `dt-burst-fill--${tone} dt-burst-ink-stroke`,
    'stroke-width': '1.5',
    'stroke-linejoin': 'round'
  });

const CIRCLE: ShapeBuilder = (doc, tone) =>
  svgEl(doc, 'circle', {
    r: '4.2',
    class: `dt-burst-fill--${tone} dt-burst-ink-stroke`,
    'stroke-width': '1.6'
  });

const SQUIGGLE: ShapeBuilder = (doc, tone) =>
  svgEl(doc, 'path', {
    d: 'M-9 0 q2.3 -4.5 4.5 0 t4.5 0 t4.5 0 t4.5 0',
    class: `dt-burst-no-fill dt-burst-stroke--${tone}`,
    'stroke-width': '3.2',
    'stroke-linecap': 'round'
  });

const SHAPES: Record<BurstPreset, readonly ShapeBuilder[]> = {
  confetti: [STAR, TWINKLE, CIRCLE, SQUIGGLE],
  stars: [STAR, TWINKLE],
  sparkle: [TWINKLE, CIRCLE]
};

function isReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function ensureLayer(doc: Document): SVGSVGElement | null {
  if (!doc.body) return null;
  const existing = doc.body.querySelector<SVGSVGElement>('svg.dt-burst-layer');
  if (existing) return existing;
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'dt-burst-layer');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  doc.body.appendChild(svg);
  return svg;
}

let seq = 0;

export function triggerInkBurst(target: HTMLElement | null, preset: BurstPreset = 'confetti'): void {
  if (!target || typeof document === 'undefined' || isReducedMotion()) return;
  const layer = ensureLayer(document);
  if (!layer) return;

  const rect = target.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const builders = SHAPES[preset];
  const count = preset === 'confetti' ? 12 : 9;
  seq += 1;

  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + ((seq * 17 + i * 31) % 10) * 0.04;
    const dist = 42 + ((i * 29 + seq * 13) % 44);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 14;
    const rot = ((i % 2 === 0 ? 1 : -1) * (45 + (i * 19) % 120));
    const tone = TONES[(i + seq) % TONES.length];

    const g = svgEl(document, 'g', { class: 'dt-burst-particle' });
    g.appendChild(builders[i % builders.length](document, tone));
    layer.appendChild(g);

    if (typeof g.animate === 'function') {
      const anim = g.animate(
        [
          { opacity: 1, transform: `translate(${cx}px, ${cy}px) scale(0.35) rotate(0deg)` },
          { opacity: 1, transform: `translate(${cx + dx * 0.72}px, ${cy + dy * 0.72}px) scale(1.05) rotate(${rot * 0.6}deg)`, offset: 0.55 },
          { opacity: 0, transform: `translate(${cx + dx}px, ${cy + dy + 16}px) scale(0.6) rotate(${rot}deg)` }
        ],
        {
          duration: 540 + (i % 4) * 55,
          easing: BURST_EASING,
          fill: 'forwards'
        }
      );
      anim.onfinish = () => g.remove();
      anim.oncancel = () => g.remove();
    } else {
      g.remove();
    }
  }
}
