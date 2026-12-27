import {
  Conversions,
  Date$,
  Mathematics,
  QBColor,
  Spc,
  Strings,
  Tab,
  Time$,
  Timer,
} from '../../WeBASIC.mts';
import type { Scalar } from './expression.mts';

// Do not include stateful commands such as Randomize in the expression table.
const { Sin, Cos, Tan, Atn, Abs, Sgn, Int, Fix, Exp, Log, Sqr } = Mathematics;
const functions = new Map<string, (...args: Scalar[]) => Scalar>();
for (const [name, fn] of Object.entries({
  ...Strings,
  ...Conversions,
  Sin,
  Cos,
  Tan,
  Atn,
  Abs,
  Sgn,
  Int,
  Fix,
  Exp,
  Log,
  Sqr,
  Spc,
  QBColor,
  Date: Date$,
  Time: Time$,
  Timer,
})) {
  functions.set(name.toLowerCase(), fn as (...args: Scalar[]) => Scalar);
}
export function builtin(
  name: string,
  args: Scalar[],
  column: number
): Scalar | undefined {
  const key = name.replace(/\$$/, '').replace(/^system\.math\./, '');
  if (key === 'tab') {
    return Tab(args[0]!, column);
  }
  return functions.get(key)?.(...args);
}

const reserved = new Set([
  'true',
  'false',
  'len',
  'ctype',
  'csrlin',
  'pos',
  'rnd',
  'inkey',
  'tab',
  'lbound',
  'ubound',
]);
export function isBuiltin(name: string): boolean {
  const key = name.replace(/\$$/, '');
  return (
    reserved.has(key) ||
    functions.has(key) ||
    name === 'system' ||
    name.startsWith('system.')
  );
}
