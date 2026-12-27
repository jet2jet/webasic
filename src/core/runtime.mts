import { Enumerator } from '../runtime/ArrayList.mts';
import { member, expose } from '../runtime/helper/members.mts';
import * as System from '../runtime/System.mts';
import * as errors from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import { type Scalar } from './formulas/expression.mts';
import { typeName } from './formulas/values.mts';
import { argumentsFor } from './overloads.mts';
import { systemArguments } from './systemArguments.mts';
import type { Cell } from './variables.mts';

type Constructor = new (...args: any[]) => object;
export type RuntimeClasses = ReadonlyMap<string, Constructor>;
export const systemClasses = new Map<string, Constructor>();
// Only registered public names are reachable from BASIC, including on chained results.
function register(prefix: string, types: object): void {
  for (const [name, type] of Object.entries(types) as Array<
    [string, unknown]
  >) {
    if (typeof type !== 'function' || !type._isClassDef) {
      continue;
    }
    systemClasses.set(prefix + '.' + name.toLowerCase(), type as Constructor);
  }
}
register('system', System);
register('system.collections', System.Collections);
register('system.collections.generic', System.Collections.Generic);
// Builtins and Class expose their own methods; register only the remaining data properties here.
expose(System.Object.prototype, 'toString');
expose(System.Math, 'PI');
for (const name of [
  'IsReadOnly',
  'IsFixedSize',
  'IsSynchronized',
  'SyncRoot',
  'Count',
]) {
  expose(System.Collections.ArrayList.prototype, name);
}
expose(Enumerator.prototype, 'Current');

export function runtimeCell(value: unknown): Cell {
  if (value == null) {
    return { type: 'variant', value: 0 };
  }
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return { type: 'variant', value };
  }
  if (typeof value !== 'object') {
    return raiseError(errors.ERROR_TYPE_MISMATCH);
  }
  if (value instanceof System.String || value instanceof System.ValueType) {
    const raw: unknown = value.valueOf();
    if (
      typeof raw === 'number' ||
      typeof raw === 'boolean' ||
      typeof raw === 'string'
    ) {
      return {
        type: typeName(value.GetType().get_Name().toLowerCase()),
        boxed: value,
        value: raw,
      };
    }
  }
  return {
    type: 'object',
    instance: value,
    value:
      value instanceof System.Type
        ? value.get_Name()
        : value instanceof System.Object
          ? value.toString()
          : 0,
  };
}
export function runtimeMember(
  owner: object,
  name: string,
  args: Cell[],
  write: boolean
): Cell {
  const key =
    member(owner, name) ??
    member(owner, 'get_' + name) ??
    raiseError(errors.ERROR_FUNCTION_NOT_DEFINED, name);
  if (write) {
    const setter = member(owner, 'set_' + name);
    let descriptor: PropertyDescriptor | undefined;
    for (
      let p: object | null = owner;
      p != null && !descriptor;
      p = Object.getPrototypeOf(p) as object | null
    ) {
      descriptor = Object.getOwnPropertyDescriptor(p, key);
    }
    if (setter == null && descriptor?.set == null) {
      raiseError(errors.ERROR_SET_NOT_SUPPORTED, name);
    }
    return {
      type: 'variant',
      property: true,
      get value() {
        return runtimeMember(owner, name, args, false).value;
      },
      set value(v: Scalar) {
        if (setter != null) {
          Reflect.apply(
            Reflect.get(owner, setter) as (...args: unknown[]) => unknown,
            owner,
            [...args.map((c) => c.value), v]
          );
        } else if (
          !Reflect.set(
            owner,
            key,
            argumentsFor(owner, key, [runtimeCell(v)])[0]
          )
        ) {
          raiseError(errors.ERROR_SET_NOT_SUPPORTED, name);
        }
      },
    };
  }
  const value: unknown = Reflect.get(owner, key);
  if (
    typeof value !== 'function' ||
    ['GetType', 'toString', 'Clone', 'get_Name'].includes(key)
  ) {
    if (args.length) {
      raiseError(errors.ERROR_ARGUMENT_COUNT_MISMATCH, name);
    }
    if (typeof value !== 'function') {
      return runtimeCell(value);
    }
  }
  const values = systemArguments(owner, key, args, value.length);
  return runtimeCell(Reflect.apply(value, owner, values));
}
