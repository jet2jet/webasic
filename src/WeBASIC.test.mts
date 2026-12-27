import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WeBASIC as W, System, runBasic, BasicError } from './index.mts';

void test('BASIC and standalone string functions share one-based offsets', () => {
  const value = new System.String('abcdef');
  assert.equal(W.Strings.Left(value, new System.Int32(2)), 'ab');
  assert.equal(W.Mid$(value, 2, 3), 'bcd');
  assert.equal(W.Right$(value, 2), 'ef');
  assert.equal(W.StrReverse(value), 'fedcba');
  assert.equal(W.String$(3, W.Asc('A')), 'AAA');
  assert.equal(W.Len(new System.Int16()), 2);
  assert.equal(W.Len(new System.Double()), 8);
  assert.equal(
    runBasic('Print mid$("abcdef",2,3);str$(1)'),
    W.Mid(value, 2, 3) + W.Str(1) + '\n'
  );
  assert.throws(() => W.Left(value, -1), BasicError);
});
void test('conversion and math functions', () => {
  assert.equal(W.CInt('32'), 32);
  assert.equal(W.CType('42', 'System.Int32'), 42);
  assert.equal(W.CBool('false'), false);
  assert.equal(W.Math.Cos(0), 1);
  assert.equal(W.Int(-0.5), -1);
  assert.throws(() => W.CByte(300), BasicError);
  W.Math.Randomize(1);
  const n = W.Math.Rnd();
  assert.equal(n, W.Rnd(0));
  assert.equal(W.Rnd(-2), W.Rnd(-2));
});
void test('clock, color and array functions', () => {
  assert.match(W.DateAndTime.DateString, /^\d\d-\d\d-\d{4}$/);
  assert.match(W.Time$(), /^\d\d:\d\d:\d\d$/);
  assert.ok(W.DateAndTime.Timer >= 0);
  assert.equal(W.Information.QBColor(12), 255);
  assert.equal(runBasic('print qbcolor(12)'), ' 255 \n');
  const a = new System.Array([2, 3], [1, -1]);
  assert.equal(W.LBound(a, 2), -1);
  assert.equal(W.UBound(a, 2), 1);
});
void test('independent consoles and graphics use the same palette as BASIC', () => {
  const a = new W.Internal.Scope({ inputc: () => 'x' });
  const b = new W.Scope();
  a.Locate(2, 3);
  a.Print(a.InKey$());
  assert.equal(a.Pos(), 4);
  assert.equal(a.Csrlin(), 2);
  assert.equal(b.Pos(), 1);
  a.Color(12);
  a.PSet(0, 0);
  assert.deepEqual([...a.image.data.slice(0, 4)], [255, 0, 0, 255]);
  a.Cls();
  assert.equal(a.transcript, '');
  assert.equal(a.Pos(), 1);
});
