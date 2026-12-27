import * as errors from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import type { Session } from './execute.mts';
import { closing, split, syntax } from './formulas/expression.mts';
import { display } from './formulas/values.mts';
import type { Frame } from './frame.mts';
import type { Line } from './program.mts';
import { declare } from './statements/declaration.mts';
import { ParseOptionStatement } from './statements/option.mts';
import { print } from './statements/print.mts';
import { methodStatement } from './structureCalls.mts';
import { assign, type Scope } from './variables.mts';

export function* statement(
  session: Session,
  scope: Scope,
  frame: string,
  line: Line,
  env: Frame
): Generator<void | Promise<void>, void> {
  const { evalExpr, num, target, call } = env;
  const { procedures } = session.program;
  const [op, ...w] = line.words;
  const key = w[0] ?? '';
  switch (op) {
    case 'option':
      ParseOptionStatement(w.join(' '), null, null);
      break;
    case 'dim':
    case 'static':
    case 'redim':
    case 'const': {
      yield* declare(session, scope, frame, env, op, w);
      break;
    }
    case 'defbool':
    case 'defbyte':
    case 'defint':
    case 'deflng':
    case 'defsng':
    case 'defdbl':
    case 'defstr':
    case 'defobj':
    case 'defvar':
      for (const range of split(w)) {
        const lo = range[0] ?? syntax(),
          hi = range[2] ?? lo;
        for (let i = lo.charCodeAt(0); i <= hi.charCodeAt(0); i++) {
          session.vars.defaults.set(String.fromCharCode(i), op.slice(3));
        }
      }
      break;
    case 'print':
    case '?': {
      print(session.io, w, evalExpr);
      break;
    }
    case 'key':
    case 'on':
      session.keys.configure(op === 'on', w, evalExpr, (text) =>
        session.handlers.output?.({ op: 3, row: 0, col: 0, text })
      );
      break;
    case 'line':
    case 'circle':
    case 'paint':
    case 'pset':
    case 'preset':
      session.io.draw(line.drawing!, evalExpr);
      break;
    case 'color': {
      const [fg, bg] = split(w);
      session.io.Color(num(fg ?? syntax()), bg == null ? undefined : num(bg));
      break;
    }
    case 'cls':
      session.io.Cls();
      break;
    case 'locate': {
      const [row, col] = split(w);
      session.io.Locate(
        row != null && row.length > 0 ? num(row) : undefined,
        col != null && col.length > 0 ? num(col) : undefined
      );
      break;
    }
    case 'input': {
      const prompt = key.startsWith('"')
        ? display(evalExpr(w.splice(0, 1)))
        : '';
      const showMark = w[0] !== ',';
      if ([';', ','].includes(w[0]!)) {
        w.shift();
      }
      let answer: string | undefined;
      if (session.handlers.input != null) {
        let resume: (text: string) => void;
        const pending = new Promise<void>((done) => {
          resume = (text) => {
            if (answer == null) {
              answer = text;
              done();
            }
          };
        });
        answer = session.io.Input(prompt, resume!, showMark) ?? answer;
        if (answer == null) {
          session.control.cancelInput = () => {
            session.handlers.cancelInput?.();
            resume('');
          };
          yield pending;
          session.control.cancelInput = undefined;
          if (session.control.stopped) {
            break;
          }
        }
      }
      const data = (answer ?? '').split(',');
      split(w).forEach((t, i) => {
        const cell = target(t);
        const value = data[i] ?? '';
        assign(
          cell,
          cell.type === 'variant' && Number.isFinite(Number(value))
            ? Number(value)
            : value
        );
      });
      break;
    }
    case 'randomize':
      session.io.Randomize(w.length === 0 ? undefined : num(w));
      break;
    case 'doevents':
      session.io.DoEvents();
      yield;
      break;
    case 'mid':
    case 'mid$': {
      const close = closing(w, 0),
        [variable, pos, len] = split(w.slice(1, close));
      const cell = target(variable!),
        s = display(cell.value),
        offset = num(pos!) - 1;
      const insert = display(evalExpr(w.slice(close + 2)))
        .slice(0, len == null ? undefined : num(len))
        .slice(0, s.length - offset);
      if (offset < 0 || offset >= s.length) {
        raiseError(errors.ERROR_ILLEGAL_CALL);
      }
      assign(
        cell,
        s.slice(0, offset) + insert + s.slice(offset + insert.length)
      );
      break;
    }
    default: {
      const t = op === 'let' || op === 'call' ? w : line.words;
      const eq = t.indexOf('=');
      if (eq > 0) {
        env.store(target(t.slice(0, eq)), t.slice(eq + 1));
      } else if (yield* methodStatement(session, scope, env, t)) {
        break;
      } else if (procedures.has(t[0]!)) {
        const args = t[1] === '(' ? t.slice(2, -1) : t.slice(1);
        yield* call(t[0]!, args.length === 0 ? [] : split(args));
      } else if (t[1] === '(' || t[0]?.includes('.')) {
        evalExpr(t);
      } else {
        raiseError(errors.ERROR_SUBPROGRAM_NOT_DEFINED, t[0]);
      }
    }
  }
}
