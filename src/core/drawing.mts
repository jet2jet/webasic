import { closing, split, syntax, type Tokens } from './formulas/expression.mts';
interface Point {
  relative: boolean;
  x: Tokens;
  y: Tokens;
}
export interface Drawing {
  op: string;
  from?: Point;
  to: Point;
  args: Tokens[];
}

// Validate the shape at compile time, leaving coordinate expressions for each iteration.
export function parseDrawing(op: string, tokens: Tokens): Drawing {
  const words = tokens.slice();
  function point(): Point {
    const relative = words[0] === 'step';
    if (relative) {
      words.shift();
    }
    if (words[0] !== '(') {
      syntax('(');
    }
    const end = closing(words, 0);
    const coords = split(words.splice(0, end + 1).slice(1, -1));
    if (coords.length !== 2 || coords.some((t) => t.length === 0)) {
      syntax('(x, y)');
    }
    return { relative, x: coords[0]!, y: coords[1]! };
  }
  const from = op === 'line' && words[0] !== '-' ? point() : undefined;
  if (op === 'line' && words.shift() !== '-') {
    syntax('-');
  }
  const to = point();
  if (words.length > 0 && words.shift() !== ',') {
    syntax(',');
  }
  const args = split(words);
  if (op === 'circle' && args[0]!.length === 0) {
    syntax('radius');
  }
  if (
    args.length >
    (op === 'circle' ? 5 : op === 'line' || op === 'paint' ? 2 : 1)
  ) {
    syntax();
  }
  return { op, from, to, args };
}
