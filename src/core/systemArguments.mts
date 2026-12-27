import * as System from '../runtime/System.mts';
import { copyCell } from './arrays.mts';
import * as errors from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import { argumentsFor } from './overloads.mts';
import type { Cell } from './variables.mts';

// BASIC arrays keep typed cells. Native overloads taking a vector receive its elements in index order.
function vector(cell: Cell): unknown[] {
  const array = cell.array;
  if (!array || array.Rank !== 1) {
    raiseError(errors.ERROR_TYPE_MISMATCH);
  }
  return Array.from({ length: array.Length }, (_, i) => {
    const item = array.GetValue(i + array.GetLowerBound(0)) ?? cell;
    return item.instance ?? item.value;
  });
}
export function systemArguments(
  owner: object,
  key: string,
  args: Cell[],
  arity: number
): unknown[] {
  if (
    (owner === System.Array || owner instanceof System.Array) &&
    key === 'Copy'
  ) {
    const dst = args.length === 3 ? 1 : 2;
    const source = args[0];
    if (
      !source?.array ||
      !args[dst]?.array ||
      source.type !== args[dst]?.type
    ) {
      raiseError(errors.ERROR_TYPE_MISMATCH, key);
    }
    // Copy the cells by value and keep overlapping writes independent of the source.
    return args.map((cell, i) =>
      i === 0 ? copyCell(cell).array : (cell.array ?? cell.value)
    );
  }
  if (
    (owner === System.Delegate || owner instanceof System.Delegate) &&
    args.length === 1 &&
    ['Combine', 'DynamicInvoke'].includes(key)
  ) {
    return [vector(args[0]!)];
  }
  let values = argumentsFor(owner, key, args);
  if (owner === System.Math) {
    if (args.length !== arity) {
      raiseError(errors.ERROR_ARGUMENT_COUNT_MISMATCH, key);
    }
    values = args.map((c) =>
      typeof c.value === 'number'
        ? new System.Double(c.value)
        : raiseError(errors.ERROR_TYPE_MISMATCH, key)
    );
  }
  if (
    (owner === System.String || owner instanceof System.String) &&
    key === 'Compare'
  ) {
    if (args.length < 2 || args.length > 3) {
      raiseError(errors.ERROR_ARGUMENT_COUNT_MISMATCH, key);
    }
    values = args.map((c, i) =>
      i < 2 && typeof c.value === 'string'
        ? new System.String(c.value)
        : i === 2 && typeof c.value === 'boolean'
          ? c.value
          : raiseError(errors.ERROR_TYPE_MISMATCH, key)
    );
  }
  if (
    [
      'IsNaN',
      'IsInfinity',
      'IsPositiveInfinity',
      'IsNegativeInfinity',
    ].includes(key)
  ) {
    const type =
      owner === System.Single || owner instanceof System.Single
        ? System.Single
        : owner === System.Double || owner instanceof System.Double
          ? System.Double
          : undefined;
    if (type != null) {
      if (args.length !== 1) {
        raiseError(errors.ERROR_ARGUMENT_COUNT_MISMATCH, key);
      }
      const raw = args[0]!.value;
      if (typeof raw !== 'number') {
        raiseError(errors.ERROR_TYPE_MISMATCH, key);
      }
      values = [new type(raw)];
    }
  }
  return values;
}
