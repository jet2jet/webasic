import { ERROR_SYNTAX_ERROR, WEBASIC_ERROR_MSGS } from './constants.mts';

export default class BasicError extends Error {
  public readonly _basicError: boolean;
  public readonly code: number;
  public readonly line: number | null;

  constructor(num: number, line: number | null, param?: string) {
    let msg = WEBASIC_ERROR_MSGS[num] ?? '';
    if (typeof param !== 'undefined') {
      msg += ': ' + param;
    }
    super(msg);
    this._basicError = true;
    this.code = num;
    this.line = line;
    this.name = num === ERROR_SYNTAX_ERROR ? 'Syntax Error' : 'Runtime Error';
    this.message = msg;
  }

  public toString(): string {
    return `${this.name}: ${this.message}(行: ${this.line === 0 || this.line == null ? '不明' : this.line})`;
  }
}

export function isBasicError(error: unknown): error is BasicError {
  return error instanceof BasicError;
}
export function RaiseError(
  code: number,
  line: number | null,
  param?: string
): never {
  throw new BasicError(code, line, param);
}
