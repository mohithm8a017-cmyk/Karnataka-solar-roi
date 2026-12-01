export function Skeleton({ h = 18, w = "100%", className = "" }: { h?: number; w?: string | number; className?: string }) {
  return <div className={`gd-skel ${className}`} style={{ blockSize: h, inlineSize: w }} aria-hidden="true" />;
}
