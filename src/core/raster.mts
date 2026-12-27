import { circle } from './circle.mts';
import { ERROR_ILLEGAL_CALL } from './error/constants.mts';
import raiseError from './error/raiseError.mts';

export interface Raster {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
export interface GraphicsHost {
  createImage?(source: null, width: number, height: number): Raster;
  putImage?(image: Raster, rect: [number, number, number, number]): void;
}
// QB palette entries are stored with the red byte first.
const palette = [
  0, 0x800000, 0x008000, 0x808000, 0x000080, 0x800080, 0x008080, 0xc0c0c0,
  0x808080, 0xff0000, 0x00ff00, 0xffff00, 0x0000ff, 0xff00ff, 0x00ffff,
  0xffffff,
];
export function QBColor(value: number): number {
  return palette[value] ?? raiseError(ERROR_ILLEGAL_CALL);
}
// Four bit planes, least significant first, describe one row of eight pixels.
function tile(pattern: string): number[] {
  if (!pattern.length) {
    raiseError(ERROR_ILLEGAL_CALL);
  }
  const rows = Math.ceil(Math.min(64, pattern.length) / 4);
  const colors: number[] = [];
  for (let row = 0; row < rows; row++) {
    const bytes = Array.from(
      { length: 4 },
      (_, i) => pattern[row * 4 + i]?.charCodeAt(0) ?? 0
    );
    if (bytes.some((v) => v > 255)) {
      raiseError(ERROR_ILLEGAL_CALL);
    }
    for (let mask = 128; mask; mask >>= 1) {
      const index = bytes.reduce((n, b, i) => n | (b & mask ? 1 << i : 0), 0);
      colors.push(QBColor(index));
    }
  }
  return colors;
}
export type Shape =
  | { op: 'line'; x0: number; y0: number; mode?: string }
  | { op: 'circle'; r: number; start: number; end: number; aspect: number }
  | { op: 'paint'; border: number; pattern?: string }
  | { op: 'pixel' };
export function render(
  host: GraphicsHost,
  image: Raster,
  x: number,
  y: number,
  value: number,
  shape: Shape
): void {
  const { width, height, data } = image;
  const color = (n: number) => palette[n] ?? n & 0xffffff;
  const ink = color(value);
  let left = width,
    top = height,
    right = -1,
    bottom = -1;
  function put(a: number, b: number, pixel = ink) {
    if (a < 0 || b < 0 || a >= width || b >= height) {
      return;
    }
    const i = 4 * (a + b * width);
    data[i] = pixel & 255;
    data[i + 1] = (pixel >>> 8) & 255;
    data[i + 2] = pixel >>> 16;
    data[i + 3] = 255;
    left = Math.min(left, a);
    right = Math.max(right, a);
    top = Math.min(top, b);
    bottom = Math.max(bottom, b);
  }
  if (shape.op === 'line') {
    const { x0, y0, mode } = shape;
    if (mode === 'b' || mode === 'bf') {
      const lo = Math.min(x, x0),
        hi = Math.max(x, x0),
        first = Math.min(y, y0),
        last = Math.max(y, y0);
      for (let b = Math.max(0, first); b <= Math.min(height - 1, last); b++) {
        if (mode === 'b' && b !== first && b !== last) {
          put(lo, b);
          put(hi, b);
        } else {
          for (let a = Math.max(lo, 0); a <= Math.min(width - 1, hi); a++) {
            put(a, b);
          }
        }
      }
    } else {
      // Iterate only the visible part of the dominant axis, even for distant endpoints.
      const dx = x - x0,
        dy = y - y0;
      if (dx === 0 && dy === 0) {
        put(x, y);
      } else if (Math.abs(dx) >= Math.abs(dy)) {
        for (
          let a = Math.max(0, Math.min(x0, x));
          a <= Math.min(width - 1, Math.max(x0, x));
          a++
        ) {
          put(a, Math.round(y0 + ((a - x0) * dy) / dx));
        }
      } else {
        for (
          let b = Math.max(0, Math.min(y0, y));
          b <= Math.min(height - 1, Math.max(y0, y));
          b++
        ) {
          put(Math.round(x0 + ((b - y0) * dx) / dy), b);
        }
      }
    }
  } else if (shape.op === 'circle') {
    const { r, start, end, aspect } = shape;
    if (
      r < 0 ||
      aspect <= 0 ||
      Math.abs(start) > 2 * Math.PI ||
      Math.abs(end) > 2 * Math.PI
    ) {
      raiseError(ERROR_ILLEGAL_CALL);
    }
    const arc = Math.abs(end) - Math.abs(start);
    const span = arc < 0 ? arc + 2 * Math.PI : arc;
    if (
      aspect === 1 &&
      span === 2 * Math.PI &&
      Number.isInteger(r) &&
      r <= 16 * (width + height)
    ) {
      circle(x, y, r, put);
    } else {
      const count = Math.min(
        Math.ceil(Math.max(1, r * span * 2)),
        16 * (width + height)
      );
      for (let i = 0; i <= count; i++) {
        const angle = Math.abs(start) + (span * i) / count;
        put(
          x + Math.round((r * Math.cos(angle)) / Math.max(1, aspect)),
          y - Math.round(r * Math.sin(angle) * Math.min(1, aspect))
        );
      }
    }
  } else if (shape.op === 'paint') {
    const border = color(shape.border);
    const pattern = shape.pattern == null ? undefined : tile(shape.pattern);
    // Pattern colors can already occur inside the region, so color alone cannot mark visits.
    const visited = pattern ? new Uint8Array(width * height) : undefined;
    const pending: number[] = [];
    // Mark each pixel when enqueued to keep flood fill bounded by the image size.
    const enqueue = (a: number, b: number) => {
      if (a < 0 || b < 0 || a >= width || b >= height) {
        return;
      }
      const i = 4 * (a + b * width);
      const old = data[i]! | (data[i + 1]! << 8) | (data[i + 2]! << 16);
      if (old === border || (visited ? visited[i / 4] === 1 : old === ink)) {
        return;
      }
      if (visited) {
        visited[i / 4] = 1;
      }
      put(a, b, pattern?.[(b * 8 + (a & 7)) % pattern.length]);
      pending.push(a + b * width);
    };
    enqueue(x, y);
    while (pending.length > 0) {
      const index = pending.pop()!,
        a = index % width,
        b = Math.floor(index / width);
      enqueue(a - 1, b);
      enqueue(a + 1, b);
      enqueue(a, b - 1);
      enqueue(a, b + 1);
    }
  } else {
    put(x, y);
  }
  if (right >= left) {
    host.putImage?.(image, [left, top, right - left + 1, bottom - top + 1]);
  }
}
