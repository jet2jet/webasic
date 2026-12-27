import { ERROR_OVERFLOW, ERROR_TYPE_MISMATCH } from '../error/constants.mts';
import raiseError from '../error/raiseError.mts';
import { numeric, type Scalar } from './expression.mts';

export function display(v: Scalar): string {
  return typeof v === 'boolean' ? (v ? 'True' : 'False') : String(v);
}
const limits: Record<string, [number, number]> = {
  byte: [0, 255],
  sbyte: [-128, 127],
  short: [-32768, 32767],
  ushort: [0, 65535],
  int: [-32768, 32767],
  uint: [0, 65535],
  lng: [-2147483648, 2147483647],
  ulng: [0, 4294967295],
};

const aliases = new Map(
  Object.entries({
    str: 'string',
    bool: 'boolean',
    sng: 'single',
    dbl: 'double',
    ushort: 'uint',
    integer: 'int',
    short: 'int',
    int16: 'int',
    uint16: 'uint',
    long: 'lng',
    int32: 'lng',
    ulong: 'ulng',
    uint32: 'ulng',
  })
);
export function typeName(type: string): string {
  const name = type.replace(/^system\./, '');
  return aliases.get(name) ?? name;
}
export function sizeOf(value: Scalar, type = 'variant'): number {
  switch (typeName(type)) {
    case 'byte':
    case 'sbyte':
    case 'boolean':
    case 'bool':
      return 1;
    case 'int':
    case 'uint':
    case 'ushort':
      return 2;
    case 'lng':
    case 'ulng':
    case 'single':
    case 'sng':
      return 4;
    case 'double':
    case 'dbl':
      return 8;
    default:
      return typeof value === 'string'
        ? value.length
        : typeof value === 'boolean'
          ? 1
          : Number.isInteger(value) || Math.fround(value) === value
            ? 4
            : 8;
  }
}
// Halfway values go to the even neighbour, including for negative operands.
function nearestEven(value: number): number {
  const lower = Math.floor(value);
  if (value - lower === 0.5) {
    return lower % 2 === 0 ? lower : lower + 1;
  }
  return Math.round(value) || 0;
}
export function convert(v: Scalar, type: string): Scalar {
  const kind = typeName(type);
  // Preserve explicit IEEE special values. Arithmetic overflow is still checked by numeric().
  if (
    (kind === 'double' || kind === 'single') &&
    typeof v === 'number' &&
    !Number.isFinite(v)
  ) {
    return v;
  }
  switch (kind) {
    case 'string':
    case 'str':
      return display(v);
    case 'bool':
    case 'boolean':
      return typeof v === 'string' && /^(true|false)$/i.test(v)
        ? v.toLowerCase() === 'true'
        : numeric(v) !== 0;
    case 'single':
    case 'sng':
      return numeric(Math.fround(numeric(v)));
    case 'double':
    case 'dbl':
    case 'decimal':
    case 'dec':
      return numeric(v);

    case 'variant':
    case 'object':
    case 'obj':
    case 'var':
      return v;
    default: {
      const range = limits[kind];
      if (!Array.isArray(range)) {
        raiseError(ERROR_TYPE_MISMATCH, type);
      }
      const n = nearestEven(numeric(v));
      if (n < range[0] || n > range[1]) {
        raiseError(ERROR_OVERFLOW);
      }
      return n;
    }
  }
}

// Rnd(0) repeats the previous output. Negative inputs restart the sequence.
export class RandomSequence {
  private seed = 0x50000;
  randomize(value?: number): void {
    // Randomize mixes the high bytes but preserves the low byte of the previous seed.
    const bytes = new DataView(new ArrayBuffer(8));
    if (value == null) {
      bytes.setFloat64(0, Date.now(), true);
    } else {
      bytes.setFloat32(0, value, true);
    }
    const mix =
      value == null
        ? bytes.getUint16(2, true) ^ bytes.getUint16(3, true)
        : bytes.getUint16(0, true) ^ bytes.getUint16(2, true);
    this.seed = (mix << 8) | (this.seed & 255);
  }
  next(value = 1): number {
    if (value < 0) {
      const bits = new Uint32Array(new Float32Array([value]).buffer)[0]!;
      this.seed = bits + (bits >>> 24);
    }
    if (value !== 0) {
      this.seed = (Math.imul(this.seed, 0xfd43fd) + 0xc39ec3) & 0xffffff;
    }
    return this.seed / 16777216;
  }
}
