import { useEffect, useMemo, useState, type CSSProperties } from 'react';

export type LiquidDirection = 'top' | 'bottom' | 'left' | 'right';

export interface LiquidScrollProps {
  /** Edge from which the progressive blur emanates. */
  direction?: LiquidDirection;
  /** Maximum blur radius in pixels at the outer edge. */
  intensity?: number;
  /** Backdrop color saturation multiplier (1 = neutral, >1 = richer). */
  saturation?: number;
  /** Number of stacked masked blur layers for smoothness. */
  layers?: number;
  /** Controls how gradually the effect fades (0.4 = tighter, 1.4 = softer). */
  transition?: number;
  /** Thickness of the blur band (height for top/bottom, width for left/right). */
  size?: string;
  /** Optional subtle atmospheric tint at the outer edge (empty = pure blur). */
  tint?: string;
  /** Overall opacity (0..1) for scroll-driven fading. */
  opacity?: number;
  className?: string;
  style?: CSSProperties;
}

const GRADIENT_DIR: Record<LiquidDirection, string> = {
  top: 'to top',
  bottom: 'to bottom',
  left: 'to left',
  right: 'to right',
};

export function LiquidScroll({
  direction = 'bottom',
  intensity = 22,
  saturation = 1.25,
  layers = 7,
  transition = 1,
  size = '112px',
  tint = '',
  opacity = 1,
  className = '',
  style,
}: LiquidScrollProps) {
  const layerCount = Math.max(2, Math.min(12, Math.round(layers)));
  const gradDir = GRADIENT_DIR[direction];

  const blurLayers = useMemo(() => {
    const items: { blur: number; start: number; end: number }[] = [];
    for (let i = 0; i < layerCount; i++) {
      const t = (i + 1) / layerCount;
      const blur = Number((intensity * Math.pow(t, 1.75)).toFixed(2));
      const start = Math.max(0, Math.round((i / layerCount) * 65 * transition));
      const end = Math.min(100, Math.round(((i + 1.5) / layerCount) * 100));
      items.push({ blur, start, end });
    }
    return items;
  }, [intensity, layerCount, transition]);

  const isVertical = direction === 'top' || direction === 'bottom';
  const dimStyle: CSSProperties = isVertical
    ? { height: size, left: 0, right: 0, [direction]: 0 }
    : { width: size, top: 0, bottom: 0, [direction]: 0 };

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{
        ...dimStyle,
        opacity,
        transition: 'opacity 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
        ...style,
      }}
    >
      {blurLayers.map((layer, idx) => {
        const mask = `linear-gradient(${gradDir}, rgba(0,0,0,0) ${layer.start}%, rgba(0,0,0,1) ${layer.end}%)`;
        return (
          <div
            key={idx}
            className="absolute inset-0"
            style={{
              backdropFilter: `blur(${layer.blur}px) saturate(${saturation})`,
              WebkitBackdropFilter: `blur(${layer.blur}px) saturate(${saturation})`,
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          />
        );
      })}
      {tint && (
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(${gradDir}, transparent 0%, ${tint} 100%)`,
          }}
        />
      )}
    </div>
  );
}

/**
 * Site-wide Liquid Scroll viewport overlays (pure progressive blur, no color tint):
 * - Top progressive blur activates as you scroll down, melting content smoothly under the navbar.
 * - Bottom progressive blur softens entering/leaving content and fades out near the page bottom.
 */
export function GlobalLiquidScroll() {
  const [topOpacity, setTopOpacity] = useState(0);
  const [bottomOpacity, setBottomOpacity] = useState(0.95);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setTopOpacity(0.75);
      setBottomOpacity(0.75);
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );

      const nextTop = Math.min(1, Math.max(0, y / 140));
      const distFromBottom = Math.max(0, maxScroll - y);
      const nextBottom = maxScroll < 80 ? 0 : Math.min(1, distFromBottom / 180);

      setTopOpacity(nextTop);
      setBottomOpacity(nextBottom);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <>
      <LiquidScroll
        direction="top"
        size="108px"
        intensity={18}
        saturation={1.25}
        layers={7}
        transition={1}
        opacity={topOpacity}
        className="fixed z-30"
      />
      <LiquidScroll
        direction="bottom"
        size="116px"
        intensity={22}
        saturation={1.25}
        layers={7}
        transition={1.05}
        opacity={bottomOpacity}
        className="fixed z-30"
      />
    </>
  );
}

export default LiquidScroll;
