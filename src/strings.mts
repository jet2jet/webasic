import {
  ERROR_ILLEGAL_CALL,
  ERROR_TYPE_MISMATCH,
} from './core/error/constants.mts';
import raiseError from './core/error/raiseError.mts';
import { numeric, type Scalar } from './core/formulas/expression.mts';
import { display, sizeOf } from './core/formulas/values.mts';
import BaseType from './runtime/types/BaseType.mts';

// System values and JavaScript primitives share the same BASIC operations.
export type Input = Scalar | { valueOf(): Scalar };
export function raw(value: Input): Scalar {
  if (value == null) {
    raiseError(ERROR_ILLEGAL_CALL);
  }
  return value.valueOf();
}
export function number(value: Input): number {
  return numeric(raw(value));
}
export function text(value: Input): string {
  return display(raw(value));
}
function count(value: Input): number {
  const n = Math.trunc(number(value));
  if (n < 0) {
    raiseError(ERROR_ILLEGAL_CALL);
  }
  return n;
}
export function Str(value: Input): string {
  const n = raw(value);
  if (typeof n !== 'number') {
    raiseError(ERROR_TYPE_MISMATCH);
  }
  return (n < 0 ? '' : ' ') + text(n);
}
export function Left(value: Input, length: Input): string {
  return text(value).slice(0, count(length));
}
export function Right(value: Input, length: Input): string {
  const s = text(value);
  return s.slice(Math.max(0, s.length - count(length)));
}
export function Mid(value: Input, start: Input, length?: Input): string {
  const index = count(start) - 1;
  if (index < 0) {
    raiseError(ERROR_ILLEGAL_CALL);
  }
  return text(value).slice(
    index,
    length == null ? undefined : index + count(length)
  );
}
export function Asc(value: Input): number {
  return numeric(text(value).charCodeAt(0));
}
export function Chr(value: Input): string {
  return globalThis.String.fromCharCode(number(value));
}
export function Trim(value: Input): string {
  return text(value).trim();
}
export function LTrim(value: Input): string {
  return text(value).replace(/^\s+/, '');
}
export function RTrim(value: Input): string {
  return text(value).replace(/\s+$/, '');
}
export function LCase(value: Input): string {
  return text(value).toLowerCase();
}
export function UCase(value: Input): string {
  return text(value).toUpperCase();
}
export function StrReverse(value: Input): string {
  return Array.from(text(value)).reverse().join('');
}
export function Space(length: Input): string {
  return ' '.repeat(count(length));
}
export function Tab(position: Input, column = 0): string {
  return ' '.repeat(Math.max(0, count(position) - 1 - column));
}
export function String(length: Input, value: Input): string {
  const ch = raw(value);
  return (typeof ch === 'number' ? Chr(ch) : text(ch).charAt(0)).repeat(
    count(length)
  );
}
export function Len(value: Input, type?: string): number {
  const kind =
    type ??
    (value instanceof BaseType
      ? value.GetType().get_Name().toLowerCase()
      : undefined);
  return sizeOf(raw(value), kind);
}
export const Spc = Space;
export const Strings = {
  Left,
  Right,
  Mid,
  Asc,
  Chr,
  Trim,
  LTrim,
  RTrim,
  LCase,
  UCase,
  Space,
  String,
  Str,
  StrReverse,
  Len,
};
export {
  Str as Str$,
  Left as Left$,
  Right as Right$,
  Mid as Mid$,
  Chr as Chr$,
  Trim as Trim$,
  LTrim as LTrim$,
  RTrim as RTrim$,
  LCase as LCase$,
  UCase as UCase$,
  Space as Space$,
  String as String$,
};
