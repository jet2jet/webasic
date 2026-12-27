import { signaturesOf } from '../runtime/helper/contracts.mts';
import { matches } from '../runtime/helper/dispatch.mts';
import * as System from '../runtime/System.mts';
import { ERROR_OVERLOAD_RESOLUTION_FAILED } from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import { convert } from './formulas/values.mts';
import type { Cell } from './variables.mts';

// Select conversions before dispatch. Trying method bodies in sequence would repeat side effects.
export function argumentsFor(
  owner: object,
  key: string,
  args: Cell[]
): unknown[] {
  const local = signaturesOf(owner, key);
  const shared =
    typeof owner === 'function' || local?.some((e) => e.kind === 'property')
      ? undefined
      : signaturesOf(owner.constructor, key)?.filter(
          (e) => e.kind === 'method'
        );
  const signatures =
    shared != null && shared.length > 0 ? [...(local ?? []), ...shared] : local;
  if (!signatures) {
    return args.map((c) =>
      c.instance instanceof System.ValueType ||
      c.instance instanceof System.String
        ? c.value
        : (c.instance ?? c.value)
    );
  }
  let best = Infinity;
  let result: unknown[] | undefined;
  for (const entry of signatures) {
    const types =
      entry.kind === 'property' ? [entry.type] : entry.params.map(([t]) => t);
    if (types.length !== args.length) {
      continue;
    }
    const isShared = shared?.includes(entry) === true;
    let cost = isShared ? 1 : 0;
    const values = args.map((cell, i) => {
      const type = types[i]!;
      const value = cell.instance ?? cell.boxed ?? cell.value;
      if (typeof type === 'function') {
        if (matches(type, value)) {
          if (
            typeof value === 'object' &&
            Object.getPrototypeOf(value) !== type.prototype
          ) {
            cost += 2;
          }
          return value;
        }
        if (matches(type, cell.value)) {
          cost += 4;
          return cell.value;
        }
        if (
          (type === System.String && typeof cell.value === 'string') ||
          (type === System.Boolean && typeof cell.value === 'boolean') ||
          (type.prototype instanceof System.ValueType &&
            type !== System.Boolean &&
            typeof cell.value === 'number')
        ) {
          cost += 8;
          try {
            const raw =
              typeof cell.value === 'number' && type._isClassDef
                ? convert(cell.value, type.GetType().get_Name().toLowerCase())
                : cell.value;
            return new type(raw);
          } catch {
            cost = Infinity;
          }
        }
      }
      cost = Infinity;
      return undefined;
    });
    if (cost < best) {
      best = cost;
      result = values;
    } else if (
      cost === best &&
      result?.some(
        (v, i) =>
          typeof v === 'object' &&
          v?.constructor !== (values[i] as object)?.constructor
      )
    ) {
      result = undefined;
    }
  }
  return result ?? raiseError(ERROR_OVERLOAD_RESOLUTION_FAILED, key);
}
