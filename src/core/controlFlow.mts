import { branchIndex } from './branch.mts';
import * as errors from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import type { Execution, Session } from './execute.mts';
import { numeric, syntax, type Tokens } from './formulas/expression.mts';
import { createFrame } from './frame.mts';
import { statement } from './statements.mts';
import { assign, type Scope, type Cell } from './variables.mts';

export function* execute(
  session: Session,
  scope: Scope,
  start: number,
  end: number,
  frame: string,
  inline?: Tokens
): Execution {
  const { lines, labels } = session.program;
  const returns: number[] = [];
  const loops = new Map<
    number,
    { counter: Cell; limit: number; step: number }
  >();
  const env = createFrame(session, scope, frame, execute);
  const { evalExpr, num, target } = env;
  const condition = (words: Tokens) =>
    words.length === 0 ||
    Boolean(evalExpr(words.slice(1))) !== (words[0] === 'until');
  if (inline != null) {
    return evalExpr(inline);
  }
  let steps = 0;
  for (let pc = start; pc < end && !session.control.stopped;) {
    if (++steps % 256 === 0) {
      if (session.handlers.automaticEvents?.()) {
        session.io.DoEvents();
      }
      yield;
      if (session.control.stopped) {
        break;
      }
    }
    const interrupt = session.keys.pending.shift();
    if (interrupt != null) {
      returns.push(pc);
      pc =
        labels.get(interrupt) ??
        raiseError(errors.ERROR_LABEL_NOT_DEFINED, interrupt);
    }
    const index = pc++,
      line = lines[index]!,
      [op, ...w] = line.words;
    session.context.line = line.line;
    const key = w[0] ?? '';
    switch (op) {
      case 'if':
      case 'select':
        pc = branchIndex(session, index, evalExpr);
        break;
      case 'else':
      case 'elseif':
      case 'case':
        pc = line.end + 1;
        break;
      case 'endif':
      case 'endselect':
        break;
      case 'for': {
        const to = w.indexOf('to'),
          step = w.indexOf('step');
        if (to < 0 || w[1] !== '=') {
          syntax();
        }
        const counter = target([key]);
        assign(counter, evalExpr(w.slice(2, to)));
        const limit = num(w.slice(to + 1, step < 0 ? undefined : step)),
          delta = step < 0 ? 1 : num(w.slice(step + 1));
        if ((numeric(counter.value) - limit) * Math.sign(delta) > 0) {
          pc = line.end + 1;
        } else {
          loops.set(index, { counter, limit, step: delta });
        }
        break;
      }
      case 'next': {
        const { counter, limit, step } =
          loops.get(line.start) ?? raiseError(errors.ERROR_NEXT_WITHOUT_FOR);
        assign(counter, numeric(counter.value) + step);
        if ((numeric(counter.value) - limit) * Math.sign(step) <= 0) {
          pc = line.start + 1;
        } else {
          loops.delete(line.start);
        }
        break;
      }
      case 'do':
        if (!condition(w)) {
          pc = line.end + 1;
        }
        break;
      case 'loop':
        if (condition(w)) {
          pc = line.start;
        }
        break;
      case 'while':
        if (!Boolean(evalExpr(w))) {
          pc = line.end + 1;
        }
        break;
      case 'wend':
      case 'endwhile':
        pc = line.start;
        break;
      case 'exit': {
        if (['function', 'def', 'sub'].includes(key)) {
          return scope.get(frame)?.value ?? 0;
        }
        let i = index - 1;
        while (
          i >= start &&
          (lines[i]!.words[0] !== key || lines[i]!.end < index)
        ) {
          i--;
        }
        if (i < start) {
          syntax();
        }
        pc = lines[i]!.end + 1;
        break;
      }
      case 'goto':
      case 'gosub':
        if (op === 'gosub') {
          returns.push(pc);
        }
        pc = labels.get(key) ?? raiseError(errors.ERROR_LABEL_NOT_DEFINED, key);
        break;
      case 'return':
        if (w.length > 0) {
          return evalExpr(w);
        }
        if (returns.length === 0 && frame !== '') {
          return scope.get(frame)?.value ?? 0;
        }
        pc = returns.pop() ?? raiseError(errors.ERROR_RETURN_WITHOUT_GOSUB);
        break;
      case 'end':
      case 'stop':
        session.stop();
        break;
      case 'function':
      case 'sub':
      case 'def':
      case 'type':
      case 'structure':
        pc = line.end + 1;
        break;
      default:
        yield* statement(session, scope, frame, line, env);
    }
  }
  return scope.get(frame)?.value ?? 0;
}
