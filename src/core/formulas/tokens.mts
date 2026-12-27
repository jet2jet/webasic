import {
  ERROR_SYNTAX_ERROR,
  ERROR_TYPE_MISMATCH,
  ERROR_OVERFLOW,
} from '../error/constants.mts';
import raiseError from '../error/raiseError.mts';

export type Scalar = string | number | boolean;
export type Tokens = string[];
export type Lookup = (name: string, args?: Tokens[], tail?: Part[]) => Scalar;
export function syntax(detail?: string): never {
  return raiseError(ERROR_SYNTAX_ERROR, detail);
}
export function numeric(value: Scalar): number {
  if (typeof value === 'boolean') {
    return value ? -1 : 0;
  }
  const n = Number(value);
  if (Number.isNaN(n)) {
    raiseError(ERROR_TYPE_MISMATCH);
  }
  if (!Number.isFinite(n)) {
    raiseError(ERROR_OVERFLOW);
  }
  return n;
}

// Tokenize before splitting statements so punctuation inside a literal stays intact.
export function lex(line: string): Tokens {
  const tokens: Tokens = [];
  const pattern =
    /\s+|'[^\n]*|"(?:[^"]|"")*"|&h[\da-f]+|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z_][\w.]*(?:[$%&!#])?|<>|<=|>=|./giy;
  for (const [word] of line.matchAll(pattern)) {
    if (word.startsWith("'") || word.toLowerCase() === 'rem') {
      break;
    }
    if (word === '"') {
      syntax('Unterminated string');
    }
    if (word.trim() !== '') {
      tokens.push(word.startsWith('"') ? word : word.toLowerCase());
    }
  }
  return tokens;
}
export function split(tokens: Tokens, separator = ','): Tokens[] {
  const result: Tokens[] = [];
  let depth = 0,
    start = 0;
  tokens.forEach((v, i) => {
    if (v === '(') {
      depth++;
    }
    if (v === ')') {
      depth--;
    }
    if (depth < 0) {
      syntax();
    }
    if (depth === 0 && v === separator) {
      result.push(tokens.slice(start, i));
      start = i + 1;
    }
  });
  if (depth !== 0) {
    syntax();
  }
  result.push(tokens.slice(start));
  return result;
}
export function closing(tokens: Tokens, start: number): number {
  let depth = 0;
  for (let i = start; i < tokens.length; i++) {
    if (tokens[i] === '(') {
      depth++;
    }
    if (tokens[i] === ')' && --depth === 0) {
      return i;
    }
  }
  return syntax(')');
}

export interface Part {
  name: string;
  args?: Tokens[];
}
export function path(
  tokens: Tokens,
  start = 0
): { parts: Part[]; end: number } {
  const parts: Part[] = [];
  let pos = start;
  do {
    const word = tokens[pos++] ?? syntax();
    for (const name of word.split('.')) {
      if (!/^[a-z_][a-z0-9_]*[$%&!#]?$/.test(name)) {
        syntax(word);
      }
      parts.push({ name });
    }
    if (tokens[pos] === '(') {
      const end = closing(tokens, pos);
      parts[parts.length - 1]!.args =
        end === pos + 1 ? [] : split(tokens.slice(pos + 1, end));
      pos = end + 1;
    }
    if (tokens[pos] !== '.') {
      break;
    }
    pos++;
  } while (true);
  return { parts, end: pos };
}
