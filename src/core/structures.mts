import { ERROR_DUPLICATE_DEFINITION } from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import { syntax, type Tokens } from './formulas/tokens.mts';
import type { Line } from './program.mts';

export interface Structure {
  fields: Tokens[];
  methods: Map<string, number>;
}

// A method occupies a whole block. Its locals and statements are never field declarations.
export function structure(
  lines: Line[],
  start: number,
  end: number
): Structure {
  const fields: Tokens[] = [];
  const methods = new Map<string, number>();
  const names = new Set<string>();
  for (let i = start + 1; i < end; i++) {
    const { words, end: last } = lines[i]!;
    const method = words[0] === 'sub' || words[0] === 'function';
    const name = words[method || words[0] === 'dim' ? 1 : 0] ?? syntax();
    if (names.has(name)) {
      raiseError(ERROR_DUPLICATE_DEFINITION, name);
    }
    names.add(name);
    if (method) {
      if (name === 'new' && words[0] !== 'sub') {
        syntax('Sub New');
      }
      methods.set(name, i);
      i = last;
    } else {
      fields.push(words[0] === 'dim' ? words.slice(1) : words);
    }
  }
  return { fields, methods };
}
