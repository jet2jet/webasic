import { ArrayT } from '../runtime/types/BasicArray.mts';
import {
  ERROR_SUBSCRIPT_OUT_OF_RANGE,
  ERROR_TYPE_MISMATCH,
} from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import {
  closing,
  numeric,
  split,
  syntax,
  type Tokens,
} from './formulas/expression.mts';
import { scalarCell } from './scalars.mts';
import type { Cell, Eval } from './variables.mts';

export function copyCell(source: Cell, element = false): Cell {
  const cell = scalarCell(source.type, source.width);
  cell.value = source.value;
  if (source.instance != null) {
    cell.instance = source.instance;
  }
  if (source.fields != null) {
    cell.fields = new Map([...source.fields].map(([k, v]) => [k, copyCell(v)]));
  }
  if (!element && source.array != null) {
    cell.array = new ArrayT(source.array.lengths, source.array.bounds);
    source.array.copyOverlap(cell.array, (v) => copyCell(v));
  }
  return cell;
}
export function dimension(
  cell: Cell,
  words: Tokens,
  base: number,
  evalExpr: Eval,
  previous?: Cell
): void {
  const end = closing(words, 1);
  if (end === 2) {
    return;
  }
  const lengths: number[] = [],
    bounds: number[] = [];
  for (const dim of split(words.slice(2, end))) {
    const to = dim.indexOf('to');
    const lo = to < 0 ? base : numeric(evalExpr(dim.slice(0, to)));
    const hi = numeric(evalExpr(dim.slice(to + 1)));
    if (
      !Number.isSafeInteger(lo) ||
      !Number.isSafeInteger(hi) ||
      hi >= 2147483647 ||
      hi < lo
    ) {
      raiseError(ERROR_SUBSCRIPT_OUT_OF_RANGE);
    }
    bounds.push(lo);
    lengths.push(hi - lo + 1);
  }
  cell.array = new ArrayT<Cell>(lengths, bounds);
  if (previous != null) {
    if (previous.type !== cell.type) {
      raiseError(ERROR_TYPE_MISMATCH);
    }
    if (previous.array != null) {
      if (previous.array.Rank !== lengths.length) {
        raiseError(ERROR_SUBSCRIPT_OUT_OF_RANGE);
      }
      previous.array.copyOverlap(cell.array, (v) => v);
    }
  }
}
export function indexed(
  cell: Cell,
  args: Tokens[] | undefined,
  evalExpr: Eval
): Cell {
  if (args == null) {
    return cell;
  }
  return elementAt(
    cell,
    args.map((t) => numeric(evalExpr(t)))
  );
}
export function elementAt(cell: Cell, idx: number[]): Cell {
  const array = cell.array;
  if (
    array == null ||
    idx.length !== array.Rank ||
    idx.some(
      (n, i) =>
        !Number.isInteger(n) ||
        n < array.GetLowerBound(i) ||
        n > array.GetUpperBound(i)
    )
  ) {
    raiseError(ERROR_SUBSCRIPT_OUT_OF_RANGE);
  }
  let item = array.GetValue(...idx);
  if (item == null) {
    item = copyCell(cell, true);
    array.SetValue(item, ...idx);
  }
  return item;
}
export function checkRedim(words: Tokens): void {
  if (words[1] !== '(') {
    syntax('ReDim');
  }
  const end = closing(words, 1);
  if (
    end === 2 ||
    (end !== words.length - 1 &&
      !(words[end + 1] === 'as' && words.length === end + 3))
  ) {
    syntax('ReDim');
  }
}
