import * as errors from './error/constants.mts';
import { isBuiltin } from './formulas/builtins.mts';
import { syntax, closing, split, type Tokens } from './formulas/tokens.mts';
export const unmatched: Record<string, number> = {
  for: errors.ERROR_FOR_WITHOUT_NEXT,
  next: errors.ERROR_NEXT_WITHOUT_FOR,
  while: errors.ERROR_WHILE_WITHOUT_WEND,
  wend: errors.ERROR_WEND_WITHOUT_WHILE,
  do: errors.ERROR_DO_WITHOUT_LOOP,
  loop: errors.ERROR_LOOP_WITHOUT_DO,
};
export const pairs = new Map(
  Object.entries({
    next: 'for',
    loop: 'do',
    wend: 'while',
    endwhile: 'while',
    endif: 'if',
    endselect: 'select',
    endsub: 'sub',
    endfunction: 'function',
    enddef: 'def',
    endtype: 'type',
    endstructure: 'structure',
  })
);

export function validateBlock(words: Tokens): void {
  const op = words[0]!;
  if (
    (op === 'if' || op === 'elseif') &&
    (words.length < 3 || words[words.length - 1] !== 'then')
  ) {
    syntax('Then');
  }
  if (op === 'select' && (words[1] !== 'case' || words.length < 3)) {
    syntax('Case');
  }
  if (
    (op === 'do' || op === 'loop') &&
    words.length > 1 &&
    (words.length < 3 || !['while', 'until'].includes(words[1]!))
  ) {
    syntax('While / Until');
  }
  if (
    [
      'else',
      'endif',
      'endselect',
      'wend',
      'endwhile',
      'endfunction',
      'endsub',
      'endtype',
      'endstructure',
    ].includes(op) &&
    words.length !== 1
  ) {
    syntax(op);
  }
  if (op === 'case' && words.length < 2) {
    syntax(op);
  }

  if (op === 'case' && words[1] === 'else' && words.length !== 2) {
    syntax(op);
  }
  if (op === 'while' && words.length === 1) {
    syntax(op);
  }
  if (op === 'next' && words.length > 2) {
    syntax(op);
  }
  if (['function', 'sub', 'def'].includes(op) && words[2] === '(') {
    const end = closing(words, 2);
    if (end > 3) {
      for (const param of split(words.slice(3, end))) {
        const name = param[/^by(val|ref)$/.test(param[0]!) ? 1 : 0] ?? syntax();
        if (isBuiltin(name)) {
          syntax(name);
        }
      }
    }
  }
}
