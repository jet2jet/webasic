import { ERROR_ILLEGAL_CALL } from './error/constants.mts';
import raiseError from './error/raiseError.mts';
import {
  closing,
  numeric,
  split,
  syntax,
  type Tokens,
} from './formulas/expression.mts';
import type { Eval } from './variables.mts';

export class Keys {
  pending: string[] = [];
  private readonly keys = Array.from({ length: 12 }, () => ({
    enabled: false,
    menu: '',
    label: '',
  }));
  private visible = false;
  private key(n: number) {
    return this.keys[n - 1] ?? raiseError(ERROR_ILLEGAL_CALL);
  }
  input(sequence: string): string | true | null {
    if (sequence.charCodeAt(0) !== 0) {
      return null;
    }
    const code = sequence.charCodeAt(1);
    const n =
      code >= 59 && code <= 68
        ? code - 58
        : code === 133 || code === 134
          ? code - 122
          : 0;
    if (n === 0) {
      return null;
    }
    const k = this.key(n);
    if (k.enabled && k.label !== '') {
      this.pending.push(k.label);
      return true;
    }
    return k.menu === '' ? null : k.menu;
  }
  configure(
    on: boolean,
    w: Tokens,
    evalExpr: Eval,
    output: (s: string) => void
  ): void {
    if (on && w.shift() !== 'key') {
      syntax();
    }
    if (w[0] === '(') {
      const end = closing(w, 0),
        key = this.key(numeric(evalExpr(w.slice(1, end))));
      const mode = w[end + 1];
      if (on && mode === 'gosub') {
        key.label = w[end + 2] ?? syntax();
      } else if (!on && (mode === 'on' || mode === 'off')) {
        key.enabled = mode === 'on';
      } else {
        syntax();
      }
      return;
    }
    if (on) {
      syntax();
    }
    if (w[0] === 'on' || w[0] === 'off') {
      this.visible = w[0] === 'on';
    } else if (w[0] !== 'list') {
      const [id, text] = split(w);
      this.key(numeric(evalExpr(id!))).menu = String(
        evalExpr(text ?? syntax())
      );
      if (!this.visible) {
        return;
      }
    }
    output(
      this.visible || w[0] === 'list'
        ? this.keys.map((k, i) => String(i + 1) + ':' + k.menu).join(' ')
        : ''
    );
  }
}
