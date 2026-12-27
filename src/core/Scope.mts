import {
  Builtins,
  number,
  text,
  bool,
  callable,
  nothing,
} from '../runtime/helper/builtinMethods.mts';
import type { Handlers } from './execute.mts';
import type { Scalar } from './formulas/expression.mts';
import { display, RandomSequence } from './formulas/values.mts';
import { Graphics } from './graphics.mts';

// State belongs to a single program, including cursor, drawing position and random sequence.
export class Scope extends Graphics {
  private readonly handlers: Handlers;
  private readonly random = new RandomSequence();
  private column = 0;
  private row = 0;
  private output = '';
  constructor(handlers: Handlers = {}) {
    super(handlers);
    this.handlers = handlers;
  }
  get transcript(): string {
    return this.output;
  }
  Print(value: Scalar): void {
    // Reserve the sign position only for numeric PRINT output, never for strings.
    const sign = typeof value === 'number' && value >= 0 ? ' ' : '';
    const postfix = typeof value === 'number' ? ' ' : '';
    this.write(sign + display(value) + postfix);
  }
  Pos(): number {
    return this.column + 1;
  }
  Csrlin(): number {
    return this.row + 1;
  }
  Locate(row?: number, column?: number): void {
    if (row != null) {
      this.row = row - 1;
    }
    if (column != null) {
      this.column = column - 1;
    }
  }
  Cls(): void {
    this.clear();
    this.write('', 2);
  }
  InKey$(): string {
    return this.handlers.inputc?.() ?? '';
  }
  Input(
    prompt: string,
    complete: (line: string) => void,
    showMark = true
  ): string | void {
    if (this.handlers.input == null) {
      return '';
    }
    return this.handlers.input(prompt, complete, this, showMark);
  }
  DoEvents(): void {
    this.handlers.doevents?.();
  }
  Rnd(value = 1): number {
    return this.random.next(value);
  }
  Randomize(seed?: number): void {
    this.random.randomize(seed);
  }
  private write(text: string, op: 1 | 2 = 1): void {
    if (op === 2) {
      this.output = '';
      this.column = this.row = 0;
    }
    this.output += text;
    const pos = this.handlers.output?.({
      op,
      col: this.column,
      row: this.row,
      text,
    });
    if (pos != null) {
      this.column = pos.col;
      this.row = pos.row;
    } else {
      for (const ch of text) {
        if (ch === '\n') {
          this.row++;
          this.column = 0;
        } else {
          this.column++;
        }
      }
    }
  }
}

new Builtins(Scope.prototype)
  .method('Print', nothing, (v) => number(v) || bool(v) || text(v))
  .method('Pos', number)
  .method('Csrlin', number)
  .optional('Locate', nothing, [], number, number)
  .method('Cls', nothing)
  .method('InKey$', text)
  .optional('Input', (v) => text(v) || nothing(v), [text, callable], bool)
  .method('DoEvents', nothing)
  .optional('Rnd', number, [], number)
  .optional('Randomize', nothing, [], number);
