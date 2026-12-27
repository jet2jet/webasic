import { copyCell } from './arrays.mts';
import { ERROR_TYPE_MISMATCH } from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import type { Tokens } from './formulas/tokens.mts';
import { display } from './formulas/values.mts';
import { assign, type Cell, type Eval } from './variables.mts';
export function storeValue(
  cell: Cell,
  t: Tokens,
  argument: (tokens: Tokens) => Cell,
  evalExpr: Eval
): void {
  if (cell.fields == null) {
    if (
      !cell.constant &&
      !cell.array &&
      (cell.type === 'variant' || cell.type === 'object') &&
      !cell.property
    ) {
      const source = argument(t);
      cell.instance = source.instance ?? source.boxed;
      cell.value =
        source.array?.format((v) => display(v?.value ?? source.value)) ??
        source.value;
      return;
    }
    assign(cell, evalExpr(t));
    return;
  }
  const source = argument(t);
  if (
    cell.constant ||
    !source.fields ||
    source.type !== cell.type ||
    source.array ||
    cell.array
  ) {
    raiseError(ERROR_TYPE_MISMATCH);
  }
  cell.fields = copyCell(source).fields;
}
