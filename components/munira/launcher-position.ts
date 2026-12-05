export type Point = { x: number; y: number };
export type Bounds = { left: number; top: number; right: number; bottom: number };
export type Size = { width: number; height: number };

export const gap = 10;

export function launcherLimits(viewport: Bounds, size: Size) {
  return {
    left: Math.ceil(viewport.left + gap),
    top: Math.ceil(viewport.top + gap),
    right: Math.floor(viewport.right - size.width - gap),
    bottom: Math.floor(viewport.bottom - size.height - gap),
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function clampPoint(point: Point, limits: Bounds): Point {
  return {
    x: Math.round(clamp(point.x, limits.left, limits.right)),
    y: Math.round(clamp(point.y, limits.top, limits.bottom)),
  };
}

export function relativePosition(point: Point, limits: Bounds): Point {
  const clamped = clampPoint(point, limits);
  return {
    x: (clamped.x - limits.left) / Math.max(1, limits.right - limits.left),
    y: (clamped.y - limits.top) / Math.max(1, limits.bottom - limits.top),
  };
}

export function absolutePosition(relative: Point, limits: Bounds): Point {
  return clampPoint({
    x: limits.left + relative.x * (limits.right - limits.left),
    y: limits.top + relative.y * (limits.bottom - limits.top),
  }, limits);
}

export function readRelativePosition(value: string | null): Point | null {
  try {
    const p = JSON.parse(value ?? "null") as Point | null;
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1
      ? { x: p.x, y: p.y }
      : null;
  } catch { return null; }
}

export function nonOverlappingPosition(preferred: Point, size: Size, limits: Bounds, obstacles: Bounds[]): Point | null {
  if (limits.left > limits.right || limits.top > limits.bottom) return null;
  const desired = clampPoint(preferred, limits);
  const safe = (p: Point) => obstacles.every(zone =>
    p.x + size.width + gap <= zone.left || p.x >= zone.right + gap ||
    p.y + size.height + gap <= zone.top || p.y >= zone.bottom + gap);
  if (safe(desired)) return desired;

  // A nearest valid position lies at the requested coordinate or on a boundary.
  const xs = new Set([desired.x, limits.left, limits.right]);
  const ys = new Set([desired.y, limits.top, limits.bottom]);
  for (const zone of obstacles) {
    xs.add(Math.floor(zone.left - size.width - gap)); xs.add(Math.ceil(zone.right + gap));
    ys.add(Math.floor(zone.top - size.height - gap)); ys.add(Math.ceil(zone.bottom + gap));
  }
  let best: Point | null = null;
  let distance = Infinity;
  for (const x of xs) for (const y of ys) {
    if (x < limits.left || x > limits.right || y < limits.top || y > limits.bottom) continue;
    const point = { x, y };
    const delta = (x - desired.x) ** 2 + (y - desired.y) ** 2;
    if (delta < distance && safe(point)) { best = point; distance = delta; }
  }
  return best;
}
