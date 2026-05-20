import { CSSProperties } from "react";

interface SkeletonProps {
  width?: string;
  height?: string;
  borderRadius?: string;
  className?: string;
  style?: CSSProperties;
}

export function Skeleton({ width = "100%", height = "20px", borderRadius = "8px", className = "", style = {} }: SkeletonProps) {
  return (
    <div
      className={`thinking-gradient ${className}`}
      style={{
        width,
        height,
        borderRadius,
        ...style,
      }}
    />
  );
}

export function CardSkeleton() {
  return (
    <div
      className="p-5 rounded-xl"
      style={{
        background: "var(--cogni-bg-surface)",
        border: "1px solid var(--cogni-border)",
      }}
    >
      <div className="flex items-start gap-4">
        <Skeleton width="48px" height="48px" borderRadius="12px" />
        <div className="flex-1">
          <Skeleton width="70%" height="16px" className="mb-2" />
          <Skeleton width="40%" height="12px" />
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Skeleton width="60%" height="40px" borderRadius="16px 16px 4px 16px" />
      </div>
      <div className="flex justify-start">
        <Skeleton width="70%" height="60px" borderRadius="16px 16px 16px 4px" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="flex gap-4">
          {Array.from({ length: cols }).map((_, colIdx) => (
            <Skeleton
              key={colIdx}
              width={colIdx === 0 ? "30%" : `${70 / (cols - 1)}%`}
              height="16px"
            />
          ))}
        </div>
      ))}
    </div>
  );
}
