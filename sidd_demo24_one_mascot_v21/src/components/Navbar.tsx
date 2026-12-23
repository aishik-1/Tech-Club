import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { scrollToElement, scrollToY } from '../utils/scroll';

function BstackMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 2.5L21 7.25L12 12L3 7.25L12 2.5Z"
        stroke="#67E8F9"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M3 12L12 16.75L21 12"
        stroke="#F1F5F9"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3 16.75L12 21.5L21 16.75"
        stroke="#67E8F9"
        strokeOpacity="0.7"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface NavbarProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

interface NavItem {
  id: string;
  label: string;
  isPrimary?: boolean;
}

interface PillRect {
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'verticals', label: 'Verticals' },
  { id: 'projects', label: 'Projects' },
  { id: 'events', label: 'Events' },
  { id: 'team', label: 'Stack' },
  { id: 'contact', label: 'Contact', isPrimary: true },
];

const COLLAPSED_HEIGHT = 44;

const OPEN_TRANSITION = {
  type: 'spring' as const,
  stiffness: 330,
  damping: 30,
  mass: 0.86,
};

const CLOSE_TRANSITION = {
  duration: 0.36,
  ease: [0.32, 0.72, 0, 1] as const,
};

const SLIDE_TRANSITION = {
  duration: 0.34,
  ease: [0.22, 1, 0.36, 1] as const,
};

const HOVER_SLIDE_TRANSITION = {
  duration: 0.24,
  ease: [0.22, 1, 0.36, 1] as const,
};

const REDUCED_TRANSITION = {
  duration: 0.14,
  ease: 'easeOut' as const,
};

const EMPTY_RECT: PillRect = { x: 0, y: 0, w: 0, h: 0, visible: false };

export default function Navbar({ activeSection, onNavigate }: NavbarProps) {
  const [expanded, setExpanded] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [lockedSection, setLockedSection] = useState<string | null>(null);
  const [contactInView, setContactInView] = useState(false);
  const [dims, setDims] = useState({
    collapsedW: 132,
    expandedW: 620,
    expandedH: 102,
  });
  const [activeRect, setActiveRect] = useState<PillRect>(EMPTY_RECT);
  const [hoverRect, setHoverRect] = useState<PillRect>(EMPTY_RECT);

  const prefersReducedMotion = useReducedMotion();

  const islandRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const brandMeasureRef = useRef<HTMLSpanElement>(null);
  const menuMeasureRef = useRef<HTMLDivElement>(null);
  const itemsWrapRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const closeTimerRef = useRef<number | undefined>(undefined);
  const lockTimerRef = useRef<number | undefined>(undefined);
  const openedByKeyboardRef = useRef(false);

  const effectiveActive = lockedSection ?? (contactInView ? 'contact' : activeSection);

  const readItemRect = useCallback((id: string | null): PillRect => {
    if (!id) return EMPTY_RECT;
    const idx = NAV_ITEMS.findIndex((item) => item.id === id && !item.isPrimary);
    if (idx === -1) return EMPTY_RECT;
    const btn = itemRefs.current[idx];
    const wrap = itemsWrapRef.current;
    if (!btn || !wrap) return EMPTY_RECT;

    return {
      x: btn.offsetLeft,
      y: btn.offsetTop,
      w: btn.offsetWidth,
      h: btn.offsetHeight,
      visible: btn.offsetWidth > 0 && btn.offsetHeight > 0,
    };
  }, []);

  const syncActiveSlider = useCallback(() => {
    const next = readItemRect(effectiveActive);
    setActiveRect((prev) =>
      prev.x === next.x &&
      prev.y === next.y &&
      prev.w === next.w &&
      prev.h === next.h &&
      prev.visible === next.visible
        ? prev
        : next
    );
  }, [effectiveActive, readItemRect]);

  const syncHoverSlider = useCallback(() => {
    const targetId = hoveredId && hoveredId !== effectiveActive ? hoveredId : null;
    const next = readItemRect(targetId);
    setHoverRect((prev) =>
      prev.x === next.x &&
      prev.y === next.y &&
      prev.w === next.w &&
      prev.h === next.h &&
      prev.visible === next.visible
        ? prev
        : next
    );
  }, [hoveredId, effectiveActive, readItemRect]);

  // Measure collapsed pill width, expanded tray dimensions, and slider coordinates
  const measureDims = useCallback(() => {
    const brandEl = brandMeasureRef.current;
    const menuEl = menuMeasureRef.current;
    if (!brandEl || !menuEl) return;

    const collapsedW = Math.ceil(brandEl.getBoundingClientRect().width);
    const maxViewportW = Math.max(260, window.innerWidth - 24);
    const rawMenuW = Math.ceil(menuEl.offsetWidth);
    const rawMenuH = Math.ceil(menuEl.offsetHeight);

    const expandedW = Math.min(maxViewportW, Math.max(collapsedW, rawMenuW));
    const expandedH = COLLAPSED_HEIGHT + rawMenuH;

    setDims((prev) =>
      prev.collapsedW === collapsedW &&
      prev.expandedW === expandedW &&
      prev.expandedH === expandedH
        ? prev
        : { collapsedW, expandedW, expandedH }
    );
    syncActiveSlider();
    syncHoverSlider();
  }, [syncActiveSlider, syncHoverSlider]);

  useLayoutEffect(() => {
    measureDims();
    const ro = new ResizeObserver(measureDims);
    if (brandMeasureRef.current) ro.observe(brandMeasureRef.current);
    if (menuMeasureRef.current) ro.observe(menuMeasureRef.current);
    window.addEventListener('resize', measureDims);
    if (document.fonts?.ready) {
      document.fonts.ready.then(measureDims).catch(() => {});
    }
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureDims);
    };
  }, [measureDims]);

  useLayoutEffect(() => {
    syncActiveSlider();
  }, [syncActiveSlider, expanded]);

  useLayoutEffect(() => {
    syncHoverSlider();
  }, [syncHoverSlider, expanded]);

  // Observe #contact footer section so scroll-spy also highlights Contact at bottom
  useEffect(() => {
    const contactEl = document.getElementById('contact');
    if (!contactEl) {
      setContactInView(false);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setContactInView(entry.isIntersecting && entry.intersectionRatio >= 0.45);
        }
      },
      { threshold: [0, 0.45, 0.7] }
    );

    observer.observe(contactEl);
    return () => observer.disconnect();
  }, [activeSection]);

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== undefined) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = undefined;
    }
  }, []);

  const openIsland = useCallback(
    (viaKeyboard = false) => {
      cancelCloseTimer();
      openedByKeyboardRef.current = viaKeyboard;
      const activeIdx = Math.max(
        0,
        NAV_ITEMS.findIndex((item) => item.id === effectiveActive)
      );
      setFocusedIndex(activeIdx);
      setExpanded(true);
    },
    [cancelCloseTimer, effectiveActive]
  );

  const closeIsland = useCallback(
    (restoreFocus = false) => {
      cancelCloseTimer();
      setExpanded(false);
      setHoveredId(null);
      openedByKeyboardRef.current = false;
      if (restoreFocus) {
        window.setTimeout(() => {
          triggerRef.current?.focus({ preventScroll: true });
        }, 20);
      }
    },
    [cancelCloseTimer]
  );

  const scheduleClose = useCallback(() => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setExpanded(false);
      setHoveredId(null);
      openedByKeyboardRef.current = false;
    }, 250);
  }, [cancelCloseTimer]);

  const lockActiveDuringScroll = useCallback((id: string) => {
    window.clearTimeout(lockTimerRef.current);
    setLockedSection(id);
    lockTimerRef.current = window.setTimeout(() => {
      setLockedSection(null);
    }, 1450);
  }, []);

  // Release navigation spotlight lock immediately if the user manually scrolls
  useEffect(() => {
    if (!lockedSection) return;
    const releaseLock = () => {
      window.clearTimeout(lockTimerRef.current);
      setLockedSection(null);
    };
    window.addEventListener('wheel', releaseLock, { passive: true, once: true });
    window.addEventListener('touchmove', releaseLock, { passive: true, once: true });
    return () => {
      window.removeEventListener('wheel', releaseLock);
      window.removeEventListener('touchmove', releaseLock);
    };
  }, [lockedSection]);

  const handleSelect = useCallback(
    (id: string) => {
      cancelCloseTimer();
      lockActiveDuringScroll(id);
      setHoveredId(null);

      if (!window.matchMedia('(hover: hover)').matches) {
        setExpanded(false);
      }

      if (id === 'contact') {
        const contactEl = document.getElementById('contact');
        if (contactEl) {
          scrollToElement(contactEl);
          return;
        }
      }
      onNavigate(id);
    },
    [cancelCloseTimer, lockActiveDuringScroll, onNavigate]
  );

  useEffect(() => {
    if (!expanded || !openedByKeyboardRef.current) return;
    const timer = window.setTimeout(() => {
      itemRefs.current[focusedIndex]?.focus({ preventScroll: true });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [expanded, focusedIndex]);

  const handleBrandClick = useCallback(() => {
    const canHover = window.matchMedia('(hover: hover)').matches;
    if (!canHover && !expanded) {
      openIsland(false);
      return;
    }
    lockActiveDuringScroll('home');
    closeIsland(false);
    onNavigate('home');
    scrollToY(0);
  }, [expanded, openIsland, lockActiveDuringScroll, closeIsland, onNavigate]);

  // Collapse on click/tap outside the island
  useEffect(() => {
    if (!expanded) return;
    const onPointerDown = (e: PointerEvent) => {
      if (islandRef.current && !islandRef.current.contains(e.target as Node)) {
        closeIsland(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [expanded, closeIsland]);

  // Global Escape key closes the island and restores focus
  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeIsland(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded, closeIsland]);

  useEffect(
    () => () => {
      cancelCloseTimer();
      window.clearTimeout(lockTimerRef.current);
    },
    [cancelCloseTimer]
  );

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (expanded && e.key !== 'ArrowDown') {
        closeIsland(false);
      } else {
        openIsland(true);
      }
    }
  };

  const handleMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const count = NAV_ITEMS.length;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (focusedIndex + 1) % count;
      setFocusedIndex(next);
      itemRefs.current[next]?.focus({ preventScroll: true });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (focusedIndex - 1 + count) % count;
      setFocusedIndex(prev);
      itemRefs.current[prev]?.focus({ preventScroll: true });
    } else if (e.key === 'Home') {
      e.preventDefault();
      setFocusedIndex(0);
      itemRefs.current[0]?.focus({ preventScroll: true });
    } else if (e.key === 'End') {
      e.preventDefault();
      setFocusedIndex(count - 1);
      itemRefs.current[count - 1]?.focus({ preventScroll: true });
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const nextFocused = e.relatedTarget as Node | null;
    if (nextFocused && islandRef.current?.contains(nextFocused)) return;
    if (expanded) {
      scheduleClose();
    }
  };

  const islandTransition = prefersReducedMotion
    ? REDUCED_TRANSITION
    : expanded
      ? OPEN_TRANSITION
      : CLOSE_TRANSITION;

  return (
    <nav
      aria-label="Main Navigation"
      className="fixed top-0 inset-x-0 z-50 flex justify-center px-3 pointer-events-none"
    >
      <motion.div
        ref={islandRef}
        initial={false}
        animate={{
          width: expanded ? dims.expandedW : dims.collapsedW,
          height: expanded ? dims.expandedH : COLLAPSED_HEIGHT,
          borderTopLeftRadius: 0,
          borderTopRightRadius: 0,
          borderBottomLeftRadius: expanded ? 22 : 20,
          borderBottomRightRadius: expanded ? 22 : 20,
        }}
        transition={islandTransition}
        onMouseEnter={() => {
          if (window.matchMedia('(hover: hover)').matches) {
            openIsland(false);
          }
        }}
        onMouseLeave={() => {
          if (window.matchMedia('(hover: hover)').matches) {
            setHoveredId(null);
            scheduleClose();
          }
        }}
        onBlur={handleBlur}
        className="dynamic-island-glass pointer-events-auto relative overflow-hidden will-change-[width,height,border-radius]"
      >
        {/* Top Row: B/Stack wordmark + small logo icon */}
        <div className="relative z-10 flex items-center justify-center h-[44px] w-full">
          <button
            ref={triggerRef}
            type="button"
            onClick={handleBrandClick}
            onKeyDown={handleTriggerKeyDown}
            aria-expanded={expanded}
            aria-haspopup="menu"
            aria-controls="dynamic-island-menu"
            aria-label="B/Stack — Go to top or toggle navigation menu"
            className="inline-flex items-center justify-center w-full h-full cursor-pointer select-none whitespace-nowrap transition-colors duration-150 hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#67E8F9]"
          >
            <span
              ref={brandMeasureRef}
              className="inline-flex items-center justify-center gap-2 px-4.5"
            >
              <BstackMark className="w-[18px] h-[18px] shrink-0" />
              <span className="font-display font-black text-[16px] tracking-tight leading-none text-[#F1F5F9]">
                B<span className="text-[#67E8F9]">/</span>Stack
              </span>
            </span>
          </button>
        </div>

        {/* Expanded tray: slides down smoothly from under B/Stack */}
        <motion.div
          ref={menuMeasureRef}
          id="dynamic-island-menu"
          role="menu"
          aria-label="Site sections"
          aria-hidden={!expanded}
          onKeyDown={handleMenuKeyDown}
          onMouseLeave={() => setHoveredId(null)}
          initial={false}
          animate={
            prefersReducedMotion
              ? { opacity: expanded ? 1 : 0 }
              : {
                  opacity: expanded ? 1 : 0,
                  y: expanded ? 0 : -12,
                }
          }
          transition={
            prefersReducedMotion
              ? REDUCED_TRANSITION
              : expanded
                ? { duration: 0.28, delay: 0.06, ease: [0.22, 1, 0.36, 1] }
                : { duration: 0.16, delay: 0, ease: 'easeOut' }
          }
          className={`absolute top-[44px] left-1/2 -translate-x-1/2 w-[min(calc(100vw-24px),340px)] md:w-max md:max-w-[calc(100vw-32px)] ${
            expanded ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {/* Thin glass divider */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{
              opacity: expanded ? 1 : 0,
              scaleX: expanded ? 1 : 0.72,
            }}
            transition={
              prefersReducedMotion
                ? { duration: 0.1 }
                : expanded
                  ? { duration: 0.22, delay: 0.08, ease: [0.16, 1, 0.3, 1] }
                  : { duration: 0.12, delay: 0, ease: 'easeOut' }
            }
            className="mx-3.5 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent origin-center"
          />

          {/* Menu items container with sliding hover & active glass pills */}
          <div
            ref={itemsWrapRef}
            className="relative grid grid-cols-2 gap-1.5 p-2.5 md:flex md:items-center md:gap-1 md:px-3 md:py-2.5"
          >
            {/* Subtle sliding hover glass tint pill */}
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{
                x: hoverRect.x,
                y: hoverRect.y,
                width: hoverRect.w,
                height: hoverRect.h,
                opacity: expanded && hoverRect.visible ? 1 : 0,
              }}
              transition={prefersReducedMotion ? REDUCED_TRANSITION : HOVER_SLIDE_TRANSITION}
              className="pointer-events-none absolute top-0 left-0 rounded-full bg-white/[0.09] border border-white/[0.12]"
            />

            {/* Primary sliding frosted-glass active spotlight pill */}
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{
                x: activeRect.x,
                y: activeRect.y,
                width: activeRect.w,
                height: activeRect.h,
                opacity: expanded && activeRect.visible ? 1 : 0,
              }}
              transition={prefersReducedMotion ? REDUCED_TRANSITION : SLIDE_TRANSITION}
              className="pointer-events-none absolute top-0 left-0 rounded-full bg-gradient-to-b from-white/[0.24] to-white/[0.09] border border-white/[0.28] shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_4px_18px_-4px_rgba(103,232,249,0.34)]"
            />

            {NAV_ITEMS.map((item, idx) => {
              const isActive = item.id === effectiveActive;
              const isPrimary = Boolean(item.isPrimary);

              return (
                <motion.button
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  role="menuitem"
                  tabIndex={expanded ? 0 : -1}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleSelect(item.id)}
                  onMouseEnter={() => {
                    setFocusedIndex(idx);
                    if (!isPrimary) setHoveredId(item.id);
                    else setHoveredId(null);
                  }}
                  onFocus={() => {
                    setFocusedIndex(idx);
                    if (!isPrimary) setHoveredId(item.id);
                  }}
                  initial={false}
                  animate={
                    prefersReducedMotion
                      ? { opacity: expanded ? 1 : 0 }
                      : {
                          opacity: expanded ? 1 : 0,
                          y: expanded ? 0 : -6,
                        }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.1 }
                      : expanded
                        ? {
                            duration: 0.24,
                            delay: 0.11 + idx * 0.026,
                            ease: [0.22, 1, 0.36, 1],
                          }
                        : {
                            duration: 0.12,
                            delay: 0,
                            ease: 'easeOut',
                          }
                  }
                  className={`relative z-10 inline-flex items-center justify-center min-h-[40px] md:min-h-[36px] px-3.5 py-1.5 rounded-full text-[13.5px] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#67E8F9] ${
                    isPrimary
                      ? `col-span-2 md:col-span-1 md:ml-1.5 bg-white text-[#0B0A16] font-semibold hover:bg-[#E6EDF7] shadow-[0_2px_12px_rgba(255,255,255,0.22)] ${
                          isActive ? 'ring-2 ring-[#67E8F9]/75' : ''
                        }`
                      : isActive
                        ? 'text-white font-semibold'
                        : 'text-[#E6EDF7]/80 hover:text-white font-medium'
                  }`}
                >
                  <span>{item.label}</span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      </motion.div>
    </nav>
  );
}
