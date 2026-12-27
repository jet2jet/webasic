import type { Session } from './execute.mts';
import { binary, split } from './formulas/expression.mts';
import type { Eval } from './variables.mts';
export function branchIndex(
  session: Session,
  index: number,
  evalExpr: Eval
): number {
  const { lines } = session.program;
  const line = lines[index]!;
  const [op, ...w] = line.words;
  let branch = index;
  const selector = op === 'select' ? evalExpr(w.slice(1)) : null;
  if (selector != null) {
    branch = line.next;
  }
  while (branch < line.end) {
    const b = lines[branch]!,
      test = b.words.slice(1);
    if (
      b.words[0] === 'else' ||
      (selector == null
        ? Boolean(evalExpr(test.slice(0, -1)))
        : split(test).some((part) => {
            if (part[0] === 'else') {
              return true;
            }
            if (part[0] === 'is') {
              return Boolean(
                binary(
                  part[1]!,
                  selector,
                  evalExpr(part.slice(2)),
                  session.context.stringCompareText
                )
              );
            }
            const to = part.indexOf('to');
            return to < 0
              ? Boolean(
                  binary(
                    '=',
                    selector,
                    evalExpr(part),
                    session.context.stringCompareText
                  )
                )
              : selector >= evalExpr(part.slice(0, to)) &&
                  selector <= evalExpr(part.slice(to + 1));
          }))
    ) {
      break;
    }
    branch = b.next;
  }
  return branch + 1;
}
