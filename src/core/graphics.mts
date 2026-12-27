import {
  Builtins,
  number,
  text,
  nothing,
  callable,
} from '../runtime/helper/builtinMethods.mts';
import type { Drawing } from './drawing.mts';
import { ERROR_TYPE_MISMATCH } from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import {
  numeric,
  syntax,
  type Scalar,
  type Tokens,
} from './formulas/expression.mts';
export { parseDrawing, type Drawing } from './drawing.mts';
import {
  render,
  type Shape,
  type Raster,
  type GraphicsHost,
} from './raster.mts';
export { QBColor, type Raster, type GraphicsHost } from './raster.mts';
export class Graphics {
  private raster?: Raster;
  private foreground = 15;
  private background = 0;
  private x = 0;
  private y = 0;
  private readonly host: GraphicsHost;
  constructor(host: GraphicsHost = {}) {
    this.host = host;
  }
  get image(): Raster {
    return (this.raster ??= this.host.createImage?.(null, 1000, 1000) ?? {
      width: 640,
      height: 480,
      data: new Uint8ClampedArray(640 * 480 * 4),
    });
  }
  clear(): void {
    // A fresh interpreter can be attached to a canvas that still shows a previous run.
    if (this.raster == null && this.host.putImage == null) {
      return;
    }
    const { width, height, data } = this.image;
    data.fill(0);
    this.x = this.y = 0;
    this.host.putImage?.(this.image, [0, 0, width, height]);
  }
  draw({ op, from, to, args }: Drawing, evaluate: (t: Tokens) => Scalar): void {
    const num = (t: Tokens) => numeric(evaluate(t));
    const point = (p: Drawing['to'], ox: number, oy: number) =>
      [
        Math.round(num(p.x)) + (p.relative ? ox : 0),
        Math.round(num(p.y)) + (p.relative ? oy : 0),
      ] as const;
    const [x0, y0] =
      from == null ? [this.x, this.y] : point(from, this.x, this.y);
    const [x, y] = point(to, x0, y0);
    const arg = (i: number) =>
      args[i] != null && args[i].length > 0 ? num(args[i]) : undefined;
    switch (op) {
      case 'line':
        return this.Line(x0, y0, x, y, arg(0), args[1]?.[0]);
      case 'circle':
        return this.Circle(x, y, arg(0)!, arg(1), arg(2), arg(3), arg(4));
      case 'paint': {
        const ink = (args[0]?.length ?? 0) > 0 ? evaluate(args[0]!) : undefined;
        if (typeof ink === 'boolean') {
          raiseError(ERROR_TYPE_MISMATCH);
        }
        return this.Paint(x, y, ink, arg(1));
      }
      case 'preset':
        return this.PreSet(x, y, arg(0));
      case 'pset':
        return this.PSet(x, y, arg(0));
      default:
        return syntax(op);
    }
  }
  GetFGColor(): number {
    return this.foreground;
  }
  GetBGColor(): number {
    return this.background;
  }
  Color(foreground: number, background = this.background): void {
    this.foreground = foreground;
    this.background = background;
  }
  Line(
    x0: number,
    y0: number,
    x: number,
    y: number,
    ink = this.foreground,
    mode?: string
  ): void {
    this.render(x, y, ink, {
      op: 'line',
      x0: Math.round(x0),
      y0: Math.round(y0),
      mode: mode?.toLowerCase(),
    });
  }
  Circle(
    x: number,
    y: number,
    r: number,
    ink = this.foreground,
    start = 0,
    end = 2 * Math.PI,
    aspect = 1
  ): void {
    this.render(x, y, ink, { op: 'circle', r, start, end, aspect });
  }
  PSet(x: number, y: number, ink = this.foreground): void {
    this.render(x, y, ink, { op: 'pixel' });
  }
  PreSet(x: number, y: number, ink = this.background): void {
    this.PSet(x, y, ink);
  }
  Paint(
    x: number,
    y: number,
    ink: number | string = this.foreground,
    border = typeof ink === 'string' ? 15 : ink
  ): void {
    this.render(x, y, typeof ink === 'number' ? ink : 0, {
      op: 'paint',
      border,
      pattern: typeof ink === 'string' ? ink : undefined,
    });
  }
  private render(px: number, py: number, value: number, shape: Shape): void {
    this.x = Math.round(px);
    this.y = Math.round(py);
    render(this.host, this.image, this.x, this.y, value, shape);
  }
}

new Builtins(Graphics.prototype)
  .method('clear', nothing)
  .method(
    'draw',
    nothing,
    (v) =>
      typeof v === 'object' &&
      v != null &&
      'op' in v &&
      'to' in v &&
      'args' in v,
    callable
  )
  .method('GetFGColor', number)
  .method('GetBGColor', number)
  .optional('Color', nothing, [number], number)
  .optional('Line', nothing, [number, number, number, number], number, text)
  .optional(
    'Circle',
    nothing,
    [number, number, number],
    number,
    number,
    number,
    number
  )
  .optional('PSet', nothing, [number, number], number)
  .optional('PreSet', nothing, [number, number], number)
  .optional(
    'Paint',
    nothing,
    [number, number],
    (v) => number(v) || text(v),
    number
  );
