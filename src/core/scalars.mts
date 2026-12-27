import * as Types from '../runtime/types/numbers.mts';
import SystemString from '../runtime/types/String.mts';
import type { Scalar } from './formulas/expression.mts';
import type { Cell } from './variables.mts';

const numbers = new Map(
  Object.entries({
    byte: Types.Byte,
    sbyte: Types.SByte,
    int: Types.Int16,
    uint: Types.UInt16,
    lng: Types.Int32,
    ulng: Types.UInt32,
    single: Types.Single,
    double: Types.Double,
  })
);

// Keep the System instance in storage, exposing primitives to BASIC operators.
function typedCell<T extends Scalar>(
  type: string,
  ctor: new (value?: T) => Types.ValueType & { valueOf(): T },
  width?: number
): Cell {
  let boxed = width == null ? new ctor() : new ctor(' '.repeat(width) as T);
  return {
    type,
    width,
    get boxed() {
      return boxed;
    },
    get value() {
      return boxed.valueOf();
    },
    set value(value: Scalar) {
      const formatted =
        width == null ? value : String(value).slice(0, width).padEnd(width);
      boxed = new ctor(formatted as T);
    },
  };
}
export function scalarCell(type: string, width?: number): Cell {
  if (type === 'string') {
    return typedCell<string>(type, SystemString, width);
  }
  if (type === 'boolean') {
    return typedCell<boolean>(type, Types.Boolean);
  }
  const ctor = numbers.get(type);
  return ctor == null ? { type, value: 0 } : typedCell<number>(type, ctor);
}
