import type { PrintBuffer } from './core/execute.mts';
import type { Scope } from './core/Scope.mts';

export const columns = 60;
const height = 24;

// The last row holds the status message and never participates in scrolling.
export class ConsoleBuffer {
  private readonly rows = Array<string>(height + 1).fill('');
  get text(): string {
    return this.rows.join('\n');
  }
  write({ op, row, col, text }: PrintBuffer): { row: number; col: number } {
    if (op === 3) {
      this.rows[height] = text;
      return { row, col };
    }
    if (op === 2) {
      this.rows.fill('');
      return { row: 0, col: 0 };
    }
    const scroll = () => {
      if (row >= height) {
        const n = Math.min(height, row - height + 1);
        this.rows.copyWithin(0, n, height);
        this.rows.fill('', height - n, height);
        row = height - 1;
      }
    };
    for (const ch of text) {
      if (ch === '\n' || col >= columns) {
        row++;
        col = 0;
      }
      scroll();
      if (ch === '\n' || row < 0 || col < 0) {
        continue;
      }
      const line = Array.from(this.rows[row]!);
      while (line.length < col) {
        line.push(' ');
      }
      line[col++] = ch;
      this.rows[row] = line.join('');
    }
    return { row, col };
  }

  // Use the interpreter's output path for both the prompt and the committed
  // line. Editing is only a preview and never changes POS or CSRLIN.
  beginInput(
    scope: Scope,
    message: string,
    showMark: boolean,
    complete: (line: string) => void
  ): {
    preview(length: number): [string, string];
    submit(value: string): void;
  } {
    scope.Print(message + (showMark ? '? ' : ''));
    const row = scope.Csrlin() - 1,
      col = scope.Pos() - 1;
    return {
      preview: (length) => this.around(row, col, length),
      submit(value) {
        scope.Print(value + '\n');
        complete(value);
      },
    };
  }

  // Only render the portions outside the editor. The underlying cells remain
  // unchanged until Enter, so shortening an edit reveals the original suffix.
  around(row: number, col: number, length: number): [string, string] {
    const start = row + Math.floor(col / columns);
    const offset = col % columns;
    const last = start + Math.floor(Math.max(0, offset + length - 1) / columns);
    const top = Math.max(0, last - height + 1);
    const before = this.rows.slice(top, Math.min(start, height));
    const prefix = Array.from(
      start < height ? (this.rows[start] ?? '') : ''
    ).slice(0, offset);
    while (prefix.length < offset) {
      prefix.push(' ');
    }
    before.push(prefix.join(''));
    const end = offset + length - (last - start) * columns;
    const suffix =
      last < height
        ? Array.from(this.rows[last] ?? '')
            .slice(end)
            .join('')
        : '';
    const after = [suffix, ...this.rows.slice(last + 1, height)];
    while (after.length < height + top - last) {
      after.push('');
    }
    after.push(this.rows[height]!);
    return [before.join('\n'), after.join('\n')];
  }
}
