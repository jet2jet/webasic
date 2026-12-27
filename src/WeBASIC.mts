import { numeric, type Scalar } from './core/formulas/expression.mts';
import { convert, RandomSequence } from './core/formulas/values.mts';
import { Graphics, QBColor as paletteColor } from './core/graphics.mts';
import type BasicArray from './runtime/types/BasicArray.mts';
import { Len, text, raw, number, type Input } from './strings.mts';
export {
  Str,
  Left,
  Right,
  Mid,
  Asc,
  Chr,
  Trim,
  LTrim,
  RTrim,
  LCase,
  UCase,
  StrReverse,
  Space,
  Tab,
  String,
  Len,
  Spc,
  Strings,
  Str$,
  Left$,
  Right$,
  Mid$,
  Chr$,
  Trim$,
  LTrim$,
  RTrim$,
  LCase$,
  UCase$,
  Space$,
  String$,
} from './strings.mts';
export function CType(value: Input, type: string): Scalar {
  return convert(raw(value), type.toLowerCase());
}
function cast(kind: string) {
  return (value: Input): number => numeric(CType(value, kind));
}
export const CByte = cast('byte'),
  CSByte = cast('sbyte'),
  CShort = cast('short'),
  CUShort = cast('ushort'),
  CInt = cast('int'),
  CUInt = cast('uint'),
  CLng = cast('lng'),
  CULng = cast('ulng'),
  CSng = cast('sng'),
  CDbl = cast('dbl'),
  CDec = cast('dec');
export const CLong = CLng,
  CULong = CULng,
  CStr = text,
  CObj = raw,
  CVar = raw;
export function CBool(value: Input): boolean {
  return Boolean(CType(value, 'bool'));
}
export const Conversions = {
  CByte,
  CSByte,
  CShort,
  CUShort,
  CInt,
  CUInt,
  CLng,
  CULng,
  CLong,
  CULong,
  CSng,
  CDbl,
  CDec,
  CStr,
  CObj,
  CVar,
  CBool,
};

function unary(fn: (x: number) => number) {
  return (value: Input): number => numeric(fn(number(value)));
}
export const Sin = unary(Math.sin),
  Cos = unary(Math.cos),
  Tan = unary(Math.tan),
  Atn = unary(Math.atan),
  Abs = unary(Math.abs),
  Sgn = unary(Math.sign),
  Int = unary(Math.floor),
  Fix = unary(Math.trunc),
  Exp = unary(Math.exp),
  Log = unary(Math.log),
  Sqr = unary(Math.sqrt);
// Standalone calls share a sequence. Each interpreter owns a separate one.
const sequence = new RandomSequence();
export function Randomize(seed?: Input): void {
  sequence.randomize(seed == null ? undefined : number(seed));
}
export function Rnd(value: Input = 1): number {
  return sequence.next(number(value));
}
export const Mathematics = {
  Sin,
  Cos,
  Tan,
  Atn,
  Abs,
  Sgn,
  Int,
  Fix,
  Exp,
  Log,
  Sqr,
  Randomize,
  Rnd,
};
export { Mathematics as Math };

function two(n: number): string {
  return ('0' + n).slice(-2);
}
export function Date$(): string {
  const d = new Date();
  return two(d.getMonth() + 1) + '-' + two(d.getDate()) + '-' + d.getFullYear();
}
export function Time$(): string {
  const d = new Date();
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map(two).join(':');
}
export function Timer(): number {
  const d = new Date();
  return (d.getTime() - d.setHours(0, 0, 0, 0)) / 1000;
}
export const DateAndTime = {
  get DateString(): string {
    return Date$();
  },
  get TimeString(): string {
    return Time$();
  },
  get Timer(): number {
    return Timer();
  },
};
export function QBColor(index: Input): number {
  return paletteColor(number(index));
}
export function LBound<T>(array: BasicArray<T>, dimension = 1): number {
  return array.GetLowerBound(dimension - 1);
}
export function UBound<T>(array: BasicArray<T>, dimension = 1): number {
  return array.GetUpperBound(dimension - 1);
}
export const Information = { QBColor, Len, LBound, UBound };
export { Graphics };

export { Scope } from './core/Scope.mts';
export * as Internal from './core/Scope.mts';
