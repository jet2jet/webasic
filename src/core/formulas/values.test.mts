import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CInt, CLng, CByte } from '../../WeBASIC.mts';
import { runBasic } from '../execute.mts';
void test('integer conversions round to nearest with ties to even', () => {
  for (const [n, expected] of [
    [2.5, 2],
    [3.5, 4],
    [0.5, 0],
    [1.5, 2],
    [2.8, 3],
    [2.2, 2],
    [2.5000000000000004, 3],
    [2.4999999999999996, 2],
  ] as const) {
    assert.equal(CInt(n), expected);
    assert.equal(CInt(-n), -expected || 0);
    assert.equal(CLng(n), expected);
    assert.equal(CByte(n), expected);
  }
  assert.equal(
    runBasic(
      'dim a as integer:a=-3.5:print a;cint(12.5);ctype(13.5,long);int(-1.2);fix(-1.2)'
    ),
    '-4  12  14 -2 -1 \n'
  );
});
void test('integer bounds apply after rounding', () => {
  assert.equal(CInt(-32768.5), -32768);
  assert.equal(CInt(32767.49), 32767);
  assert.equal(CByte(-0.5), 0);
  for (const value of [32767.5, -32768.51]) {
    assert.throws(() => CInt(value), { code: 6 });
  }
  assert.throws(() => CByte(255.5), { code: 6 });
});
