import {
  useRef,
  useState,
  useCallback,
  useMemo,
  useEffect,
  ReactNode,
  CSSProperties,
} from "react";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface VirtualListProps<T> {
  items: T[];
  /** Fixed item height in px. Omit to let items size naturally. */
  itemHeight?: number;
  /** Viewport height in px. */
  containerHeight?: number | string;
  /** Stable key derivation for better reconciliation. */
  getKey?: (item: T, index: number) => string | number;
  renderItem: (item: T, index: number) => ReactNode;
  /** Extra rows rendered beyond viewport edges. */
  overscan?: number;
  className?: string;
  /** Horizontal scrolling mode. */
  direction?: "vertical" | "horizontal";
  /** Called with the current scroll offset. */
  onScrollOffset?: (offset: number) => void;
  /** Initial scroll position. */
  initialScrollOffset?: number;
  /** localStorage key to persist and restore scroll position. */
  scrollRestoreKey?: string;
  /** Gap between items in px. */
  gap?: number;
}

/* ------------------------------------------------------------------ */
/*  Scroll position persistence                                        */
/* ------------------------------------------------------------------ */

const scrollStore = new Map<string, number>();

function loadScroll(key: string): number {
  if (scrollStore.has(key)) return scrollStore.get(key)!;
  try {
    const raw = localStorage.getItem(`cogni-scroll-${key}`);
    if (raw !== null) {
      const val = parseInt(raw, 10);
      return Number.isNaN(val) ? 0 : val;
    }
  } catch { /* quota exceeded */ }
  return 0;
}

function saveScroll(key: string, offset: number): void {
  scrollStore.set(key, offset);
  try {
    localStorage.setItem(`cogni-scroll-${key}`, String(offset));
  } catch { /* noop */ }
}

/* ------------------------------------------------------------------ */
/*  VirtualList                                                        */
/* ------------------------------------------------------------------ */

export function VirtualList<T>({
  items,
  itemHeight: fixedHeight,
  containerHeight = 600,
  getKey,
  renderItem,
  overscan = 5,
  className = "",
  direction = "vertical",
  onScrollOffset,
  initialScrollOffset = 0,
  scrollRestoreKey,
  gap = 0,
}: VirtualListProps<T>) {
  const outerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  const isHorizontal = direction === "horizontal";
  const sizeKey = isHorizontal ? "width" : "height";

  // Scroll state — the single driver of re-renders
  const [scrollOffset, setScrollOffset] = useState(() =>
    scrollRestoreKey ? loadScroll(scrollRestoreKey) : initialScrollOffset,
  );

  // Restore scroll position after mount
  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const target = scrollRestoreKey
      ? loadScroll(scrollRestoreKey)
      : initialScrollOffset;
    if (target > 0) {
      requestAnimationFrame(() => {
        if (isHorizontal) el.scrollLeft = target;
        else el.scrollTop = target;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Scroll handler (RAF-throttled) ---
  const handleScroll = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const el = outerRef.current;
      if (!el) return;
      const offset = isHorizontal ? el.scrollLeft : el.scrollTop;
      setScrollOffset(offset);
      onScrollOffset?.(offset);
      if (scrollRestoreKey) saveScroll(scrollRestoreKey, offset);
    });
  }, [isHorizontal, onScrollOffset, scrollRestoreKey]);

  // --- Viewport measurement ---
  const viewportPx =
    typeof containerHeight === "number"
      ? containerHeight
      : outerRef.current
        ? (isHorizontal
            ? outerRef.current.clientWidth
            : outerRef.current.clientHeight) || 600
        : 600;

  // --- Visible range ---
  const effectiveItemHeight = fixedHeight ?? 100;
  const itemStep = effectiveItemHeight + gap;

  const startIdx = Math.max(
    0,
    Math.floor(scrollOffset / itemStep) - overscan,
  );
  const endIdx = Math.min(
    items.length,
    Math.ceil((scrollOffset + viewportPx) / itemStep) + overscan,
  );
  const visibleItems = useMemo(
    () => items.slice(startIdx, endIdx),
    [items, startIdx, endIdx],
  );
  const offsetY = startIdx * itemStep;
  const totalSize = Math.max(items.length * itemStep, 0);

  // --- Styles (memoized to avoid re-creation) ---
  const containerStyle = useMemo<CSSProperties>(
    () => ({
      overflow: "auto",
      position: "relative" as const,
      contain: "strict",
      [sizeKey]: containerHeight,
    }),
    [containerHeight, sizeKey],
  );

  const innerStyle = useMemo<CSSProperties>(
    () =>
      isHorizontal
        ? { width: totalSize, height: "100%", position: "relative" as const }
        : { height: totalSize, position: "relative" as const },
    [isHorizontal, totalSize],
  );

  return (
    <div
      ref={outerRef}
      className={className}
      style={containerStyle}
      onScroll={handleScroll}
    >
      <div style={innerStyle}>
        <div
          style={
            isHorizontal
              ? {
                  position: "absolute",
                  top: 0,
                  left: offsetY,
                  display: "flex",
                  gap,
                  height: "100%",
                }
              : {
                  position: "absolute",
                  top: offsetY,
                  left: 0,
                  width: "100%",
                  display: "flex",
                  flexDirection: "column",
                  gap,
                }
          }
        >
          {visibleItems.map((item, i) => {
            const idx = startIdx + i;
            const key = getKey ? getKey(item, idx) : idx;
            return (
              <div
                key={key}
                style={
                  fixedHeight !== undefined && !isHorizontal
                    ? { height: fixedHeight, flexShrink: 0 }
                    : { flexShrink: 0 }
                }
              >
                {renderItem(item, idx)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  VirtualGrid                                                        */
/* ================================================================== */

export interface VirtualGridProps<T> {
  items: T[];
  /** Number of columns. Omit for responsive auto-calc. */
  columns?: number;
  /** Fixed card height in px. */
  itemHeight: number;
  /** Viewport height in px. */
  containerHeight: number | string;
  /** Gap between cards in px. */
  gap?: number;
  renderItem: (item: T, index: number) => ReactNode;
  /** Stable key derivation. */
  getKey?: (item: T, index: number) => string | number;
  overscan?: number;
  className?: string;
  /** localStorage key for scroll position. */
  scrollRestoreKey?: string;
}

export function VirtualGrid<T>({
  items,
  columns: forcedCols,
  itemHeight,
  containerHeight,
  gap = 16,
  renderItem,
  getKey,
  overscan = 2,
  className = "",
  scrollRestoreKey,
}: VirtualGridProps<T>) {
  const outerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);

  // Responsive column count
  const [cols, setCols] = useState(forcedCols ?? 3);

  useEffect(() => {
    if (forcedCols) {
      setCols(forcedCols);
      return;
    }
    const measure = () => {
      const el = outerRef.current;
      if (!el) return;
      const w = el.clientWidth;
      // Breakpoints: < 640 → 1, < 900 → 2, < 1200 → 3, else 4
      const c = w < 640 ? 1 : w < 900 ? 2 : w < 1200 ? 3 : 4;
      setCols(c);
    };
    measure();
    const ro = new ResizeObserver(measure);
    const el = outerRef.current;
    if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [forcedCols]);

  // Scroll state
  const [scrollOffset, setScrollOffset] = useState(() =>
    scrollRestoreKey ? loadScroll(scrollRestoreKey) : 0,
  );

  useEffect(() => {
    const el = outerRef.current;
    if (!el || !scrollRestoreKey) return;
    const target = loadScroll(scrollRestoreKey);
    if (target > 0) {
      requestAnimationFrame(() => {
        el.scrollTop = target;
      });
    }
  }, [scrollRestoreKey]);

  const handleScroll = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const el = outerRef.current;
      if (!el) return;
      const offset = el.scrollTop;
      setScrollOffset(offset);
      if (scrollRestoreKey) saveScroll(scrollRestoreKey, offset);
    });
  }, [scrollRestoreKey]);

  // Geometry
  const rowHeight = itemHeight + gap;
  const totalRows = Math.ceil(items.length / cols);
  const totalHeight = Math.max(totalRows * rowHeight, 0);
  const viewportPx =
    typeof containerHeight === "number" ? containerHeight : 600;

  const startRow = Math.max(
    0,
    Math.floor(scrollOffset / rowHeight) - overscan,
  );
  const endRow = Math.min(
    totalRows,
    Math.ceil((scrollOffset + viewportPx) / rowHeight) + overscan,
  );

  const startIndex = startRow * cols;
  const endIndex = Math.min(items.length, endRow * cols);
  const visibleItems = useMemo(
    () => items.slice(startIndex, endIndex),
    [items, startIndex, endIndex],
  );
  const offsetY = startRow * rowHeight;

  const containerStyle = useMemo<CSSProperties>(
    () => ({
      overflow: "auto",
      position: "relative" as const,
      contain: "strict",
      height: containerHeight,
    }),
    [containerHeight],
  );

  return (
    <div
      ref={outerRef}
      className={className}
      style={containerStyle}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: "relative" as const }}>
        <div
          style={{
            position: "absolute",
            top: offsetY,
            left: 0,
            width: "100%",
            display: "grid",
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gap,
          }}
        >
          {visibleItems.map((item, i) => {
            const idx = startIndex + i;
            const key = getKey ? getKey(item, idx) : idx;
            return (
              <div key={key} style={{ height: itemHeight }}>
                {renderItem(item, idx)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
