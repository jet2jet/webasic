import { copyCell } from './arrays.mts';
import type { execute as run } from './controlFlow.mts';
import * as errors from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import type { Execution, Session } from './execute.mts';
import { closing, split, syntax, type Tokens } from './formulas/expression.mts';
import { path } from './formulas/tokens.mts';
import { assign } from './variables.mts';
import type { Cell, Eval, Scope } from './variables.mts';
export function procedure(
  session: Session,
  scope: Scope,
  evalExpr: Eval,
  argument: (t: Tokens) => Cell,
  execute: typeof run,
  name: string,
  args: Tokens[],
  receiver?: Cell
): Execution {
  const { lines, procedures } = session.program;
  const index =
    (receiver
      ? session.program.structures.get(receiver.type)?.methods.get(name)
      : procedures.get(name)) ??
    raiseError(errors.ERROR_SUBPROGRAM_NOT_DEFINED, name);
  const line = lines[index]!,
    header = line.words,
    // Share the receiver's cells, but keep parameter and local bindings private to this call.
    local: Scope = new Map(receiver?.fields);
  if (receiver) {
    local.set('me', receiver);
  }
  const close = header[2] === '(' ? closing(header, 2) : 1;
  const params = close > 3 ? split(header.slice(3, close)) : [];
  if (params.length !== args.length) {
    raiseError(errors.ERROR_ARGUMENT_COUNT_MISMATCH);
  }
  params.forEach((param, i) => {
    const key = param[/^by(val|ref)$/.test(param[0]!) ? 1 : 0] ?? syntax();
    const arg = args[i]!;
    const root = arg[0]?.split('.')[0] ?? '';
    const ref =
      session.vars.find(scope, root) != null &&
      !procedures.has(root) &&
      path(arg).end === arg.length
        ? argument(arg)
        : undefined;
    const cell = session.vars.create(
      key,
      param.includes('as') ? param[param.indexOf('as') + 1] : undefined
    );
    if (param[0] !== 'byval' && ref != null) {
      local.set(key, ref);
    } else if (ref?.fields != null || ref?.array != null) {
      local.set(key, copyCell(ref));
    } else {
      assign(cell, ref?.value ?? evalExpr(arg));
      local.set(key, cell);
    }
  });
  local.set(
    name,
    session.vars.create(
      name,
      header[close + 1] === 'as' ? header[close + 2] : undefined
    )
  );
  if (line.end === index) {
    return execute(
      session,
      local,
      index,
      index + 1,
      name,
      header.slice(header.indexOf('=') + 1)
    );
  }
  return execute(session, local, index + 1, line.end, name);
}
