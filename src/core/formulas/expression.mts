import { ERROR_DIVISION_BY_ZERO } from '../error/constants.mts';
import raiseError from '../error/raiseError.mts';
import {
  numeric,
  syntax,
  path,
  type Lookup,
  type Scalar,
  type Tokens,
} from './tokens.mts';
export * from './tokens.mts';
const order: Record<string, number> = {
  xor: 1,
  or: 2,
  orelse: 2,
  and: 3,
  andalso: 3,
  '=': 5,
  '<>': 5,
  '<': 5,
  '>': 5,
  '<=': 5,
  '>=': 5,
  '&': 6,
  '+': 7,
  '-': 7,
  mod: 8,
  '\\': 9,
  '*': 10,
  '/': 10,
  '^': 12,
};
export function binary(op: string, a: Scalar, b: Scalar, text = false): Scalar {
  if (
    text &&
    typeof a === 'string' &&
    typeof b === 'string' &&
    order[op] === 5
  ) {
    a = a.toLowerCase();
    b = b.toLowerCase();
  }
  switch (op) {
    case '=':
      return a === b;
    case '<>':
      return a !== b;
    case '>':
      return a > b;
    case '<':
      return a < b;
    case '>=':
      return a >= b;
    case '<=':
      return a <= b;
    case '&':
      return String(a) + String(b);
    case '+':
      if (typeof a === 'string' && typeof b === 'string') {
        return a + b;
      }
      break;
    case 'andalso':
      return Boolean(a) && Boolean(b);
    case 'orelse':
      return Boolean(a) || Boolean(b);
  }
  const x = numeric(a),
    y = numeric(b);
  if (y === 0 && ['/', '\\', 'mod'].includes(op)) {
    raiseError(ERROR_DIVISION_BY_ZERO);
  }
  switch (op) {
    case '+':
      return numeric(x + y);
    case '-':
      return numeric(x - y);
    case '*':
      return numeric(x * y);
    case '/':
      return numeric(x / y);
    case '\\':
      return Math.trunc(x / y);
    case 'mod':
      return x % y;
    case '^':
      return numeric(x ** y);
    case 'and':
    case 'or':
    case 'xor': {
      const result = op === 'and' ? x & y : op === 'or' ? x | y : x ^ y;
      return typeof a === 'boolean' && typeof b === 'boolean'
        ? Boolean(result)
        : result;
    }
    default:
      return syntax(op);
  }
}

export function evaluate(tokens: Tokens, lookup: Lookup, text = false): Scalar {
  let cursor = 0;
  // Parse both sides of short-circuit expressions, suppressing all effects on the skipped side.
  function parse(min: number, skip: boolean): Scalar {
    const word = tokens[cursor++] ?? syntax();
    let value: Scalar;
    if (word === '(') {
      value = parse(1, skip);
      if (tokens[cursor++] !== ')') {
        syntax();
      }
    } else if (['+', '-', 'not'].includes(word)) {
      const operand = parse(word === 'not' ? 4 : 11, skip);
      value = skip
        ? 0
        : word === 'not'
          ? typeof operand === 'boolean'
            ? !operand
            : ~numeric(operand)
          : numeric(operand) * (word === '-' ? -1 : 1);
    } else if (word.startsWith('"')) {
      value = word.slice(1, -1).replace(/""/g, '"');
    } else if (word === 'true' || word === 'false') {
      value = word === 'true';
    } else if (word.startsWith('&h')) {
      value = parseInt(word.slice(2), 16);
    } else if (/^[\d.]/.test(word)) {
      value = skip ? 0 : numeric(word);
    } else if (/^[a-z_]/.test(word)) {
      const { parts, end } = path(tokens, cursor - 1);
      cursor = end;
      const [first, ...tail] = parts;
      value = skip ? 0 : lookup(first!.name, first!.args, tail);
    } else {
      return syntax(word);
    }
    while (cursor < tokens.length) {
      const op = tokens[cursor]!;
      const prec = order[op];
      if (typeof prec !== 'number' || prec < min) {
        break;
      }
      cursor++;
      const ignore =
        skip ||
        (op === 'andalso' && !Boolean(value)) ||
        (op === 'orelse' && Boolean(value));
      const rhs = parse(prec + (op === '^' ? 0 : 1), ignore);
      if (!skip) {
        value = binary(op, value, rhs, text);
      }
    }
    return value;
  }
  const value = parse(1, false);
  if (cursor !== tokens.length) {
    syntax(tokens[cursor]);
  }
  return value;
}
