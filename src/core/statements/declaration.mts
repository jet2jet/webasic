import * as errors from '../error/constants.mts';
import raiseError from '../error/raiseError.mts';
import type { Session } from '../execute.mts';
import { closing, split, syntax } from '../formulas/expression.mts';
import type { Tokens } from '../formulas/tokens.mts';
import type { Frame } from '../frame.mts';
import { argumentsFor } from '../overloads.mts';
import { initialize } from '../structureCalls.mts';
import { type Scope } from '../variables.mts';

export function* declare(
  session: Session,
  scope: Scope,
  frame: string,
  env: Frame,
  op: string,
  w: Tokens
): Generator<void | Promise<void>, void> {
  const { target, evalExpr } = env;
  const preserve = op === 'redim' && w[0] === 'preserve';
  if (preserve) {
    w.shift();
  }
  for (const part of split(w)) {
    // Skip subscripts in the owner, but leave the final bounds to the declaration parser.
    let fieldStart = 0;
    if (op === 'redim') {
      while (part[fieldStart + 1] === '(') {
        const dot = closing(part, fieldStart + 1) + 1;
        if (part[dot] !== '.') {
          break;
        }
        fieldStart = dot + 1;
      }
    }

    if (fieldStart > 0) {
      const field = target(part.slice(0, fieldStart + 1));
      const key = part[fieldStart]!;
      const member = session.vars.declare(
        new Map([[key, field]]),
        preserve ? 'preserve' : op,
        part.slice(fieldStart),
        evalExpr,
        frame
      );
      yield* initialize(session, member, env.call);
    } else if (part[1] === 'as' && part[2] === 'new') {
      if (
        op === 'redim' ||
        (part.length > 4 &&
          (part[4] !== '(' || closing(part, 4) !== part.length - 1))
      ) {
        syntax('New');
      }
      const params =
        part[4] === '(' && part[5] !== ')' ? split(part.slice(5, -1)) : [];
      if (session.program.structures.has(part[3] ?? '')) {
        const cell = session.vars.declare(
          scope,
          op,
          [part[0]!, 'as', part[3]!],
          evalExpr,
          frame
        );
        yield* initialize(session, cell, env.call, params);
        continue;
      }
      const ctor =
        session.classes.get(part[3] ?? syntax()) ??
        raiseError(errors.ERROR_OBJECT_NOT_SET);
      const args = params.map(env.argument);
      scope.set(part[0]!, {
        value: 0,
        type: 'object',
        instance: new ctor(...argumentsFor(ctor, 'constructor', args)),
      });
    } else {
      const cell = session.vars.declare(
        scope,
        preserve ? 'preserve' : op,
        part,
        evalExpr,
        frame
      );
      yield* initialize(session, cell, env.call);
    }
  }
}
