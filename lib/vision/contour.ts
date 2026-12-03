// Outer boundaries of the patches in a binary mask, as simplified polygons (for display).

/** Connected components (4-connected). Returns a label per pixel (0 = background) and sizes. */
export function label(mask: Uint8Array, width: number, height: number): { labels: Int32Array; sizes: number[] } {
  const labels = new Int32Array(width * height);
  const sizes = [0];
  const stack: number[] = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || labels[start]) continue;
    const id = sizes.length;
    let size = 0;
    labels[start] = id;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop()!;
      size++;
      const x = i % width;
      const y = (i - x) / width;
      const next = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, y > 0 ? i - width : -1, y < height - 1 ? i + width : -1];
      for (const j of next) {
        if (j >= 0 && mask[j] && !labels[j]) {
          labels[j] = id;
          stack.push(j);
        }
      }
    }
    sizes.push(size);
  }
  return { labels, sizes };
}

// Moore neighbourhood, clockwise from west.
const DX = [-1, -1, 0, 1, 1, 1, 0, -1];
const DY = [0, -1, -1, -1, 0, 1, 1, 1];

/** Boundary pixels of one component, traced clockwise (Moore-neighbour tracing). */
export function traceBoundary(labels: Int32Array, width: number, height: number, id: number, start: number): [number, number][] {
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && labels[y * width + x] === id;
  const sx = start % width;
  const sy = (start - sx) / width;
  const out: [number, number][] = [[sx, sy]];
  let x = sx;
  let y = sy;
  let dir = 0; // came from the west (start is the top-left-most pixel)
  for (let guard = 0; guard < width * height * 4; guard++) {
    let found = false;
    for (let k = 0; k < 8; k++) {
      const d = (dir + k) % 8;
      const nx = x + DX[d]!;
      const ny = y + DY[d]!;
      if (inside(nx, ny)) {
        x = nx;
        y = ny;
        dir = (d + 6) % 8; // back up two steps to look around the new pixel
        found = true;
        break;
      }
    }
    if (!found || (x === sx && y === sy)) break;
    out.push([x, y]);
  }
  return out;
}

/** Douglas-Peucker simplification of an open polyline. */
export function simplify(points: [number, number][], epsilon: number): [number, number][] {
  if (points.length < 3) return points;
  const [ax, ay] = points[0]!;
  const [bx, by] = points[points.length - 1]!;
  const len = Math.hypot(bx - ax, by - ay) || 1;
  let worst = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i]!;
    const d = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len;
    if (d > worst) {
      worst = d;
      index = i;
    }
  }
  if (worst <= epsilon) return [points[0]!, points[points.length - 1]!];
  return [...simplify(points.slice(0, index + 1), epsilon).slice(0, -1), ...simplify(points.slice(index), epsilon)];
}

/**
 * GeoJSON MultiPolygon coordinates for the patches of a mask, scaled to image pixels.
 * Patches smaller than minPixels are left out of the outline (they still count towards area).
 */
export function outlinePolygons(
  mask: Uint8Array,
  width: number,
  height: number,
  scaleX: number,
  scaleY: number,
  minPixels = 6,
): number[][][][] {
  const { labels, sizes } = label(mask, width, height);
  const seen = new Set<number>();
  const polygons: number[][][][] = [];
  for (let i = 0; i < labels.length; i++) {
    const id = labels[i]!;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (sizes[id]! < minPixels) continue;
    const boundary = traceBoundary(labels, width, height, id, i);
    if (boundary.length < 3) continue;
    // Split the closed loop in two so Douglas-Peucker has distinct end points.
    const mid = Math.floor(boundary.length / 2);
    const simplified = [...simplify(boundary.slice(0, mid + 1), 0.8).slice(0, -1), ...simplify([...boundary.slice(mid), boundary[0]!], 0.8)];
    if (simplified.length < 4) continue;
    const ring = simplified.map(([x, y]) => [Math.round((x + 0.5) * scaleX * 10) / 10, Math.round((y + 0.5) * scaleY * 10) / 10]);
    const first = ring[0]!;
    const last = ring[ring.length - 1]!;
    if (first[0] !== last[0] || first[1] !== last[1]) ring.push([first[0]!, first[1]!]);
    polygons.push([ring]);
  }
  return polygons;
}
