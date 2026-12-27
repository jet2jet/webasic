import { type ArrayT } from '../runtime/types/BasicArray.mts';
import { dimension, indexed, checkRedim } from './arrays.mts';
import type { FileContext } from './context/fileContext.mts';
import * as errors from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import { isBuiltin } from './formulas/builtins.mts';
import { syntax, type Scalar, type Tokens } from './formulas/expression.mts';
import { convert, typeName } from './formulas/values.mts';
import type { Program } from './program.mts';
import { scalarCell } from './scalars.mts';

export interface Cell {
  instance?: object;
  readonly boxed?: { GetType(): { get_Name(): string }; toString(): string };
  fields?: Scope;
  width?: number;
  type: string;
  value: Scalar;
  property?: boolean;
  constant?: boolean;
  array?: ArrayT<Cell>;
}
export type Scope = Map<string, Cell>;
export type Eval = (tokens: Tokens) => Scalar;
const suffix = new Map(
  Object.entries({
    $: 'string',
    '%': 'int',
    '&': 'long',
    '!': 'single',
    '#': 'double',
  })
);

export class Variables {
  readonly globals: Scope = new Map();
  readonly statics: Scope = new Map();
  readonly defaults = new Map<string, string>();
  readonly context: FileContext;
  readonly program: Program;
  constructor(context: FileContext, program: Program) {
    this.context = context;
    this.program = program;
  }
  create(name: string, type?: string): Cell {
    const kind = typeName(
      type ??
        suffix.get(name.slice(-1)) ??
        this.defaults.get(name[0]!) ??
        'variant'
    );
    return scalarCell(kind);
  }
  find(scope: Scope, name: string): Cell | undefined {
    const [root, ...path] = name.split('.');
    let cell = scope.get(root!) ?? this.globals.get(root!);
    for (const field of path) {
      if (cell?.fields == null) {
        return undefined;
      }
      cell =
        cell.fields.get(field) ??
        raiseError(errors.ERROR_MEMBER_NOT_FOUND, name);
    }
    return cell;
  }
  get(scope: Scope, name: string): Cell {
    let cell = this.find(scope, name);
    if (cell == null) {
      if (this.context.variableExplicitDefine) {
        syntax(name);
      }
      cell = this.create(name);
      scope.set(name, cell);
    }
    return cell;
  }
  declare(
    scope: Scope,
    op: string,
    words: Tokens,
    evalExpr: Eval,
    frame: string,
    ancestors: readonly string[] = []
  ): Cell | undefined {
    const name = words[0] ?? syntax();
    if (!ancestors.length && isBuiltin(name)) {
      raiseError(errors.ERROR_SET_NOT_SUPPORTED, name);
    }
    const key = (scope.get('me')?.type ?? '') + ':' + frame + ':' + name;
    const saved = this.statics.get(key);
    if (op === 'static' && saved != null) {
      scope.set(name, saved);
      return;
    }
    const as = words.indexOf('as'),
      eq = words.indexOf('=');
    const type = as < 0 ? undefined : words[as + 1];
    const resizing = op === 'redim' || op === 'preserve';
    if (resizing) {
      checkRedim(words);
    }
    const previous = resizing ? this.find(scope, name) : scope.get(name);
    let cell = this.create(name, type ?? previous?.type);
    if (as >= 0 && words[as + 2] === '*') {
      if (cell.type !== 'string') {
        syntax('String');
      }
      const width = evalExpr(words.slice(as + 3, eq < 0 ? undefined : eq));
      if (
        typeof width !== 'number' ||
        !Number.isInteger(width) ||
        width < 1 ||
        width > 65535
      ) {
        raiseError(errors.ERROR_ILLEGAL_CALL);
      }
      cell = scalarCell('string', width);
    }
    if (previous?.constant) {
      raiseError(errors.ERROR_SET_NOT_SUPPORTED);
    }
    if (words[1] === '(') {
      dimension(
        cell,
        words,
        Number(this.context.arrayDefaultBase ?? 0),
        evalExpr,
        op === 'preserve' ? previous : undefined
      );
    }
    if (eq >= 0) {
      cell.value = convert(evalExpr(words.slice(eq + 1)), cell.type);
    } else if (op === 'const') {
      syntax();
    }
    cell.constant = op === 'const';
    if (op === 'static') {
      this.statics.set(key, cell);
    }
    if (resizing && previous != null && previous.type === cell.type) {
      previous.array = cell.array;
      return previous;
    }
    scope.set(name, cell);
    const fields = this.program.structures.get(cell.type)?.fields;
    if (fields != null && ancestors.includes(cell.type)) {
      syntax('Recursive structure');
    }
    if (fields != null) {
      cell.fields = new Map();
      for (const field of fields) {
        this.declare(cell.fields, 'dim', field, evalExpr, frame, [
          ...ancestors,
          cell.type,
        ]);
      }
    }
    return words[1] === '(' && !cell.array ? undefined : cell;
  }
  // Resolve subscripts once, before a read or write can change the index variables.
  reference(
    scope: Scope,
    name: string,
    args: Tokens[] | undefined,
    evalExpr: Eval
  ): Cell {
    return indexed(this.get(scope, name), args, evalExpr);
  }
}
export function assign(cell: Cell, value: Scalar): void {
  if (cell.constant) {
    raiseError(errors.ERROR_SET_NOT_SUPPORTED);
  }
  if (cell.type === 'variant' || cell.type === 'object') {
    cell.instance = undefined;
  }
  cell.value = convert(value, cell.type);
}
