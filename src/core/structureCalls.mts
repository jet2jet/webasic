import { elementAt, indexed } from './arrays.mts';
import * as errors from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import type { Session } from './execute.mts';
import {
  path,
  split,
  syntax,
  closing,
  type Part,
  type Tokens,
} from './formulas/tokens.mts';
import type { Frame } from './frame.mts';
import { type Scope, type Cell, assign } from './variables.mts';

export function invokeMember(
  session: Session,
  receiver: Cell,
  part: Part,
  call: Frame['call']
): Cell {
  const caller = session.context.line;
  const index = session.program.structures
    .get(receiver.type)!
    .methods.get(part.name)!;
  const header = session.program.lines[index]!.words;
  const end = header[2] === '(' ? closing(header, 2) : 1;
  const result = session.vars.create(
    part.name,
    header[end + 1] === 'as' ? header[end + 2] : undefined
  );
  const value = session.finish(call(part.name, part.args ?? [], receiver));
  assign(result, value);
  session.context.line = caller;
  return result;
}

type Steps = Generator<void | Promise<void>, void>;
function needsConstructor(session: Session, cell: Cell): boolean {
  return (
    !!cell.fields &&
    (session.program.structures.get(cell.type)?.methods.has('new') === true ||
      [...cell.fields.values()].some((child) =>
        needsConstructor(session, child)
      ))
  );
}
export function* initialize(
  session: Session,
  cell: Cell | undefined,
  call: Frame['call'],
  args: Tokens[] = []
): Steps {
  if (!cell?.fields) {
    return;
  }
  const hasNew = session.program.structures.get(cell.type)?.methods.has('new');
  if (!hasNew && args.length) {
    raiseError(errors.ERROR_ARGUMENT_COUNT_MISMATCH, 'New');
  }
  if (cell.array) {
    // Keep sparse arrays sparse unless element initialization has observable effects.
    if (!needsConstructor(session, cell)) {
      return;
    }
    const a = cell.array;
    const idx: number[] = [];
    function* visit(d: number): Steps {
      for (
        let i = a.GetLowerBound(d);
        i <= a.GetUpperBound(d) && !session.control.stopped;
        i++
      ) {
        idx[d] = i;
        if (d + 1 < a.Rank) {
          yield* visit(d + 1);
        } else if (a.GetValue(...idx) == null) {
          yield* initialize(session, elementAt(cell!, idx), call, args);
        }
      }
    }
    yield* visit(0);
    return;
  }
  for (const field of cell.fields.values()) {
    yield* initialize(session, field, call);
  }
  if (hasNew && !session.control.stopped) {
    const caller = session.context.line;
    yield* call('new', args, cell);
    session.context.line = caller;
  }
}

// Statement calls may suspend at INPUT. Resolve the receiver only after confirming the method.
export function* methodStatement(
  session: Session,
  scope: Scope,
  env: Frame,
  t: Tokens
): Generator<void | Promise<void>, boolean> {
  const { parts, end } = path(t);
  const method = parts.pop()!;

  const receiver = parts.length
    ? session.vars.find(scope, parts[0]!.name)
    : scope.get('me');
  let template = receiver;
  for (const part of parts.slice(1)) {
    template = template?.fields?.get(part.name);
  }
  if (
    !template?.fields ||
    !session.program.structures.get(template.type)?.methods.has(method.name)
  ) {
    return false;
  }
  if (method.name === 'new') {
    syntax('New');
  }
  let self = receiver!;
  for (const [i, p] of parts.entries()) {
    self = indexed(
      i === 0 ? self : self.fields!.get(p.name)!,
      p.args,
      env.evalExpr
    );
  }
  if (self.array) {
    raiseError(errors.ERROR_SUBSCRIPT_OUT_OF_RANGE);
  }
  if (method.args && end !== t.length) {
    syntax();
  }
  const args = method.args ?? (end === t.length ? [] : split(t.slice(end)));
  yield* env.call(method.name, args, self);
  return true;
}
