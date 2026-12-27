import * as System from '../runtime/System.mts';
import { elementAt, indexed, copyCell } from './arrays.mts';
import * as errors from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import type { Session } from './execute.mts';
import { isBuiltin } from './formulas/builtins.mts';
import { numeric, syntax, type Part, type Tokens } from './formulas/tokens.mts';
import { runtimeMember, runtimeCell } from './runtime.mts';
import { assign, type Cell, type Eval, type Scope } from './variables.mts';

function arrayMember(cell: Cell, key: string, args: Cell[]): Cell {
  const array = cell.array!;
  if (key === 'copy') {
    return runtimeMember(array, key, args, false);
  }
  const count = (n: number) => {
    if (args.length !== n) {
      raiseError(errors.ERROR_ARGUMENT_COUNT_MISMATCH, key);
    }
  };
  if (key === 'getvalue' || key === 'setvalue') {
    const write = key === 'setvalue';
    count(array.Rank + (write ? 1 : 0));
    const item = elementAt(
      cell,
      args.slice(write ? 1 : 0).map((c) => numeric(c.value))
    );
    if (write) {
      assign(item, args[0]!.value);
      return runtimeCell(0);
    }
    return item;
  }
  if (['getlowerbound', 'getupperbound', 'getlength'].includes(key)) {
    count(1);
    const i = numeric(args[0]!.value);
    if (!Number.isInteger(i) || i < 0 || i >= array.Rank) {
      raiseError(errors.ERROR_SUBSCRIPT_OUT_OF_RANGE);
    }
    return runtimeCell(
      key === 'getlength'
        ? array.GetLength(i)
        : key === 'getlowerbound'
          ? array.GetLowerBound(i)
          : array.GetUpperBound(i)
    );
  }
  count(0);
  switch (key) {
    case 'clone':
      return copyCell(cell);
    case 'rank':
      return runtimeCell(array.Rank);
    case 'length':
      return runtimeCell(array.Length);
    case 'isfixedsize':
      return runtimeCell(array.IsFixedSize);
    case 'gettype':
      return runtimeCell(array.GetType());
    case 'tostring':
      return runtimeCell(array.toString());
    default:
      return raiseError(errors.ERROR_FUNCTION_NOT_DEFINED, key);
  }
}
function boxed(cell: Cell): object {
  if (cell.instance != null) {
    return cell.instance;
  }
  if (cell.boxed != null) {
    return cell.boxed;
  }
  const v = cell.value;
  if (typeof v === 'string') {
    return new System.String(v);
  }
  if (typeof v === 'boolean') {
    return new System.Boolean(v);
  }
  return new System.Double(v);
}
export function resolve(
  session: Session,
  scope: Scope,
  parts: Part[],
  write: boolean,
  evalExpr: Eval,
  argument: (tokens: Tokens) => Cell,
  call: (part: Part) => Cell,
  method: (receiver: Cell, part: Part) => Cell
): Cell {
  const [root, ...tail] = parts;
  const { name, args } = root ?? syntax();
  if (write && isBuiltin(name)) {
    raiseError(errors.ERROR_SET_NOT_SUPPORTED, name);
  }
  let cell = session.vars.find(scope, name);
  if (!write && args != null && session.program.procedures.has(name)) {
    cell = call(root!);
  } else if (cell != null || (write && !tail.length)) {
    cell = session.vars.reference(scope, name, args, evalExpr);
  } else if (name === 'system' || session.classes.has(name)) {
    let prefix = name;
    while (
      !session.classes.has(prefix) &&
      prefix !== 'system.math' &&
      tail.length > 1
    ) {
      const next = tail.shift()!;
      if (next.args) {
        syntax(prefix);
      }
      prefix += '.' + next.name;
    }
    const instance =
      prefix === 'system.math' ? System.Math : session.classes.get(prefix);
    if (!instance || !tail.length) {
      raiseError(errors.ERROR_FUNCTION_NOT_DEFINED, prefix);
    }
    cell = { type: 'object', instance, value: 0 };
  } else {
    cell = call(root!);
  }
  for (const [i, part] of tail.entries()) {
    const key = part.name;
    if (cell.fields != null && !cell.array) {
      if (session.program.structures.get(cell.type)?.methods.has(key)) {
        if (write && i === tail.length - 1) {
          raiseError(errors.ERROR_SET_NOT_SUPPORTED, key);
        }
        if (key === 'new') {
          syntax('New');
        }
        cell = method(cell, part);
        continue;
      }
      const field: Cell =
        cell.fields.get(key) ?? raiseError(errors.ERROR_MEMBER_NOT_FOUND, key);
      cell = indexed(field, part.args, evalExpr);
      continue;
    }
    const set = write && i === tail.length - 1;
    const values = part.args?.map(argument) ?? [];
    if (cell.array) {
      if (set) {
        raiseError(errors.ERROR_SET_NOT_SUPPORTED, key);
      }
      cell = arrayMember(cell, key, values);
    } else {
      cell = runtimeMember(boxed(cell), key, values, set);
    }
  }
  return cell;
}
