import assert from 'node:assert/strict';
import { test } from 'node:test';
import BasicError from '../error/BasicError.mts';
import { evaluate, lex, split } from './expression.mts';
const calculate = (s: string) =>
  evaluate(lex(s), () => assert.fail('unexpected lookup'));
for (const [source, result] of [
  ['(2+3)*4/2 mod 6', 4],
  ['-2^2', -4],
  ['2^3^2', 512],
  ['not 1=2 and 3>=2', true],
  ['5 xor 2 or 8', 15],
  ['not 0', -1],
  ['false andalso missing(1)', false],
  ['true orelse 1/0', true],
  ['"a""b" & "!"', 'a"b!'],
  ['&hFF + 1', 256],
] as const) {
  void test(source, () => assert.equal(calculate(source), result));
}
void test('separators and comments', () =>
  assert.deepEqual(split(lex(`Print "a:b": f(1,2) ' skipped`), ':'), [
    ['print', '"a:b"'],
    ['f', '(', '1', ',', '2', ')'],
  ]));
void test('numeric errors', () => {
  for (const s of ['1/0', '1e999', '2 ^ 1024', '(1+2']) {
    assert.throws(() => calculate(s), BasicError);
  }
});
