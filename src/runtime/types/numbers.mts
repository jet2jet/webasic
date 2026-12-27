import InvalidCastException from '../exceptions/InvalidCastException.mts';
import OverflowException from '../exceptions/OverflowException.mts';
import {
  Builtins,
  instance,
  number,
  text,
  bool,
} from '../helper/builtinMethods.mts';
import defineClassAttrs from '../helper/defineClassAttrs.mts';
import BaseType from './BaseType.mts';

export class ValueType extends BaseType {}
defineClassAttrs(ValueType, 'ValueType', BaseType);
export class Boolean extends ValueType {
  readonly _value: boolean;
  constructor(value: boolean | Boolean = false) {
    super();
    if (
      arguments.length > 1 ||
      (typeof value !== 'boolean' && !(value instanceof Boolean))
    ) {
      throw new TypeError('Expected Boolean');
    }
    this._value = value.valueOf();
  }
  valueOf(): boolean {
    return this._value;
  }
  override toString(): string {
    return this._value ? 'True' : 'False';
  }
}
defineClassAttrs(Boolean, 'Boolean', ValueType);
new Builtins(Boolean.prototype)
  .method('valueOf', bool)
  .method('toString', text);

// Each specialization owns its bounds and constructor identity for overload dispatch.
function numberType<N extends string>(
  name: N,
  min: number,
  max: number,
  round: (x: number) => number = Math.floor
) {
  class Numeric extends ValueType {
    static readonly MinValue = new Numeric(min);
    static readonly MaxValue = new Numeric(max);
    declare readonly MinValue: Numeric;
    declare readonly MaxValue: Numeric;
    readonly _value: number;
    readonly kind: N = name;
    constructor(input: number | Numeric = 0) {
      super();
      if (
        arguments.length > 1 ||
        (typeof input !== 'number' && !(input instanceof Numeric))
      ) {
        throw new InvalidCastException();
      }
      const value = input.valueOf();
      if ((name === 'Single' || name === 'Double') && !Number.isFinite(value)) {
        this._value = value;
        return;
      }
      if (typeof value !== 'number' || Number.isNaN(value)) {
        throw new InvalidCastException();
      }
      if (value < min || value > max) {
        throw new OverflowException();
      }
      this._value = round(value);
    }
    valueOf(): number {
      return this._value;
    }
    override toString(): string {
      return String(this._value);
    }
    Clone(): Numeric {
      return new Numeric(this);
    }
  }
  defineClassAttrs(Numeric, name, ValueType);
  new Builtins(Numeric).field('MinValue').field('MaxValue');
  new Builtins(Numeric.prototype)
    .method('Clone', instance(Numeric))
    .method('valueOf', number)
    .method('toString', text);
  return Numeric;
}
export const Byte = numberType('Byte', 0, 255);
export const SByte = numberType('SByte', -128, 127);
export const Int16 = numberType('Int16', -32768, 32767);
export const UInt16 = numberType('UInt16', 0, 65535);
export const Int32 = numberType('Int32', -2147483648, 2147483647);
export const UInt32 = numberType('UInt32', 0, 4294967295);

function floating<T extends ValueType & { valueOf(): number }>(
  ctor: new (input?: number | T) => T,
  epsilon: number
) {
  const fields = {
    NaN: new ctor(NaN),
    PositiveInfinity: new ctor(Infinity),
    NegativeInfinity: new ctor(-Infinity),
    Epsilon: new ctor(epsilon),
    IsNaN: (v: T) => new Boolean(Number.isNaN(v.valueOf())),
    IsInfinity: (v: T) => new Boolean(Math.abs(v.valueOf()) === Infinity),
    IsPositiveInfinity: (v: T) => new Boolean(v.valueOf() === Infinity),
    IsNegativeInfinity: (v: T) => new Boolean(v.valueOf() === -Infinity),
  };
  const type = Object.assign(ctor, fields);
  const check = instance(ctor),
    result = instance(Boolean);
  new Builtins(type)
    .field('NaN')
    .field('PositiveInfinity')
    .field('NegativeInfinity')
    .field('Epsilon')
    .method('IsNaN', result, check)
    .method('IsInfinity', result, check)
    .method('IsPositiveInfinity', result, check)
    .method('IsNegativeInfinity', result, check);
  type View = T & Specials;
  type Specials = {
    readonly [K in keyof typeof fields]: (typeof fields)[K] extends T
      ? View
      : (typeof fields)[K];
  };

  return type as unknown as {
    new (input?: number | T): View;
    readonly MinValue: View;
    readonly MaxValue: View;
    prototype: View;
  } & Specials;
}
export const Single = floating(
  numberType(
    'Single',
    -3.4028234663852886e38,
    3.4028234663852886e38,
    Math.fround
  ),
  1.40239846e-45
);
export const Double = floating(
  numberType('Double', -Number.MAX_VALUE, Number.MAX_VALUE, (x) => x),
  Number.EPSILON
);
export type Byte = InstanceType<typeof Byte>;
export type SByte = InstanceType<typeof SByte>;
export type Int16 = InstanceType<typeof Int16>;
export type UInt16 = InstanceType<typeof UInt16>;
export type Int32 = InstanceType<typeof Int32>;
export type UInt32 = InstanceType<typeof UInt32>;
export type Single = InstanceType<typeof Single>;
export type Double = InstanceType<typeof Double>;

type NumericValue =
  Byte | SByte | Int16 | UInt16 | Int32 | UInt32 | Single | Double;
function unary(fn: (n: number) => number) {
  return (value: NumericValue): Double => new Double(fn(value.valueOf()));
}
export const SystemMath = {
  PI: new Double(Math.PI),
  Sign: (x: NumericValue): Int32 => new Int32(Math.sign(x.valueOf())),
  Sin: unary(Math.sin),
  Cos: unary(Math.cos),
  Tan: unary(Math.tan),
  Asin: unary(Math.asin),
  Acos: unary(Math.acos),
  Atan: unary(Math.atan),
  Atan2: (y: NumericValue, x: NumericValue): Double =>
    new Double(Math.atan2(y.valueOf(), x.valueOf())),
  Abs: unary(Math.abs),
  Cosh: unary(Math.cosh),
  Ceiling: unary(Math.ceil),
  Floor: unary(Math.floor),
  Log: unary(Math.log),
  Exp: unary(Math.exp),
  Sqrt: unary(Math.sqrt),
};

const numeric = (v: unknown) =>
  v instanceof ValueType && typeof v.valueOf() === 'number';
const methods = new Builtins(SystemMath);
for (const name of Object.keys(SystemMath) as Array<keyof typeof SystemMath>) {
  if (name === 'PI') {
    continue;
  }
  if (name === 'Atan2') {
    methods.method(name, instance(Double), numeric, numeric);
  } else {
    methods.method(name, instance(name === 'Sign' ? Int32 : Double), numeric);
  }
}
