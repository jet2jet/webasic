import { storeValue } from './assignment.mts';
import type { execute as run } from './controlFlow.mts';
import * as errors from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import type { Execution, Session } from './execute.mts';
import { builtin } from './formulas/builtins.mts';
import {
  evaluate,
  numeric,
  syntax,
  type Scalar,
  type Tokens,
} from './formulas/expression.mts';
import { path, type Part } from './formulas/tokens.mts';
import { sizeOf, convert, display } from './formulas/values.mts';
import { procedure } from './procedure.mts';
import { resolve } from './references.mts';
import { runtimeCell } from './runtime.mts';
import { invokeMember } from './structureCalls.mts';
import { assign, type Scope, type Cell } from './variables.mts';

export interface Frame {
  argument(this: void, tokens: Tokens): Cell;
  evalExpr(this: void, t: Tokens): Scalar;
  num(this: void, t: Tokens): number;
  target(this: void, t: Tokens): Cell;
  store(this: void, cell: Cell, t: Tokens): void;
  call(this: void, name: string, args: Tokens[], receiver?: Cell): Execution;
}
export function createFrame(
  session: Session,
  scope: Scope,
  frame: string,
  execute: typeof run
): Frame {
  const me = scope.get('me');
  const methods = me
    ? session.program.structures.get(me.type)?.methods
    : undefined;
  const procedures = methods
    ? new Map([...session.program.procedures, ...methods])
    : session.program.procedures;
  const evalExpr = (t: Tokens): Scalar =>
    evaluate(t, lookup, session.context.stringCompareText);
  const num = (t: Tokens) => numeric(evalExpr(t));

  const first = (part: Part): Cell => {
    const { name, args } = part;
    const value = lookup(name, args);
    const header = session.program.lines[procedures.get(name) ?? -1]?.words;
    const result = header?.lastIndexOf('as') ?? -1;
    const kind =
      name === 'ctype'
        ? args?.[1]?.[0]
        : /^c(byte|sbyte|short|ushort|int|uint|lng|ulng|sng|dbl|bool|str)$/.test(
              name
            )
          ? name.slice(1)
          : result >= 0 && result > header!.lastIndexOf(')')
            ? header![result + 1]
            : undefined;
    if (kind == null) {
      return args == null
        ? (session.vars.find(scope, name) ?? runtimeCell(value))
        : runtimeCell(value);
    }
    const cell = session.vars.create('', kind);
    assign(cell, value);
    return cell;
  };
  const reference = (parts: Part[], write = false): Cell =>
    resolve(
      session,
      scope,
      parts,
      write,
      evalExpr,
      argument,
      first,
      (receiver, part) => invokeMember(session, receiver, part, call)
    );
  const argument = (t: Tokens): Cell => {
    if (
      /^[a-z_]/.test(t[0] ?? '') &&
      !['true', 'false', 'not'].includes(t[0]!)
    ) {
      const { parts, end } = path(t);
      if (end === t.length) {
        return reference(parts);
      }
    }
    return runtimeCell(evalExpr(t));
  };
  const target = (t: Tokens): Cell => {
    const { parts, end } = path(t);
    if (end !== t.length) {
      syntax();
    }
    return reference(parts, true);
  };
  const store = (cell: Cell, t: Tokens) =>
    storeValue(cell, t, argument, evalExpr);
  const call = (name: string, args: Tokens[], receiver?: Cell) =>
    procedure(
      session,
      scope,
      evalExpr,
      argument,
      execute,
      name,
      args,
      receiver ?? (methods?.has(name) ? me : undefined)
    );
  const lookup = (name: string, args?: Tokens[], tail: Part[] = []): Scalar => {
    if (
      tail.length ||
      ((!procedures.has(name) || (name === frame && args == null)) &&
        session.vars.find(scope, name) != null)
    ) {
      const cell = reference([{ name, args }, ...tail]);
      return (
        cell.array?.format((v) => display(v?.value ?? cell.value)) ?? cell.value
      );
    }
    if ((name === 'lbound' || name === 'ubound') && args != null) {
      const array = target(args[0] ?? syntax()).array;
      const rank = args[1] == null ? 0 : num(args[1]) - 1;
      if (
        array == null ||
        rank < 0 ||
        !Number.isInteger(rank) ||
        rank >= array.Rank
      ) {
        raiseError(errors.ERROR_SUBSCRIPT_OUT_OF_RANGE);
      }
      return name === 'ubound'
        ? array.GetUpperBound(rank)
        : array.GetLowerBound(rank);
    }
    if (name === 'len' && args?.length === 1) {
      const cell = argument(args[0]!);
      return sizeOf(cell.value, cell.type);
    }
    if (name === 'ctype' && args != null) {
      return convert(evalExpr(args[0] ?? syntax()), args[1]?.[0] ?? syntax());
    }
    if (procedures.has(name) && (args != null || name !== frame)) {
      const caller = session.context.line;
      const value = session.finish(call(name, args ?? []));
      session.context.line = caller;
      return value;
    }
    const values = args?.map(evalExpr) ?? [];
    const external = session.handlers.functions?.get(name);
    if (external != null) {
      return external(...values);
    }
    switch (name) {
      case 'pos':
        return session.io.Pos();
      case 'csrlin':
        return session.io.Csrlin();
      case 'inkey$':
      case 'inkey':
        return session.io.InKey$();
      case 'rnd':
        return session.io.Rnd(numeric(values[0] ?? 1));
    }
    const value = builtin(name, values, session.io.Pos() - 1);
    if (value != null) {
      return value;
    }
    if (args != null) {
      raiseError(errors.ERROR_FUNCTION_NOT_DEFINED, name);
    }
    return session.vars.get(scope, name).value;
  };
  return { argument, evalExpr, num, target, call, store };
}
