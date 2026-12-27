import type { Tokens } from '../formulas/expression.mts';
import type { Scope } from '../Scope.mts';
import type { Eval } from '../variables.mts';
export function print(io: Scope, w: Tokens, evalExpr: Eval): void {
  let depth = 0,
    from = 0;
  for (let i = 0; i <= w.length; i++) {
    const token = w[i];
    if (token === '(') {
      depth++;
    }
    if (token === ')') {
      depth--;
    }
    if (depth === 0 && (token == null || token === ';' || token === ',')) {
      if (i > from) {
        io.Print(evalExpr(w.slice(from, i)));
      }
      if (token === ',') {
        io.Print(' '.repeat(14 - ((io.Pos() - 1) % 14)));
      }
      from = i + 1;
    }
  }
  if (![';', ','].includes(w[w.length - 1] ?? '')) {
    io.Print('\n');
  }
}
