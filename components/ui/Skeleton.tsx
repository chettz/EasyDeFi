import type { CSSProperties } from "react";

type SkeletonProps = {
  className?: string;
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  style?: CSSProperties;
};

export function Skeleton({ className, width, height, radius, style }: SkeletonProps) {
  return (
    <span
      className={className ? `sk ${className}` : "sk"}
      aria-hidden="true"
      style={{
        width,
        height,
        borderRadius: radius,
        ...style,
      }}
    />
  );
}
