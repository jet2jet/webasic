import { validateBlock, unmatched, pairs } from './blocks.mts';
import type { FileContext } from './context/fileContext.mts';
import * as errors from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import { isBuiltin } from './formulas/builtins.mts';
import { split, syntax, type Tokens } from './formulas/expression.mts';
import { parseDrawing, type Drawing } from './graphics.mts';
import { sourceLines } from './sourceLines.mts';
import { structure, type Structure } from './structures.mts';

export interface Line {
  drawing?: Drawing;
  line: number;
  words: Tokens;
  start: number;
  end: number;
  next: number;
}
export interface Program {
  lines: Line[];
  labels: Map<string, number>;
  procedures: Map<string, number>;
  structures: Map<string, Structure>;
}
export function compile(source: string, context: FileContext): Program {
  const lines: Line[] = [];
  const labels = new Map<string, number>(),
    procedures = new Map<string, number>(),
    structures = new Map<string, Structure>();
  const stack: number[] = [];
  const declared = new Set<string>();
  function label(key: string) {
    if (labels.has(key)) {
      raiseError(errors.ERROR_DUPLICATE_LABEL, key);
    }
    labels.set(key, lines.length);
  }
  // Record block boundaries once. Execution can then skip a whole nested block in one step.
  function emit(words: Tokens) {
    if (words.length === 0) {
      return;
    }
    const owner = lines[stack[stack.length - 1]!]?.words[0];
    const inStructure = owner === 'type' || owner === 'structure';
    if (inStructure && words[0] === 'public') {
      words.shift();
    }
    if (words[0] === 'end' && words.length > 1) {
      words.splice(0, 2, 'end' + words[1]!);
    }
    if (words[0] === 'else' && words[1] === 'if') {
      words.splice(0, 2, 'elseif');
    }
    const op = words[0]!,
      index = lines.length;

    validateBlock(words);
    if (op === 'const' || op === 'dim' || op === 'static') {
      const owner = stack
        .filter((i) =>
          ['def', 'sub', 'function', 'type', 'structure'].includes(
            lines[i]!.words[0]!
          )
        )
        .pop();
      for (const part of split(words.slice(1))) {
        const name = part[0] ?? syntax();
        if (!/^[a-z_]\w*[$%!&#]?$/.test(name)) {
          syntax(name);
        }
        if (isBuiltin(name)) {
          raiseError(errors.ERROR_SET_NOT_SUPPORTED, name);
        }
        const id = String(owner) + ':' + name;
        if (declared.has(id)) {
          raiseError(errors.ERROR_DUPLICATE_DEFINITION, name);
        }
        declared.add(id);
      }
    }
    const item: Line = {
      words,
      line: context.line,
      start: index,
      end: index,
      next: index + 1,
    };
    if (['line', 'circle', 'pset', 'preset', 'paint'].includes(op)) {
      item.drawing = parseDrawing(op, words.slice(1));
    }
    lines.push(item);
    if (!inStructure && ['sub', 'function', 'def'].includes(op)) {
      const key = words[1] ?? syntax();
      if (isBuiltin(key)) {
        syntax(key);
      }
      if (procedures.has(key)) {
        raiseError(errors.ERROR_DUPLICATE_DEFINITION, key);
      }
      procedures.set(key, index);
      if (op === 'def' && words.includes('=')) {
        return;
      }
    }
    if (
      [
        'do',
        'for',
        'while',
        'if',
        'select',
        'sub',
        'function',
        'def',
        'type',
        'structure',
      ].includes(op)
    ) {
      stack.push(index);
      return;
    }
    const close = pairs.get(op);
    const branch =
      op === 'case'
        ? 'select'
        : ['else', 'elseif'].includes(op)
          ? 'if'
          : undefined;
    if (close == null && branch == null) {
      return;
    }
    const head = stack[stack.length - 1],
      first = lines[head!];
    if (first == null || first.words[0] !== (close ?? branch)) {
      raiseError(unmatched[op] ?? errors.ERROR_SYNTAX_ERROR);
    }
    if (op === 'next' && words[1] != null && words[1] !== first.words[1]) {
      raiseError(errors.ERROR_NEXT_WITHOUT_FOR);
    }
    if (
      branch != null &&
      (lines[first.end]?.words[0] === 'else' ||
        (branch === 'select' && lines[first.end]?.words[1] === 'else'))
    ) {
      syntax();
    }
    item.start = head!;
    if (branch != null) {
      const prev = lines[first.end]!;
      prev.next = index;
      first.end = index;
      return;
    }
    stack.pop();
    if (close === 'if' || close === 'select') {
      lines[first.end]!.next = index;
      for (let i = first.next; i < index; i = lines[i]!.next) {
        lines[i]!.end = index;
      }
    }
    first.end = index;
    if (close === 'type' || close === 'structure') {
      if (structures.has(first.words[1]!)) {
        raiseError(errors.ERROR_DUPLICATE_DEFINITION);
      }
      structures.set(
        first.words[1] ?? syntax(),
        structure(lines, head!, index)
      );
    }
  }
  sourceLines(source, context, label, emit);
  if (stack.length > 0) {
    const l = lines[stack.pop()!]!;
    context.line = l.line;
    raiseError(unmatched[l.words[0]!] ?? errors.ERROR_SYNTAX_ERROR);
  }
  return { lines, labels, procedures, structures };
}
