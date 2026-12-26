import type {Rect} from '../../specs/NativeReservedRegions';

export type Edge = 'top' | 'bottom';
export type BookEdge = 'leading' | 'trailing';
export type Mode = 'unfolded' | 'book' | 'tabletop';

const right = (r: Rect) => r.x + r.width;
const bottom = (r: Rect) => r.y + r.height;

function intersects(a: Rect, b: Rect) {
  return a.x < right(b) && b.x < right(a) && a.y < bottom(b) && b.y < bottom(a);
}

// All frames remain in window points until they are applied to a parent.
export function arrange(
  bounds: Rect,
  divisions: Rect[],
  book: BookEdge = 'trailing',
  tabletop: Edge = 'bottom',
) {
  const hinge = divisions.find(r => intersects(bounds, r));
  const full = {
    mode: 'unfolded' as const,
    primary: bounds,
    secondary: bounds,
    transcript: bounds,
  };
  if (!hinge) {
    return full;
  }
  if (hinge.height > hinge.width) {
    const left = {...bounds, width: hinge.x - bounds.x};
    const trailing = {
      ...bounds,
      x: right(hinge),
      width: right(bounds) - right(hinge),
    };
    if (Math.min(left.width, trailing.width) <= 0) {
      return full;
    }
    return {
      mode: 'book' as const,
      primary: book === 'trailing' ? trailing : left,
      secondary: bounds,
      transcript: book === 'trailing' ? left : trailing,
    };
  }
  const top = {...bounds, height: hinge.y - bounds.y};
  const lower = {
    ...bounds,
    y: bottom(hinge),
    height: bottom(bounds) - bottom(hinge),
  };
  if (Math.min(top.height, lower.height) <= 0) {
    return full;
  }
  const secondary = tabletop === 'bottom' ? top : lower;
  return {
    mode: 'tabletop' as const,
    primary: tabletop === 'bottom' ? lower : top,
    secondary,
    transcript: secondary,
  };
}

export function place(
  bounds: Rect,
  height: number,
  regions: Rect[],
  edge: Edge = 'bottom',
  margin = 20,
): Rect | undefined {
  const obstacles = regions
    .map(r => ({
      x: r.x - margin,
      y: r.y - margin,
      width: r.width + 2 * margin,
      height: r.height + 2 * margin,
    }))
    .sort((a, b) => a.x - b.x);
  // A blocked band can only gain space when it clears an obstacle.
  const fromBottom = edge === 'bottom';
  let y = fromBottom ? bottom(bounds) - height : bounds.y;
  for (let row = 0; row <= obstacles.length; row++) {
    if (y < bounds.y || y + height > bottom(bounds) + 0.001) {
      break;
    }
    const band = {...bounds, y, height};
    const blocked = obstacles.filter(r => intersects(band, r));
    let x = bounds.x;
    let best: Rect | undefined;
    const consider = (end: number) => {
      if (end - x > (best?.width ?? 0)) {
        best = {x, y, width: end - x, height};
      }
    };
    for (const r of blocked) {
      consider(r.x);
      x = Math.max(x, right(r));
    }
    consider(right(bounds));
    if (best || !blocked.length) {
      return best;
    }
    y = fromBottom
      ? Math.max(...blocked.map(r => r.y)) - height
      : Math.min(...blocked.map(bottom));
  }
  return undefined;
}
